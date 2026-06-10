import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const STAR_VERTEX_SHADER = `
  attribute float size;
  attribute float phase;
  attribute float twinkleSpeed;
  attribute vec3 starColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float depthScale = clamp(360.0 / max(-mvPosition.z, 1.0), 0.15, 2.6);

    float shimmerA = sin(uTime * twinkleSpeed + phase);
    float shimmerB = sin(uTime * twinkleSpeed * 0.37 + phase * 1.91);
    float twinkle = clamp(0.74 + shimmerA * 0.18 + shimmerB * 0.08, 0.42, 1.0);

    vColor = starColor;
    vAlpha = twinkle * uOpacity;

    gl_PointSize = size * depthScale * twinkle * uPixelRatio;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float distanceFromCenter = length(uv);
    float core = smoothstep(0.18, 0.0, distanceFromCenter);
    float halo = smoothstep(0.5, 0.0, distanceFromCenter) * 0.42;
    float alpha = (core + halo) * vAlpha;

    if (alpha < 0.01) discard;

    gl_FragColor = vec4(vColor * (1.0 + core * 0.8), alpha);
  }
`;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function starTemperatureColor(t) {
  const cool = new THREE.Color("#8db6ff");
  const white = new THREE.Color("#fff9e8");
  const warm = new THREE.Color("#ffd29b");

  return t < 0.56
    ? cool.clone().lerp(white, t / 0.56)
    : white.clone().lerp(warm, (t - 0.56) / 0.44);
}

export default function StarField({
  count = 6500,
  radius = 115,
  depth = 155,
  minSize = 0.45,
  maxSize = 2.45,
  opacity = 0.95,
  driftSpeed = 0.004,
  ...props
}) {
  const pointsRef = useRef(null);
  const { gl } = useThree();

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const twinkleSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      const theta = randomBetween(0, Math.PI * 2);
      const phi = Math.acos(randomBetween(-1, 1));
      const shellRadius = randomBetween(radius * 0.25, radius);

      positions[i3] = Math.sin(phi) * Math.cos(theta) * shellRadius;
      positions[i3 + 1] = Math.sin(phi) * Math.sin(theta) * shellRadius;
      positions[i3 + 2] = Math.cos(phi) * shellRadius + randomBetween(-depth * 0.55, depth * 0.55);

      const color = starTemperatureColor(Math.pow(Math.random(), 1.35));
      const brightness = randomBetween(0.58, 1.35);
      colors[i3] = color.r * brightness;
      colors[i3 + 1] = color.g * brightness;
      colors[i3 + 2] = color.b * brightness;

      const giantStar = Math.random() > 0.988 ? randomBetween(1.8, 3.4) : 1;
      sizes[i] = randomBetween(minSize, maxSize) * giantStar;
      phases[i] = randomBetween(0, Math.PI * 2);
      twinkleSpeeds[i] = randomBetween(0.38, 1.75);
    }

    const bufferGeometry = new THREE.BufferGeometry();
    bufferGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    bufferGeometry.setAttribute("starColor", new THREE.BufferAttribute(colors, 3));
    bufferGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    bufferGeometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));
    bufferGeometry.setAttribute("twinkleSpeed", new THREE.BufferAttribute(twinkleSpeeds, 1));
    bufferGeometry.computeBoundingSphere();

    return bufferGeometry;
  }, [count, depth, maxSize, minSize, radius]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uOpacity: { value: opacity },
    }),
    [gl, opacity],
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;

    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * driftSpeed;
      pointsRef.current.rotation.x += delta * driftSpeed * 0.18;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} {...props}>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={STAR_VERTEX_SHADER}
        fragmentShader={STAR_FRAGMENT_SHADER}
      />
    </points>
  );
}
