import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";
import InterfaceOverlay from "./components/InterfaceOverlay";
import LoadingScreen from "./components/LoadingScreen";
import { PLANETS } from "./data/planets";
import NebulaField from "./NebulaField";
import Planet from "./Planet";
import SceneEffects from "./SceneEffects";
import StarField from "./StarField";
import useElasticControls from "./useElasticControls";

function ElasticScene({ selectedPlanet }) {
  const controls = useElasticControls({
    rotation: [0.03, -0.08],
    defaultDistance: 7.6,
    minDistance: 5.2,
    maxDistance: 10.5,
  });

  return (
    <group ref={controls.ref}>
      <NebulaField position={[0, 0, -28]} />
      <StarField position={[0, 0, -18]} />
      <group position={[0, -0.08, 0]}>
        <Planet
          {...selectedPlanet.scene}
          radius={2}
          visualScale={selectedPlanet.scene.radius / 2}
        />
      </group>
    </group>
  );
}

function CameraAndLights() {
  return (
    <>
      <ambientLight intensity={0.18} />
      <directionalLight position={[5, 3.5, 4]} intensity={2.3} color="#d9f1ff" />
      <pointLight position={[-3.5, -2.4, 3]} intensity={1.1} color="#8b5cf6" />
      <pointLight position={[2.5, 2.8, -4]} intensity={0.45} color="#38bdf8" />
    </>
  );
}

export default function SceneController() {
  const [selectedPlanet, setSelectedPlanet] = useState(PLANETS[0]);
  const [launched, setLaunched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analysisVisible, setAnalysisVisible] = useState(false);

  const canvasCamera = useMemo(
    () => ({ position: [0, 0.2, 7.6], fov: 43, near: 0.1, far: 260 }),
    [],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => setLoading(false), 1400);
    return () => window.clearTimeout(timeout);
  }, []);

  const handleSelectPlanet = (planet) => {
    setSelectedPlanet(planet);
    setAnalysisVisible(false);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black">
      <Canvas
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        camera={canvasCamera}
        className="bg-black"
        onCreated={({ gl, scene }) => {
          gl.setClearColor("#000000", 1);
          scene.background = null;
        }}
      >
        <color attach="background" args={["#000000"]} />
        <fog attach="fog" args={["#000000", 55, 165]} />
        <Suspense fallback={null}>
          <CameraAndLights />
          <ElasticScene selectedPlanet={selectedPlanet} />
          <SceneEffects />
        </Suspense>
      </Canvas>
      <InterfaceOverlay
        launched={launched}
        selectedPlanet={selectedPlanet}
        planets={PLANETS}
        onLaunch={() => setLaunched(true)}
        onSelectPlanet={handleSelectPlanet}
        analysisVisible={analysisVisible}
        onAnalyze={() => setAnalysisVisible((visible) => !visible)}
      />
      <LoadingScreen visible={loading} />
    </main>
  );
}
