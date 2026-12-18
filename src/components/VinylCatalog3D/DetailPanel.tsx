import React, { useState } from 'react';
import { CreditCard, Disc, Pause, Play, Truck, Volume2, X } from 'lucide-react';
import { VinylAlbum } from './types';
import { AudioPreviewState } from './audioPreview';

interface DetailPanelProps {
  album: VinylAlbum;
  audioState: AudioPreviewState;
  hasBottomPlayer?: boolean;
  onClose: () => void;
  onPlayTrack: (album: VinylAlbum, trackIndex: number) => void;
  onSeek: (progress01: number) => void;
  onPurchase?: (album: VinylAlbum) => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const DetailPanel: React.FC<DetailPanelProps> = ({
  album,
  audioState,
  hasBottomPlayer = false,
  onClose,
  onPlayTrack,
  onSeek,
  onPurchase,
}) => {
  const [activeTab, setActiveTab] = useState<'detalles' | 'tracklist' | 'notas'>('detalles');

  const isThisAlbumActive = audioState.albumId === album.id;
  const isPlayingThisAlbum = isThisAlbumActive && audioState.isPlaying;
  const activeTrackIndex = isThisAlbumActive ? audioState.trackIndex : 0;
  const activeTrackName = isThisAlbumActive
    ? audioState.trackTitle
    : album.tracks[0] || album.title;
  const progressPct = isThisAlbumActive ? Math.round(audioState.progress * 100) : 0;

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    onSeek(ratio);
  };

  const buyLabel =
    album.format === 'cassette'
      ? 'Comprar Cassette'
      : album.format === 'beats'
      ? 'Comprar'
      : album.shippingFormat === 'single'
      ? 'Comprar Single 7”'
      : 'Comprar LP';

  return (
    <aside
      aria-label={`Detalles de ${album.title}`}
      className={`shrink-0 w-full h-[48dvh] md:h-auto md:fixed z-50 md:inset-x-auto md:top-20 md:right-6 md:w-[400px] bg-[#121212] text-white border-4 border-black shadow-[0_-6px_0_0_#FFDE00] md:shadow-[8px_8px_0_0_#FFDE00] flex flex-col overflow-hidden ${
        hasBottomPlayer ? 'md:bottom-24' : 'md:bottom-6'
      }`}
    >
      {/* Header */}
      <div className="p-2.5 md:p-4 border-b-2 border-zinc-800 bg-black flex items-start justify-between gap-2 md:gap-3 shrink-0">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <div className="w-10 h-10 md:w-14 md:h-14 border-2 border-zinc-700 bg-zinc-900 shrink-0 overflow-hidden flex items-center justify-center">
            {album.coverUrl ? (
              <img src={album.coverUrl} alt={album.title} className="w-full h-full object-cover" />
            ) : (
              <Disc className="w-5 h-5 md:w-6 md:h-6 text-zinc-500" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[9px] md:text-[10px] font-bold bg-[#00F0FF] text-black px-1.5 py-0.5">
                {album.catalogNumber}
              </span>
              {album.soldOut && (
                <span className="font-mono text-[9px] md:text-[10px] font-black bg-[#FF0055] text-white px-1.5 py-0.5 uppercase">
                  Agotado
                </span>
              )}
            </div>
            <h3 className="font-heading text-lg md:text-2xl uppercase leading-none text-white truncate mt-0.5 md:mt-1">
              {album.title}
            </h3>
            <p className="font-mono text-[11px] md:text-xs text-zinc-400 truncate mt-0.5">{album.artist}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel de detalle"
          className="p-1.5 bg-zinc-900 border-2 border-zinc-700 text-zinc-300 hover:text-white hover:border-[#FFDE00] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Demo Player */}
      <div className="p-2.5 md:p-3.5 border-b-2 border-zinc-800 bg-zinc-950 flex flex-col gap-1.5 md:gap-2 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onPlayTrack(album, activeTrackIndex)}
            aria-label={isPlayingThisAlbum ? 'Pausar demo' : 'Reproducir demo'}
            className="w-9 h-9 bg-[#FF0055] hover:bg-white hover:text-black text-white border-2 border-black flex items-center justify-center shrink-0 cursor-pointer transition-transform active:translate-y-0.5"
          >
            {isPlayingThisAlbum ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-[#FFDE00] font-bold truncate">{activeTrackName}</span>
              <span className="text-zinc-400 shrink-0 flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-[#00F0FF]" />
                {isThisAlbumActive ? formatSeconds(audioState.currentTime) : '0:00'} /{' '}
                {isThisAlbumActive ? formatSeconds(audioState.duration) : '0:30'}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              onClick={handleProgressClick}
              className="w-full h-2.5 bg-zinc-800 border border-zinc-700 mt-1.5 cursor-pointer relative overflow-hidden"
            >
              <div
                className="h-full bg-[#00F0FF] transition-transform duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="grid grid-cols-3 border-b-2 border-zinc-800 bg-black font-mono text-[11px] md:text-xs font-bold uppercase shrink-0">
        {(['detalles', 'tracklist', 'notas'] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`py-1.5 md:py-2.5 text-center border-r last:border-r-0 border-zinc-800 cursor-pointer ${
                isActive ? 'bg-[#FFDE00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-3 md:p-4 overflow-y-auto flex-1 font-mono text-xs space-y-3 md:space-y-4">
        {activeTab === 'detalles' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Formato</span>
              <span className="font-bold text-white">{album.formatLabel}</span>
            </div>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Precio</span>
              <span className="font-bold text-[#FFDE00] text-base">
                {album.price.toFixed(2).replace('.', ',')} €
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-400 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#00F0FF]" />
                Envío España
              </span>
              <span className="text-zinc-200 font-bold">
                Desde {album.baseShippingEs.toFixed(2).replace('.', ',')} €
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Referencia</span>
              <span className="text-zinc-200">{album.catalogNumber}</span>
            </div>

            {album.spotifyUrl ? (
              <a
                href={album.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-black border-2 border-black text-xs uppercase flex items-center justify-center gap-2 mt-2"
              >
                Escuchar en Spotify
              </a>
            ) : (
              album.bandcampUrl && (
                <a
                  href={album.bandcampUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-[#1da0c3] hover:bg-[#1688a6] text-white font-bold border-2 border-black text-xs uppercase flex items-center justify-center gap-2 mt-2"
                >
                  Escuchar en Bandcamp
                </a>
              )
            )}
          </div>
        )}

        {activeTab === 'tracklist' && (
          <div className="space-y-1.5">
            {album.tracks.map((trackName, idx) => {
              const isCurrentTrack = isThisAlbumActive && audioState.trackIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onPlayTrack(album, idx)}
                  className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isCurrentTrack
                      ? 'bg-zinc-900 border-[#00F0FF] text-[#00F0FF]'
                      : 'bg-black/60 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                  }`}
                >
                  <span className="truncate">
                    <strong className="text-[#FF0055] mr-2">{idx + 1}.</strong>
                    {trackName}
                  </span>
                  {isCurrentTrack && audioState.isPlaying ? (
                    <Pause className="w-3.5 h-3.5 shrink-0 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'notas' && (
          <div className="space-y-3 text-zinc-300 leading-relaxed">
            <p>{album.notes}</p>
            <p className="text-zinc-400">
              Todos los pedidos físicos se preparan en embalaje reforzado para vinilos y se envían con número de seguimiento postal.
            </p>
          </div>
        )}
      </div>

      {/* Fixed Purchase CTA */}
      <div className="p-2.5 md:p-4 border-t-2 border-zinc-800 bg-black shrink-0">
        <button
          type="button"
          disabled={album.soldOut}
          onClick={() => onPurchase && onPurchase(album)}
          className={`w-full py-2.5 md:py-3 px-4 border-3 border-black font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-transform ${
            album.soldOut
              ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed'
              : 'bg-[#FFC439] hover:bg-[#FFDE00] text-black shadow-[4px_4px_0_0_#00F0FF] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer'
          }`}
        >
          <CreditCard className="w-4 h-4 stroke-[2.5]" />
          {album.soldOut
            ? 'Agotado'
            : `${buyLabel} · ${album.price.toFixed(2).replace('.', ',')} €`}
        </button>
      </div>
    </aside>
  );
};
