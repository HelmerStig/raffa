import React, { useRef, useEffect, useState, Suspense } from 'react';
import * as THREE from 'three';
import { TransformControls, useTexture } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SceneObject, TransformMode } from '../../types/scene';
import { DivanoRaffa3D } from './DivanoRaffa3D';

interface Props {
  objects: SceneObject[];
  selectedId: string | null;
  transformMode: TransformMode;
  onSelect: (id: string) => void;
  onUpdateTransform: (
    id: string,
    position: [number, number, number],
    rotation: [number, number, number],
    scale: [number, number, number]
  ) => void;
  onDraggingChange: (dragging: boolean) => void;
}

/** Renders a user-uploaded GLB/GLTF 3D model */
const GlbAssetMesh: React.FC<{ url: string }> = ({ url }) => {
  const [scene, setScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (cancelled) return;
        const root = gltf.scene.clone(true);
        // Auto-normalize height to ~1.2m & sit on Y=0
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.4 / maxDim;
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        setScene(root);
      },
      undefined,
      (err) => console.error('Errore caricamento GLB:', err)
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!scene) {
    return (
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#888888" wireframe />
      </mesh>
    );
  }
  return <primitive object={scene} />;
};

/** Renders a user-uploaded photographic asset (freestanding cutout or framed print) */
const PhotoAssetMesh: React.FC<{
  url: string;
  aspectRatio: number;
  framed: boolean;
  frameColor: string;
}> = ({ url, aspectRatio, framed, frameColor }) => {
  const texture = useTexture(url);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture]);

  const height = framed ? 1.2 : 1.35;
  const width = height * Math.max(0.3, Math.min(3.5, aspectRatio || 1));

  if (framed) {
    return (
      <group position={[0, height / 2 + 0.8, 0]}>
        {/* Frame backing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width + 0.08, height + 0.08, 0.04]} />
          <meshStandardMaterial color={frameColor} roughness={0.5} metalness={0.15} />
        </mesh>
        {/* Photo front */}
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial map={texture} roughness={0.35} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Freestanding photographic cutout plane (supports transparent PNGs) */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.15}
          side={THREE.DoubleSide}
          roughness={0.6}
        />
      </mesh>
      {/* Subtle minimal floor shadow base */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.21, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25} />
      </mesh>
    </group>
  );
};

/** Procedural architectural 3D furniture pieces */
const ProceduralFurniture: React.FC<{ obj: SceneObject }> = ({ obj }) => {
  const c = obj.color;

  switch (obj.kind) {
    case 'divano_raffa':
      return <DivanoRaffa3D tintColor={c} />;

    case 'sofa':
      return (
        <group>
          {/* Base plinth */}
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.35, 0.24, 0.96]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.54, -0.38]} castShadow receiveShadow>
            <boxGeometry args={[2.35, 0.52, 0.2]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          {/* Armrests */}
          <mesh position={[-1.08, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.19, 0.34, 0.88]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          <mesh position={[1.08, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.19, 0.34, 0.88]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          {/* Seat cushions */}
          {[-0.64, 0, 0.64].map((x, i) => (
            <mesh key={i} position={[x, 0.35, 0.06]} castShadow receiveShadow>
              <boxGeometry args={[0.62, 0.16, 0.78]} />
              <meshStandardMaterial color={c} roughness={0.9} />
            </mesh>
          ))}
          {/* Legs */}
          {[
            [-1.05, 0.03, -0.38],
            [1.05, 0.03, -0.38],
            [-1.05, 0.03, 0.38],
            [1.05, 0.03, 0.38],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]}>
              <cylinderGeometry args={[0.02, 0.015, 0.06, 8]} />
              <meshStandardMaterial color="#1f2226" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
        </group>
      );

    case 'armchair':
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.24, 0.86]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.55, -0.34]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.46, 0.18]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          <mesh position={[-0.36, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.3, 0.76]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          <mesh position={[0.36, 0.44, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.3, 0.76]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          {[
            [-0.35, 0.05, -0.32],
            [0.35, 0.05, -0.32],
            [-0.35, 0.05, 0.32],
            [0.35, 0.05, 0.32],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]}>
              <cylinderGeometry args={[0.02, 0.015, 0.1, 8]} />
              <meshStandardMaterial color="#2a241e" roughness={0.6} />
            </mesh>
          ))}
        </group>
      );

    case 'coffee_table':
      return (
        <group>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.25, 0.055, 0.72]} />
            <meshStandardMaterial color={c} roughness={0.45} metalness={0.05} />
          </mesh>
          {[
            [-0.52, 0.17, -0.26],
            [0.52, 0.17, -0.26],
            [-0.52, 0.17, 0.26],
            [0.52, 0.17, 0.26],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} castShadow>
              <cylinderGeometry args={[0.018, 0.018, 0.34, 10]} />
              <meshStandardMaterial color="#1f2124" roughness={0.4} metalness={0.75} />
            </mesh>
          ))}
        </group>
      );

    case 'sideboard':
      return (
        <group>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.64, 0.46]} />
            <meshStandardMaterial color={c} roughness={0.65} />
          </mesh>
          {[
            [-0.85, 0.08, -0.16],
            [0.85, 0.08, -0.16],
            [-0.85, 0.08, 0.16],
            [0.85, 0.08, 0.16],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} castShadow>
              <boxGeometry args={[0.04, 0.16, 0.04]} />
              <meshStandardMaterial color="#1d1f22" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
        </group>
      );

    case 'floor_lamp':
      return (
        <group>
          <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.18, 0.19, 0.04, 24]} />
            <meshStandardMaterial color="#23262a" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.86, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 1.68, 12]} />
            <meshStandardMaterial color="#23262a" roughness={0.4} metalness={0.75} />
          </mesh>
          <mesh position={[0, 1.62, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.24, 0.32, 24, 1, true]} />
            <meshStandardMaterial
              color={c}
              emissive="#ffe2b0"
              emissiveIntensity={0.45}
              side={THREE.DoubleSide}
              roughness={0.8}
            />
          </mesh>
          <pointLight position={[0, 1.55, 0]} color="#ffdfa8" intensity={1.1} distance={4.5} decay={2} />
        </group>
      );

    case 'rug':
      return (
        <mesh position={[0, 0.012, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.014, 2.0]} />
          <meshStandardMaterial color={c} roughness={0.96} />
        </mesh>
      );

    case 'plant':
      return (
        <group>
          {/* Ceramic planter */}
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.22, 0.16, 0.48, 20]} />
            <meshStandardMaterial color="#d8d4cc" roughness={0.78} />
          </mesh>
          {/* Soil */}
          <mesh position={[0, 0.46, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
            <meshStandardMaterial color="#3c2f25" roughness={0.95} />
          </mesh>
          {/* Trunk */}
          <mesh position={[0, 0.88, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.04, 0.85, 10]} />
            <meshStandardMaterial color="#5d4632" roughness={0.9} />
          </mesh>
          {/* Foliage clusters */}
          {[
            [0, 1.38, 0, 0.34],
            [-0.18, 1.24, 0.12, 0.24],
            [0.2, 1.28, -0.1, 0.26],
            [0.08, 1.52, 0.14, 0.22],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <dodecahedronGeometry args={[r, 1]} />
              <meshStandardMaterial color={c} roughness={0.85} />
            </mesh>
          ))}
        </group>
      );

    case 'bookshelf':
      return (
        <group>
          {/* Side frames */}
          <mesh position={[-0.68, 0.95, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.04, 1.9, 0.36]} />
            <meshStandardMaterial color="#23262a" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0.68, 0.95, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.04, 1.9, 0.36]} />
            <meshStandardMaterial color="#23262a" roughness={0.45} metalness={0.6} />
          </mesh>
          {/* 5 shelves */}
          {[0.12, 0.55, 0.98, 1.41, 1.84].map((y, i) => (
            <mesh key={i} position={[0, y, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.38, 0.035, 0.36]} />
              <meshStandardMaterial color={c} roughness={0.68} />
            </mesh>
          ))}
        </group>
      );

    case 'photo_stand':
    case 'photo_frame':
      if (!obj.assetUrl) return null;
      return (
        <Suspense fallback={null}>
          <PhotoAssetMesh
            url={obj.assetUrl}
            aspectRatio={obj.aspectRatio ?? 1}
            framed={obj.kind === 'photo_frame'}
            frameColor={c}
          />
        </Suspense>
      );

    case 'glb_model':
      if (!obj.assetUrl) return null;
      return <GlbAssetMesh url={obj.assetUrl} />;

    default:
      return null;
  }
};

const EditableItem: React.FC<{
  obj: SceneObject;
  isSelected: boolean;
  transformMode: TransformMode;
  onSelect: (id: string) => void;
  onUpdateTransform: Props['onUpdateTransform'];
  onDraggingChange: (dragging: boolean) => void;
}> = ({ obj, isSelected, transformMode, onSelect, onUpdateTransform, onDraggingChange }) => {
  const [groupEl, setGroupEl] = useState<THREE.Group | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleDraggingChanged = (event: { value: boolean }) => {
      onDraggingChange(event.value);
      if (!event.value && groupEl) {
        const p = groupEl.position;
        const r = groupEl.rotation;
        const s = groupEl.scale;
        onUpdateTransform(
          obj.id,
          [Number(p.x.toFixed(3)), Number(Math.max(0, p.y).toFixed(3)), Number(p.z.toFixed(3))],
          [Number(r.x.toFixed(3)), Number(r.y.toFixed(3)), Number(r.z.toFixed(3))],
          [Number(s.x.toFixed(3)), Number(s.y.toFixed(3)), Number(s.z.toFixed(3))]
        );
      }
    };
    controls.addEventListener('dragging-changed', handleDraggingChanged);
    return () => {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
    };
  }, [obj.id, onDraggingChange, onUpdateTransform, isSelected, groupEl]);

  if (!obj.visible) return null;

  return (
    <>
      <group
        ref={setGroupEl}
        position={obj.position}
        rotation={obj.rotation}
        scale={obj.scale}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(obj.id);
        }}
      >
        <ProceduralFurniture obj={obj} />
        {isSelected && (
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.62, 32]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {isSelected && groupEl && (
        <TransformControls
          ref={controlsRef}
          object={groupEl}
          mode={transformMode}
          size={0.75}
        />
      )}
    </>
  );
};

export const EditableObjects: React.FC<Props> = ({
  objects,
  selectedId,
  transformMode,
  onSelect,
  onUpdateTransform,
  onDraggingChange,
}) => {
  return (
    <group name="EditableObjects">
      {objects.map((obj) => (
        <EditableItem
          key={obj.id}
          obj={obj}
          isSelected={obj.id === selectedId}
          transformMode={transformMode}
          onSelect={onSelect}
          onUpdateTransform={onUpdateTransform}
          onDraggingChange={onDraggingChange}
        />
      ))}
    </group>
  );
};
