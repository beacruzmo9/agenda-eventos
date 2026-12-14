import type { Category, CityId } from './config';

export interface Price {
  free: boolean | null; // null = precio desconocido ("Consultar")
  min?: number | null;
  max?: number | null;
  text?: string | null;
}

export interface EventItem {
  id: string;
  city: CityId;
  title: string;
  start: string; // ISO 8601 con zona horaria
  end?: string | null; // para exposiciones y eventos de varios días
  all_day?: boolean;
  venue_id: string;
  category: Category;
  price: Price;
  url: string; // enlace a la fuente original
  source: string;
  updated?: string;
}

export interface Venue {
  id: string;
  city: CityId;
  name: string;
  address?: string;
  url?: string;
}

// Los datos se generan en data/<ciudad>/ (en Fase 2 los escribirán los conectores).
const eventFiles = import.meta.glob<EventItem[]>('../../data/*/events.json', { eager: true, import: 'default' });
const venueFiles = import.meta.glob<Venue[]>('../../data/*/venues.json', { eager: true, import: 'default' });
const archiveFiles = import.meta.glob<EventItem[]>('../../data/*/archive/*.json', { eager: true, import: 'default' });

/** Sedes genéricas ("Varias sedes") que no son un lugar concreto: sin página propia ni favorito. */
export const GENERIC_VENUES = new Set(['ugr-varias-sedes', 'videoconferencia-zoom']);

export function getVenues(city: CityId): Map<string, Venue> {
  const list = venueFiles[`../../data/${city}/venues.json`] ?? [];
  return new Map(list.map((v) => [v.id, v]));
}

/** Eventos que no han terminado aún, ordenados por fecha. */
export function getUpcomingEvents(city: CityId, now = new Date()): EventItem[] {
  const list = eventFiles[`../../data/${city}/events.json`] ?? [];
  return list
    .filter((e) => new Date(e.end ?? e.start) >= startOfDay(now))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Eventos ya pasados (archivo mensual), del más reciente al más antiguo. */
export function getPastEvents(city: CityId, now = new Date()): EventItem[] {
  const prefix = `../../data/${city}/archive/`;
  const seen = new Set<string>();
  const out: EventItem[] = [];
  for (const [path, list] of Object.entries(archiveFiles)) {
    if (!path.startsWith(prefix)) continue;
    for (const e of list) {
      if (seen.has(e.id) || new Date(e.end ?? e.start) >= startOfDay(now)) continue;
      seen.add(e.id);
      out.push(e);
    }
  }
  return out.sort((a, b) => b.start.localeCompare(a.start));
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
