// Favoritos guardados en el navegador (localStorage). Sin cuentas ni datos personales.
// Los identificadores llevan la ciudad delante ("granada/la-madraza") para cuando haya más ciudades.

export type FavKind = 'events' | 'venues';
export interface Favs { events: string[]; venues: string[] }

const KEY = 'cev-favs';
const EVENT = 'cev:favs';

export function getFavs(): Favs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      events: Array.isArray(raw.events) ? raw.events.filter((x: unknown) => typeof x === 'string') : [],
      venues: Array.isArray(raw.venues) ? raw.venues.filter((x: unknown) => typeof x === 'string') : [],
    };
  } catch {
    return { events: [], venues: [] };
  }
}

function save(f: Favs) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, ...f }));
  } catch {
    /* navegación privada o almacenamiento bloqueado: se mantiene solo en esta visita */
  }
  memory = f;
  window.dispatchEvent(new CustomEvent(EVENT));
}

let memory: Favs | null = null;
const current = () => memory ?? (memory = getFavs());

export const isFav = (kind: FavKind, id: string) => current()[kind].includes(id);

export function toggleFav(kind: FavKind, id: string): boolean {
  const f = current();
  const on = !f[kind].includes(id);
  save({ ...f, [kind]: on ? [...f[kind], id] : f[kind].filter((x) => x !== id) });
  return on;
}

/** Añade favoritos (p. ej. traídos de otro dispositivo). Devuelve cuántos eran nuevos. */
export function mergeFavs(add: Favs): number {
  const f = current();
  const events = [...new Set([...f.events, ...add.events])];
  const venues = [...new Set([...f.venues, ...add.venues])];
  const added = events.length - f.events.length + venues.length - f.venues.length;
  if (added) save({ events, venues });
  return added;
}

export function onFavsChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  // Cambios hechos en otra pestaña
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { memory = null; fn(); }
  });
}

// Enlace para pasar favoritos a otro dispositivo: #fav=e.id1,id2;v.id3 (ids codificados)
export function encodeFavs(f: Favs): string {
  const part = (p: string, list: string[]) => (list.length ? `${p}.${list.map(encodeURIComponent).join(',')}` : '');
  return [part('e', f.events), part('v', f.venues)].filter(Boolean).join(';');
}

export function decodeFavs(s: string): Favs {
  const out: Favs = { events: [], venues: [] };
  for (const chunk of s.split(';')) {
    const [p, rest = ''] = [chunk.slice(0, 1), chunk.slice(2)];
    const ids = rest.split(',').map((x) => { try { return decodeURIComponent(x); } catch { return ''; } })
      .filter((x) => /^[a-z0-9-]+\/[\w.-]+$/i.test(x)).slice(0, 500);
    if (p === 'e') out.events = ids;
    if (p === 'v') out.venues = ids;
  }
  return out;
}

/** Activa todos los botones ♡ de la página: <button data-fav-kind="events" data-fav-id="granada/x"> */
export function initFavButtons(root: ParentNode = document) {
  const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('[data-fav-kind][data-fav-id]')];
  const paint = () => {
    for (const b of buttons()) {
      const on = isFav(b.dataset.favKind as FavKind, b.dataset.favId!);
      b.setAttribute('aria-pressed', String(on));
      const label = b.querySelector<HTMLElement>('[data-fav-label]');
      if (label) label.textContent = on ? b.dataset.labelOn! : b.dataset.labelOff!;
    }
  };
  document.addEventListener('click', (ev) => {
    const b = (ev.target as Element | null)?.closest<HTMLButtonElement>('[data-fav-kind][data-fav-id]');
    if (!b) return;
    ev.preventDefault();
    toggleFav(b.dataset.favKind as FavKind, b.dataset.favId!);
  });
  onFavsChange(paint);
  paint();
}
