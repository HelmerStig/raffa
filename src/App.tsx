import React, { useState, useEffect, useCallback } from 'react';
import {
  CAMERA_PRESETS,
  CameraPreset,
  DEFAULT_ENV_SETTINGS,
  EnvironmentSettings,
  LightingPreset,
  ObjectKind,
  SceneObject,
  TransformMode,
  ViewMode,
} from './types/scene';
import { SceneCanvas } from './components/scene/SceneCanvas';
import {
  PHOTO_25D_CAM_FOV,
  PHOTO_25D_CAM_POS,
  PHOTO_25D_CAM_TARGET,
} from './components/scene/Ambiente1Photo25D';
import { EditorUI } from './components/ui/EditorUI';

const STORAGE_KEY = 'casa_raffa_ambiente1_v1';

const DEFAULT_COLORS: Record<ObjectKind, string> = {
  divano_raffa: '#a36f45',
  sofa: '#6e6a64',
  armchair: '#8c7d6b',
  coffee_table: '#9c7c5c',
  sideboard: '#7c5d41',
  floor_lamp: '#efe9dc',
  rug: '#c8bfb2',
  plant: '#4b6b49',
  bookshelf: '#9b7b5b',
  photo_stand: '#ffffff',
  photo_frame: '#23262a',
  glb_model: '#cccccc',
};

const KIND_LABELS: Record<ObjectKind, string> = {
  divano_raffa: 'Divano Cuoio Bifacciale',
  sofa: 'Divano',
  armchair: 'Poltrona',
  coffee_table: 'Tavolino',
  sideboard: 'Madia',
  floor_lamp: 'Lampada',
  rug: 'Tappeto',
  plant: 'Pianta',
  bookshelf: 'Libreria',
  photo_stand: 'Foto Sagoma',
  photo_frame: 'Quadro',
  glb_model: 'Modello 3D',
};

const INITIAL_DIVANO: SceneObject = {
  id: 'divano_raffa_initial',
  name: 'Divano Cuoio Bifacciale',
  kind: 'divano_raffa',
  position: [-0.85, 0.005, -2.05],
  rotation: [0, 0.44, 0],
  scale: [1, 1, 1],
  color: '#a36f45',
  visible: true,
};

export function App() {
  const [objects, setObjects] = useState<SceneObject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.objects) && parsed.objects.length > 0) {
          return parsed.objects;
        }
      }
    } catch {
      // ignore storage parse error
    }
    return [INITIAL_DIVANO];
  });

  const [env, setEnv] = useState<EnvironmentSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.env) return { ...DEFAULT_ENV_SETTINGS, ...parsed.env };
      }
    } catch {
      // ignore
    }
    return DEFAULT_ENV_SETTINGS;
  });

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [activeCameraPreset, setActiveCameraPreset] = useState<CameraPreset | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [screenshotTrigger, setScreenshotTrigger] = useState(0);
  const [lastSavedAt, setLastSavedAt] = useState<string>(() =>
    new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const snapTo25DCamera = useCallback(() => {
    setActiveCameraPreset({
      id: 'photo_25d',
      label: 'Foto 2.5D',
      position: [...PHOTO_25D_CAM_POS],
      target: [...PHOTO_25D_CAM_TARGET],
      fov: PHOTO_25D_CAM_FOV,
    });
  }, []);

  const handleSetViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      if (mode === '2.5d') {
        snapTo25DCamera();
      } else {
        setActiveCameraPreset({ ...CAMERA_PRESETS[0] });
      }
    },
    [snapTo25DCamera]
  );

  // Auto-save to localStorage with visual status feedback
  useEffect(() => {
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      try {
        const serializableObjects = objects.filter(
          (o) => !o.assetUrl || !o.assetUrl.startsWith('blob:')
        );
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ objects: serializableObjects, env })
        );
        setLastSavedAt(
          new Date().toLocaleTimeString('it-IT', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      } catch {
        // quota exceeded for large images — ignore silently
      } finally {
        setSaveStatus('saved');
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [objects, env]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'w' || e.key === 'W') setTransformMode('translate');
      else if (e.key === 'e' || e.key === 'E') setTransformMode('rotate');
      else if (e.key === 'r' || e.key === 'R') setTransformMode('scale');
      else if (e.key === 'Escape') setSelectedId(null);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        setObjects((prev) => prev.filter((o) => o.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const handleAddFurniture = useCallback((kind: ObjectKind) => {
    const id = `obj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    // Place gently inside the clean oak living area
    const jitterX = (Math.random() - 0.5) * 0.9;
    const jitterZ = (Math.random() - 0.5) * 0.9;
    const newObj: SceneObject = {
      id,
      name: `${KIND_LABELS[kind]} ${Math.floor(Math.random() * 90 + 10)}`,
      kind,
      position: [Number((-0.8 + jitterX).toFixed(2)), 0.005, Number((-1.6 + jitterZ).toFixed(2))],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      color: DEFAULT_COLORS[kind],
      visible: true,
    };
    setObjects((prev) => [...prev, newObj]);
    setSelectedId(id);
  }, []);

  const handleImportPhoto = useCallback(
    (file: File, mode: 'photo_stand' | 'photo_frame') => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const aspectRatio = img.width / Math.max(1, img.height);
          const id = `photo_${Date.now()}`;
          const cleanName = file.name.replace(/\.[^/.]+$/, '');
          const newObj: SceneObject = {
            id,
            name: cleanName || KIND_LABELS[mode],
            kind: mode,
            position: mode === 'photo_frame' ? [-1.5, 0.2, -3.72] : [-0.4, 0.005, -1.5],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            color: DEFAULT_COLORS[mode],
            visible: true,
            assetUrl: dataUrl,
            aspectRatio,
          };
          setObjects((prev) => [...prev, newObj]);
          setSelectedId(id);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    []
  );

  const handleImportGlb = useCallback((file: File) => {
    const blobUrl = URL.createObjectURL(file);
    const id = `glb_${Date.now()}`;
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    const newObj: SceneObject = {
      id,
      name: cleanName || 'Modello 3D',
      kind: 'glb_model',
      position: [-0.6, 0.005, -1.4],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      color: '#cccccc',
      visible: true,
      assetUrl: blobUrl,
    };
    setObjects((prev) => [...prev, newObj]);
    setSelectedId(id);
  }, []);

  const handleUpdateTransform = useCallback(
    (
      id: string,
      position: [number, number, number],
      rotation: [number, number, number],
      scale: [number, number, number]
    ) => {
      setObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, position, rotation, scale } : o))
      );
    },
    []
  );

  const handleUpdateObject = useCallback((id: string, patch: Partial<SceneObject>) => {
    setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }, []);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedId) return;
    setObjects((prev) => {
      const target = prev.find((o) => o.id === selectedId);
      if (!target) return prev;
      const copy: SceneObject = {
        ...target,
        id: `obj_${Date.now()}`,
        name: `${target.name} (copia)`,
        position: [
          Number((target.position[0] + 0.45).toFixed(3)),
          target.position[1],
          Number((target.position[2] + 0.35).toFixed(3)),
        ],
      };
      setSelectedId(copy.id);
      return [...prev, copy];
    });
  }, [selectedId]);

  const handleDeleteObject = useCallback(
    (id: string) => {
      setObjects((prev) => prev.filter((o) => o.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [selectedId]
  );

  const handleUpdateEnv = useCallback((patch: Partial<EnvironmentSettings>) => {
    setEnv((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyLightingPreset = useCallback((preset: LightingPreset) => {
    const map: Record<LightingPreset, Partial<EnvironmentSettings>> = {
      morning: {
        preset: 'morning',
        sunElevation: 32,
        sunAzimuth: -38,
        sunIntensity: 2.4,
        portholeLights: true,
        coveLight: true,
      },
      noon: {
        preset: 'noon',
        sunElevation: 62,
        sunAzimuth: -10,
        sunIntensity: 3.1,
        portholeLights: true,
        coveLight: false,
      },
      sunset: {
        preset: 'sunset',
        sunElevation: 12,
        sunAzimuth: 52,
        sunIntensity: 2.0,
        portholeLights: true,
        coveLight: true,
        fireplaceLit: true,
      },
      evening: {
        preset: 'evening',
        sunElevation: 8,
        sunAzimuth: 20,
        sunIntensity: 0.2,
        portholeLights: true,
        coveLight: true,
        fireplaceLit: true,
      },
    };
    setEnv((prev) => ({ ...prev, ...map[preset] }));
  }, []);

  const handleExportJson = useCallback(() => {
    const payload = JSON.stringify({ version: 1, objects, env }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'casa-raffa-ambiente1.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [objects, env]);

  const handleImportJson = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (Array.isArray(parsed.objects)) setObjects(parsed.objects);
        if (parsed.env) setEnv({ ...DEFAULT_ENV_SETTINGS, ...parsed.env });
        setSelectedId(null);
      } catch {
        alert('File JSON non valido.');
      }
    };
    reader.readAsText(file);
  }, []);

  const handleTakeScreenshot = useCallback(() => {
    setSelectedId(null);
    setScreenshotTrigger((n) => n + 1);
  }, []);

  const handleResetScene = useCallback(() => {
    setObjects([]);
    setSelectedId(null);
  }, []);

  return (
    <div className="app-shell">
      <div className="viewport-3d">
        <SceneCanvas
          viewMode={viewMode}
          objects={objects}
          selectedId={selectedId}
          transformMode={transformMode}
          env={env}
          activeCameraPreset={activeCameraPreset}
          screenshotTrigger={screenshotTrigger}
          onCameraPresetSettled={() => setActiveCameraPreset(null)}
          onSelect={setSelectedId}
          onUpdateTransform={handleUpdateTransform}
        />
      </div>

      <EditorUI
        viewMode={viewMode}
        onSetViewMode={handleSetViewMode}
        onReset25DCamera={snapTo25DCamera}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        objects={objects}
        selectedId={selectedId}
        transformMode={transformMode}
        env={env}
        onSetTransformMode={setTransformMode}
        onSelect={setSelectedId}
        onAddFurniture={handleAddFurniture}
        onImportPhoto={handleImportPhoto}
        onImportGlb={handleImportGlb}
        onUpdateObject={handleUpdateObject}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteObject={handleDeleteObject}
        onUpdateEnv={handleUpdateEnv}
        onApplyLightingPreset={handleApplyLightingPreset}
        onSelectCameraPreset={(p) => setActiveCameraPreset({ ...p })}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onTakeScreenshot={handleTakeScreenshot}
        onResetScene={handleResetScene}
      />
    </div>
  );
}

export default App;
