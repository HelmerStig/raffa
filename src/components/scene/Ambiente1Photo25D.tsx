import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { roofYAt } from './Ambiente1Architecture';

interface Props {
  onFloorClick?: () => void;
}

// Calibrated virtual camera matching ambiente1_clean.jpg framing
export const PHOTO_25D_CAM_POS: [number, number, number] = [0.65, 1.55, 4.55];
export const PHOTO_25D_CAM_TARGET: [number, number, number] = [-0.95, 2.2, -4.3];
export const PHOTO_25D_CAM_FOV = 54;

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPhoto;
  uniform mat4 uProjView;
  varying vec3 vWorldPos;

  void main() {
    vec4 clip = uProjView * vec4(vWorldPos, 1.0);
    if (clip.w <= 0.0) {
      gl_FragColor = vec4(0.07, 0.09, 0.12, 1.0);
      return;
    }
    vec2 uv = (clip.xy / clip.w) * 0.5 + 0.5;

    // Clean studio border outside the original photo frustum (important on widescreen monitors)
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.07, 0.09, 0.12, 1.0);
      return;
    }

    vec4 tex = texture2D(uPhoto, uv);

    // Subtle soft edge vignette near photo border
    float edgeX = smoothstep(0.0, 0.015, uv.x) * smoothstep(1.0, 0.985, uv.x);
    float edgeY = smoothstep(0.0, 0.015, uv.y) * smoothstep(1.0, 0.985, uv.y);
    float mask = edgeX * edgeY;
    vec3 bg = vec3(0.07, 0.09, 0.12);

    gl_FragColor = vec4(mix(bg, tex.rgb, mask), 1.0);
  }
`;

export const Ambiente1Photo25D: React.FC<Props> = ({ onFloorClick }) => {
  const photoTex = useTexture('./ambiente1_clean.jpg');

  const { material, backGableGeo } = useMemo(() => {
    photoTex.minFilter = THREE.LinearFilter;
    photoTex.magFilter = THREE.LinearFilter;
    photoTex.generateMipmaps = false;
    photoTex.needsUpdate = true;

    const img = photoTex.image as HTMLImageElement | undefined;
    const aspect = img && img.height > 0 ? img.width / img.height : 2 / 3;

    // Build calibrated projector camera matching the exact photo frustum
    const projCam = new THREE.PerspectiveCamera(PHOTO_25D_CAM_FOV, aspect, 0.1, 100);
    projCam.position.set(...PHOTO_25D_CAM_POS);
    projCam.lookAt(...PHOTO_25D_CAM_TARGET);
    projCam.updateMatrixWorld();
    projCam.updateProjectionMatrix();

    const projView = new THREE.Matrix4().multiplyMatrices(
      projCam.projectionMatrix,
      projCam.matrixWorldInverse
    );

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPhoto: { value: photoTex },
        uProjView: { value: projView },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      toneMapped: false,
      side: THREE.FrontSide,
    });

    // Back wall gable shape matching the pitched ceiling
    const shape = new THREE.Shape();
    shape.moveTo(-4.2, 0);
    shape.lineTo(4.6, 0);
    shape.lineTo(4.6, roofYAt(4.2) + 0.5);
    shape.lineTo(1.5, roofYAt(1.5) + 0.5);
    shape.lineTo(-4.2, roofYAt(-3.8) + 0.5);
    shape.closePath();
    const gable = new THREE.ShapeGeometry(shape);

    return { material: mat, backGableGeo: gable };
  }, [photoTex]);

  useEffect(() => {
    return () => {
      material.dispose();
      backGableGeo.dispose();
    };
  }, [material, backGableGeo]);

  const leftAngle = Math.atan2(7.35 - 5.35, 1.5 - -3.8);
  const rightAngle = Math.atan2(6.55 - 7.35, 4.2 - 1.5);

  return (
    <group name="Ambiente1_Photo25D">
      {/* 1. Projected 2.5D Floor (Y = 0) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.2, 0, 1.0]}
        material={material}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick?.();
        }}
      >
        <planeGeometry args={[10, 13]} />
      </mesh>

      {/* Transparent Shadow-Catching Floor Overlay so 3D furniture casts real shadows onto the photo! */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.2, 0.004, 1.0]}
        receiveShadow
      >
        <planeGeometry args={[10, 13]} />
        <shadowMaterial transparent opacity={0.42} />
      </mesh>

      {/* 2. Projected 2.5D Left Wall (X = -3.8) */}
      <mesh
        position={[-3.8, 3.2, 1.0]}
        rotation={[0, Math.PI / 2, 0]}
        material={material}
      >
        <planeGeometry args={[13, 6.4]} />
      </mesh>

      {/* 3. Projected 2.5D Back Window & Porthole Wall (Z = -4.6) */}
      <mesh
        geometry={backGableGeo}
        position={[0, 0, -4.6]}
        material={material}
      />

      {/* 4. Projected 2.5D Right Wall (X = +4.2, inward facing) */}
      <mesh
        position={[4.2, 3.5, 1.0]}
        rotation={[0, -Math.PI / 2, 0]}
        material={material}
      >
        <planeGeometry args={[13, 7.2]} />
      </mesh>

      {/* 5. Projected 2.5D Asymmetric Pitched Ceiling */}
      <group position={[-1.15, 6.35, 1.0]} rotation={[0, 0, leftAngle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={material}>
          <planeGeometry args={[6.4, 13]} />
        </mesh>
      </group>
      <group position={[2.85, 6.95, 1.0]} rotation={[0, 0, rightAngle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={material}>
          <planeGeometry args={[3.4, 13]} />
        </mesh>
      </group>
    </group>
  );
};
