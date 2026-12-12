import { useMemo } from 'react'
import { createCoverUniforms, ShaderCover, useCoverFrame, type CoverUniforms, type StageProps } from './common'

/**
 * WORK 02 — NEBULA
 * Three layers of ionised cloud at different depths, cut by dust lanes and lit
 * from inside by a star that never quite shows itself. The cursor slides the
 * layers apart and reveals the space between them.
 */
const FRAG = /* glsl */ `
float cloud(vec2 p, float t, float seed) {
  vec2 q = vec2(fbm2(vec3(p + seed, t)), fbm2(vec3(p + seed + 3.7, -t * 0.8)));
  return fbm4(vec3(p + q * 1.2, t * 0.4 + seed));
}

float stars(vec2 g, float density) {
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id);
  vec2 off = (hash22(id + 7.3) - 0.5) * 0.72;
  float s = smoothstep(0.09, 0.0, length(f - off)) * step(1.0 - density, h);
  return s * (0.55 + 0.45 * sin(uTime * (0.8 + h * 2.5) + h * 50.0));
}

void main() {
  vec2 uv = screenUV();
  float t = uTime * 0.035;
  // The cursor slides the layers apart.
  vec2 par = (uMouse - 0.5) * 0.16;
  vec3 ion = vec3(0.2, 0.55, 1.0);
  vec3 aurora = vec3(0.55, 0.32, 1.0);
  vec3 pale = vec3(0.85, 0.9, 1.0);
  vec3 col = vec3(0.012, 0.009, 0.028);

  // far sheet
  float n0 = cloud(uv * 1.3 + par * 0.4 + vec2(0.0, t * 0.2), t * 0.5, 1.0);
  col += mix(aurora, ion, 0.5 + 0.5 * n0) * pow(smoothstep(-0.05, 0.7, n0), 1.5) * 1.5;

  // dust lanes cut across everything behind them
  float lane = smoothstep(0.1, 0.55, fbm3(vec3(uv * 1.6 + par * 0.6, t * 0.3 + 9.0)));
  col *= 1.0 - lane * 0.6;

  // mid sheet
  float n1 = cloud(uv * 2.0 + par * 0.9 + vec2(t * 0.3, 0.0), t, 4.0);
  col += mix(ion, pale, smoothstep(0.45, 0.9, n1)) * pow(smoothstep(0.0, 0.75, n1), 1.4) * 1.6;

  // near wisps
  float n2 = cloud(uv * 3.4 + par * 1.6 - vec2(t * 0.4, t * 0.15), t * 1.6, 8.0);
  col += mix(aurora, ion, 0.35) * pow(smoothstep(0.1, 0.85, n2), 1.3) * 1.0;

  // the hidden star
  vec2 sun = vec2(0.32 * uAspect, 0.2) + par * 0.5;
  float sd = length(uv - sun);
  col += vec3(1.0, 0.92, 0.8) * 0.5 * exp(-sd * 3.2);
  col += ion * 0.25 * exp(-sd * 1.4);

  // stars at two depths
  col += vec3(1.0) * stars(uv * 70.0 + par * 12.0, 0.05) * 0.9;
  col += vec3(0.8, 0.9, 1.0) * stars(uv * 38.0 + 3.1 + par * 6.0, 0.06) * 1.3;

  col *= vignette(0.5, 1.3);
  gl_FragColor = vec4(col * uReveal, 1.0);
}
`

export function NebulaStage(props: StageProps) {
  const uniforms = useMemo<CoverUniforms>(() => createCoverUniforms(), [])
  useCoverFrame({ ...props, uniforms })
  return <ShaderCover fragment={FRAG} uniforms={uniforms} />
}
