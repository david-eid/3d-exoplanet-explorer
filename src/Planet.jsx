import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const PLANET_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);

    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const PLANET_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  uniform vec3 uDeepColor;
  uniform vec3 uNightColor;
  uniform vec3 uLightDirection;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;

    for (int i = 0; i < 6; i++) {
      value += amplitude * noise(p);
      p *= 2.04;
      amplitude *= 0.5;
    }

    return value;
  }

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 lightDirection = normalize(uLightDirection);
    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);

    float latitude = abs(vUv.y - 0.5);
    vec2 flowUv = vec2(vUv.x + uTime * 0.012, vUv.y);
    float terrain = fbm(flowUv * vec2(6.2, 3.1));
    float fineDetail = fbm(flowUv * vec2(19.0, 9.5));
    float bands = sin((vUv.y + fineDetail * 0.05) * 34.0) * 0.5 + 0.5;
    float ridge = smoothstep(0.45, 0.76, terrain + bands * 0.14 - latitude * 0.12);
    float cloud = smoothstep(0.62, 0.86, fbm(vec2(vUv.x * 9.0 + uTime * 0.04, vUv.y * 18.0)));

    float light = clamp(dot(normal, lightDirection) * 0.5 + 0.5, 0.0, 1.0);
    float terminator = smoothstep(0.08, 0.92, light);
    float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.2);
    float specular = pow(max(dot(reflect(-lightDirection, normal), viewDirection), 0.0), 28.0) * 0.18;

    vec3 surface = mix(uDeepColor, uBaseColor, ridge);
    surface = mix(surface, uAccentColor, smoothstep(0.35, 0.9, fineDetail) * 0.34);
    surface = mix(surface, vec3(0.82, 0.9, 1.0), cloud * 0.28);

    vec3 lit = surface * (0.34 + terminator * 0.98) + specular * uAccentColor;
    vec3 night = uNightColor * (0.72 + terrain * 0.32);
    vec3 color = mix(night, lit, terminator);
    color += uAccentColor * fresnel * 0.28;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = `
  uniform vec3 uGlowColor;
  uniform float uIntensity;

  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDirection), 0.0), 2.55);
    float alpha = smoothstep(0.0, 1.0, fresnel) * uIntensity;
    gl_FragColor = vec4(uGlowColor, alpha);
  }
`;

const CLOUD_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const CLOUD_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uCloudColor;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  float hash(vec2 p) {
    p = fract(p * vec2(74.23, 193.37));
    p += dot(p, p + 31.17);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;

    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }

    return value;
  }

  void main() {
    vec2 windUv = vec2(vUv.x * 7.0 + uTime * 0.032, vUv.y * 13.0);
    float bands = fbm(windUv);
    float wisps = fbm(vec2(vUv.x * 18.0 - uTime * 0.05, vUv.y * 8.0));
    float clouds = smoothstep(0.56, 0.82, bands + wisps * 0.22);

    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    float rim = pow(1.0 - max(dot(normalize(vNormal), viewDirection), 0.0), 1.7);
    float alpha = clouds * 0.18 + rim * 0.08;

    gl_FragColor = vec4(uCloudColor, alpha);
  }
`;

export default function Planet({
  radius = 2,
  segments = 160,
  rotationSpeed = 0.085,
  axialTilt = 0.23,
  baseColor = "#335CFF",
  accentColor = "#B274FF",
  deepColor = "#121A62",
  cloudColor = "#EAF8FF",
  nightColor = "#030814",
  atmosphereColor = "#7DD3FC",
  atmosphereScale = 1.082,
  atmosphereIntensity = 0.78,
  visualScale = 1,
  lightDirection = [2.25, 1.35, 2.8],
  ...props
}) {
  const groupRef = useRef(null);
  const planetRef = useRef(null);
  const atmosphereRef = useRef(null);
  const cloudRef = useRef(null);
  const scaleTarget = useRef(visualScale);
  const colorTargets = useRef({
    base: new THREE.Color(baseColor),
    accent: new THREE.Color(accentColor),
    deep: new THREE.Color(deepColor),
    cloud: new THREE.Color(cloudColor),
    atmosphere: new THREE.Color(atmosphereColor),
  });

  const planetUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uAccentColor: { value: new THREE.Color(accentColor) },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uNightColor: { value: new THREE.Color(nightColor) },
      uLightDirection: { value: new THREE.Vector3(...lightDirection).normalize() },
    }),
    [accentColor, baseColor, deepColor, lightDirection, nightColor],
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uGlowColor: { value: new THREE.Color(atmosphereColor) },
      uIntensity: { value: atmosphereIntensity },
    }),
    [atmosphereColor, atmosphereIntensity],
  );

  const cloudUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCloudColor: { value: new THREE.Color(cloudColor) },
    }),
    [cloudColor],
  );

  useEffect(() => {
    scaleTarget.current = visualScale;
    colorTargets.current = {
      base: new THREE.Color(baseColor),
      accent: new THREE.Color(accentColor),
      deep: new THREE.Color(deepColor),
      cloud: new THREE.Color(cloudColor),
      atmosphere: new THREE.Color(atmosphereColor),
    };
    planetUniforms.uLightDirection.value.set(...lightDirection).normalize();
  }, [
    accentColor,
    atmosphereColor,
    baseColor,
    cloudColor,
    deepColor,
    lightDirection,
    planetUniforms.uLightDirection.value,
    visualScale,
  ]);

  useFrame((_, delta) => {
    planetUniforms.uTime.value += delta;
    cloudUniforms.uTime.value += delta;
    planetUniforms.uBaseColor.value.lerp(colorTargets.current.base, 1 - Math.exp(-delta * 3.6));
    planetUniforms.uAccentColor.value.lerp(colorTargets.current.accent, 1 - Math.exp(-delta * 3.6));
    planetUniforms.uDeepColor.value.lerp(colorTargets.current.deep, 1 - Math.exp(-delta * 3.6));
    cloudUniforms.uCloudColor.value.lerp(colorTargets.current.cloud, 1 - Math.exp(-delta * 3.6));
    atmosphereUniforms.uGlowColor.value.lerp(colorTargets.current.atmosphere, 1 - Math.exp(-delta * 3.6));
    atmosphereUniforms.uIntensity.value = atmosphereIntensity + Math.sin(planetUniforms.uTime.value * 1.4) * 0.07;

    if (groupRef.current) {
      const nextScale = THREE.MathUtils.damp(groupRef.current.scale.x, scaleTarget.current, 4.2, delta);
      groupRef.current.scale.setScalar(nextScale);
    }

    if (planetRef.current) {
      planetRef.current.rotation.y += delta * rotationSpeed;
    }

    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y += delta * rotationSpeed * 0.45;
    }

    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * rotationSpeed * 1.18;
      cloudRef.current.rotation.x = Math.sin(planetUniforms.uTime.value * 0.18) * 0.025;
    }
  });

  return (
    <group ref={groupRef} rotation-z={axialTilt} {...props}>
      <mesh ref={planetRef}>
        <sphereGeometry args={[radius, segments, segments]} />
        <shaderMaterial
          uniforms={planetUniforms}
          vertexShader={PLANET_VERTEX_SHADER}
          fragmentShader={PLANET_FRAGMENT_SHADER}
        />
      </mesh>

      <mesh ref={cloudRef} scale={1.018}>
        <sphereGeometry args={[radius, segments, segments]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={cloudUniforms}
          vertexShader={CLOUD_VERTEX_SHADER}
          fragmentShader={CLOUD_FRAGMENT_SHADER}
        />
      </mesh>

      <mesh ref={atmosphereRef} scale={atmosphereScale}>
        <sphereGeometry args={[radius, segments, segments]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          uniforms={atmosphereUniforms}
          vertexShader={ATMOSPHERE_VERTEX_SHADER}
          fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
        />
      </mesh>
    </group>
  );
}
