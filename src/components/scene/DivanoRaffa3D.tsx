import React, { useMemo, useEffect } from 'react';
import { RoundedBox } from '@react-three/drei';
import {
  createQuiltedLeatherTextures,
  createSmoothLeatherTextures,
} from '../../utils/textures';

interface Props {
  /** Optional tint color; '#a36f45' keeps the natural cognac leather look */
  tintColor?: string;
}

/**
 * Plush cream/ecru throw cushion with contrast cognac leather piping around perimeter
 */
const PipedCushion: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number, number]; // [width, height, thickness]
}> = ({ position, rotation = [0, 0, 0], size }) => {
  const [w, h, d] = size;
  const pipeRadius = 0.0085;
  const pipeColor = '#7d502e';

  return (
    <group position={position} rotation={rotation}>
      {/* Main soft cream cushion body */}
      <RoundedBox args={[w, h, d]} radius={0.055} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#dcd5c7" roughness={0.86} metalness={0.02} />
      </RoundedBox>

      {/* Contrast cognac piping trim along front & back perimeter edges */}
      {[-d * 0.44, d * 0.44].map((pz, sideIdx) => (
        <group key={sideIdx} position={[0, 0, pz]}>
          {/* Top & Bottom piping */}
          <mesh position={[0, h / 2 - 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[pipeRadius, pipeRadius, w - 0.04, 8]} />
            <meshStandardMaterial color={pipeColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, -h / 2 + 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[pipeRadius, pipeRadius, w - 0.04, 8]} />
            <meshStandardMaterial color={pipeColor} roughness={0.62} />
          </mesh>
          {/* Left & Right piping */}
          <mesh position={[-w / 2 + 0.012, 0, 0]}>
            <cylinderGeometry args={[pipeRadius, pipeRadius, h - 0.04, 8]} />
            <meshStandardMaterial color={pipeColor} roughness={0.62} />
          </mesh>
          <mesh position={[w / 2 - 0.012, 0, 0]}>
            <cylinderGeometry args={[pipeRadius, pipeRadius, h - 0.04, 8]} />
            <meshStandardMaterial color={pipeColor} roughness={0.62} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Custom 3D recreation of the user's double-sided quilted cognac leather island sofa
 * (from Assets/DIVANO/1.jpeg & 3.jpeg)
 */
export const DivanoRaffa3D: React.FC<Props> = ({ tintColor }) => {
  const { quilted, smooth } = useMemo(() => {
    return {
      quilted: createQuiltedLeatherTextures(5.2, 3.6),
      smooth: createSmoothLeatherTextures(),
    };
  }, []);

  useEffect(() => {
    return () => {
      quilted.map?.dispose();
      quilted.bumpMap?.dispose();
      quilted.roughnessMap?.dispose();
      smooth.map?.dispose();
      smooth.bumpMap?.dispose();
    };
  }, [quilted, smooth]);

  // If user keeps default cognac color, use pure white multiplier so texture stays true-to-photo
  const leatherTint =
    !tintColor || tintColor.toLowerCase() === '#a36f45' ? '#ffffff' : tintColor;

  const smoothLeatherMatProps = {
    color: leatherTint,
    map: smooth.map,
    bumpMap: smooth.bumpMap,
    bumpScale: 0.008,
    roughness: 0.56,
    metalness: 0.05,
  };

  return (
    <group name="DivanoRaffa_CuoioBifacciale">
      {/* ==================== 1. RECESSED BRUSHED-STEEL BLADE FEET ==================== */}
      {/* Two recessed sled blades giving the floating architectural silhouette */}
      {[-0.86, 0.86].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          {/* Floor contact blade */}
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.024, 1.32]} />
            <meshStandardMaterial color="#b4bac0" roughness={0.28} metalness={0.85} />
          </mesh>
          {/* Vertical support struts recessed under platform */}
          <mesh position={[0, 0.06, -0.45]} castShadow>
            <boxGeometry args={[0.07, 0.09, 0.08]} />
            <meshStandardMaterial color="#383c42" roughness={0.4} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.06, 0.45]} castShadow>
            <boxGeometry args={[0.07, 0.09, 0.08]} />
            <meshStandardMaterial color="#383c42" roughness={0.4} metalness={0.75} />
          </mesh>
        </group>
      ))}
      {/* Subtle dark under-chassis shadow bar */}
      <mesh position={[0, 0.085, 0]}>
        <boxGeometry args={[2.2, 0.04, 1.44]} />
        <meshStandardMaterial color="#1f2226" roughness={0.7} metalness={0.4} />
      </mesh>

      {/* ==================== 2. CREAM / IVORY FLOATING PERIMETER PLINTH ==================== */}
      <RoundedBox
        args={[2.58, 0.068, 1.8]}
        radius={0.012}
        smoothness={2}
        position={[0, 0.138, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#e5dfd2" roughness={0.42} metalness={0.04} />
      </RoundedBox>

      {/* ==================== 3. QUILTED COGNAC LEATHER SEAT PLATFORM ==================== */}
      <RoundedBox
        args={[2.6, 0.225, 1.82]}
        radius={0.042}
        smoothness={4}
        position={[0, 0.282, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={leatherTint}
          map={quilted.map}
          bumpMap={quilted.bumpMap}
          bumpScale={0.026}
          roughnessMap={quilted.roughnessMap}
          roughness={0.54}
          metalness={0.06}
        />
      </RoundedBox>

      {/* ==================== 4. DOUBLE-SIDED SMOOTH LEATHER BACKRESTS & ARMRESTS ==================== */}
      {/* Central Backrest Spine Module 1 (Left segment, visible in 1.jpeg & 3.jpeg) */}
      <RoundedBox
        args={[1.06, 0.34, 0.28]}
        radius={0.036}
        smoothness={4}
        position={[-0.77, 0.555, 0.0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...smoothLeatherMatProps} />
      </RoundedBox>

      {/* Central Backrest Spine Module 2 (Center segment with visible tailored vertical seam) */}
      <RoundedBox
        args={[0.76, 0.34, 0.28]}
        radius={0.036}
        smoothness={4}
        position={[0.16, 0.555, 0.0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...smoothLeatherMatProps} />
      </RoundedBox>

      {/* Side A Right End Armrest Block (visible at far right in 1.jpeg) */}
      <RoundedBox
        args={[0.28, 0.34, 0.96]}
        radius={0.036}
        smoothness={4}
        position={[1.16, 0.555, -0.43]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...smoothLeatherMatProps} />
      </RoundedBox>

      {/* Side B Left Corner End Armrest Block (visible in foreground of 3.jpeg) */}
      <RoundedBox
        args={[0.28, 0.34, 0.96]}
        radius={0.036}
        smoothness={4}
        position={[-1.16, 0.555, 0.43]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...smoothLeatherMatProps} />
      </RoundedBox>

      {/* ==================== 5. CREAM THROW CUSHIONS WITH COGNAC PIPING ==================== */}
      {/* Side A Cushions (facing -Z, matching 1.jpeg) */}
      <PipedCushion
        position={[-0.42, 0.61, -0.25]}
        rotation={[0.24, 0.08, 0.02]}
        size={[0.66, 0.49, 0.16]}
      />
      <PipedCushion
        position={[0.24, 0.61, -0.24]}
        rotation={[0.22, -0.06, -0.02]}
        size={[0.64, 0.48, 0.16]}
      />

      {/* Side B Cushions (facing +Z, matching 3.jpeg) */}
      <PipedCushion
        position={[-0.64, 0.62, 0.26]}
        rotation={[-0.2, 0.05, 0.01]}
        size={[0.78, 0.49, 0.16]}
      />
      <PipedCushion
        position={[0.18, 0.62, 0.27]}
        rotation={[-0.22, -0.04, -0.01]}
        size={[0.8, 0.49, 0.16]}
      />
    </group>
  );
};
