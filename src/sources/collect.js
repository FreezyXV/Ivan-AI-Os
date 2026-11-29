import { codeOf } from '../core/errors.js';
import { expandDates, toIso } from '../core/dates.js';
import { sha256 } from '../core/hash.js';
import { fetchText, sleep } from '../core/http.js';
import { truncate } from '../core/text.js';
import { parseFeed } from './feed.js';
import { parseJson } from './json.js';
import { parseDbnomics, parseEcb, parseFred, parseKraken } from './series.js';

const PARSERS = {
  feed: (text, source) => parseFeed(text, { extras: source.extras }),
  json: (text, source) => parseJson(text, source.map),
  ecb: parseEcb,
  dbnomics: parseDbnomics,
  fred: parseFred,
  kraken: parseKraken
};

const DEFAULT_LIMIT = 50;
const FEED_ACCEPT = 'application/rss+xml, application/atom+xml, text/xml, */*';
const DEFAULT_PACE_MS = 1_000;

/** Lien absolu http(s) ; un lien relatif est résolu par rapport à la source. Sinon null. */
function webUrl(link, base) {
  if (typeof link !== 'string' || !link.trim()) return null;
  try {
    const url = new URL(link.trim(), base);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Observation commune à toutes les sources : un article daté ou une valeur de série. */
export function normalize(source, raw, fetchedAt) {
  const base = { source: source.id, zone: source.zone, layer: source.layer, lang: source.lang, fetched_at: fetchedAt };
  if ('series' in raw) {
    // Une valeur agrégée sans période propre (comptage glissant) prend le jour de collecte.
    const period = raw.period ? String(raw.period) : fetchedAt.slice(0, 10);
    if (!Number.isFinite(raw.value)) return null;
    return {
      id: sha256(`${source.id}|${raw.series}|${period}`),
      kind: 'value', ...base, series: raw.series, period, value: raw.value,
      ...(source.unit ? { unit: source.unit } : {})
    };
  }
  const url = webUrl(raw.url, source.url);
  if (!raw.title || !url) return null;
  return {
    id: sha256(`${source.id}|${url}`),
    kind: 'item', ...base,
    title: truncate(raw.title, 300),
    url,
    published_at: toIso(raw.published),
    summary: truncate(raw.summary ?? '', 400),
    ...(Number.isFinite(raw.metric) ? { metric: raw.metric } : {}),
    ...(raw.extra ? { extra: raw.extra } : {})
  };
}

/** Collecte une source ; une panne reste locale à cette source. */
export async function collectSource(source, { fetchImpl = fetch, now = new Date(), wait = sleep } = {}) {
  const url = expandDates(source.url, now);
  try {
    const accept = source.adapter === 'feed' ? FEED_ACCEPT : '*/*';
    const text = await fetchText(url, { fetchImpl, accept, timeoutMs: source.timeout_ms, wait });
    const exclude = source.exclude ? new RegExp(source.exclude) : null;
    const raw = PARSERS[source.adapter](text, source).filter(entry => !exclude || !exclude.test(entry.title ?? ''));
    const fetchedAt = now.toISOString();
    const limit = source.limit ?? DEFAULT_LIMIT;
    const observations = raw.map(entry => normalize(source, entry, fetchedAt)).filter(Boolean);
    // Les séries gardent leurs dernières périodes, les flux leurs premiers (plus récents) articles.
    const kept = observations[0]?.kind === 'value' ? observations.slice(-limit) : observations.slice(0, limit);
    return { id: source.id, ok: true, parsed: raw.length, observations: kept };
  } catch (error) {
    return { id: source.id, ok: false, error: codeOf(error, 'PARSE_FAILED'), observations: [] };
  }
}

/**
 * Collecte toutes les sources actives. Les hôtes sont traités en parallèle (borné),
 * les sources d'un même hôte en série avec une pause de politesse (`pace_ms`).
 */
export async function collectAll(sources, { fetchImpl = fetch, now = new Date(), concurrency = 6, wait = sleep } = {}) {
  const byHost = new Map();
  for (const source of sources.filter(s => s.status === 'active')) {
    const host = new URL(source.url).host;
    byHost.set(host, [...(byHost.get(host) ?? []), source]);
  }
  const queues = [...byHost.values()];
  const results = [];
  const worker = async () => {
    for (let queue = queues.shift(); queue; queue = queues.shift()) {
      for (const [index, source] of queue.entries()) {
        if (index > 0) await wait(Math.max(...queue.map(s => s.pace_ms ?? DEFAULT_PACE_MS)));
        results.push(await collectSource(source, { fetchImpl, now, wait }));
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, queues.length) }, worker));
  const order = new Map(sources.map((s, i) => [s.id, i]));
  return results.sort((a, b) => order.get(a.id) - order.get(b.id));
}
