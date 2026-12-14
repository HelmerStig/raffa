import React, { useRef, useState } from 'react';
import {
  Move,
  RotateCw,
  Maximize2,
  Trash2,
  Copy,
  Sun,
  Layers,
  Sliders,
  Camera,
  Eye,
  EyeOff,
  Download,
  Upload,
  Image as ImageIcon,
  Box,
  Flame,
  Lightbulb,
  Grid3X3,
  Ruler,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Frame,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPreset,
  EnvironmentSettings,
  LightingPreset,
  ObjectKind,
  SceneObject,
  TransformMode,
  ViewMode,
} from '../../types/scene';

interface Props {
  viewMode: ViewMode;
  onSetViewMode: (m: ViewMode) => void;
  onReset25DCamera: () => void;
  saveStatus: 'saved' | 'saving';
  lastSavedAt: string;
  objects: SceneObject[];
  selectedId: string | null;
  transformMode: TransformMode;
  env: EnvironmentSettings;
  onSetTransformMode: (m: TransformMode) => void;
  onSelect: (id: string | null) => void;
  onAddFurniture: (kind: ObjectKind) => void;
  onImportPhoto: (file: File, mode: 'photo_stand' | 'photo_frame') => void;
  onImportGlb: (file: File) => void;
  onUpdateObject: (id: string, patch: Partial<SceneObject>) => void;
  onDuplicateSelected: () => void;
  onDeleteObject: (id: string) => void;
  onUpdateEnv: (patch: Partial<EnvironmentSettings>) => void;
  onApplyLightingPreset: (preset: LightingPreset) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onTakeScreenshot: () => void;
  onResetScene: () => void;
}

const CATALOG_ITEMS: { kind: ObjectKind; label: string; desc: string; featured?: boolean }[] = [
  { kind: 'divano_raffa', label: 'Divano Cuoio (Tuo)', desc: '260 × 182 cm · bifacciale', featured: true },
  { kind: 'sofa', label: 'Divano Base', desc: '235 × 96 cm' },
  { kind: 'armchair', label: 'Poltrona', desc: '88 × 86 cm' },
  { kind: 'coffee_table', label: 'Tavolino', desc: '125 × 72 cm' },
  { kind: 'sideboard', label: 'Madia', desc: '195 × 46 cm' },
  { kind: 'floor_lamp', label: 'Lampada', desc: 'h 175 cm' },
  { kind: 'rug', label: 'Tappeto', desc: '280 × 200 cm' },
  { kind: 'plant', label: 'Pianta', desc: 'h 165 cm' },
  { kind: 'bookshelf', label: 'Libreria', desc: '140 × 190 cm' },
];

const LIGHTING_PRESETS: { id: LightingPreset; label: string }[] = [
  { id: 'morning', label: 'Mattina' },
  { id: 'noon', label: 'Giorno' },
  { id: 'sunset', label: 'Tramonto' },
  { id: 'evening', label: 'Sera' },
];

export const EditorUI: React.FC<Props> = ({
  viewMode,
  onSetViewMode,
  onReset25DCamera,
  saveStatus,
  lastSavedAt,
  objects,
  selectedId,
  transformMode,
  env,
  onSetTransformMode,
  onSelect,
  onAddFurniture,
  onImportPhoto,
  onImportGlb,
  onUpdateObject,
  onDuplicateSelected,
  onDeleteObject,
  onUpdateEnv,
  onApplyLightingPreset,
  onSelectCameraPreset,
  onExportJson,
  onImportJson,
  onTakeScreenshot,
  onResetScene,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'add' | 'props' | 'env'>('add');
  const photoStandInputRef = useRef<HTMLInputElement>(null);
  const photoFrameInputRef = useRef<HTMLInputElement>(null);
  const glbInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const selectedObj = objects.find((o) => o.id === selectedId) ?? null;

  return (
    <div className="ui-overlay">
      {/* Hidden File Inputs */}
      <input
        ref={photoStandInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportPhoto(f, 'photo_stand');
          e.target.value = '';
        }}
      />
      <input
        ref={photoFrameInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportPhoto(f, 'photo_frame');
          e.target.value = '';
        }}
      />
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportGlb(f);
          e.target.value = '';
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportJson(f);
          e.target.value = '';
        }}
      />

      {/* ==================== TOP FLOATING TOOLBAR ==================== */}
      <header className="top-bar glass-panel">
        <div className="brand">
          <span className="brand-dot" />
          <div>
            <div className="brand-title">Casa Raffa · Ambiente 1</div>
            <div className="brand-sub">
              {viewMode === '3d'
                ? 'Modello 3D Completo · Orbita 360°'
                : 'Modalità 2.5D Foto · Parallasse vincolata'}
            </div>
          </div>
        </div>

        {/* 3D Completo vs 2.5D Foto Mode Switcher */}
        <div className="mode-switch" role="tablist" aria-label="Modalità vista">
          <button
            className={`mode-btn ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => onSetViewMode('3d')}
          >
            3D Completo
          </button>
          <button
            className={`mode-btn ${viewMode === '2.5d' ? 'active' : ''}`}
            onClick={() => onSetViewMode('2.5d')}
          >
            2.5D Foto
          </button>
        </div>

        <div className="toolbar-group">
          <button
            className={`icon-btn ${transformMode === 'translate' ? 'active' : ''}`}
            onClick={() => onSetTransformMode('translate')}
            title="Sposta (W)"
          >
            <Move size={16} />
            <span>Sposta</span>
          </button>
          <button
            className={`icon-btn ${transformMode === 'rotate' ? 'active' : ''}`}
            onClick={() => onSetTransformMode('rotate')}
            title="Ruota (E)"
          >
            <RotateCw size={16} />
            <span>Ruota</span>
          </button>
          <button
            className={`icon-btn ${transformMode === 'scale' ? 'active' : ''}`}
            onClick={() => onSetTransformMode('scale')}
            title="Scala (R)"
          >
            <Maximize2 size={16} />
            <span>Scala</span>
          </button>

          {selectedObj && (
            <>
              <div className="divider" />
              <button className="icon-btn" onClick={onDuplicateSelected} title="Duplica selezionato">
                <Copy size={15} />
              </button>
              <button
                className="icon-btn danger"
                onClick={() => onDeleteObject(selectedObj.id)}
                title="Elimina selezionato (Canc)"
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>

        <div className="toolbar-group">
          <div
            className={`save-badge ${saveStatus}`}
            title={
              saveStatus === 'saved'
                ? `Ultimo salvataggio automatico alle ${lastSavedAt}`
                : 'Salvataggio automatico in corso...'
            }
          >
            <span className="save-dot" />
            <span>{saveStatus === 'saved' ? 'Salvato ✓' : 'Salvataggio…'}</span>
          </div>
          <div className="divider" />
          <button
            className="icon-btn"
            onClick={onTakeScreenshot}
            title="Scarica immagine PNG della vista corrente (senza menu)"
          >
            <Camera size={15} />
            <span>PNG</span>
          </button>
          <button className="icon-btn" onClick={onExportJson} title="Esporta configurazione JSON">
            <Download size={15} />
          </button>
          <button
            className="icon-btn"
            onClick={() => jsonInputRef.current?.click()}
            title="Carica configurazione JSON"
          >
            <Upload size={15} />
          </button>
          <button className="icon-btn" onClick={onResetScene} title="Svuota arredi">
            <RotateCcw size={15} />
          </button>
          <div className="divider" />
          <button
            className="icon-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Nascondi pannello' : 'Mostra pannello'}
          >
            {sidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>
        </div>
      </header>

      {/* ==================== RIGHT COLLAPSIBLE SIDEBAR ==================== */}
      {sidebarOpen && (
        <aside className="sidebar glass-panel">
          <div className="sidebar-tabs">
            <button
              className={`tab-btn ${activeTab === 'add' ? 'active' : ''}`}
              onClick={() => setActiveTab('add')}
            >
              <Layers size={14} />
              <span>Oggetti</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'props' ? 'active' : ''}`}
              onClick={() => setActiveTab('props')}
            >
              <Sliders size={14} />
              <span>Proprietà</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'env' ? 'active' : ''}`}
              onClick={() => setActiveTab('env')}
            >
              <Sun size={14} />
              <span>Luci & Vista</span>
            </button>
          </div>

          <div className="sidebar-content">
            {/* TAB 1: CATALOG + IMPORT + OBJECTS LIST */}
            {activeTab === 'add' && (
              <>
                <div className="section-label">Importa i tuoi asset</div>
                <div className="import-grid">
                  <button
                    className="import-btn"
                    onClick={() => photoStandInputRef.current?.click()}
                  >
                    <ImageIcon size={16} />
                    <div>
                      <div className="import-title">Foto / Sagoma</div>
                      <div className="import-sub">PNG scontornato o JPG</div>
                    </div>
                  </button>
                  <button
                    className="import-btn"
                    onClick={() => photoFrameInputRef.current?.click()}
                  >
                    <Frame size={16} />
                    <div>
                      <div className="import-title">Quadro / Stampa</div>
                      <div className="import-sub">Foto con cornice 3D</div>
                    </div>
                  </button>
                  <button
                    className="import-btn full"
                    onClick={() => glbInputRef.current?.click()}
                  >
                    <Box size={16} />
                    <div>
                      <div className="import-title">Modello 3D (.glb / .gltf)</div>
                      <div className="import-sub">Importa mesh 3D personalizzata</div>
                    </div>
                  </button>
                </div>

                <div className="section-label" style={{ marginTop: 14 }}>
                  Catalogo arredi 3D di prova
                </div>
                <div className="catalog-grid">
                  {CATALOG_ITEMS.map((item) => (
                    <button
                      key={item.kind}
                      className={`catalog-card ${item.featured ? 'featured' : ''}`}
                      onClick={() => {
                        onAddFurniture(item.kind);
                      }}
                    >
                      <span className="catalog-name">{item.label}</span>
                      <span className="catalog-desc">{item.desc}</span>
                    </button>
                  ))}
                </div>

                <div className="section-label" style={{ marginTop: 16 }}>
                  Elementi in scena ({objects.length})
                </div>
                {objects.length === 0 ? (
                  <div className="empty-hint">
                    Stanza pulita (tronco, divano e persona rimossi). Aggiungi un arredo qui sopra
                    o importa una foto/modello 3D.
                  </div>
                ) : (
                  <div className="object-list">
                    {objects.map((obj) => (
                      <div
                        key={obj.id}
                        className={`object-row ${obj.id === selectedId ? 'selected' : ''}`}
                        onClick={() => {
                          onSelect(obj.id);
                        }}
                      >
                        <span
                          className="color-dot"
                          style={{ background: obj.color }}
                        />
                        <span className="object-name">{obj.name}</span>
                        <button
                          className="mini-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateObject(obj.id, { visible: !obj.visible });
                          }}
                          title={obj.visible ? 'Nascondi' : 'Mostra'}
                        >
                          {obj.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                        <button
                          className="mini-btn danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteObject(obj.id);
                          }}
                          title="Elimina"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* TAB 2: SELECTED OBJECT PROPERTIES */}
            {activeTab === 'props' && (
              <>
                {!selectedObj ? (
                  <div className="empty-hint">
                    Clicca su un oggetto nella scena 3D (o nella scheda Oggetti) per modificarne
                    posizione, rotazione, scala e colore.
                  </div>
                ) : (
                  <div className="props-form">
                    <div className="field">
                      <label>Nome</label>
                      <input
                        type="text"
                        value={selectedObj.name}
                        onChange={(e) =>
                          onUpdateObject(selectedObj.id, { name: e.target.value })
                        }
                      />
                    </div>

                    <div className="field row">
                      <label>Colore / Finitura</label>
                      <input
                        type="color"
                        value={selectedObj.color}
                        onChange={(e) =>
                          onUpdateObject(selectedObj.id, { color: e.target.value })
                        }
                      />
                    </div>

                    <div className="section-label">Posizione (metri)</div>
                    <div className="xyz-grid">
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                        <div className="xyz-field" key={axis}>
                          <span>{axis}</span>
                          <input
                            type="number"
                            step="0.05"
                            value={selectedObj.position[idx]}
                            onChange={(e) => {
                              const next: [number, number, number] = [...selectedObj.position];
                              next[idx] = parseFloat(e.target.value) || 0;
                              onUpdateObject(selectedObj.id, { position: next });
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="field">
                      <label>
                        Rotazione Y ({Math.round((selectedObj.rotation[1] * 180) / Math.PI)}°)
                      </label>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={Math.round((selectedObj.rotation[1] * 180) / Math.PI)}
                        onChange={(e) => {
                          const rad = (parseFloat(e.target.value) * Math.PI) / 180;
                          onUpdateObject(selectedObj.id, {
                            rotation: [selectedObj.rotation[0], rad, selectedObj.rotation[2]],
                          });
                        }}
                      />
                    </div>

                    <div className="field">
                      <label>Scala uniforme ({selectedObj.scale[0].toFixed(2)}×)</label>
                      <input
                        type="range"
                        min={0.25}
                        max={2.5}
                        step={0.05}
                        value={selectedObj.scale[0]}
                        onChange={(e) => {
                          const s = parseFloat(e.target.value);
                          onUpdateObject(selectedObj.id, { scale: [s, s, s] });
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 3: LIGHTING & VIEW OPTIONS */}
            {activeTab === 'env' && (
              <div className="props-form">
                <div className="section-label">Atmosfera & Luce Naturale</div>
                <div className="preset-grid">
                  {LIGHTING_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      className={`preset-btn ${env.preset === p.id ? 'active' : ''}`}
                      onClick={() => onApplyLightingPreset(p.id)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="field">
                  <label>Altezza sole ({env.sunElevation}°)</label>
                  <input
                    type="range"
                    min={5}
                    max={75}
                    value={env.sunElevation}
                    onChange={(e) =>
                      onUpdateEnv({ sunElevation: parseFloat(e.target.value) })
                    }
                  />
                </div>

                <div className="field">
                  <label>Direzione sole ({env.sunAzimuth}°)</label>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    value={env.sunAzimuth}
                    onChange={(e) =>
                      onUpdateEnv({ sunAzimuth: parseFloat(e.target.value) })
                    }
                  />
                </div>

                <div className="field">
                  <label>Intensità luce solare ({env.sunIntensity.toFixed(1)})</label>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.1}
                    value={env.sunIntensity}
                    onChange={(e) =>
                      onUpdateEnv({ sunIntensity: parseFloat(e.target.value) })
                    }
                  />
                </div>

                <div className="section-label" style={{ marginTop: 10 }}>
                  Illuminazione Architettonica
                </div>
                <label className="toggle-row">
                  <span>
                    <Lightbulb size={14} /> Oblò parete alta
                  </span>
                  <input
                    type="checkbox"
                    checked={env.portholeLights}
                    onChange={(e) => onUpdateEnv({ portholeLights: e.target.checked })}
                  />
                </label>
                <label className="toggle-row">
                  <span>
                    <Lightbulb size={14} /> Gola LED sottotetto
                  </span>
                  <input
                    type="checkbox"
                    checked={env.coveLight}
                    onChange={(e) => onUpdateEnv({ coveLight: e.target.checked })}
                  />
                </label>
                <label className="toggle-row">
                  <span>
                    <Flame size={14} /> Fuoco camino acceso
                  </span>
                  <input
                    type="checkbox"
                    checked={env.fireplaceLit}
                    onChange={(e) => onUpdateEnv({ fireplaceLit: e.target.checked })}
                  />
                </label>

                <div className="section-label" style={{ marginTop: 10 }}>
                  Aiuti Visivi
                </div>
                <label className="toggle-row">
                  <span>
                    <Box size={14} /> Pareti perimetrali posteriori
                  </span>
                  <input
                    type="checkbox"
                    checked={env.showCutawayWalls}
                    onChange={(e) => onUpdateEnv({ showCutawayWalls: e.target.checked })}
                  />
                </label>
                <label className="toggle-row">
                  <span>
                    <Grid3X3 size={14} /> Griglia pavimento (0.5 m)
                  </span>
                  <input
                    type="checkbox"
                    checked={env.showGrid}
                    onChange={(e) => onUpdateEnv({ showGrid: e.target.checked })}
                  />
                </label>
                <label className="toggle-row">
                  <span>
                    <Ruler size={14} /> Etichette misure
                  </span>
                  <input
                    type="checkbox"
                    checked={env.showDimensions}
                    onChange={(e) => onUpdateEnv({ showDimensions: e.target.checked })}
                  />
                </label>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ==================== BOTTOM CAMERA PRESETS BAR ==================== */}
      <footer className="bottom-bar glass-panel">
        {viewMode === '3d' ? (
          <>
            <div className="camera-presets">
              <Camera size={14} className="cam-icon" />
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  className="cam-btn"
                  onClick={() => onSelectCameraPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="controls-hint">
              Sinistro: ruota · Destro: sposta · Rotella: zoom · W/E/R: gizmo
            </div>
          </>
        ) : (
          <>
            <div className="camera-presets">
              <Camera size={14} className="cam-icon" />
              <button className="cam-btn" onClick={onReset25DCamera}>
                Ripristina Inquadratura Foto
              </button>
              <span className="mode-badge-25d">
                Foto pulita in camera-projection · parallasse vincolata + ombre 3D sul pavimento
              </span>
            </div>
            <div className="controls-hint">
              Trascina: leggera parallasse · Rotella: zoom · W/E/R: gizmo
            </div>
          </>
        )}
      </footer>
    </div>
  );
};
