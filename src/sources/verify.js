import { collectAll } from './collect.js';

/** Contrôle de chaque source active : joignable, lisible, combien d'éléments, fraîcheur. */
export async function verifySources(sources, options = {}) {
  const results = await collectAll(sources, options);
  const byId = new Map(sources.map(s => [s.id, s]));
  return results.map(result => {
    const source = byId.get(result.id);
    const dates = result.observations.map(o => o.published_at ?? o.period).filter(Boolean).sort();
    return {
      id: result.id, zone: source.zone, layer: source.layer, ok: result.ok && result.observations.length > 0,
      count: result.observations.length, newest: dates.at(-1) ?? null,
      error: result.ok ? (result.observations.length ? null : 'EMPTY') : result.error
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
