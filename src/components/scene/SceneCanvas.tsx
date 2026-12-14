import React, { useRef, useState, useEffect, useMemo, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  Grid,
} from '@react-three/drei';
import {
  CameraPreset,
  EnvironmentSettings,
  SceneObject,
  TransformMode,
  ViewMode,
} from '../../types/scene';
import { Ambiente1Architecture } from './Ambiente1Architecture';
import {
  Ambiente1Photo25D,
  PHOTO_25D_CAM_TARGET,
} from './Ambiente1Photo25D';
import { EditableObjects } from './EditableObjects';

interface Props {
  viewMode: ViewMode;
  objects: SceneObject[];
  selectedId: string | null;
  transformMode: TransformMode;
  env: EnvironmentSettings;
  activeCameraPreset: CameraPreset | null;
  screenshotTrigger: number;
  onCameraPresetSettled: () => void;
  onSelect: (id: string | null) => void;
  onUpdateTransform: (
    id: string,
    position: [number, number, number],
    rotation: [number, number, number],
    scale: [number, number, number]
  ) => void;
}

const ScreenshotController: React.FC<{ trigger: number; viewMode: ViewMode }> = ({
  trigger,
  viewMode,
}) => {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    if (trigger === 0) return;
    // Wait one animation frame so selection gizmos are hidden before capturing
    const raf = requestAnimationFrame(() => {
      gl.render(scene, camera);
      const dataUrl = gl.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      a.download = `casa-raffa-${viewMode}-${stamp}.png`;
      a.href = dataUrl;
      a.click();
    });
    return () => cancelAnimationFrame(raf);
  }, [trigger, gl, scene, camera, viewMode]);

  return null;
};

const CameraRig: React.FC<{
  preset: CameraPreset | null;
  onSettled: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  orbitRef: React.MutableRefObject<any>;
}> = ({ preset, onSettled, orbitRef }) => {
  const { camera } = useThree();
  const targetPos = useRef<THREE.Vector3 | null>(null);
  const targetLook = useRef<THREE.Vector3 | null>(null);
  const targetFov = useRef<number | null>(null);

  useEffect(() => {
    if (!preset) return;
    targetPos.current = new THREE.Vector3(...preset.position);
    targetLook.current = new THREE.Vector3(...preset.target);
    targetFov.current = preset.fov ?? 48;
  }, [preset]);

  useFrame((_, delta) => {
    if (!targetPos.current || !targetLook.current || !orbitRef.current) return;
    const step = 1 - Math.exp(-delta * 6.5);
    camera.position.lerp(targetPos.current, step);
    orbitRef.current.target.lerp(targetLook.current, step);

    if (camera instanceof THREE.PerspectiveCamera && targetFov.current !== null) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov.current, step);
      camera.updateProjectionMatrix();
    }
    orbitRef.current.update();

    if (
      camera.position.distanceTo(targetPos.current) < 0.03 &&
      orbitRef.current.target.distanceTo(targetLook.current) < 0.03
    ) {
      targetPos.current = null;
      targetLook.current = null;
      targetFov.current = null;
      onSettled();
    }
  });

  return null;
};

const SceneLighting: React.FC<{ env: EnvironmentSettings }> = ({ env }) => {
  const sunPosition = useMemo<[number, number, number]>(() => {
    const elevRad = THREE.MathUtils.degToRad(env.sunElevation);
    const azimRad = THREE.MathUtils.degToRad(env.sunAzimuth);
    const dist = 16;
    const y = Math.sin(elevRad) * dist;
    const horiz = Math.cos(elevRad) * dist;
    const x = Math.sin(azimRad) * horiz;
    const z = -Math.cos(azimRad) * horiz; // negative Z is outside the 3 tall windows
    return [x, y, z];
  }, [env.sunElevation, env.sunAzimuth]);

  const palette = useMemo(() => {
    switch (env.preset) {
      case 'morning':
        return {
          sky: '#dce8f2',
          fog: '#dde7f0',
          sunColor: '#fff6e8',
          ambient: 0.62,
          hemiSky: '#e8f1fa',
          hemiGround: '#8d8378',
          windowFill: 1.5,
        };
      case 'noon':
        return {
          sky: '#cfe3f5',
          fog: '#d5e4f0',
          sunColor: '#ffffff',
          ambient: 0.72,
          hemiSky: '#f0f6ff',
          hemiGround: '#9c9286',
          windowFill: 1.8,
        };
      case 'sunset':
        return {
          sky: '#e8c4a6',
          fog: '#dfc0a8',
          sunColor: '#ffb574',
          ambient: 0.48,
          hemiSky: '#ffd9b8',
          hemiGround: '#6e5c4e',
          windowFill: 1.15,
        };
      case 'evening':
        return {
          sky: '#1a2333',
          fog: '#18202e',
          sunColor: '#6d8cb8',
          ambient: 0.24,
          hemiSky: '#3b4e6e',
          hemiGround: '#3d332a',
          windowFill: 0.25,
        };
    }
  }, [env.preset]);

  return (
    <>
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.fog, 16, 48]} />

      <ambientLight intensity={palette.ambient} color="#f5f3ef" />
      <hemisphereLight args={[palette.hemiSky, palette.hemiGround, 0.55]} />

      {/* Primary Sunlight streaming through the 3 tall windows */}
      <directionalLight
        position={sunPosition}
        intensity={env.sunIntensity}
        color={palette.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={36}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={8}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />

      {/* Soft Window Bounce Fill Light (simulates bright daylight sky entering windows) */}
      <pointLight
        position={[-0.6, 1.8, -2.9]}
        color={env.preset === 'sunset' ? '#ffd6b0' : '#eef5fc'}
        intensity={palette.windowFill}
        distance={11}
        decay={1.8}
      />
      <pointLight
        position={[1.9, 1.8, -2.5]}
        color={env.preset === 'sunset' ? '#ffd6b0' : '#eef5fc'}
        intensity={palette.windowFill * 0.9}
        distance={10}
        decay={1.8}
      />

      {/* Procedural Offline IBL Environment for crisp reflections on dark slate floor & glass */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={env.preset === 'evening' ? 0.3 : 2.6}
          color={palette.sunColor}
          scale={[6, 3.2, 1]}
          position={[0, 2, -6]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#ffe6c4"
          scale={[8, 2, 1]}
          position={[-4, 5.5, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.5}
          color="#dde8f2"
          scale={8}
          position={[0, 8, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
};

export const SceneCanvas: React.FC<Props> = ({
  viewMode,
  objects,
  selectedId,
  transformMode,
  env,
  activeCameraPreset,
  screenshotTrigger,
  onCameraPresetSettled,
  onSelect,
  onUpdateTransform,
}) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const orbitRef = useRef<any>(null);
  const [isDraggingGizmo, setIsDraggingGizmo] = useState(false);

  const is25D = viewMode === '2.5d';

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0.65, 1.55, 4.55], fov: 50, near: 0.1, far: 120 }}
      gl={{
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <ScreenshotController trigger={screenshotTrigger} viewMode={viewMode} />
      <SceneLighting env={env} />
      {is25D && <color attach="background" args={['#12161d']} />}

      {is25D ? (
        <Suspense fallback={null}>
          <Ambiente1Photo25D onFloorClick={() => onSelect(null)} />
        </Suspense>
      ) : (
        <Ambiente1Architecture env={env} onFloorClick={() => onSelect(null)} />
      )}

      <EditableObjects
        objects={objects}
        selectedId={selectedId}
        transformMode={transformMode}
        onSelect={(id) => onSelect(id)}
        onUpdateTransform={onUpdateTransform}
        onDraggingChange={setIsDraggingGizmo}
      />

      <ContactShadows
        position={[0, 0.008, -0.4]}
        opacity={is25D ? 0.45 : 0.35}
        scale={10}
        blur={2.1}
        far={3.5}
        resolution={512}
      />

      {env.showGrid && (
        <Grid
          position={[0, 0.01, -0.2]}
          args={[8, 8]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#64748b"
          sectionSize={1}
          sectionThickness={1.2}
          sectionColor="#38bdf8"
          fadeDistance={14}
        />
      )}

      <OrbitControls
        ref={orbitRef}
        makeDefault
        enabled={!isDraggingGizmo}
        target={is25D ? PHOTO_25D_CAM_TARGET : [-0.95, 2.2, -4.3]}
        enableDamping
        dampingFactor={0.07}
        enablePan={!is25D}
        minDistance={is25D ? 4.2 : 0.8}
        maxDistance={is25D ? 11.0 : 20}
        minAzimuthAngle={is25D ? -0.26 : -Infinity}
        maxAzimuthAngle={is25D ? 0.56 : Infinity}
        minPolarAngle={is25D ? Math.PI / 2 - 0.05 : 0}
        maxPolarAngle={is25D ? Math.PI / 2 + 0.16 : Math.PI / 2 - 0.02}
      />

      <CameraRig
        preset={activeCameraPreset}
        onSettled={onCameraPresetSettled}
        orbitRef={orbitRef}
      />
    </Canvas>
  );
};
