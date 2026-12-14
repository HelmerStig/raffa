export type TransformMode = 'translate' | 'rotate' | 'scale';

export type ViewMode = '3d' | '2.5d';

export type ObjectKind =
  | 'divano_raffa'
  | 'sofa'
  | 'armchair'
  | 'coffee_table'
  | 'sideboard'
  | 'floor_lamp'
  | 'rug'
  | 'plant'
  | 'bookshelf'
  | 'photo_stand'
  | 'photo_frame'
  | 'glb_model';

export interface SceneObject {
  id: string;
  name: string;
  kind: ObjectKind;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
  visible: boolean;
  /** Data URL or object URL for uploaded photo assets or GLB models */
  assetUrl?: string;
  /** Aspect ratio (width / height) for photo assets */
  aspectRatio?: number;
}

export type LightingPreset = 'morning' | 'noon' | 'sunset' | 'evening';

export interface EnvironmentSettings {
  preset: LightingPreset;
  sunElevation: number; // degrees 5..75
  sunAzimuth: number; // degrees -180..180
  sunIntensity: number; // 0..4
  portholeLights: boolean;
  coveLight: boolean;
  fireplaceLit: boolean;
  showCutawayWalls: boolean;
  showGrid: boolean;
  showDimensions: boolean;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'photo',
    label: 'Vista Foto Originale',
    position: [0.65, 1.55, 4.55],
    target: [-0.95, 2.2, -4.3],
    fov: 50,
  },
  {
    id: 'wide',
    label: 'Panoramica Soggiorno',
    position: [3.6, 2.35, 5.2],
    target: [-1.1, 1.35, -2.0],
    fov: 52,
  },
  {
    id: 'fireplace',
    label: 'Dettaglio Camino',
    position: [0.8, 1.4, -0.3],
    target: [-3.5, 1.2, -1.7],
    fov: 46,
  },
  {
    id: 'loft',
    label: 'Vista dal Soppalco',
    position: [3.2, 4.5, 3.2],
    target: [-1.5, 1.1, -2.2],
    fov: 54,
  },
  {
    id: 'top',
    label: 'Planimetria dall’Alto',
    position: [0.2, 11.5, 1.6],
    target: [-0.2, 0.0, -0.4],
    fov: 45,
  },
];

export const DEFAULT_ENV_SETTINGS: EnvironmentSettings = {
  preset: 'morning',
  sunElevation: 32,
  sunAzimuth: -38,
  sunIntensity: 2.4,
  portholeLights: true,
  coveLight: true,
  fireplaceLit: true,
  showCutawayWalls: true,
  showGrid: false,
  showDimensions: false,
};
