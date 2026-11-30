import { seriesMoves } from './series.js';
import { crossThemes } from './themes.js';

/**
 * Relevé quotidien, produit par le code sans LLM, à partir d'une collecte complète.
 * Il sert d'entrée à la synthèse de Claude : borné, sourcé, données publiques uniquement.
 */
const RECENT_MS = 36 * 3_600_000;
const link = o => `[${o.title.replace(/[[\]]/g, '')}](${o.url})`;
const top = (items, sourcePrefix, n) => items.filter(o => o.source.startsWith(sourcePrefix)).slice(0, n);

const moveLine = m => `- ${m.series} (${m.zone}, ${m.period}) : ${m.previous} → ${m.value}${m.unit ? ` ${m.unit}` : ''} · z = ${m.z}`;
const themeLine = t => `- **${t.word}** — ${t.sources} éditeurs, zones ${t.zones.join(', ')} : ${t.examples.map(link).join(' · ')}`;

function bySource(items, prefix, perSource) {
  const groups = new Map();
  for (const o of items.filter(i => i.source.startsWith(prefix))) {
    groups.set(o.source, [...(groups.get(o.source) ?? []), o]);
  }
  return [...groups.entries()].map(([source, list]) => {
    const head = list.slice(0, perSource).map(o => o.title + (o.extra?.traffic ? ` (${o.extra.traffic})` : '')).join(' · ');
    return `- **${list[0].zone}** : ${head}`;
  });
}

export function buildDigest(results, sources, now = new Date()) {
  const all = results.flatMap(r => r.observations);
  const items = all.filter(o => o.kind === 'item');
  const recent = items.filter(o => o.published_at && now - Date.parse(o.published_at) <= RECENT_MS);
  const layerOf = new Map(sources.map(s => [s.id, s.layer]));
  const moves = seriesMoves(all).slice(0, 15);
  const themes = crossThemes(recent);
  const rules = recent.filter(o => layerOf.get(o.source) === 'reglementation').slice(0, 12);
  const ok = results.filter(r => r.ok).length;
  return [
    `# Relevé du ${now.toISOString().slice(0, 10)}`,
    `${ok}/${results.length} sources lues · ${recent.length} articles des dernières 36 h · ${moves.length} séries en mouvement`, '',
    '## Séries en mouvement inhabituel (|z| ≥ 2)',
    ...(moves.length ? moves.map(moveLine) : ['- Aucune.']),
    '', '## Thèmes transverses (≥ 4 éditeurs, ≥ 2 zones)',
    ...(themes.length ? themes.map(themeLine) : ['- Aucun.']),
    '', '## Ce que les gens cherchent (Google Trends)', ...bySource(items, 'google-trends-', 3),
    '', '## Ce que les gens lisent (Wikipédia, veille)', ...bySource(items, 'wikipedia-top-', 4),
    '', '## Ce que les gens téléchargent (App Store)', ...bySource(items, 'appstore-top-free-', 3),
    '', '## Nouvelles règles', ...(rules.length ? rules.map(o => `- ${o.zone} · ${link(o)}`) : ['- Aucune.']),
    '', '## Tech et capital',
    ...[...top(recent, 'hn-front', 5), ...top(recent, 'producthunt', 5), ...top(items, 'github-new-popular', 5),
      ...top(recent, 'crunchbase-news', 3), ...top(recent, 'sifted', 3)].map(o => `- ${link(o)}`),
    '', `Sources en échec : ${results.filter(r => !r.ok).map(r => `${r.id} (${r.error})`).join(', ') || 'aucune'}`, ''
  ].join('\n');
}
