import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { EnvironmentSettings } from '../../types/scene';
import {
  createSlateFloorTextures,
  createOakFloorTextures,
  createTimberTextures,
  createDarkSteelTextures,
  createFirewoodTextures,
  createPlasterTextures,
} from '../../utils/textures';

interface Props {
  env: EnvironmentSettings;
  onFloorClick?: () => void;
}

// Asymmetric roof height function matching ambiente1.jpg & prospetti 4.jpg / 6.jpg
const LEFT_X = -3.8;
const PEAK_X = 1.5;
const RIGHT_X = 4.2;
const LEFT_Y = 5.35;
const PEAK_Y = 7.35;
const RIGHT_Y = 6.55;

// Deeper room bounds (11.2m deep) matching the wide architectural perspective of ambiente1.jpg
const BACK_Z = -4.6;
const FRONT_Z = 6.6;
const ROOM_DEPTH = FRONT_Z - BACK_Z; // 11.2m
const ROOM_MID_Z = (BACK_Z + FRONT_Z) / 2; // +1.0

export function roofYAt(x: number): number {
  if (x <= PEAK_X) {
    const t = (x - LEFT_X) / (PEAK_X - LEFT_X);
    return LEFT_Y + t * (PEAK_Y - LEFT_Y);
  }
  const t = (x - PEAK_X) / (RIGHT_X - PEAK_X);
  return PEAK_Y + t * (RIGHT_Y - PEAK_Y);
}

function makeSegmentTransform(x1: number, z1: number, x2: number, z2: number) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const angle = -Math.atan2(z2 - z1, x2 - x1);
  return {
    midX: (x1 + x2) / 2,
    midZ: (z1 + z2) / 2,
    len,
    angle,
  };
}

export const Ambiente1Architecture: React.FC<Props> = ({ env, onFloorClick }) => {
  const textures = useMemo(() => {
    return {
      marble: createSlateFloorTextures(4.8, 6.4),
      oak: createOakFloorTextures(2.4, 2.4),
      timber: createTimberTextures(1, 2.6),
      steel: createDarkSteelTextures(),
      firewood: createFirewoodTextures(1, 2.2),
      plaster: createPlasterTextures(4.0, 4.0),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((set) => {
        set.map?.dispose();
        set.bumpMap?.dispose();
        set.roughnessMap?.dispose();
      });
    };
  }, [textures]);

  // 1. Bounded Parquet Island (strictly the living/fireplace zone on the left; rest is dark marble!)
  const oakFloorGeo = useMemo(() => {
    const shape = new THREE.Shape();
    // Shape in XY, rotated -PI/2 around X -> (x, y) maps to (x, 0, -y), so y = -z
    shape.moveTo(-3.8, 4.55); // (-3.8, z = -4.55)
    shape.lineTo(0.35, 4.55); // (+0.35, z = -4.55) stops before stepped right marble zone
    shape.lineTo(0.55, 1.55); // (+0.55, z = -1.55) right corner of living zone (where trunk was)
    shape.lineTo(-3.35, -0.95); // (-3.35, z = +0.95) diagonal front edge in front of fireplace
    shape.lineTo(-3.8, -0.95); // (-3.8, z = +0.95)
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      // Plank grain aligned with the diagonal living zone edge
      const angle = 0.48;
      const rx = px * Math.cos(angle) - py * Math.sin(angle);
      const ry = px * Math.sin(angle) + py * Math.cos(angle);
      uv.setXY(i, rx * 0.36, ry * 0.36);
    }
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // Crisp dark metal transition strips framing the parquet island against the dark marble
  const trimFront = useMemo(() => makeSegmentTransform(-3.35, 0.95, 0.55, -1.55), []);
  const trimRight = useMemo(() => makeSegmentTransform(0.55, -1.55, 0.35, -4.55), []);

  // 2. Upper perforated gable wall geometry (Z = BACK_Z, from Y = 3.05 to roofY(x))
  const upperGableGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(LEFT_X, 3.05);
    shape.lineTo(RIGHT_X, 3.05);
    shape.lineTo(RIGHT_X, RIGHT_Y + 0.15);
    shape.lineTo(PEAK_X, PEAK_Y + 0.15);
    shape.lineTo(LEFT_X, LEFT_Y + 0.15);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.45,
      bevelEnabled: false,
    });
    geo.translate(0, 0, BACK_Z - 0.45);
    return geo;
  }, []);

  // 3. Staggered circular porthole positions on the upper gable wall
  const portholePositions = useMemo(() => {
    const pts: [number, number, number][] = [];
    const dx = 0.56;
    const dy = 0.37;
    let row = 0;
    for (let y = 3.38; y < PEAK_Y - 0.25; y += dy) {
      const offset = row % 2 === 0 ? 0 : dx * 0.5;
      for (let x = LEFT_X + 0.32 + offset; x < RIGHT_X - 0.35; x += dx) {
        const maxY = roofYAt(x) - 0.28;
        if (y < maxY) {
          pts.push([x, y, BACK_Z + 0.01]);
        }
      }
      row++;
    }
    return pts;
  }, []);

  const ringMeshRef = useRef<THREE.InstancedMesh>(null);
  const discMeshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    portholePositions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ringMeshRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y, z - 0.035);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      discMeshRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (ringMeshRef.current) ringMeshRef.current.instanceMatrix.needsUpdate = true;
    if (discMeshRef.current) discMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [portholePositions]);

  // 4. Roof rafter geometry parameters across full room depth
  const roofData = useMemo(() => {
    const leftDx = PEAK_X - LEFT_X;
    const leftDy = PEAK_Y - LEFT_Y;
    const leftLen = Math.hypot(leftDx, leftDy);
    const leftAngle = Math.atan2(leftDy, leftDx);
    const leftMidX = (LEFT_X + PEAK_X) / 2;
    const leftMidY = (LEFT_Y + PEAK_Y) / 2;

    const rightDx = RIGHT_X - PEAK_X;
    const rightDy = RIGHT_Y - PEAK_Y;
    const rightLen = Math.hypot(rightDx, rightDy);
    const rightAngle = Math.atan2(rightDy, rightDx);
    const rightMidX = (PEAK_X + RIGHT_X) / 2;
    const rightMidY = (PEAK_Y + RIGHT_Y) / 2;

    const rafterZs: number[] = [];
    for (let z = BACK_Z + 0.15; z <= FRONT_Z - 0.1; z += 0.44) {
      rafterZs.push(z);
    }

    const tieRodZs = [-3.4, -2.0, -0.6, 0.8, 2.2, 3.6, 5.0];

    return {
      leftLen,
      leftAngle,
      leftMidX,
      leftMidY,
      rightLen,
      rightAngle,
      rightMidX,
      rightMidY,
      rafterZs,
      tieRodZs,
    };
  }, []);

  // Subtle animated fireplace flicker
  const fireLightRef = useRef<THREE.PointLight>(null);
  const flameMeshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!env.fireplaceLit) return;
    const t = clock.getElapsedTime();
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 1.65 + Math.sin(t * 7.3) * 0.22 + Math.cos(t * 13.1) * 0.12;
    }
    if (flameMeshRef.current) {
      flameMeshRef.current.scale.y = 0.85 + Math.sin(t * 9.5) * 0.16;
    }
  });

  const wallPlasterProps = {
    color: '#dcdad3',
    map: textures.plaster.map,
    bumpMap: textures.plaster.bumpMap,
    bumpScale: 0.008,
    roughness: 0.9,
    metalness: 0.02,
  };

  return (
    <group name="Ambiente1_Architecture">
      {/* ==================== FLOORS ==================== */}
      {/* Full-Room Dark Honed Marble Floor (covers foreground, entrance & entire right side) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.2, 0, ROOM_MID_Z]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick?.();
        }}
      >
        <planeGeometry args={[8.2, ROOM_DEPTH + 0.4]} />
        <meshStandardMaterial
          map={textures.marble.map}
          bumpMap={textures.marble.bumpMap}
          bumpScale={0.005}
          roughnessMap={textures.marble.roughnessMap}
          roughness={0.34}
          metalness={0.09}
        />
      </mesh>

      {/* Bounded Light Oak Parquet Island (strictly the fireplace/sofa living zone) */}
      <mesh
        geometry={oakFloorGeo}
        position={[0, 0.005, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick?.();
        }}
      >
        <meshStandardMaterial
          map={textures.oak.map}
          bumpMap={textures.oak.bumpMap}
          bumpScale={0.008}
          roughnessMap={textures.oak.roughnessMap}
          roughness={0.62}
          metalness={0.02}
        />
      </mesh>

      {/* Crisp Dark Metal Transition Strips between Dark Marble & Oak Parquet */}
      <mesh
        position={[trimFront.midX, 0.007, trimFront.midZ]}
        rotation={[0, trimFront.angle, 0]}
        receiveShadow
      >
        <boxGeometry args={[trimFront.len, 0.006, 0.025]} />
        <meshStandardMaterial color="#1f2327" roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh
        position={[trimRight.midX, 0.007, trimRight.midZ]}
        rotation={[0, trimRight.angle, 0]}
        receiveShadow
      >
        <boxGeometry args={[trimRight.len, 0.006, 0.025]} />
        <meshStandardMaterial color="#1f2327" roughness={0.45} metalness={0.6} />
      </mesh>

      {/* Low Wooden Edge Step / Kerb at far left bottom corner */}
      <mesh position={[-3.58, 0.02, 0.95]} receiveShadow castShadow>
        <boxGeometry args={[0.46, 0.04, 0.14]} />
        <meshStandardMaterial map={textures.oak.map} roughness={0.65} color="#c8b69e" />
      </mesh>

      {/* ==================== LEFT WALL (X = -3.8) ==================== */}
      <mesh position={[-4.02, 2.75, ROOM_MID_Z]} receiveShadow castShadow>
        <boxGeometry args={[0.44, 5.5, ROOM_DEPTH + 0.6]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>

      {/* ==================== FIREPLACE & FIREWOOD ASSEMBLY ==================== */}
      <group name="FireplaceAssembly" position={[-3.8, 0, -0.58]}>
        {/* 1. Dark Hot-Rolled Steel Portal Panel */}
        <mesh position={[0.29, 1.2, 0.095]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 2.4, 1.25]} />
          <meshStandardMaterial
            map={textures.steel.map}
            roughnessMap={textures.steel.roughnessMap}
            roughness={0.58}
            metalness={0.48}
          />
        </mesh>
        <mesh position={[0.585, 2.34, 0.095]} castShadow>
          <boxGeometry args={[0.025, 0.12, 1.25]} />
          <meshStandardMaterial color="#23262a" roughness={0.5} metalness={0.6} />
        </mesh>
        <mesh position={[0.585, 1.2, -0.47]} castShadow>
          <boxGeometry args={[0.025, 2.4, 0.12]} />
          <meshStandardMaterial color="#23262a" roughness={0.5} metalness={0.6} />
        </mesh>

        {/* 2. Firewood Storage Niche */}
        <mesh position={[0.18, 1.2, -0.8]} receiveShadow castShadow>
          <boxGeometry args={[0.36, 2.38, 0.54]} />
          <meshStandardMaterial color="#1d2024" roughness={0.65} metalness={0.4} />
        </mesh>
        <mesh position={[0.36, 1.61, -0.8]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.36, 0.48]} />
          <meshStandardMaterial
            map={textures.firewood.map}
            bumpMap={textures.firewood.bumpMap}
            bumpScale={0.035}
            roughness={0.92}
          />
        </mesh>
        <mesh position={[0.32, 0.66, -0.8]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.54, 0.54]} />
          <meshStandardMaterial map={textures.steel.map} roughness={0.52} metalness={0.55} />
        </mesh>
        <mesh position={[0.36, 0.19, -0.8]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.36, 0.48]} />
          <meshStandardMaterial
            map={textures.firewood.map}
            bumpMap={textures.firewood.bumpMap}
            bumpScale={0.035}
            roughness={0.92}
          />
        </mesh>

        {/* 3. White Architectural Fireplace Volume */}
        <mesh position={[0.29, 1.64, -2.26]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 1.48, 2.38]} />
          <meshStandardMaterial color="#f2f1ed" roughness={0.82} metalness={0.02} />
        </mesh>
        <mesh position={[0.29, 0.21, -2.26]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.42, 2.38]} />
          <meshStandardMaterial color="#f2f1ed" roughness={0.82} metalness={0.02} />
        </mesh>
        <mesh position={[0.12, 0.66, -2.26]} receiveShadow>
          <boxGeometry args={[0.24, 0.48, 2.38]} />
          <meshStandardMaterial color="#18191b" roughness={0.85} />
        </mesh>

        {/* Glass Hearth Box */}
        <mesh position={[0.57, 0.66, -1.79]}>
          <boxGeometry args={[0.015, 0.46, 1.42]} />
          <meshPhysicalMaterial
            color="#d8e0e5"
            transparent
            opacity={0.28}
            roughness={0.06}
            metalness={0.1}
            reflectivity={0.9}
          />
        </mesh>
        <mesh position={[0.575, 0.89, -1.79]}>
          <boxGeometry args={[0.03, 0.035, 1.46]} />
          <meshStandardMaterial color="#24272b" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[0.575, 0.43, -1.79]}>
          <boxGeometry args={[0.03, 0.035, 1.46]} />
          <meshStandardMaterial color="#24272b" roughness={0.45} metalness={0.6} />
        </mesh>

        {/* Fire logs & optional glowing embers inside hearth */}
        <group position={[0.36, 0.51, -1.78]}>
          <mesh rotation={[0.15, 0.2, Math.PI / 2]}>
            <cylinderGeometry args={[0.038, 0.042, 0.48, 10]} />
            <meshStandardMaterial color="#2a211b" roughness={0.95} />
          </mesh>
          <mesh position={[0.02, 0.03, 0.14]} rotation={[-0.2, -0.35, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.036, 0.42, 10]} />
            <meshStandardMaterial color="#241c16" roughness={0.95} />
          </mesh>
          {env.fireplaceLit && (
            <>
              <mesh ref={flameMeshRef} position={[0, 0.09, 0.02]}>
                <coneGeometry args={[0.14, 0.22, 8]} />
                <meshBasicMaterial color="#ff7b24" transparent opacity={0.78} />
              </mesh>
              <mesh position={[0, 0.04, 0]}>
                <boxGeometry args={[0.12, 0.04, 0.55]} />
                <meshStandardMaterial
                  color="#ff5500"
                  emissive="#ff5a14"
                  emissiveIntensity={3.2}
                />
              </mesh>
              <pointLight
                ref={fireLightRef}
                position={[0.45, 0.22, 0]}
                color="#ff8a3d"
                intensity={1.65}
                distance={5.5}
                decay={2}
              />
            </>
          )}
        </group>

        {/* Right Bookshelf Niche next to Fireplace */}
        <group position={[0.35, 0.44, -2.95]}>
          {[0, 0.08, 0.16, 0.23, 0.31, 0.42, 0.5, 0.57].map((dz, idx) => (
            <mesh key={idx} position={[0, 0.13 + (idx % 3) * 0.015, -0.32 + dz]} castShadow>
              <boxGeometry args={[0.18, 0.25 + (idx % 3) * 0.03, 0.045]} />
              <meshStandardMaterial
                color={['#d9d6cf', '#3a424c', '#8e7762', '#e5e2dc', '#52565b'][idx % 5]}
                roughness={0.85}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================== BACK WINDOW WALL (STEPPED PLAN AT Z = -4.6) ==================== */}
      {/* Upper Perforated Gable Wall */}
      <mesh geometry={upperGableGeo} receiveShadow castShadow>
        <meshStandardMaterial {...wallPlasterProps} color="#d2d0c8" />
      </mesh>

      {/* Staggered Circular Porthole Rings & Luminous Discs */}
      <instancedMesh
        ref={ringMeshRef}
        args={[undefined, undefined, portholePositions.length]}
        receiveShadow
      >
        <cylinderGeometry args={[0.072, 0.072, 0.06, 18, 1, true]} />
        <meshStandardMaterial color="#ecebe6" side={THREE.DoubleSide} roughness={0.75} />
      </instancedMesh>
      <instancedMesh
        ref={discMeshRef}
        args={[undefined, undefined, portholePositions.length]}
      >
        <circleGeometry args={[0.068, 18]} />
        <meshStandardMaterial
          color={env.portholeLights ? '#ffffff' : '#aeb3b8'}
          emissive={env.portholeLights ? '#fff8e8' : '#000000'}
          emissiveIntensity={env.portholeLights ? 1.45 : 0}
          roughness={0.3}
        />
      </instancedMesh>

      {/* Lower Left Window Wall (Z = -4.6) */}
      <mesh position={[-3.575, 1.54, BACK_Z - 0.225]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 3.08, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[-2.575, 1.54, BACK_Z - 0.225]} castShadow receiveShadow>
        <boxGeometry args={[0.75, 3.08, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[-0.275, 1.54, BACK_Z - 0.225]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 3.08, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[-1.625, 2.84, BACK_Z - 0.225]} castShadow receiveShadow>
        <boxGeometry args={[4.35, 0.48, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>

      {/* Lower Right Stepped Wall (steps forward to Z = -3.95) */}
      <mesh position={[0.55, 1.65, BACK_Z + 0.32]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 3.3, 0.7]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[0.95, 1.54, BACK_Z + 0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 3.08, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[3.475, 1.54, BACK_Z + 0.42]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 3.08, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[2.05, 2.84, BACK_Z + 0.42]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.48, 0.45]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>
      <mesh position={[2.375, 3.19, BACK_Z + 0.34]} castShadow receiveShadow>
        <boxGeometry args={[3.65, 0.22, 0.68]} />
        <meshStandardMaterial {...wallPlasterProps} />
      </mesh>

      {/* Warm Oak Lintel Beam Trim on top of stepped right wall */}
      <mesh position={[2.18, 3.16, BACK_Z + 0.68]} castShadow receiveShadow>
        <boxGeometry args={[3.35, 0.24, 0.08]} />
        <meshStandardMaterial
          map={textures.timber.map}
          bumpMap={textures.timber.bumpMap}
          bumpScale={0.012}
          color="#8a623c"
          roughness={0.72}
        />
      </mesh>
      <mesh position={[3.22, 3.16, BACK_Z + 0.725]}>
        <boxGeometry args={[0.24, 0.11, 0.02]} />
        <meshStandardMaterial color="#141618" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* Window Frames & Glazing */}
      {[
        { x: -3.15, z: BACK_Z - 0.28, w: 0.4, h: 2.6 },
        { x: -1.65, z: BACK_Z - 0.28, w: 1.1, h: 2.6 },
        { x: 2.05, z: BACK_Z + 0.36, w: 1.4, h: 2.6 },
      ].map((win, idx) => (
        <group key={idx} position={[win.x, win.h / 2, win.z]}>
          <mesh>
            <planeGeometry args={[win.w - 0.06, win.h - 0.06]} />
            <meshPhysicalMaterial
              color="#eaf4fa"
              transparent
              opacity={0.18}
              roughness={0.05}
              metalness={0.05}
              reflectivity={0.9}
            />
          </mesh>
          <mesh position={[-win.w / 2 + 0.025, 0, 0]}>
            <boxGeometry args={[0.05, win.h, 0.08]} />
            <meshStandardMaterial color="#8d9398" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[win.w / 2 - 0.025, 0, 0]}>
            <boxGeometry args={[0.05, win.h, 0.08]} />
            <meshStandardMaterial color="#8d9398" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, win.h / 2 - 0.025, 0]}>
            <boxGeometry args={[win.w, 0.05, 0.08]} />
            <meshStandardMaterial color="#8d9398" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, -win.h / 2 + 0.025, 0]}>
            <boxGeometry args={[win.w, 0.05, 0.08]} />
            <meshStandardMaterial color="#8d9398" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* ==================== EXPOSED TIMBER CEILING & TIE-RODS ==================== */}
      <group name="TimberRoof">
        {/* Left Roof Planking Deck (single-sided from below so top-down view sees inside!) */}
        <group
          position={[roofData.leftMidX, roofData.leftMidY + 0.14, ROOM_MID_Z]}
          rotation={[0, 0, roofData.leftAngle]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[roofData.leftLen + 0.25, ROOM_DEPTH + 0.4]} />
            <meshStandardMaterial
              map={textures.timber.map}
              color="#b98752"
              roughness={0.78}
              side={THREE.FrontSide}
            />
          </mesh>
        </group>
        {/* Right Roof Planking Deck (single-sided from below) */}
        <group
          position={[roofData.rightMidX, roofData.rightMidY + 0.14, ROOM_MID_Z]}
          rotation={[0, 0, roofData.rightAngle]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[roofData.rightLen + 0.25, ROOM_DEPTH + 0.4]} />
            <meshStandardMaterial
              map={textures.timber.map}
              color="#b98752"
              roughness={0.78}
              side={THREE.FrontSide}
            />
          </mesh>
        </group>

        {/* Timber Rafters along full room depth */}
        {roofData.rafterZs.map((z, idx) => (
          <group key={idx} position={[0, 0, z]}>
            <mesh
              position={[roofData.leftMidX, roofData.leftMidY, 0]}
              rotation={[0, 0, roofData.leftAngle]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[roofData.leftLen, 0.26, 0.095]} />
              <meshStandardMaterial
                map={textures.timber.map}
                bumpMap={textures.timber.bumpMap}
                bumpScale={0.015}
                color="#ab7742"
                roughness={0.75}
              />
            </mesh>
            <mesh
              position={[roofData.rightMidX, roofData.rightMidY, 0]}
              rotation={[0, 0, roofData.rightAngle]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[roofData.rightLen, 0.26, 0.095]} />
              <meshStandardMaterial
                map={textures.timber.map}
                bumpMap={textures.timber.bumpMap}
                bumpScale={0.015}
                color="#ab7742"
                roughness={0.75}
              />
            </mesh>
            <mesh position={[LEFT_X + 0.12, LEFT_Y - 0.04, 0]}>
              <boxGeometry args={[0.24, 0.28, 0.035]} />
              <meshStandardMaterial color="#1f2124" roughness={0.55} metalness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Ridge Beam */}
        <mesh position={[PEAK_X, PEAK_Y - 0.02, ROOM_MID_Z]} castShadow>
          <boxGeometry args={[0.16, 0.28, ROOM_DEPTH + 0.2]} />
          <meshStandardMaterial map={textures.timber.map} color="#9e6b3a" roughness={0.75} />
        </mesh>

        {/* Warm Indirect Cove LED Strip along Top of Left Wall */}
        <mesh position={[LEFT_X + 0.08, LEFT_Y - 0.12, ROOM_MID_Z]}>
          <boxGeometry args={[0.08, 0.04, ROOM_DEPTH]} />
          <meshStandardMaterial
            color={env.coveLight ? '#fff2d6' : '#555555'}
            emissive={env.coveLight ? '#ffcf86' : '#000000'}
            emissiveIntensity={env.coveLight ? 2.4 : 0}
          />
        </mesh>
        {env.coveLight && (
          <>
            <pointLight
              position={[LEFT_X + 0.65, LEFT_Y + 0.3, -2.4]}
              color="#ffd699"
              intensity={2.4}
              distance={8.5}
              decay={2}
            />
            <pointLight
              position={[LEFT_X + 0.65, LEFT_Y + 0.3, 1.8]}
              color="#ffd699"
              intensity={2.2}
              distance={8.5}
              decay={2}
            />
          </>
        )}

        {/* Black Steel Tension Tie-Rods (Tiranti) */}
        {roofData.tieRodZs.map((z, idx) => (
          <mesh key={idx} position={[0.2, 5.26, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 8.0, 8]} />
            <meshStandardMaterial color="#1a1c1f" roughness={0.35} metalness={0.85} />
          </mesh>
        ))}
      </group>

      {/* ==================== RIGHT WALL & SOPPALCO OVERLOOK ==================== */}
      <group name="MezzanineOverhang">
        <mesh position={[3.85, 3.65, 1.9]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 1.15, 7.6]} />
          <meshStandardMaterial color="#ededeb" roughness={0.86} />
        </mesh>
        <mesh position={[3.55, 3.12, -2.15]} rotation={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.26, 1.3]} />
          <meshStandardMaterial color="#f0f0ee" roughness={0.86} />
        </mesh>
      </group>

      {/* Smart One-Sided Cutaway Walls: visible from INSIDE, completely see-through when zooming out! */}
      {env.showCutawayWalls && (
        <group name="CutawayWalls">
          {/* Right Wall lower section — FrontSide facing -X (inward into room) */}
          <mesh position={[4.2, 1.65, ROOM_MID_Z]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[ROOM_DEPTH, 3.3]} />
            <meshStandardMaterial {...wallPlasterProps} side={THREE.FrontSide} />
          </mesh>
          {/* Rear Entrance Wall at Z = +6.6 — FrontSide facing -Z (inward into room) */}
          <mesh position={[0.2, 3.0, FRONT_Z]} rotation={[0, Math.PI, 0]} receiveShadow>
            <planeGeometry args={[8.2, 6.0]} />
            <meshStandardMaterial {...wallPlasterProps} side={THREE.FrontSide} />
          </mesh>
        </group>
      )}

      {/* ==================== EXTERIOR DECK, RAILING & HILLSIDE VISTA ==================== */}
      <group name="ExteriorVista">
        <mesh position={[0, -0.06, BACK_Z - 2.5]} receiveShadow>
          <boxGeometry args={[14, 0.12, 4.6]} />
          <meshStandardMaterial map={textures.oak.map} color="#9e8e7a" roughness={0.88} />
        </mesh>

        <group position={[0, 0, BACK_Z - 4.5]}>
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[13.5, 0.035, 0.035]} />
            <meshStandardMaterial color="#3c4044" roughness={0.5} metalness={0.7} />
          </mesh>
          {Array.from({ length: 28 }).map((_, i) => (
            <mesh key={i} position={[-6.5 + i * 0.48, 0.5, 0]}>
              <boxGeometry args={[0.018, 1.0, 0.018]} />
              <meshStandardMaterial color="#4a4e52" roughness={0.55} metalness={0.65} />
            </mesh>
          ))}
        </group>

        <mesh position={[-4, -1.2, -26]} scale={[2.2, 0.45, 1]}>
          <sphereGeometry args={[12, 24, 16]} />
          <meshStandardMaterial color="#9eb0a8" roughness={1} />
        </mesh>
        <mesh position={[8, -1.8, -34]} scale={[2.6, 0.52, 1]}>
          <sphereGeometry args={[15, 24, 16]} />
          <meshStandardMaterial color="#b4c4c9" roughness={1} />
        </mesh>
        <mesh position={[0, -3.0, -16]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 20]} />
          <meshStandardMaterial color="#879678" roughness={0.95} />
        </mesh>
      </group>

      {/* ==================== OPTIONAL ARCHITECTURAL DIMENSION TAGS ==================== */}
      {env.showDimensions && (
        <group>
          <Html position={[-0.5, 0.15, BACK_Z + 0.2]} center distanceFactor={8}>
            <div className="dim-badge">Larghezza: 8.0 m · Profondità: 11.2 m</div>
          </Html>
          <Html position={[1.5, 7.0, BACK_Z + 0.2]} center distanceFactor={10}>
            <div className="dim-badge">Colmo tetto: 7.35 m</div>
          </Html>
          <Html position={[-3.3, 2.65, -1.8]} center distanceFactor={8}>
            <div className="dim-badge">Blocco camino: 4.15 × 2.40 m</div>
          </Html>
        </group>
      )}
    </group>
  );
};
