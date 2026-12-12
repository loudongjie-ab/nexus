import { useMemo } from 'react'
import { createCoverUniforms, ShaderCover, useCoverFrame, type CoverUniforms, type StageProps } from './common'

/**
 * WORK 06 — DIGITAL DREAM
 * A remembered place: a pale sun over water that was never poured, glass
 * lenses bending its light, dust that rises instead of falling, and everything
 * a little out of focus. The cursor moves the light.
 */
const FRAG = /* glsl */ `
float disc(vec2 uv, vec2 c, float r) { return smoothstep(r, r - 0.006, length(uv - c)); }

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// Two shapes that should not be there: a floating gate and a small dark moon.
// Returns their colour and how much of the pixel they cover.
vec4 surreal(vec2 q, vec2 sun, vec2 gate, vec2 moon) {
  float g = sdBox(q - gate, vec2(0.062, 0.19));
  float o = length(q - moon) - 0.058;
  float d = min(g, o);
  if (d > 0.014) return vec4(0.0);
  vec2 toSun = normalize(sun - moon);
  // the side of each shape that faces the sun catches a little of its light
  float facing = clamp(dot(normalize(q - moon + 0.0001), toSun), 0.0, 1.0);
  vec3 body = o < g
    ? mix(vec3(0.05, 0.045, 0.1), vec3(0.5, 0.46, 0.72), pow(facing, 1.5) * 0.9 + 0.08)
    : mix(vec3(0.05, 0.045, 0.1), vec3(0.2, 0.18, 0.34), facing * 0.7 + 0.15);
  float inside = smoothstep(0.0, -0.004, d);
  float rim = smoothstep(0.009, 0.0, abs(d));
  return vec4(body * inside + vec3(1.0, 0.95, 0.9) * rim * 0.4, max(inside, rim * 0.7));
}

// A floating lens: brightens what lies behind it, adds a halo, and a thin rim.
vec3 lens(vec3 col, vec2 uv, vec2 c, float r, vec3 light, vec2 sun) {
  float d = length(uv - c);
  float inside = smoothstep(r, r - 0.012, d);
  // light refracted towards the lens centre
  vec2 bent = c + normalize(uv - c + 0.0001) * 0.06;
  float glow = exp(-length(bent - sun) * 5.0);
  vec3 refracted = col * 1.2 + light * glow * 0.7;
  col = mix(col, refracted, inside * 0.55);
  col += light * smoothstep(r - 0.014, r - 0.004, d) * smoothstep(r + 0.004, r - 0.004, d) * 0.45;
  return col;
}

void main() {
  vec2 uv = screenUV();
  float t = uTime * 0.05;
  // The cursor carries the light with it.
  vec2 par = (uMouse - 0.5) * 0.12;
  float horizon = -0.14;

  // sky
  vec3 col = mix(vec3(0.03, 0.03, 0.1), vec3(0.3, 0.28, 0.52), smoothstep(0.6, horizon, uv.y));

  vec2 sun = vec2(0.3 * uAspect, 0.16) + par * 1.4;
  vec2 gate = vec2(-0.36 * uAspect + sin(t * 0.5) * 0.01, 0.07) + par * 0.8;
  vec2 moon = vec2(-0.07 * uAspect, 0.3 + sin(t * 0.7) * 0.012) + par * 1.1;
  float sd = length(uv - sun);
  vec3 warm = vec3(1.0, 0.95, 0.9);
  vec3 cool = vec3(0.5, 0.55, 1.0);

  // water below the horizon: the sky, smeared sideways
  if (uv.y < horizon) {
    float depth = horizon - uv.y;
    float ripple = fbm2(vec3(uv.x * 6.0, depth * 30.0 - t * 2.0, t)) * 0.02 * smoothstep(0.0, 0.08, depth);
    vec2 mirrored = vec2(uv.x + ripple, horizon + depth);
    float msd = length(mirrored - sun);
    vec3 water = mix(vec3(0.06, 0.06, 0.16), vec3(0.22, 0.2, 0.4), smoothstep(0.5, 0.0, depth));
    water += warm * 0.9 * exp(-msd * 6.0);
    water += cool * 0.2 * exp(-msd * 1.6);
    // the sun's reflection, broken by the ripples
    water += warm * 0.6 * smoothstep(0.05, 0.0, abs(mirrored.x - sun.x)) * exp(-depth * 3.0) * (0.6 + ripple * 20.0);
    // the floaters, broken up by the ripples
    vec4 reflected = surreal(mirrored, sun, gate, moon);
    water = mix(water, reflected.rgb * 0.55, reflected.a * 0.45 * (0.6 + ripple * 20.0));
    col = water;
  }

  // the pale sun itself
  col += warm * disc(uv, sun, 0.165) * 1.6;
  col += vec3(0.9, 0.85, 1.0) * 0.5 * exp(-sd * 5.0);
  col += cool * 0.25 * exp(-sd * 1.8);

  // haze along the horizon
  col += vec3(0.75, 0.72, 0.95) * 0.35 * exp(-abs(uv.y - horizon) * 14.0);

  // the gate and the moon hang in the sky
  vec4 floating = surreal(uv, sun, gate, moon);
  col = mix(col, floating.rgb, floating.a * step(horizon, uv.y));

  // drifting lenses at three depths
  vec2 l1 = vec2(-0.34 * uAspect + sin(t * 0.7) * 0.05, 0.12 + cos(t * 0.5) * 0.03) + par * 0.5;
  vec2 l2 = vec2(0.1 * uAspect + sin(t * 0.4 + 2.0) * 0.07, -0.02 + sin(t * 0.6) * 0.04) + par * 0.9;
  vec2 l3 = vec2(-0.08 * uAspect + cos(t * 0.3 + 1.0) * 0.06, 0.3 + sin(t * 0.45 + 1.0) * 0.03) + par * 1.3;
  col = lens(col, uv, l1, 0.15, warm, sun);
  col = lens(col, uv, l2, 0.085, cool, sun);
  col = lens(col, uv, l3, 0.05, warm, sun);

  // dust that rises
  vec2 g = uv * 26.0 + vec2(0.0, -t * 3.0);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 off = (hash22(id) - 0.5) * 0.8;
  float mote = smoothstep(0.06, 0.0, length(f - off)) * step(0.72, hash21(id + 3.3));
  col += vec3(0.95, 0.92, 1.0) * mote * 0.5;

  // the dream look: lifted blacks, slightly drained colour, soft edges
  col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), 0.12);
  col += vec3(0.02, 0.02, 0.04);
  col *= vignette(0.4, 1.4);
  gl_FragColor = vec4(col * uReveal, 1.0);
}
`

export function DigitalDreamStage(props: StageProps) {
  const uniforms = useMemo<CoverUniforms>(() => createCoverUniforms(), [])
  useCoverFrame({ ...props, uniforms })
  return <ShaderCover fragment={FRAG} uniforms={uniforms} />
}
