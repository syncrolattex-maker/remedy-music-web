import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGesture } from '@use-gesture/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Disc, Layers, LayoutGrid, Pause, Play, X } from 'lucide-react';
import { VinylAlbum } from './types';
import { VinylScene } from './VinylScene';
import { DetailPanel } from './DetailPanel';
import { audioPreview, AudioPreviewState } from './audioPreview';

interface VinylCatalog3DProps {
  albums: VinylAlbum[];
  onPurchase?: (album: VinylAlbum) => void;
  filters?: string[];
  activeFilter?: string;
  onSelectFilter?: (filter: string) => void;
  onExit3D?: () => void;
  onBackHome?: () => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const VinylCatalog3D: React.FC<VinylCatalog3DProps> = ({
  albums,
  onPurchase,
  filters,
  activeFilter,
  onSelectFilter,
  onExit3D,
  onBackHome,
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [focusTarget, setFocusTarget] = useState<number>(() =>
    albums.length > 1 ? Math.floor(albums.length / 2) : 0
  );
  const [spreadTarget, setSpreadTarget] = useState<number>(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<AudioPreviewState>(() => audioPreview.getState());

  const containerRef = useRef<HTMLDivElement>(null);
  const wasDraggedRef = useRef<boolean>(false);
  const wheelSnapTimerRef = useRef<number | null>(null);

  const maxIndex = Math.max(0, albums.length - 1);

  // Keep focusTarget within bounds if category/filter changes
  useEffect(() => {
    setSelectedId(null);
    setFocusTarget((prev) => clamp(prev, 0, Math.max(0, albums.length - 1)));
  }, [albums]);

  // Responsive listener
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Subscribe to audioPreview and clean up on unmount
  useEffect(() => {
    const unsub = audioPreview.subscribe(setAudioState);
    return () => {
      unsub();
      audioPreview.stop();
    };
  }, []);

  // Keyboard navigation (ArrowLeft / ArrowRight / Enter / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (selectedId) audioPreview.stop();
        setSelectedId(null);
        setFocusTarget((prev) => clamp(Math.round(prev) - 1, 0, maxIndex));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (selectedId) audioPreview.stop();
        setSelectedId(null);
        setFocusTarget((prev) => clamp(Math.round(prev) + 1, 0, maxIndex));
      } else if (e.key === 'Escape') {
        if (selectedId) {
          setSelectedId(null);
          audioPreview.stop();
        }
      } else if (e.key === 'Enter' && !selectedId && albums.length > 0) {
        const idx = clamp(Math.round(focusTarget), 0, maxIndex);
        const album = albums[idx];
        if (album) setSelectedId(album.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [albums, focusTarget, maxIndex, selectedId]);

  const scheduleWheelSnap = () => {
    if (wheelSnapTimerRef.current !== null) {
      window.clearTimeout(wheelSnapTimerRef.current);
    }
    wheelSnapTimerRef.current = window.setTimeout(() => {
      setFocusTarget((prev) => clamp(Math.round(prev), 0, maxIndex));
    }, 140);
  };

  useGesture(
    {
      onDrag: ({ down, delta: [dx], movement: [mx], first, last }) => {
        if (first) {
          wasDraggedRef.current = false;
        }
        if (Math.abs(mx) > 5) {
          wasDraggedRef.current = true;
        }
        if (selectedId) return;

        const sensitivity = isMobile ? 0.0085 : 0.0055;
        if (down && dx !== 0) {
          setFocusTarget((prev) => clamp(prev - dx * sensitivity, -0.35, maxIndex + 0.35));
        }
        if (last) {
          setFocusTarget((prev) => clamp(Math.round(prev), 0, maxIndex));
          window.setTimeout(() => {
            wasDraggedRef.current = false;
          }, 60);
        }
      },
      onWheel: ({ event, delta: [dx, dy], ctrlKey, metaKey }) => {
        if (selectedId) return;
        if (ctrlKey || metaKey) {
          event.preventDefault();
          setSpreadTarget((prev) => clamp(prev - dy * 0.003, 0, 1));
          return;
        }
        const primaryDelta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        if (Math.abs(primaryDelta) > 0) {
          setFocusTarget((prev) =>
            clamp(prev + primaryDelta * 0.004, -0.35, maxIndex + 0.35)
          );
          scheduleWheelSnap();
        }
      },
      onPinch: ({ offset: [scale] }) => {
        if (selectedId) return;
        setSpreadTarget(clamp((scale - 0.5) * 1.2, 0, 1));
      },
    },
    {
      target: containerRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true },
    }
  );

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedId) || null,
    [albums, selectedId]
  );

  const playingAlbum = useMemo(
    () => albums.find((a) => a.id === audioState.albumId) || null,
    [albums, audioState.albumId]
  );

  const focusedIndex = clamp(Math.round(focusTarget), 0, maxIndex);
  const focusedAlbum = albums[focusedIndex] || null;

  const handleSelectAlbum = (album: VinylAlbum) => {
    const idx = albums.findIndex((a) => a.id === album.id);
    if (idx !== -1) setFocusTarget(idx);
    setSelectedId(album.id);
  };

  const handlePlayToggle = (album: VinylAlbum, trackIndex = 0) => {
    const idx = albums.findIndex((a) => a.id === album.id);
    if (idx !== -1) setFocusTarget(idx);
    setSelectedId(album.id);
    audioPreview.play(album, trackIndex);
  };

  const handleCloseDetail = () => {
    setSelectedId(null);
    audioPreview.stop();
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (albums.length === 0) {
    return null;
  }

  // Lock outer html + body scroll while fullscreen 3D catalog is mounted
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  return (
    <section
      aria-label="Navegación 3D de vinilos"
      className={`fixed inset-0 z-40 h-[100dvh] w-full bg-[#0a0a0a] flex flex-col overflow-hidden select-none p-2 sm:p-4 gap-1.5 sm:gap-2 ${
        playingAlbum && !(isMobile && selectedAlbum) ? 'pb-24 md:pb-20' : ''
      }`}
    >
      {/* Top 3D Controls Bar */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 sm:gap-2 border-2 border-zinc-800 bg-zinc-950/90 px-2 py-1.5 sm:px-3 sm:py-2">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {onExit3D ? (
            <button
              type="button"
              onClick={() => {
                audioPreview.stop();
                setSelectedId(null);
                onExit3D();
              }}
              className="px-2 sm:px-2.5 py-1.5 bg-[#151515] hover:bg-[#FFDE00] hover:text-black text-white border-2 border-zinc-700 hover:border-black font-mono text-[10px] sm:text-xs font-bold uppercase flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Cuadrícula
            </button>
          ) : (
            onBackHome && (
              <button
                type="button"
                onClick={() => {
                  audioPreview.stop();
                  setSelectedId(null);
                  onBackHome();
                }}
                className="px-2 sm:px-2.5 py-1.5 bg-[#151515] hover:bg-[#FFDE00] hover:text-black text-white border-2 border-zinc-700 hover:border-black font-mono text-[10px] sm:text-xs font-bold uppercase flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                Inicio
              </button>
            )
          )}

          {filters && filters.length > 0 && onSelectFilter && (
            <div className="flex items-center gap-1 shrink-0">
              {filters.map((f) => {
                const isActive = f === activeFilter;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      if (f === activeFilter) return;
                      audioPreview.stop();
                      setSelectedId(null);
                      onSelectFilter(f);
                    }}
                    className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 border-2 font-mono text-[10px] sm:text-[11px] font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#FFDE00] text-black border-black'
                        : 'bg-[#151515] text-zinc-300 border-zinc-800 hover:border-zinc-500 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          )}

          <span className="hidden md:inline font-mono text-xs font-bold text-[#00F0FF] uppercase shrink-0">
            {focusedIndex + 1} / {albums.length}
          </span>
          {focusedAlbum && (
            <div className="hidden md:block min-w-0 font-mono text-xs truncate max-w-[180px] lg:max-w-xs">
              <strong className="text-white uppercase">{focusedAlbum.title}</strong>
              <span className="text-zinc-400"> — {focusedAlbum.artist}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 md:hidden">
            <span className="font-mono text-[11px] font-bold text-[#00F0FF] uppercase shrink-0">
              {focusedIndex + 1}/{albums.length}
            </span>
            {focusedAlbum && (
              <span className="font-mono text-[11px] font-bold text-white uppercase truncate">
                {focusedAlbum.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (selectedId) audioPreview.stop();
                setSelectedId(null);
                setSpreadTarget((prev) => (prev < 0.5 ? 1 : 0));
              }}
              aria-label={spreadTarget < 0.5 ? 'Vista Portadas' : 'Vista Estantería'}
              className="p-1.5 sm:px-3.5 sm:py-2 bg-[#151515] hover:bg-[#222] text-white border-2 border-zinc-700 hover:border-[#FFDE00] font-mono text-[10px] sm:text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
            >
              {spreadTarget < 0.5 ? (
                <>
                  <LayoutGrid className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#FFDE00]" />
                  <span className="hidden sm:inline">Vista Portadas</span>
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#00F0FF]" />
                  <span className="hidden sm:inline">Vista Estantería</span>
                </>
              )}
            </button>

            <div className="flex items-center border-2 border-zinc-700 bg-black">
              <button
                type="button"
                onClick={() => {
                  if (selectedId) audioPreview.stop();
                  setSelectedId(null);
                  setFocusTarget((prev) => clamp(Math.round(prev) - 1, 0, maxIndex));
                }}
                disabled={focusedIndex <= 0}
                aria-label="Disco anterior"
                className="p-1.5 sm:p-2 text-white hover:bg-[#FFDE00] hover:text-black disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedId) audioPreview.stop();
                  setSelectedId(null);
                  setFocusTarget((prev) => clamp(Math.round(prev) + 1, 0, maxIndex));
                }}
                disabled={focusedIndex >= maxIndex}
                aria-label="Siguiente disco"
                className="p-1.5 sm:p-2 border-l-2 border-zinc-700 text-white hover:bg-[#FFDE00] hover:text-black disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {focusedAlbum && (
              <button
                type="button"
                onClick={() => handlePlayToggle(focusedAlbum, 0)}
                className={`${
                  selectedAlbum ? 'hidden md:flex' : 'flex'
                } px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-[#FF0055] hover:bg-white hover:text-black text-white border-2 border-black font-mono text-[10px] sm:text-xs font-black uppercase items-center gap-1 sm:gap-1.5 shadow-[2px_2px_0_0_#000] sm:shadow-[3px_3px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer`}
              >
                {audioState.isPlaying && audioState.albumId === focusedAlbum.id ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span className="hidden sm:inline">Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span className="hidden sm:inline">Reproducir</span>
                  </>
                )}
              </button>
            )}

            {focusedAlbum && !selectedAlbum && (
              <button
                type="button"
                onClick={() => handleSelectAlbum(focusedAlbum)}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-[#FFDE00] text-black border-2 border-black font-mono text-[10px] sm:text-xs font-black uppercase flex items-center gap-1 sm:gap-1.5 shadow-[2px_2px_0_0_#00F0FF] sm:shadow-[3px_3px_0_0_#00F0FF] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
              >
                <Disc className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Abrir disco</span>
                <span className="sm:hidden">Abrir</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transparent 3D Stage */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0 relative w-full touch-none cursor-grab active:cursor-grabbing"
      >
        <VinylScene
          albums={albums}
          focusTarget={focusTarget}
          spreadTarget={spreadTarget}
          selectedId={selectedId}
          playingAlbumId={audioState.albumId}
          isPlaying={audioState.isPlaying}
          isMobile={isMobile}
          wasDraggedRef={wasDraggedRef}
          onSelect={handleSelectAlbum}
          onPlayToggle={(album) => handlePlayToggle(album, 0)}
          onBackgroundClick={handleCloseDetail}
        />
      </div>

      {/* Subtle interaction hint */}
      {!playingAlbum && (
        <p className="shrink-0 font-mono text-[10px] sm:text-[11px] text-zinc-500 text-center py-0.5 truncate">
          <span className="sm:hidden">Toca un disco · Arrastra para navegar</span>
          <span className="hidden sm:inline">
            Haz clic en un disco para verlo de frente · Pulsa Play para sacar y reproducir el vinilo · Arrastra o usa las flechas para navegar
          </span>
        </p>
      )}

      {/* Detail Panel */}
      {selectedAlbum && (
        <DetailPanel
          album={selectedAlbum}
          audioState={audioState}
          hasBottomPlayer={Boolean(playingAlbum)}
          onClose={handleCloseDetail}
          onPlayTrack={(album, trackIndex) => handlePlayToggle(album, trackIndex)}
          onSeek={(ratio) => audioPreview.seek(ratio)}
          onPurchase={onPurchase}
        />
      )}

      {/* Global Remedy-Styled Bottom Player (opens on Play in 3D; hidden on mobile when DetailPanel is open to avoid overlap) */}
      {playingAlbum && (
        <div
          className={`fixed bottom-0 left-0 w-full bg-[#FFDE00] text-black border-t-4 border-black z-50 p-2.5 sm:p-4 md:px-8 flex-col gap-1.5 md:gap-2 font-sans md:flex-row md:items-center md:justify-between shadow-[0_-8px_0_0_#000] ${
            selectedAlbum ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Left: Spinning Vinyl Spool & Track Meta */}
          <div className="flex items-center gap-3 md:gap-4 min-w-0 md:min-w-[240px]">
            <div
              className={`w-9 h-9 md:w-12 md:h-12 rounded-full bg-black border-2 border-zinc-800 flex items-center justify-center relative flex-shrink-0 select-none ${
                audioState.isPlaying ? 'animate-spin-slow' : ''
              }`}
            >
              <div className="w-7 h-7 md:w-10 md:h-10 rounded-full border border-zinc-900 flex items-center justify-center">
                <div className="w-4 h-4 md:w-6 md:h-6 rounded-full border border-zinc-900 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 md:w-4 md:h-4 rounded-full bg-[#FF0055]" />
                </div>
              </div>
              <div className="absolute w-1.5 h-1.5 rounded-full bg-black top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>

            <div className="flex flex-col truncate">
              <span className="font-heading text-lg md:text-xl uppercase tracking-wider leading-none truncate">
                {audioState.trackTitle || playingAlbum.title}
              </span>
              <div className="flex items-center gap-2 mt-1.5 truncate">
                <span className="font-mono text-[10px] text-zinc-800 uppercase tracking-widest leading-none truncate">
                  {playingAlbum.artist} · {playingAlbum.formatLabel}
                </span>
                {playingAlbum.spotifyUrl ? (
                  <a
                    href={playingAlbum.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[9px] font-bold bg-[#1DB954] text-black hover:bg-[#1ed760] px-1.5 py-0.5 border border-black transition-colors flex items-center shrink-0 select-none"
                  >
                    SPOTIFY ↗
                  </a>
                ) : (
                  playingAlbum.bandcampUrl && (
                    <a
                      href={playingAlbum.bandcampUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[9px] font-bold bg-black text-[#00F0FF] hover:bg-zinc-800 hover:text-white px-1.5 py-0.5 border border-black transition-colors flex items-center shrink-0 select-none"
                    >
                      BANDCAMP ↗
                    </a>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Center: Play/Pause & Timeline */}
          <div className="flex flex-grow items-center gap-4 justify-between mt-2 md:mt-0">
            <button
              type="button"
              onClick={() => (audioState.isPlaying ? audioPreview.pause() : audioPreview.resume())}
              aria-label={audioState.isPlaying ? 'Pausar' : 'Reproducir'}
              className="brutalist-border p-2 bg-black text-white hover:bg-zinc-800 active:translate-x-1 active:translate-y-1 transition-transform flex-shrink-0 cursor-pointer"
            >
              {audioState.isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </button>

            <div className="flex items-center gap-2 flex-grow font-mono text-xs text-black">
              <span className="w-10 text-right">{formatTime(audioState.currentTime)}</span>
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  audioPreview.seek((e.clientX - rect.left) / rect.width);
                }}
                className="flex-grow h-3 bg-white border-2 border-black cursor-pointer relative overflow-hidden"
              >
                <div
                  className="h-full bg-[#FF0055] transition-transform duration-100"
                  style={{ width: `${Math.round(audioState.progress * 100)}%` }}
                />
              </div>
              <span className="w-10">{formatTime(audioState.duration)}</span>
            </div>

            <button
              type="button"
              onClick={() => audioPreview.stop()}
              aria-label="Cerrar reproductor"
              className="p-1.5 border-2 border-black bg-white hover:bg-[#FF0055] hover:text-white transition-colors flex-shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
