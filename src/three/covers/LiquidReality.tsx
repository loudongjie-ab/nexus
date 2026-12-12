import { useMemo } from 'react'
import { createCoverUniforms, ShaderCover, useCoverFrame, type CoverUniforms, type StageProps } from './common'

/**
 * WORK 01 — LIQUID REALITY
 * Liquid chrome as a living height field. A height map is folded by
 * domain-warped noise, turned into a normal map, and the normal decides what
 * each point of the surface mirrors. The cursor presses a dent into the metal.
 */
const FRAG = /* glsl */ `
float field(vec2 p, float t) {
  vec2 q = vec2(fbm2(vec3(p, t * 0.35)), fbm2(vec3(p + 5.2, -t * 0.28)));
  return fbm3(vec3(p + q * 0.9, t * 0.2));
}

// A dark studio seen in reflection: a soft ceiling gradient and two light bands.
vec3 studio(vec3 r) {
  float y = r.y;
  vec3 col = mix(vec3(0.016, 0.02, 0.03), vec3(0.22, 0.25, 0.3), smoothstep(-0.7, 0.9, y));
  col += vec3(0.95, 0.97, 1.0) * smoothstep(0.5, 0.6, y) * smoothstep(0.86, 0.74, y);
  col += vec3(0.5, 0.78, 1.0) * 0.5 * smoothstep(0.06, 0.11, y) * smoothstep(0.22, 0.16, y);
  col += vec3(0.12, 0.24, 0.5) * smoothstep(-0.1, -0.6, y);
  return col;
}

// The cursor presses a slow dent into the surface.
float dent(vec2 q) {
  vec2 d = q - mouseUV();
  return -0.2 * exp(-dot(d, d) * 30.0) * uHover;
}

void main() {
  vec2 uv = screenUV();
  float t = uTime;
  vec2 p = uv * 2.0;
  float e = 0.02;

  float h = field(p, t) + dent(uv);
  float hx = field(p + vec2(e, 0.0), t) + dent(uv + vec2(e, 0.0));
  float hy = field(p + vec2(0.0, e), t) + dent(uv + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e * 0.09, -(hy - h) / e * 0.09, 1.0));

  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 col = studio(r);
  float fres = pow(1.0 - n.z, 2.0);
  col *= 0.6 + 0.4 * smoothstep(-0.35, 0.5, h);
  col += vec3(0.72, 0.86, 1.0) * fres * 0.3;

  col *= vignette(0.6, 1.25);
  gl_FragColor = vec4(col * uReveal, 1.0);
}
`

export function LiquidRealityStage(props: StageProps) {
  const uniforms = useMemo<CoverUniforms>(() => createCoverUniforms(), [])
  useCoverFrame({ ...props, uniforms })
  return <ShaderCover fragment={FRAG} uniforms={uniforms} />
}
