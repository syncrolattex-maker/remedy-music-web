import { Track } from '../App';

export type ShippingFormat = 'lp' | 'single';
export type ShippingZone = 'es' | 'eu' | 'world';

export interface ShippingRate {
  first: number;
  additional: number;
}

export const SHIPPING_RATES: Record<ShippingFormat, Record<ShippingZone, ShippingRate>> = {
  lp: {
    es: { first: 8.50, additional: 3.50 },
    eu: { first: 14.00, additional: 8.00 },
    world: { first: 29.00, additional: 9.00 },
  },
  single: {
    es: { first: 6.00, additional: 2.50 },
    eu: { first: 16.00, additional: 4.50 },
    world: { first: 18.00, additional: 6.50 },
  },
};

export const SHIPPING_ZONE_LABELS: Record<ShippingZone, string> = {
  es: 'España',
  eu: 'Europa',
  world: 'Resto del mundo',
};

export const SHIPPING_FORMAT_LABELS: Record<ShippingFormat, string> = {
  lp: 'LP 12”',
  single: 'Single 7” / Cassette / Centrador',
};

/**
 * Determines the shipping tier ('lp' or 'single') for a given catalog track.
 * Cassettes, 7" singles, and center adapters share the 'single' rate.
 */
export function getShippingFormatForTrack(track: Track): ShippingFormat {
  if (track.id.startsWith('rap-') || track.id === 'beat-3') {
    return 'lp';
  }
  return 'single';
}

/**
 * Calculates total shipping cost in EUR for a given format, zone, and unit quantity.
 */
export function calculateShipping(
  format: ShippingFormat,
  zone: ShippingZone,
  quantity: number = 1
): number {
  const safeQty = Math.max(1, Math.floor(quantity));
  const rate = SHIPPING_RATES[format][zone];
  return Number((rate.first + (safeQty - 1) * rate.additional).toFixed(2));
}

const EUROPEAN_COUNTRIES = new Set([
  'europa', 'europe', 'alemania', 'germany', 'francia', 'france', 'italia', 'italy',
  'portugal', 'reino unido', 'uk', 'united kingdom', 'inglaterra', 'england',
  'holanda', 'paises bajos', 'netherlands', 'belgica', 'belgium', 'suiza', 'switzerland',
  'austria', 'polonia', 'poland', 'suecia', 'sweden', 'noruega', 'norway',
  'dinamarca', 'denmark', 'finlandia', 'finland', 'irlanda', 'ireland',
  'grecia', 'greece', 'chequia', 'republica checa', 'czech republic', 'czechia',
  'hungria', 'hungary', 'rumania', 'romania', 'bulgaria', 'croacia', 'croatia',
  'eslovaquia', 'slovakia', 'eslovenia', 'slovenia', 'estonia', 'letonia', 'latvia',
  'lituania', 'lithuania', 'luxemburgo', 'luxembourg', 'malta', 'chipre', 'cyprus',
  'islandia', 'iceland', 'andorra', 'monaco', 'liechtenstein', 'san marino'
]);

/**
 * Infers the shipping zone from a user-entered country name.
 */
export function inferShippingZoneFromCountry(country: string): ShippingZone {
  const normalized = country
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!normalized || normalized === 'espana' || normalized === 'spain' || normalized === 'es') {
    return 'es';
  }
  if (EUROPEAN_COUNTRIES.has(normalized)) {
    return 'eu';
  }
  return 'world';
}
