import { Track } from '../../App';
import { getCatalogCoverUrl } from '../../data/catalog';
import { getBaseShippingPrice, getItemFormatBadge, getShippingFormatForTrack } from '../../lib/shipping';

export interface VinylAlbum {
  id: string;
  catalogNumber: string;
  title: string;
  artist: string;
  format: 'vinyl' | 'cassette' | 'beats';
  formatLabel: string;
  shippingFormat: 'lp' | 'single';
  baseShippingEs: number;
  price: number;
  soldOut: boolean;
  coverUrl: string;
  recordImageUrl: string;
  accentColor: string;
  audioUrl: string;
  spotifyUrl?: string;
  bandcampUrl?: string;
  tracks: string[];
  notes: string;
  rawTrack: Track;
}

const RECORD_IMAGE_MAP: Record<string, string> = {
  '45-1': '/catalog/thats_the_way_1.jpg',
  '45-2': '/catalog/freedust_record.jpg',
  '45-3': '/catalog/compro_oro_record.png',
  '45-4': '/catalog/we_can_fly_record.jpg',
  '45-5': '/catalog/voyager_record.jpg',
  'rap-1': '/catalog/kendall_syndrome_record.png',
  'rap-2': '/catalog/safary_record.jpg',
  'rap-3': '/catalog/the_mixtape_2025_record.jpg',
  'tape-1': '/catalog/control_remoto_tape.png',
  'tape-2': '/catalog/arrugas_en_el_chandal_tape.png',
  'tape-3': '/catalog/geometria_variable_tape.png',
};

export function trackToVinylAlbum(track: Track, index: number): VinylAlbum {
  const shippingFormat = getShippingFormatForTrack(track);
  const formatLabel = getItemFormatBadge(track);
  const catalogPrefix = shippingFormat === 'lp' ? 'RMD-LP' : track.format === 'cassette' ? 'RMD-TP' : 'RMD-45';
  const catalogNumber = `${catalogPrefix}-${String(index + 1).padStart(2, '0')}`;

  return {
    id: track.id,
    catalogNumber,
    title: track.title,
    artist: track.artist,
    format: track.format,
    formatLabel,
    shippingFormat,
    baseShippingEs: getBaseShippingPrice(track),
    price: track.price,
    soldOut: Boolean(track.soldOut),
    coverUrl: getCatalogCoverUrl(track),
    recordImageUrl: RECORD_IMAGE_MAP[track.id] || '',
    accentColor: track.color || '#FFDE00',
    audioUrl: track.audioUrl || '',
    spotifyUrl: track.spotifyUrl,
    bandcampUrl: track.bandcampUrl,
    tracks: track.tracks && track.tracks.length > 0 ? track.tracks : [track.title],
    notes: `Edición física oficial de Remedy Music VLC (${formatLabel}). Envío certificado por Correos España desde ${getBaseShippingPrice(track).toFixed(2).replace('.', ',')} €.`,
    rawTrack: track,
  };
}
