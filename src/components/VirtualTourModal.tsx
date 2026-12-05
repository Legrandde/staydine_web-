import {
  Compass,
  Link2,
  Pause,
  Play,
  Plus,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { readStorage, writeStorage } from '../lib/utils';
import { Alert, Button, Input } from './ui';

export interface VirtualTourScene {
  key: string;
  label: string;
  image: string;
  embedUrl?: string;
}

interface StoredTour {
  mode: 'embed' | 'panorama';
  url: string;
  label?: string;
}

const TOURS_STORAGE_KEY = 'staydine_web_virtual_tours';

function readStoredTours(): Record<string, StoredTour> {
  return readStorage<Record<string, StoredTour>>(TOURS_STORAGE_KEY, {});
}

export function VirtualTourModal({
  title,
  scenes,
  initialKey,
  onClose,
}: {
  title: string;
  scenes: VirtualTourScene[];
  initialKey: string;
  onClose: () => void;
}) {
  const [activeKey, setActiveKey] = useState(initialKey);
  const [storedTours, setStoredTours] = useState<Record<string, StoredTour>>(readStoredTours);

  // Interactive 360 panorama pan/zoom state
  const [panX, setPanX] = useState(50);
  const [zoom, setZoom] = useState(1.2);
  const [autoPan, setAutoPan] = useState(true);
  const dragRef = useRef<{ active: boolean; startX: number; startPan: number }>({
    active: false,
    startX: 0,
    startPan: 50,
  });

  // Add virtual tour form state
  const [adding, setAdding] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  const currentScene = scenes.find((s) => s.key === activeKey) ?? scenes[0];
  const customTour = currentScene ? storedTours[currentScene.key] : undefined;
  const embedUrl =
    customTour?.mode === 'embed' ? customTour.url : currentScene?.embedUrl;
  const panoramaImage =
    customTour?.mode === 'panorama' ? customTour.url : currentScene?.image ?? '/images/hero-hotel.jpg';

  useEffect(() => {
    if (!autoPan || embedUrl) return;
    const id = window.setInterval(() => {
      if (dragRef.current.active) return;
      setPanX((prev) => (prev >= 96 ? 4 : prev + 0.18));
    }, 30);
    return () => window.clearInterval(id);
  }, [autoPan, embedUrl]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setAutoPan(false);
    dragRef.current = { active: true, startX: e.clientX, startPan: panX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const delta = (e.clientX - dragRef.current.startX) * 0.14;
    const next = Math.min(100, Math.max(0, dragRef.current.startPan - delta));
    setPanX(next);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const saveEmbedUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAddSuccess('');
    const clean = urlInput.trim();
    if (!clean.startsWith('https://')) {
      setAddError('Veuillez saisir un lien sécurisé commençant par https:// (Matterport, Kuula, etc.).');
      return;
    }
    const next = {
      ...storedTours,
      [currentScene.key]: { mode: 'embed' as const, url: clean },
    };
    writeStorage(TOURS_STORAGE_KEY, next);
    setStoredTours(next);
    setUrlInput('');
    setAdding(false);
    setAddSuccess('Visite virtuelle 360° ajoutée.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddError('');
    setAddSuccess('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAddError('Veuillez sélectionner une image panoramique (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const next = {
        ...storedTours,
        [currentScene.key]: { mode: 'panorama' as const, url: dataUrl },
      };
      writeStorage(TOURS_STORAGE_KEY, next);
      setStoredTours(next);
      setAdding(false);
      setAddSuccess('Panorama 360° importé avec succès.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-backdrop/70 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="no-scrollbar max-h-[92vh] w-full max-w-[920px] overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-modal sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-espresso text-white">
              <Compass size={18} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-ink">
                Visite virtuelle 360°, {currentScene?.label}
              </h2>
              <p className="text-xs text-ink-secondary">{title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="linen"
              size="xs"
              onClick={() => {
                setAdding((v) => !v);
                setAddError('');
              }}
            >
              <Plus size={14} /> {adding ? 'Fermer l’ajout' : 'Ajouter une visite 360°'}
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="grid size-9 place-items-center rounded-full bg-linen text-ink hover:bg-linen-hover"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {addSuccess ? (
          <Alert className="mb-3">{addSuccess}</Alert>
        ) : null}

        {/* Add Virtual Tour Panel */}
        {adding ? (
          <div className="mb-4 rounded-xl border border-line bg-canvas p-4">
            <div className="mb-2 text-sm font-bold text-ink">
              Ajouter ou remplacer la visite virtuelle de « {currentScene?.label} »
            </div>
            {addError ? (
              <Alert tone="danger" className="mb-3">
                {addError}
              </Alert>
            ) : null}

            <form onSubmit={saveEmbedUrl} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Link2
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                />
                <Input
                  className="pl-9"
                  placeholder="Lien 360° (Matterport, Kuula, Google Street View...)"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                />
              </div>
              <Button type="submit" variant="secondary">
                Enregistrer le lien
              </Button>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
              <span>Ou importez une photo panoramique 360° depuis votre appareil :</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-espresso px-3 py-1.5 font-semibold text-white hover:bg-espresso-hover">
                <Upload size={13} /> Importer un panorama
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        ) : null}

        {/* Interactive Viewer Stage */}
        <div className="relative overflow-hidden rounded-xl border border-line bg-espresso">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={`Visite virtuelle ${currentScene?.label}`}
              className="h-[420px] w-full border-0"
              allow="xr-spatial-tracking; gyroscope; accelerometer; fullscreen"
              allowFullScreen
              // Third-party viewer: runs its own scripts but cannot navigate Staydine or open forms (S18).
              sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative h-[380px] w-full cursor-grab overflow-hidden select-none active:cursor-grabbing sm:h-[430px]"
            >
              <img
                src={panoramaImage}
                alt={currentScene?.label}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-150"
                style={{
                  objectPosition: `${panX}% 50%`,
                  transform: `scale(${zoom})`,
                }}
              />

              {/* Subtle 360 instruction & controls */}
              <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-espresso/80 px-3 py-1.5 text-xs font-semibold text-white">
                Glissez pour explorer à 360°
              </div>

              <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoPan((v) => !v);
                  }}
                  aria-label={autoPan ? 'Mettre en pause' : 'Rotation automatique'}
                  className="grid size-9 place-items-center rounded-lg bg-espresso/85 text-white hover:bg-espresso"
                >
                  {autoPan ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))));
                  }}
                  aria-label="Dézoomer"
                  className="grid size-9 place-items-center rounded-lg bg-espresso/85 text-white hover:bg-espresso"
                >
                  <ZoomOut size={15} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))));
                  }}
                  aria-label="Zoomer"
                  className="grid size-9 place-items-center rounded-lg bg-espresso/85 text-white hover:bg-espresso"
                >
                  <ZoomIn size={15} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scene Switcher Strip */}
        {scenes.length > 1 ? (
          <div className="mt-4">
            <div className="mb-2 text-xs font-bold text-ink-secondary">
              Changer de vue ({scenes.length})
            </div>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {scenes.map((scene) => {
                const isActive = scene.key === currentScene?.key;
                return (
                  <button
                    key={scene.key}
                    type="button"
                    onClick={() => {
                      setActiveKey(scene.key);
                      setPanX(50);
                      setAddSuccess('');
                    }}
                    className={`flex shrink-0 items-center gap-2.5 rounded-lg border p-1.5 pr-3 text-left transition-colors ${
                      isActive
                        ? 'border-espresso bg-linen'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <img
                      src={scene.image}
                      alt={scene.label}
                      className="h-11 w-14 rounded-md object-cover"
                    />
                    <span className="max-w-[140px] truncate text-xs font-bold text-ink">
                      {scene.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
