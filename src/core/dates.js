const DAY_MS = 86_400_000;
const pad = n => String(n).padStart(2, '0');

/**
 * Remplace chaque `{d-N:FORMAT}` par la date UTC d'il y a N jours.
 * FORMAT combine YYYY, MM et DD, par exemple `{d-1:YYYY/MM/DD}`.
 */
export function expandDates(template, now = new Date()) {
  return template.replace(/\{d-(\d{1,3}):([YMD/-]+)\}/g, (_, days, format) => {
    const d = new Date(now.getTime() - Number(days) * DAY_MS);
    return format
      .replace('YYYY', String(d.getUTCFullYear()))
      .replace('MM', pad(d.getUTCMonth() + 1))
      .replace('DD', pad(d.getUTCDate()));
  });
}

/** Normalise une date (RFC 822, ISO 8601, AAAAMMJJTHHMMSSZ, epoch) en ISO, sinon null. */
export function toIso(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return new Date(value < 1e12 ? value * 1000 : value).toISOString();
  }
  const text = String(value).trim();
  const compact = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(text);
  const time = compact
    ? Date.UTC(+compact[1], +compact[2] - 1, +compact[3], +compact[4], +compact[5], +compact[6])
    : Date.parse(text);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export const isoDay = (date = new Date()) => date.toISOString().slice(0, 10);
