import { Event } from '../../core/models/event.models';

export const CURRENCY_CODE = 'INR';

/**
 * Backend serializes LocalDateTime in UTC without a trailing 'Z' or offset.
 * Append 'Z' when missing so JavaScript Date parses it as UTC rather than local time.
 */
export function ensureUtcIso(utcIso: string): string {
  if (!utcIso) {
    return utcIso;
  }
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(utcIso);
  return hasTimezone ? utcIso : `${utcIso}Z`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: CURRENCY_CODE,
  }).format(amount);
}

export function formatEventDate(utcIso: string, timeZone?: string): string {
  const date = new Date(ensureUtcIso(utcIso));
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

export function hasStarted(utcIso: string, now: Date = new Date()): boolean {
  return new Date(ensureUtcIso(utcIso)).getTime() <= now.getTime();
}

export function isSoldOut(event: Pick<Event, 'seatsAvailable'>): boolean {
  return event.seatsAvailable <= 0;
}

export function localInputToUtcIso(localDateTime: string): string {
  if (!localDateTime) return '';
  const date = new Date(localDateTime);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`
  );
}

export function utcIsoToLocalInput(utcIso: string): string {
  if (!utcIso) return '';
  const date = new Date(ensureUtcIso(utcIso));
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
