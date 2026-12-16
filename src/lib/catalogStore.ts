import { Track } from '../App';
import { DEFAULT_CATALOG } from '../data/catalog';
import { supabase } from './supabase';

const LOCAL_CATALOG_KEY = 'remedy_catalog_items_cache';

interface CatalogItemRow {
  id: string;
  title: string;
  artist: string;
  format: string;
  subfamily: string;
  shipping_format: string;
  price: number;
  sold_out: boolean;
  audio_url?: string;
  cover_url?: string;
  color?: string;
  spotify_url?: string;
  bandcamp_url?: string;
  tracks?: string[];
  is_custom?: boolean;
}

function rowToTrack(row: CatalogItemRow): Track {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    format: (row.format as Track['format']) || 'vinyl',
    subfamily: (row.subfamily as Track['subfamily']) || '45s Club',
    shippingFormat: (row.shipping_format as Track['shippingFormat']) || 'single',
    price: Number(row.price) || 0,
    soldOut: Boolean(row.sold_out),
    audioUrl: row.audio_url || '',
    coverUrl: row.cover_url || undefined,
    color: row.color || '#FAF6EE',
    spotifyUrl: row.spotify_url || undefined,
    bandcampUrl: row.bandcamp_url || undefined,
    tracks: Array.isArray(row.tracks) ? row.tracks : [],
    isCustom: Boolean(row.is_custom),
  };
}

function trackToRow(track: Track): CatalogItemRow {
  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    format: track.format,
    subfamily: track.subfamily || '45s Club',
    shipping_format: track.shippingFormat || 'single',
    price: Number(track.price) || 0,
    sold_out: Boolean(track.soldOut),
    audio_url: track.audioUrl || '',
    cover_url: track.coverUrl || '',
    color: track.color || '#FAF6EE',
    spotify_url: track.spotifyUrl || '',
    bandcamp_url: track.bandcampUrl || '',
    tracks: track.tracks || [],
    is_custom: Boolean(track.isCustom),
  };
}

function getLocalOverrides(): Record<string, CatalogItemRow> {
  try {
    const raw = localStorage.getItem(LOCAL_CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error reading local catalog cache:', e);
  }
  return {};
}

function saveLocalOverrides(map: Record<string, CatalogItemRow>) {
  try {
    localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(map));
  } catch (e) {
    console.error('Error saving local catalog cache:', e);
  }
}

function mergeCatalogWithRows(rows: CatalogItemRow[]): Track[] {
  const rowMap = new Map<string, CatalogItemRow>();
  rows.forEach((r) => rowMap.set(r.id, r));

  // Merge overrides onto default catalog
  const mergedDefaults: Track[] = DEFAULT_CATALOG.map((item) => {
    const override = rowMap.get(item.id);
    if (!override) return item;
    return {
      ...item,
      price: Number(override.price) >= 0 ? Number(override.price) : item.price,
      soldOut: Boolean(override.sold_out),
      title: override.title || item.title,
      artist: override.artist || item.artist,
      coverUrl: override.cover_url || item.coverUrl,
    };
  });

  // Append custom-created discs
  const defaultIds = new Set(DEFAULT_CATALOG.map((d) => d.id));
  const customTracks: Track[] = rows
    .filter((r) => !defaultIds.has(r.id))
    .map(rowToTrack);

  return [...customTracks, ...mergedDefaults];
}

export async function fetchMergedCatalog(): Promise<{
  tracks: Track[];
  needsTableSetup: boolean;
}> {
  let needsTableSetup = false;

  try {
    const timeoutPromise = new Promise<{ error: any }>((_, reject) =>
      setTimeout(() => reject(new Error('Supabase catalog timeout')), 3500)
    );

    const queryPromise = supabase.from('catalog_items').select('*');
    const result: any = await Promise.race([queryPromise, timeoutPromise]);

    if (result?.error) {
      if (result.error.code === 'PGRST205' || result.error.message?.includes('catalog_items')) {
        needsTableSetup = true;
      }
    } else if (Array.isArray(result?.data)) {
      const rows = result.data as CatalogItemRow[];
      const cacheMap: Record<string, CatalogItemRow> = {};
      rows.forEach((r) => {
        cacheMap[r.id] = r;
      });
      saveLocalOverrides(cacheMap);
      return { tracks: mergeCatalogWithRows(rows), needsTableSetup: false };
    }
  } catch (err) {
    console.warn('Could not fetch catalog_items from Supabase, using local cache:', err);
  }

  const localMap = getLocalOverrides();
  return {
    tracks: mergeCatalogWithRows(Object.values(localMap)),
    needsTableSetup,
  };
}

export async function upsertCatalogItem(track: Track): Promise<{ ok: boolean; needsTableSetup: boolean }> {
  const row = trackToRow(track);
  const localMap = getLocalOverrides();
  localMap[track.id] = row;
  saveLocalOverrides(localMap);

  try {
    const timeoutPromise = new Promise<any>((_, reject) =>
      setTimeout(() => reject(new Error('Supabase upsert timeout')), 3500)
    );

    const upsertPromise = supabase
      .from('catalog_items')
      .upsert(row, { onConflict: 'id' });

    const result: any = await Promise.race([upsertPromise, timeoutPromise]);
    if (result?.error) {
      const isMissing =
        result.error.code === 'PGRST205' ||
        result.error.message?.includes('catalog_items');
      return { ok: false, needsTableSetup: Boolean(isMissing) };
    }
    return { ok: true, needsTableSetup: false };
  } catch (err) {
    console.warn('Supabase catalog upsert failed, saved locally:', err);
    return { ok: false, needsTableSetup: false };
  }
}

export async function deleteCustomCatalogItem(id: string): Promise<boolean> {
  const localMap = getLocalOverrides();
  delete localMap[id];
  saveLocalOverrides(localMap);

  try {
    const timeoutPromise = new Promise<any>((_, reject) =>
      setTimeout(() => reject(new Error('Supabase delete timeout')), 3500)
    );

    const delPromise = supabase.from('catalog_items').delete().eq('id', id);
    await Promise.race([delPromise, timeoutPromise]);
    return true;
  } catch (err) {
    console.warn('Supabase catalog delete failed, removed locally:', err);
    return true;
  }
}
