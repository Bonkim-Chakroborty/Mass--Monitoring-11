import { format, isValid, parseISO } from 'date-fns';
import { formatDigits, formatMonthLabelLocale, type Language } from '../i18n/translations';

/**
 * Formats an ISO date string (YYYY-MM-DD) using date-fns with localized digits.
 */
export function formatDisplayDate(
  isoDate: string,
  lang: Language = 'en',
  pattern = 'dd MMM yyyy',
): string {
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return formatDigits(isoDate, lang);
  const formatted = format(parsed, pattern);
  return lang === 'bn' ? formatMonthLabelLocale(formatted, 'bn') : formatted;
}

/**
 * Formats an ISO timestamp for audit logs & activity feeds.
 */
export function formatAuditTimestamp(isoTimestamp: string, lang: Language = 'en'): string {
  const parsed = parseISO(isoTimestamp);
  if (!isValid(parsed)) return formatDigits(isoTimestamp, lang);
  const formatted = format(parsed, 'dd MMM yyyy, hh:mm a');
  return lang === 'bn' ? formatMonthLabelLocale(formatted, 'bn') : formatted;
}

/**
 * Returns today's ISO date key (YYYY-MM-DD) using date-fns.
 */
export function getIsoDateKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}
