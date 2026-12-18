import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { Play, Pause, CreditCard, Search, X, Truck, Box, LayoutGrid } from 'lucide-react';
import { Track } from '../App';
import { getBaseShippingPrice, getItemFormatBadge } from '../lib/shipping';
import { DEFAULT_CATALOG, getCatalogCoverUrl } from '../data/catalog';
import { fetchMergedCatalog } from '../lib/catalogStore';
import { trackToVinylAlbum } from '../components/VinylCatalog3D/types';

const VinylCatalog3D = lazy(() =>
  import('../components/VinylCatalog3D/VinylCatalog3D').then((m) => ({ default: m.VinylCatalog3D }))
);

interface CatalogProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onBuyTrack: (track: Track, edition: string) => void;
}

const CassetteReel = ({ isPlaying, bgClass = 'bg-zinc-950' }: { isPlaying: boolean; bgClass?: string }) => (
  <div className={`w-3.5 h-3.5 rounded-full ${bgClass} flex items-center justify-center relative ${isPlaying ? 'animate-spin-slow' : ''} select-none pointer-events-none`}>
    {/* Gear teeth */}
    {[...Array(6)].map((_, i) => (
      <div 
        key={i} 
        className="absolute w-[1.5px] h-3 bg-zinc-600"
        style={{ transform: `rotate(${i * 30}deg)` }}
      />
    ))}
    {/* Center hole */}
    <div className="absolute w-1.5 h-1.5 rounded-full bg-black border border-zinc-800 z-10" />
  </div>
);

const renderCoverPlaceholder = (format: 'vinyl' | 'cassette' | 'beats', title: string, artist: string, color: string) => {
  return (
    <svg 
      className="w-full h-full bg-zinc-900 select-none text-white border-2 border-black" 
      viewBox="0 0 100 100"
    >
      <defs>
        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#222" strokeWidth="0.5" />
        </pattern>
        <pattern id="stripes" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#333" strokeWidth="3.5" />
        </pattern>
      </defs>
      
      <rect width="100%" height="100%" fill="url(#grid)" />
      {format === 'cassette' && <rect width="100%" height="100%" fill="url(#stripes)" opacity="0.3" />}

      <rect x="5" y="5" width="90" height="90" fill="none" stroke="#444" strokeWidth="1" />
      
      {/* Saturated accent block */}
      <rect x="10" y="15" width="70" height="28" fill={color} stroke="#000" strokeWidth="2" />
      <text x="50" y="32" fill="#000" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
        {format === 'beats' ? 'SAMPLER' : format.toUpperCase()}
      </text>

      {/* Diagonal crossed lines (the brutalist 'X') */}
      <line x1="5" y1="5" x2="95" y2="95" stroke="#333" strokeWidth="0.5" />
      <line x1="95" y1="5" x2="5" y2="95" stroke="#333" strokeWidth="0.5" />

      {/* Artist & Title block */}
      <rect x="8" y="55" width="80" height="28" fill="#000" stroke="#fff" strokeWidth="1.5" />
      
      <text x="50" y="67" fill="#FFF" fontSize="6" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
        {title.length > 15 ? title.substring(0, 13) + '..' : title}
      </text>
      
      <text x="50" y="76" fill="#FFDE00" fontSize="4.5" fontFamily="monospace" textAnchor="middle">
        {artist.toUpperCase()}
      </text>
    </svg>
  );
};

interface AlbumCardProps {
  track: Track;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onBuyTrack: (track: Track, edition: string) => void;
}

const AlbumCard: React.FC<AlbumCardProps> = ({ track, currentTrack, isPlaying, onPlayTrack, onBuyTrack }) => {
  const isCurrentTrack = currentTrack?.id === track.id;
  const isTrackPlaying = isCurrentTrack && isPlaying;
  const isCassette = track.format === 'cassette';

  const coverImageUrl = getCatalogCoverUrl(track);
  const hasVariants = track.id === '45-1' || track.id === '45-2';
  const hasCustomSleeve = Boolean(coverImageUrl);
  const [selectedVariant, setSelectedVariant] = useState<number>(1);
  const [showTracklist, setShowTracklist] = useState<boolean>(false);

  const getCoverImage = () => coverImageUrl;

  const getRecordImage = () => {
    if (track.id === '45-1') {
      if (selectedVariant === 1) return '/catalog/thats_the_way_1.jpg';
      if (selectedVariant === 2) return '/catalog/thats_the_way_3.jpg';
      if (selectedVariant === 3) return '/catalog/thats_the_way_2.jpg';
      if (selectedVariant === 4) return '/catalog/thats_the_way_4.jpg';
    }
    if (track.id === '45-2') {
      if (selectedVariant === 1) return '/catalog/freedust_1.jpg';
      if (selectedVariant === 2) return '/catalog/freedust_2.jpg';
    }
    if (track.id === '45-3') {
      return '/catalog/compro_oro_record.png';
    }
    if (track.id === '45-4') {
      return '/catalog/we_can_fly_record.jpg';
    }
    if (track.id === 'rap-2') {
      return '/catalog/safary_record.jpg';
    }
    if (track.id === 'rap-1') {
      return '/catalog/kendall_syndrome_record.png';
    }
    if (track.id === 'rap-3') {
      return '/catalog/the_mixtape_2025_record.jpg';
    }
    if (track.id === 'tape-2') {
      return '/catalog/arrugas_en_el_chandal_tape.png';
    }
    if (track.id === 'tape-1') {
      return '/catalog/control_remoto_tape.png';
    }
    if (track.id === 'tape-3') {
      return '/catalog/geometria_variable_tape.png';
    }
    if (track.id === '45-5') {
      return '/catalog/voyager_record.jpg';
    }
    return '';
  };

  const recordImage = getRecordImage();

  const handleBuyClick = () => {
    let edition = 'Standard';
    if (hasVariants) {
      if (track.id === '45-1') {
        if (selectedVariant === 1) edition = 'Black Vinyl - Standard';
        if (selectedVariant === 2) edition = 'Red Vinyl - Standard';
        if (selectedVariant === 3) edition = 'Black Vinyl - Spiral Label';
        if (selectedVariant === 4) edition = 'Cola Vinyl - Spiral Label';
      } else if (track.id === '45-2') {
        if (selectedVariant === 1) edition = 'Standard Vocal';
        if (selectedVariant === 2) edition = 'Spiral Label';
      }
    }
    onBuyTrack(track, edition);
  };

  return (
    <article
      style={{ backgroundColor: track.color }}
      className="brutalist-border p-4 text-black flex flex-col justify-between group transition-transform duration-300 relative select-none hover:-translate-y-1 min-w-0"
    >
      {/* MEDIA WRAPPER & HOVER SLIDER */}
      <div className="w-full relative mb-4 aspect-square overflow-visible">
        
        {/* 1. SLIDING MEDIA ELEMENT */}
        {track.format === 'vinyl' && (
          recordImage ? (
            /* Custom Vinyl with actual image cropped to circle */
            <div 
              className={`absolute top-[6%] left-[6%] w-[88%] h-[88%] rounded-full z-0 transition-transform duration-500 group-hover:translate-x-12 group-hover:rotate-180 flex items-center justify-center shadow-md ${
                isTrackPlaying ? 'animate-spin-slow' : ''
              }`}
              style={{ clipPath: 'circle(49% at 50% 50%)' }}
            >
              <img src={recordImage} alt={`${track.title} vinyl`} className="w-full h-full object-cover" loading="lazy" />
            </div>
          ) : (
            /* Generic CSS-drawn vinyl */
            <div 
              className={`absolute ${hasCustomSleeve ? 'top-[6%] left-[6%]' : 'top-2 right-0'} w-[88%] aspect-square rounded-full bg-[#121212] border-4 border-[#222] z-0 transition-transform duration-500 group-hover:translate-x-12 group-hover:rotate-180 flex items-center justify-center shadow-md ${
                isTrackPlaying ? 'animate-spin-slow' : ''
              }`}
            >
              <div className="w-[85%] h-[85%] rounded-full border border-zinc-800 flex items-center justify-center">
                <div className="w-[70%] h-[70%] rounded-full border border-zinc-800 flex items-center justify-center">
                  <div className="w-[45%] h-[45%] rounded-full bg-[#FF0055] border-2 border-black flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-black border border-zinc-700"></div>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

        {track.format === 'cassette' && (
          recordImage ? (
            /* Custom cassette tape image sliding out */
            <div 
              className={`absolute top-[18%] left-[9%] w-[82%] h-[64%] z-0 transition-transform duration-500 flex items-center justify-center select-none drop-shadow-[4px_4px_0px_#000] ${
                isTrackPlaying 
                  ? 'translate-x-[55%] rotate-[6deg]' 
                  : 'translate-x-0 group-hover:translate-x-[55%] group-hover:rotate-[6deg]'
              }`}
            >
              <img src={recordImage} alt={`${track.title} cassette`} className="w-full h-full object-contain" loading="lazy" />
              {/* Spinning Reels overlay (aligned for landscape tape) */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-[36.2%] top-[46.5%] -translate-x-1/2 -translate-y-1/2">
                  <CassetteReel isPlaying={isTrackPlaying} bgClass="bg-transparent" />
                </div>
                <div className="absolute left-[63.8%] top-[46.5%] -translate-x-1/2 -translate-y-1/2">
                  <CassetteReel isPlaying={isTrackPlaying} bgClass="bg-transparent" />
                </div>
              </div>
            </div>
          ) : (
            /* Generic CSS-drawn landscape cassette */
            <div 
              className={`absolute top-[18%] left-[9%] w-[82%] h-[64%] bg-[#1c1c1c] border-3 border-black z-0 transition-transform duration-500 rounded p-1.5 flex flex-col justify-between shadow-[4px_4px_0px_0px_#000] select-none ${
                isTrackPlaying 
                  ? 'translate-x-[55%] rotate-[6deg]' 
                  : 'translate-x-0 group-hover:translate-x-[55%] group-hover:rotate-[6deg]'
              }`}
            >
              <div className="w-full h-[40%] bg-[#00F0FF] text-black text-[5px] font-mono font-bold flex flex-col items-center justify-center border-2 border-black p-0.5 leading-none">
                <span>REMEDY CASSETTE</span>
                <span className="text-[3.5px] mt-0.5 text-zinc-800">C-60 CHROME</span>
              </div>
              <div className="flex justify-around items-center w-full my-1.5 px-3">
                <CassetteReel isPlaying={isTrackPlaying} bgClass="bg-white" />
                <CassetteReel isPlaying={isTrackPlaying} bgClass="bg-white" />
              </div>
              <div className="w-3/5 h-1.5 bg-[#121212] mx-auto border-t-2 border-zinc-700"></div>
            </div>
          )
        )}

        {track.format === 'beats' && (
          <div 
            className="absolute top-4 right-0 w-[82%] aspect-square bg-[#00F0FF] border-3 border-black z-0 transition-transform duration-500 group-hover:translate-x-10 group-hover:rotate-12 p-1.5 flex flex-col justify-between shadow-md"
          >
            <div className="w-1/3 h-5 bg-zinc-400 border border-black self-end rounded-t-sm flex items-center justify-center">
              <div className="w-1 h-3 bg-black"></div>
            </div>
            <div className="w-full h-1/2 bg-white border border-black font-mono text-[6px] text-black p-1 flex flex-col leading-none">
              <span className="font-bold text-secondary">BEATS STORAGE</span>
              <span className="text-zinc-600 mt-1">MF-2DD 1.44MB</span>
            </div>
          </div>
        )}

        {/* 2. SLEEVE COVER (ON TOP) */}
        <div className="z-10 absolute inset-0 w-full h-full transition-transform duration-300 group-hover:-translate-y-1.5">
          {hasCustomSleeve ? (
            getCoverImage() ? (
              track.format === 'vinyl' ? (
                /* Vinyl cover with circular mask cutout in center (uses square SVG) */
                <svg viewBox="0 0 100 100" className="w-full h-full border-2 border-black relative">
                  <defs>
                    <mask id={`sleeveMask-${track.id}`}>
                      <rect width="100" height="100" fill="white" />
                      <circle cx="50" cy="50" r="26" fill="black" />
                    </mask>
                  </defs>
                  <image 
                    href={getCoverImage()} 
                    width="100" 
                    height="100" 
                    mask={`url(#sleeveMask-${track.id})`}
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <rect width="100" height="100" fill="none" stroke="#000" strokeWidth="2" />
                  <circle cx="50" cy="50" r="26.5" fill="none" stroke={track.id === '45-1' || track.id === '45-2' || track.id === '45-4' || track.id === 'rap-1' || track.id === 'rap-2' || track.id === 'rap-3' ? '#222' : '#b08b5c'} strokeWidth={track.id === '45-1' || track.id === '45-2' || track.id === '45-4' || track.id === 'rap-1' || track.id === 'rap-2' || track.id === 'rap-3' ? 1.5 : 1} />
                </svg>
              ) : (
                /* Solid square cover image for cassette and beats (full cover, no cutout) */
                <img 
                  src={getCoverImage()} 
                  alt={track.title} 
                  className="w-full h-full object-cover select-none pointer-events-none border-2 border-black"
                  loading="lazy"
                />
              )
            ) : (
              /* Cardboard color background fallback */
              <svg viewBox="0 0 100 100" className="w-full h-full border-2 border-black relative">
                <rect width="100" height="100" fill="#d2b48c" mask={`url(#sleeveMask-${track.id})`} />
                <rect width="100" height="100" fill="none" stroke="#000" strokeWidth="2" />
              </svg>
            )
          ) : (
            renderCoverPlaceholder(track.format, track.title, track.artist, track.color)
          )}
        </div>
          
          {/* Sold Out Overlay Badge */}
          {track.soldOut && (
            <div className="absolute top-3 left-3 z-20 px-2.5 py-1 bg-[#FF0055] text-white border-2 border-black font-mono font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_0px_#000] -rotate-2">
              Agotado
            </div>
          )}

          {/* Play Overlay Button */}
          {track.audioUrl && (
            <button
              type="button"
              onClick={() => onPlayTrack(track)}
              aria-label={isTrackPlaying ? `Pausar ${track.title}` : `Reproducir ${track.title}`}
              className="absolute bottom-3 right-3 p-3 bg-[#FF0055] text-white border-2 border-black rounded-full hover:bg-black active:translate-y-0.5 transition-transform shadow-[2px_2px_0px_0px_#000] z-20 cursor-pointer"
            >
              {isTrackPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>
          )}
        </div>

      {/* INFO, PRICE & VARIANTS */}
      <div className="flex flex-col gap-2 mt-2">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-heading text-2xl uppercase leading-none pt-0.5 min-w-0 break-words">
            {track.title}
          </h3>
          <span className="font-mono text-xs font-bold bg-black text-[#FFDE00] px-2 py-1 border border-black shrink-0">
            {track.price.toFixed(2)} €
          </span>
        </div>
        <p className="font-mono text-xs text-zinc-800 font-medium truncate leading-none">
          {track.artist}
        </p>
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-zinc-800 border-t border-black/15 pt-2 mt-0.5">
          <span className="font-bold uppercase">{getItemFormatBadge(track)}</span>
          <span>Envío desde {getBaseShippingPrice(track).toFixed(2).replace('.', ',')} €</span>
        </div>

        {/* VARIANT SELECTORS */}
        {hasVariants && (
          <div className="mt-2 flex flex-col gap-1.5 border-t border-black/15 pt-2">
            <span className="font-mono text-[10px] text-zinc-800 font-bold">Edición / Color:</span>
            <div className="flex gap-2.5 items-center">
              {track.id === '45-1' && (
                <>
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(1)}
                    title="Black Vinyl (Standard)"
                    aria-label="Black Vinyl Standard"
                    className={`w-6 h-6 rounded-full bg-black border-2 transition-transform cursor-pointer ${selectedVariant === 1 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  />
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(2)}
                    title="Red Vinyl (Standard)"
                    aria-label="Red Vinyl Standard"
                    className={`w-6 h-6 rounded-full bg-red-600 border-2 transition-transform cursor-pointer ${selectedVariant === 2 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  />
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(3)}
                    title="Black Vinyl (Spiral Label)"
                    aria-label="Black Vinyl Spiral Label"
                    className={`w-6 h-6 rounded-full bg-black border-2 transition-transform flex items-center justify-center cursor-pointer ${selectedVariant === 3 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </button>
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(4)}
                    title="Cola Vinyl - Spiral Label"
                    aria-label="Cola Vinyl Spiral Label"
                    className={`w-6 h-6 rounded-full bg-[#4A2010] border-2 transition-transform flex items-center justify-center cursor-pointer ${selectedVariant === 4 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  >
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </button>
                </>
              )}
              {track.id === '45-2' && (
                <>
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(1)}
                    title="Standard Vocal Label"
                    aria-label="Standard Vocal Label"
                    className={`w-6 h-6 rounded-full bg-black border-2 transition-transform cursor-pointer ${selectedVariant === 1 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  />
                  <button 
                    type="button"
                    onClick={() => setSelectedVariant(2)}
                    title="Remedy Spiral Label"
                    aria-label="Remedy Spiral Label"
                    className={`w-6 h-6 rounded-full bg-black border-2 transition-transform flex items-center justify-center cursor-pointer ${selectedVariant === 2 ? 'border-secondary scale-110 shadow-[2px_2px_0_0_#000]' : 'border-zinc-500 hover:scale-105'}`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        
        {/* TRACKLIST ACCORDION */}
        {track.tracks && (
          <div className="mt-2 flex flex-col gap-1 border-t border-black/15 pt-2">
            <button
              type="button"
              onClick={() => setShowTracklist(!showTracklist)}
              aria-expanded={showTracklist}
              className="w-full py-1.5 px-3 bg-black hover:bg-zinc-800 text-white border-2 border-black font-mono font-bold text-[10px] flex items-center justify-between select-none cursor-pointer"
            >
              <span>{showTracklist ? 'Ocultar tracklist' : 'Ver tracklist'}</span>
              <span>{track.tracks.length} temas</span>
            </button>
            {showTracklist && (
              <div className="mt-1.5 max-h-32 overflow-y-auto border-2 border-black bg-zinc-950 text-white p-2 font-mono text-[10px] flex flex-col gap-1 select-text">
                {track.tracks.map((t, idx) => (
                  <div key={idx} className="flex gap-1.5 items-start py-0.5 border-b border-zinc-800 last:border-0">
                    <span className="text-[#FF0055] font-bold">{idx + 1}.</span>
                    <span className="flex-grow">{t}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex flex-col gap-2 mt-4">
        {track.spotifyUrl ? (
          <a
            href={track.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-black border-3 border-black font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[4px_4px_0px_0px_#000] active:translate-x-1 active:translate-y-1 active:shadow-none transition-transform text-center select-none cursor-pointer"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.498 17.306c-.215.352-.676.463-1.028.248-2.817-1.722-6.363-2.111-10.541-1.157-.402.092-.801-.16-.893-.562-.092-.403.16-.802.562-.894 4.571-1.044 8.487-.599 11.652 1.337.352.215.463.676.248 1.028zm1.468-3.262c-.27.441-.849.58-1.29.31-3.225-1.982-8.14-2.557-11.954-1.399-.499.151-1.03-.134-1.181-.633-.151-.499.134-1.03.633-1.181 4.364-1.324 9.787-.68 13.482 1.591.441.27.58.849.31 1.29zm.126-3.41c-3.868-2.297-10.248-2.509-13.942-1.387-.593.18-1.222-.162-1.402-.755-.18-.593.162-1.222.755-1.402 4.244-1.288 11.285-1.038 15.726 1.598.533.316.708 1.011.392 1.544-.316.533-1.011.708-1.544.392z"/>
            </svg>
            Escuchar en Spotify
          </a>
        ) : track.bandcampUrl && (
          <a
            href={track.bandcampUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-4 bg-[#1da0c3] hover:bg-[#1688a6] text-white border-3 border-black font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[4px_4px_0px_0px_#000] active:translate-x-1 active:translate-y-1 active:shadow-none transition-transform text-center select-none"
          >
            Escuchar en Bandcamp
          </a>
        )}

        <button
          type="button"
          disabled={Boolean(track.soldOut)}
          onClick={handleBuyClick}
          className={`w-full py-2 px-4 border-3 border-black font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-transform ${
            track.soldOut
              ? 'bg-zinc-300 text-zinc-600 cursor-not-allowed'
              : 'bg-[#FFC439] text-black shadow-[4px_4px_0px_0px_#000] active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer'
          }`}
        >
          <CreditCard className="w-4 h-4 stroke-[2.5]" />
          {track.soldOut ? 'Agotado' : 'Comprar con PayPal'}
        </button>
      </div>
    </article>
  );
};

export const Catalog = ({ currentTrack, isPlaying, onPlayTrack, onBuyTrack }: CatalogProps) => {
  const { subfamily } = useParams<{ subfamily?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const searchQuery = searchParams.get('search') || '';
  const filters = ['45s Club', 'Raps', 'Tape Series', 'Beats'];

  // Helper to map route parameter to catalog display filter string
  const mapParamToFilter = (param?: string): string => {
    switch (param) {
      case '45s-club': return '45s Club';
      case 'raps': return 'Raps';
      case 'tape-series': return 'Tape Series';
      case 'beats': return 'Beats';
      default: return '45s Club';
    }
  };

  const mapFilterToParam = (filter: string): string => {
    switch (filter) {
      case '45s Club': return '45s-club';
      case 'Raps': return 'raps';
      case 'Tape Series': return 'tape-series';
      case 'Beats': return 'beats';
      default: return '45s-club';
    }
  };

  const activeFilter = mapParamToFilter(subfamily);

  const [catalogTracks, setCatalogTracks] = useState<Track[]>(DEFAULT_CATALOG);
  const [viewMode, setViewMode] = useState<'grid' | '3d'>('3d');

  useEffect(() => {
    let active = true;
    fetchMergedCatalog().then(({ tracks }) => {
      if (active) setCatalogTracks(tracks);
    });
    return () => {
      active = false;
    };
  }, []);

  // Map subfamilies to the data entries
  const getSubfamily = (track: Track): string => {
    if (track.subfamily) return track.subfamily;
    if (track.id.startsWith('45-')) return '45s Club';
    if (track.id.startsWith('rap-')) return 'Raps';
    if (track.id.startsWith('tape-')) return 'Tape Series';
    if (track.id.startsWith('beat-')) return 'Beats';
    return '45s Club';
  };

  const filteredTracks = catalogTracks.filter(track => {
    if (getSubfamily(track) !== activeFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const titleMatch = track.title.toLowerCase().includes(q);
      const artistMatch = track.artist.toLowerCase().includes(q);
      const tracklistMatch = track.tracks ? track.tracks.some(t => t.toLowerCase().includes(q)) : false;
      return titleMatch || artistMatch || tracklistMatch;
    }
    return true;
  });

  const sections = [activeFilter];

  const updateSearch = (value: string) => {
    const param = mapFilterToParam(activeFilter);
    if (value.trim()) {
      navigate(`/catalogo/${param}?search=${encodeURIComponent(value)}`, { replace: true });
    } else {
      navigate(`/catalogo/${param}`, { replace: true });
    }
  };

  return (
    <main className="w-full min-h-screen bg-[#0a0a0a] text-white py-10 md:py-16 relative overflow-x-clip font-sans pb-32">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8">
        {/* EDITORIAL CATALOG HEADER */}
        <header className="border-b-2 border-zinc-800 pb-8 mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="font-heading text-6xl sm:text-7xl md:text-8xl text-white uppercase tracking-tight leading-[0.88] break-words min-w-0">
              Catálogo
            </h1>
            <p className="font-sans text-base text-zinc-300 mt-4 max-w-xl leading-relaxed border-l-4 border-[#FFDE00] pl-4">
              Ediciones físicas en vinilo, casete y beats de Remedy Music VLC. Envío certificado por Correos.
            </p>
          </div>

          <Link
            to="/shipping"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 border-2 border-zinc-700 hover:border-[#00F0FF] hover:text-[#00F0FF] font-mono text-xs font-bold uppercase transition-transform hover:-translate-y-0.5 self-start lg:self-auto shrink-0"
          >
            <Truck className="w-4 h-4" />
            Tarifas de envío
          </Link>
        </header>

        {/* FILTER TABS & INLINE SEARCH */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
          <nav aria-label="Formatos del catálogo" className="flex flex-wrap gap-3">
            {filters.map((f) => {
              const isActive = activeFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    const queryParam = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
                    navigate(`/catalogo/${mapFilterToParam(f)}${queryParam}`);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-5 py-2.5 border-2 font-mono font-bold text-xs md:text-sm uppercase transition-transform select-none cursor-pointer ${
                    isActive
                      ? 'bg-[#FFDE00] text-black border-black -translate-y-0.5 shadow-[4px_4px_0px_0px_#00F0FF]'
                      : 'bg-[#151515] text-zinc-300 border-zinc-800 hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* View Mode Toggle: Grid / 3D (hidden — keeping grid code intact) */}
            <div className="hidden border-2 border-zinc-800 bg-black shrink-0" role="group" aria-label="Modo de visualización">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2.5 font-mono text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#00F0FF] text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Cuadrícula
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3 py-2.5 border-l-2 border-zinc-800 font-mono text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-[#FFDE00] text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                Vista 3D
              </button>
            </div>

            <div className="relative flex-1 lg:w-64 shrink-0">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Buscar artista, disco o tema..."
                aria-label="Buscar en el catálogo"
                className="w-full pl-9 pr-9 py-2.5 bg-zinc-950 border-2 border-zinc-800 focus:border-[#00F0FF] text-white font-mono text-xs placeholder:text-zinc-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* SECTIONS */}
        <div className="flex flex-col gap-12">
          {filteredTracks.length === 0 ? (
            <div className="w-full max-w-md mx-auto brutalist-border p-8 bg-zinc-950 text-center mt-8">
              <h2 className="font-heading text-3xl text-[#FFDE00] uppercase mb-2">Sin resultados</h2>
              <p className="font-mono text-xs text-zinc-400 mb-5">
                No hemos encontrado ningún disco en {activeFilter} que coincida con &quot;{searchQuery}&quot;.
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateSearch('')}
                  className="px-5 py-2 bg-[#FFDE00] text-black border-2 border-black font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  Ver todo en {activeFilter}
                </button>
              )}
            </div>
          ) : viewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="fixed inset-0 z-40 h-[100dvh] w-full bg-[#0a0a0a] flex flex-col items-center justify-center gap-3">
                  <div className="w-10 h-10 border-4 border-zinc-800 border-t-[#FFDE00] rounded-full animate-spin" />
                  <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                    Cargando catálogo 3D...
                  </span>
                </div>
              }
            >
              <VinylCatalog3D
                albums={filteredTracks.map((t, idx) => trackToVinylAlbum(t, idx))}
                onPurchase={(album) => onBuyTrack(album.rawTrack, 'Standard')}
                filters={filters}
                activeFilter={activeFilter}
                onSelectFilter={(f) => {
                  const queryParam = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
                  navigate(`/catalogo/${mapFilterToParam(f)}${queryParam}`);
                }}
                onBackHome={() => navigate('/')}
              />
            </Suspense>
          ) : (
            sections.map((section) => {
              const sectionTracks = filteredTracks.filter(t => getSubfamily(t) === section);
              if (sectionTracks.length === 0) return null;

              return (
                <section key={section} className="flex flex-col gap-6">
                  {/* Section Heading */}
                  <div className="border-b-2 border-zinc-800 pb-3 flex items-baseline justify-between gap-4">
                    <h2 className="font-heading text-3xl md:text-5xl tracking-tight text-[#00F0FF] uppercase">
                      {section}
                    </h2>
                    <span className="font-mono text-xs text-zinc-400">
                      {sectionTracks.length} {sectionTracks.length === 1 ? 'referencia' : 'referencias'}
                    </span>
                  </div>

                  {/* Tracks Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {sectionTracks.map((track) => (
                      <AlbumCard
                        key={track.id}
                        track={track}
                        currentTrack={currentTrack}
                        isPlaying={isPlaying}
                        onPlayTrack={onPlayTrack}
                        onBuyTrack={onBuyTrack}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
};
