import type { Lang } from './config';
import type { EventItem } from './data';
import { locales, t } from './i18n';

/** AAAA-MM-DD en la zona horaria de la ciudad. */
export const dayKey = (d: Date, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d);

export function priceLabel(e: EventItem, lang: Lang): string {
  const s = t(lang);
  if (e.price.free === true) return s.free;
  if (e.price.free === false) return e.price.text ?? (e.price.min != null ? `${e.price.min} €` : s.priceUnknown);
  return s.priceUnknown;
}

/** '1' gratis, '0' de pago, '?' desconocido (para los filtros del navegador). */
export const freeFlag = (e: EventItem) => (e.price.free === true ? '1' : e.price.free === false ? '0' : '?');

export function timeLabel(e: EventItem, lang: Lang, tz: string): string | null {
  if (e.all_day) return null;
  return new Intl.DateTimeFormat(locales[lang], { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(e.start));
}

export function dayLabel(key: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locales[lang], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${key}T12:00:00Z`));
}

export function shortDate(iso: string, lang: Lang, tz: string): string {
  return new Intl.DateTimeFormat(locales[lang], { day: 'numeric', month: 'short', timeZone: tz }).format(new Date(iso));
}

/** Evento de varios días (exposiciones, ciclos): empieza y acaba en días distintos. */
export const isMultiDay = (e: EventItem, tz: string) =>
  !!e.end && dayKey(new Date(e.start), tz) !== dayKey(new Date(e.end), tz);

export function weekday(iso: string, lang: Lang, tz: string): string {
  return new Intl.DateTimeFormat(locales[lang], { weekday: 'long', timeZone: tz }).format(new Date(iso));
}
