import type { PartialDate } from '@/data/cv';
import { text } from '@/data/text';
import type { Lang } from '@/lib/i18n/languages';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Formats `YYYY-MM` as "May 2022", or "mayo de 2022" in Spanish, and leaves `YYYY` as is. */
export function formatPartialDate(date: PartialDate, lang: Lang = 'en'): string {
  const [year, month] = date.split('-');
  if (!month) return year;
  return lang === 'es' ? `${MESES[Number(month) - 1]} de ${year}` : `${MONTHS[Number(month) - 1]} ${year}`;
}

/** Between two dates. Spaced in Spanish, where each date has several words. */
export const RANGE_DASH: Record<Lang, string> = { en: '–', es: ' – ' };

/**
 * Formats a date range as "May 2022–Aug 2026", or "mayo de 2022 – agosto de 2026" in Spanish.
 * `end: null` renders "Present"; an omitted `end` renders the start date alone.
 */
export function formatDateRange(start: PartialDate, end?: PartialDate | null, lang: Lang = 'en'): string {
  if (end === undefined) return formatPartialDate(start, lang);
  return `${formatPartialDate(start, lang)}${RANGE_DASH[lang]}${end === null ? text[lang].present : formatPartialDate(end, lang)}`;
}

/** Formats `YYYY-MM-DD` as "Nov 10, 2026", or "10 de noviembre de 2026" in Spanish. */
export function formatDay(date: string, lang: Lang = 'en'): string {
  const [year, month, day] = date.split('-');
  if (lang === 'es') return `${Number(day)} de ${MESES[Number(month) - 1]} de ${year}`;
  return `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
}
