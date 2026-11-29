import { fail } from '../core/errors.js';

/** Valeur au chemin pointé (`a.b.0.c`) ; un chemin vide renvoie l'objet. */
export function getPath(object, path) {
  if (!path) return object;
  return String(path).split('.').reduce((value, key) => (value === null || value === undefined ? undefined : value[key]), object);
}

/** Nombre ou NaN : `null`, vide et absent ne deviennent jamais 0. */
const toNumber = value => (value === null || value === undefined || value === '' ? NaN : Number(value));

/**
 * Une spécification est soit un chemin (`title`), soit un gabarit (`https://x/{id}`).
 * Dans un gabarit d'URL, chaque valeur insérée est encodée.
 */
function pick(item, spec, { encode = false } = {}) {
  if (spec === undefined) return undefined;
  if (!spec.includes('{')) return getPath(item, spec);
  return spec.replace(/\{([^}]+)\}/g, (_, path) => {
    const value = getPath(item, path);
    if (value === undefined || value === null) return '';
    return encode ? encodeURIComponent(String(value)) : String(value);
  });
}

/**
 * Adaptateur JSON déclaratif. `map.items` pointe la liste ; avec `series` et `value`,
 * chaque élément devient une valeur de série, sinon un article (title/url/date/summary/metric).
 */
export function parseJson(text, map) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail('JSON_INVALID');
  }
  const items = getPath(data, map.items);
  if (!Array.isArray(items)) fail('JSON_ITEMS_MISSING');
  const isSeries = map.series !== undefined && map.value !== undefined;
  return items.map(item =>
    isSeries
      ? { series: String(pick(item, map.series) ?? ''), period: pick(item, map.period), value: toNumber(pick(item, map.value)) }
      : {
          title: String(pick(item, map.title) ?? ''),
          url: pick(item, map.url, { encode: true }),
          published: pick(item, map.date) ?? null,
          summary: String(pick(item, map.summary) ?? ''),
          ...(map.metric ? { metric: toNumber(pick(item, map.metric)) } : {})
        }
  );
}
