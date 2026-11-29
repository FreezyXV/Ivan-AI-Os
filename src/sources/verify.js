import { collectAll } from './collect.js';

const DEFAULT_MAX_AGE_DAYS = 45;

/** Raison d'échec d'une source joignable : vide, rien de retenu, ou articles trop anciens. */
function problemOf(result, source, newestItem, now) {
  if (!result.ok) return result.error;
  if (!result.observations.length) return result.parsed ? `EMPTY_AFTER_FILTER (${result.parsed} lus)` : 'EMPTY';
  const maxAge = (source.max_age_days ?? DEFAULT_MAX_AGE_DAYS) * 86_400_000;
  if (newestItem && now - Date.parse(newestItem) > maxAge) return `STALE (${newestItem.slice(0, 10)})`;
  return null;
}

/** Contrôle de chaque source active : joignable, lisible, combien d'éléments, fraîcheur. */
export async function verifySources(sources, options = {}) {
  const now = options.now ?? new Date();
  const results = await collectAll(sources, { ...options, now });
  const byId = new Map(sources.map(s => [s.id, s]));
  return results.map(result => {
    const source = byId.get(result.id);
    const items = result.observations.map(o => o.published_at).filter(Boolean).sort();
    const dates = result.observations.map(o => o.published_at ?? o.period).filter(Boolean).sort();
    const error = problemOf(result, source, items.at(-1), now);
    return {
      id: result.id, zone: source.zone, layer: source.layer, ok: error === null,
      count: result.observations.length, newest: dates.at(-1) ?? null, error
    };
  });
}

export function renderReport(rows) {
  const ok = rows.filter(r => r.ok).length;
  const lines = [
    `# Vérification des sources — ${ok}/${rows.length} opérationnelles`, '',
    '| Source | Zone | Couche | État | Éléments | Plus récent |', '|---|---|---|---|---|---|',
    ...rows.map(r => `| ${r.id} | ${r.zone} | ${r.layer} | ${r.ok ? 'OK' : `ÉCHEC ${r.error}`} | ${r.count} | ${r.newest ?? '—'} |`)
  ];
  return `${lines.join('\n')}\n`;
}
