import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const CATALOG_PATH = fileURLToPath(new URL('../../config/sources.json', import.meta.url));

export const ZONES = [
  'WORLD', 'EU', 'EA', 'FR', 'DE', 'GB', 'ES', 'IT', 'PL', 'RO', 'MD', 'UA', 'RU', 'CH',
  'US', 'CA', 'BR', 'MX', 'LATAM', 'JP', 'CN', 'IN', 'ASIA', 'NG', 'AFRICA', 'MENA'
];
export const LAYERS = [
  'macro', 'marches', 'entreprises', 'marches-publics', 'reglementation',
  'comportements', 'societe', 'tech-capital', 'actualite'
];
export const RELIABILITY = ['officielle', 'presse', 'communaute', 'agregateur', 'marche'];
export const ADAPTERS = ['feed', 'json', 'ecb', 'dbnomics', 'fred', 'kraken'];
export const STATUSES = ['active', 'planned'];
const SERIES_ADAPTERS = new Set(['ecb', 'dbnomics', 'fred', 'kraken']);

/** Vérifie une source du catalogue ; renvoie la liste des erreurs (vide si valide). */
export function sourceErrors(source) {
  const errors = [];
  const need = (condition, message) => condition || errors.push(message);
  need(/^[a-z0-9][a-z0-9-]{1,60}$/.test(source.id ?? ''), 'id invalide');
  for (const field of ['name', 'publisher']) need(typeof source[field] === 'string' && source[field].trim(), `${field} manquant`);
  need(ZONES.includes(source.zone), `zone inconnue : ${source.zone}`);
  need(LAYERS.includes(source.layer), `couche inconnue : ${source.layer}`);
  need(/^[a-z]{2}$/.test(source.lang ?? ''), 'lang invalide (code ISO à 2 lettres)');
  need(RELIABILITY.includes(source.reliability), `fiabilité inconnue : ${source.reliability}`);
  need(ADAPTERS.includes(source.adapter), `adaptateur inconnu : ${source.adapter}`);
  need(STATUSES.includes(source.status), `statut inconnu : ${source.status}`);
  if (source.status === 'active') {
    need(typeof source.url === 'string' && source.url.startsWith('https://'), 'url HTTPS requise');
    need(!source.key_required, 'une source à clé reste planned tant que le secret n’est pas provisionné');
    if (source.adapter === 'json') need(typeof source.map?.items === 'string', 'map.items requis pour json');
    if (SERIES_ADAPTERS.has(source.adapter)) need(typeof source.series === 'string' && source.series, 'series requis');
  }
  if (source.exclude !== undefined) {
    try { new RegExp(source.exclude); } catch { errors.push('exclude : expression régulière invalide'); }
  }
  const between = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  if (source.timeout_ms !== undefined) need(between(source.timeout_ms, 1000, 120_000), 'timeout_ms entre 1000 et 120000');
  if (source.pace_ms !== undefined) need(between(source.pace_ms, 0, 60_000), 'pace_ms entre 0 et 60000');
  if (source.max_age_days !== undefined) need(between(source.max_age_days, 1, 3650), 'max_age_days entre 1 et 3650');
  if (source.limit !== undefined) need(Number.isInteger(source.limit) && source.limit > 0 && source.limit <= 200, 'limit entre 1 et 200');
  return errors;
}

export function validateCatalog(catalog) {
  const errors = [];
  if (catalog?.version !== 2 || !Array.isArray(catalog.sources)) return ['catalogue : version 2 et liste sources attendues'];
  const ids = new Set();
  for (const source of catalog.sources) {
    if (ids.has(source.id)) errors.push(`${source.id} : id en double`);
    ids.add(source.id);
    for (const error of sourceErrors(source)) errors.push(`${source.id ?? '?'} : ${error}`);
  }
  return errors;
}

export function loadCatalog(path = CATALOG_PATH) {
  const catalog = JSON.parse(readFileSync(path, 'utf8'));
  const errors = validateCatalog(catalog);
  if (errors.length) throw new Error(`Catalogue invalide :\n${errors.join('\n')}`);
  return catalog;
}

/** Répartition des sources par statut, zone et couche. */
export function summarize(sources) {
  const count = key => sources.reduce((acc, source) => ({ ...acc, [source[key]]: (acc[source[key]] ?? 0) + 1 }), {});
  return { total: sources.length, status: count('status'), zone: count('zone'), layer: count('layer') };
}
