import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const NEBULA_VERTEX_SHADER = `
  attribute float size;
  attribute float phase;
  attribute vec3 nebulaColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 animatedPosition = position;
    animatedPosition.x += sin(uTime * 0.08 + phase) * 0.45;
    animatedPosition.y += cos(uTime * 0.06 + phase * 1.4) * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(animatedPosition, 1.0);
    float depthScale = clamp(240.0 / max(-mvPosition.z, 1.0), 0.18, 1.4);

    vColor = nebulaColor;
    vAlpha = 0.16 + sin(uTime * 0.18 + phase) * 0.045;

    gl_PointSize = size * depthScale * uPixelRatio;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const NEBULA_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    float alpha = smoothstep(0.5, 0.0, d) * vAlpha;

    if (alpha < 0.004) discard;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

export default function NebulaField({ count = 520, radius = 95, ...props }) {
  const ref = useRef(null);
  const { gl } = useThree();

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const palette = ["#4f46e5", "#06b6d4", "#14b8a6", "#f59e0b"].map((color) => new THREE.Color(color));

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      const cluster = i % 4;
      const angle = cluster * 1.45 + randomBetween(-0.55, 0.55);
      const band = randomBetween(radius * 0.28, radius);
      const verticalBias = Math.sin(angle * 1.7) * 16;

      positions[i3] = Math.cos(angle) * band + randomBetween(-16, 16);
      positions[i3 + 1] = verticalBias + randomBetween(-15, 15);
      positions[i3 + 2] = -38 + Math.sin(angle) * band + randomBetween(-35, 18);

      const color = palette[cluster].clone().lerp(new THREE.Color("#ffffff"), randomBetween(0.05, 0.2));
      colors[i3] = color.r;
      colors[i3 + 1] = color.g;
      colors[i3 + 2] = color.b;
      sizes[i] = randomBetween(16, 48);
      phases[i] = randomBetween(0, Math.PI * 2);
    }

    const bufferGeometry = new THREE.BufferGeometry();
    bufferGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    bufferGeometry.setAttribute("nebulaColor", new THREE.BufferAttribute(colors, 3));
    bufferGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    bufferGeometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));

    return bufferGeometry;
  }, [count, radius]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl],
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
    if (ref.current) {
      ref.current.rotation.y += delta * 0.0018;
    }
  });

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false} {...props}>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={NEBULA_VERTEX_SHADER}
        fragmentShader={NEBULA_FRAGMENT_SHADER}
      />
    </points>
  );
}
