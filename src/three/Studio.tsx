import { Environment } from '@react-three/drei'
import { memo, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Procedural reflection environment: a dark dome with a soft sheen from above,
 * one hard key light, a dimmer second one and two coloured rims. Every lobe is
 * a smooth gradient, which is what makes chrome read as liquid instead of as a
 * patchwork of reflected rectangles. Nothing is downloaded.
 */
const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAG = /* glsl */ `
uniform vec3 uSilver;
uniform vec3 uIon;
uniform vec3 uAurora;
varying vec3 vDir;

float angleTo(vec3 a, vec3 b) { return acos(clamp(dot(a, b), -1.0, 1.0)); }
float lobe(vec3 d, vec3 dir, float width) {
  float a = angleTo(d, dir) / width;
  return exp(-a * a);
}

void main() {
  vec3 d = normalize(vDir);
  vec3 col = vec3(0.010, 0.012, 0.018);
  col += vec3(0.028, 0.032, 0.046) * smoothstep(-1.0, 1.0, d.y);
  col += uSilver * 0.42 * lobe(d, vec3(0.0, 1.0, 0.0), 0.62);
  col += vec3(1.0) * 9.0 * lobe(d, normalize(vec3(0.55, 0.8, 0.5)), 0.085);
  col += vec3(1.0) * 3.0 * lobe(d, normalize(vec3(-0.4, -0.35, 0.85)), 0.07);
  col += uIon * 2.6 * lobe(d, normalize(vec3(-0.88, 0.12, -0.46)), 0.34);
  col += uAurora * 2.6 * lobe(d, normalize(vec3(0.9, -0.1, -0.42)), 0.3);
  col += vec3(0.035, 0.05, 0.11) * smoothstep(0.15, -1.0, d.y);
  gl_FragColor = vec4(col, 1.0);
}
`

export const Studio = memo(function Studio({ resolution }: { resolution: number }) {
  const uniforms = useMemo(
    () => ({
      uSilver: { value: new THREE.Color('#dce4ee') },
      uIon: { value: new THREE.Color('#48c8ff') },
      uAurora: { value: new THREE.Color('#956bff') },
    }),
    [],
  )

  return (
    <Environment resolution={resolution} frames={1}>
      <mesh scale={40}>
        <sphereGeometry args={[1, 64, 48]} />
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          side={THREE.BackSide}
        />
      </mesh>
    </Environment>
  )
})
