import { useMemo } from 'react'
import { createCoverUniforms, ShaderCover, useCoverFrame, type CoverUniforms, type StageProps } from './common'

/**
 * WORK 03 — ORGANIC MATTER
 * Six soft cells that reach for each other, fuse into one organism and split
 * again. Raymarched as a smooth union of spheres, shaded with wrapped diffuse
 * light so it looks lit from within rather than lit from a lamp.
 */
const FRAG = /* glsl */ `
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Each cell drifts on its own slow orbit. The colony leans towards the cursor.
vec3 cellCenter(float i) {
  float t = uTime * 0.32;
  vec3 c = 0.46 * vec3(
    sin(t * 0.9 + i * 2.1),
    sin(t * 0.7 + i * 1.3 + 1.0),
    sin(t * 0.6 + i * 0.7 + 2.0)
  );
  c.xy += (uMouse - 0.5) * 0.42 * uHover;
  return c;
}

float map(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float r = 0.3 + 0.09 * sin(uTime * 0.7 + fi * 1.9);
    d = smin(d, length(p - cellCenter(fi)) - r, 0.34);
  }
  d += 0.006 * snoise(p * 5.0 + vec3(0.0, uTime * 0.25, 0.0));
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)
  );
}

void main() {
  vec2 uv = screenUV();
  vec3 ro = vec3(0.0, 0.0, 3.6);
  vec3 rd = normalize(vec3(uv * 1.0, -2.3));
  ro.xy += (uMouse - 0.5) * 0.25;

  // The pearl-lit medium behind the colony.
  float halo = exp(-length(uv - vec2(0.0, 0.05)) * 2.6);
  vec3 col = mix(vec3(0.03, 0.025, 0.05), vec3(0.24, 0.15, 0.22), halo * 0.9);
  col += vec3(1.0, 0.84, 0.82) * halo * 0.16;

  // March only rays that meet the bounding sphere; start at its near edge.
  float along = dot(-ro, rd);
  vec3 closest = ro + rd * along;
  float dist = 0.0;
  bool hit = false;
  if (along > 0.0 && dot(closest, closest) < 1.4) {
    dist = max(0.0, along - 1.25);
    for (int i = 0; i < 60; i++) {
      float d = map(ro + rd * dist);
      if (d < 0.0012) {
        hit = true;
        break;
      }
      dist += d * 0.8;
      if (dist > 6.0) break;
    }
  }

  if (hit) {
    vec3 p = ro + rd * dist;
    vec3 n = normalAt(p);
    vec3 v = -rd;
    vec3 l = normalize(vec3(0.55, 0.75, 0.6));
    // Wrapped diffuse: light leaks around the terminator, like flesh.
    float wrap = clamp((dot(n, l) + 0.55) / 1.55, 0.0, 1.0);
    float back = pow(clamp(dot(n, -l), 0.0, 1.0) * 0.5 + 0.5, 3.0);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5);
    vec3 albedo = mix(vec3(0.5, 0.3, 0.42), vec3(0.97, 0.9, 0.86), wrap);
    float spec = pow(clamp(dot(n, normalize(l + v)), 0.0, 1.0), 28.0) * 0.35;
    col = albedo * (0.35 + 0.75 * wrap);
    col += vec3(1.0, 0.62, 0.66) * back * 0.35 * (1.0 - wrap);
    col += vec3(1.0, 0.84, 0.86) * fres * 0.45;
    col += vec3(1.0) * spec;
    // parts further from the eye sink into the medium
    col = mix(col, vec3(0.24, 0.15, 0.2), smoothstep(2.4, 4.4, dist) * 0.6);
  }

  col *= vignette(0.55, 1.3);
  gl_FragColor = vec4(col * uReveal, 1.0);
}
`

export function OrganicMatterStage(props: StageProps) {
  const uniforms = useMemo<CoverUniforms>(() => createCoverUniforms(), [])
  useCoverFrame({ ...props, uniforms })
  return <ShaderCover fragment={FRAG} uniforms={uniforms} />
}
