import { fail } from '../core/errors.js';

const parse = text => {
  try {
    return JSON.parse(text);
  } catch {
    return fail('JSON_INVALID');
  }
};

/** BCE, format SDMX `jsondata` : une valeur par période de la première série. */
export function parseEcb(text, { series }) {
  const data = parse(text);
  const observations = Object.values(data.dataSets?.[0]?.series ?? {})[0]?.observations;
  const periods = data.structure?.dimensions?.observation?.[0]?.values;
  if (!observations || !Array.isArray(periods)) fail('ECB_INVALID');
  return Object.entries(observations).map(([index, [value]]) => ({ series, period: periods[index]?.id, value }));
}

/** DBnomics (agrégateur de ~90 fournisseurs) : tableaux parallèles `period` / `value`. */
export function parseDbnomics(text, { series }) {
  const doc = parse(text).series?.docs?.[0];
  if (!Array.isArray(doc?.period) || !Array.isArray(doc?.value)) fail('DBNOMICS_INVALID');
  return doc.period.map((period, i) => ({ series, period, value: doc.value[i] }));
}

/** FRED, export CSV public `fredgraph.csv` (sans clé) : lignes date,valeur. */
export function parseFred(text, { series }) {
  const rows = text.trim().split(/\r?\n/);
  if (rows.length < 2 || !/date/i.test(rows[0])) fail('FRED_INVALID');
  return rows.slice(1).map(row => {
    const [period, value] = row.split(',');
    return { series, period, value: value === '' || value === '.' ? NaN : Number(value) };
  });
}

/** Kraken OHLC : clôtures quotidiennes, sans la bougie du jour encore en formation. */
export function parseKraken(text, { series }) {
  const data = parse(text);
  if (data.error?.length) fail('KRAKEN_ERROR');
  const key = Object.keys(data.result ?? {}).find(k => k !== 'last');
  const rows = data.result?.[key];
  if (!Array.isArray(rows)) fail('KRAKEN_INVALID');
  const committed = Number(data.result.last);
  const closed = committed > 0 ? rows.filter(row => Number(row[0]) <= committed) : rows.slice(0, -1);
  return closed.map(row => ({
    series,
    period: new Date(Number(row[0]) * 1000).toISOString().slice(0, 10),
    value: Number(row[4])
  }));
}
