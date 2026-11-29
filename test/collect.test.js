import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { collectAll, collectSource, normalize } from '../src/sources/collect.js';
import { loadSeen, saveObservations } from '../src/sources/store.js';
import { renderReport, verifySources } from '../src/sources/verify.js';
import { fakeFetch, source } from './helpers.js';

const NOW = new Date('2026-11-29T10:00:00Z');
const RSS = '<rss><channel><item><title>Main_Page</title><link>https://a.test/0</link></item>'
  + '<item><title>Un</title><link>https://a.test/1</link></item>'
  + '<item><title>Deux</title><link>/relatif/2</link></item>'
  + '<item><title>Trois</title><link>javascript:alert(1)</link></item></channel></rss>';

test('une source de flux donne des observations normalisées ; exclusions et liens non web écartés', async () => {
  const fetchImpl = fakeFetch({ 'example.org': { body: RSS } });
  const result = await collectSource(source({ exclude: '^Main_Page$' }), { fetchImpl, now: NOW });
  assert.equal(result.ok, true);
  assert.deepEqual(result.observations.map(o => [o.title, o.url]), [['Un', 'https://a.test/1'], ['Deux', 'https://example.org/relatif/2']]);
  const [o] = result.observations;
  assert.equal(o.kind, 'item');
  assert.equal(o.zone, 'WORLD');
  assert.equal(o.fetched_at, NOW.toISOString());
  assert.match(o.id, /^[a-f0-9]{64}$/);
});

test('une panne reste locale à sa source, avec un code lisible', async () => {
  const result = await collectSource(source(), { fetchImpl: fakeFetch({ 'example.org': { status: 500 } }), now: NOW });
  assert.deepEqual({ ok: result.ok, error: result.error, n: result.observations.length }, { ok: false, error: 'HTTP_500', n: 0 });
});

test('les séries gardent leurs dernières périodes ; un comptage sans période prend le jour de collecte', async () => {
  const fred = 'date,X\n2026-01-01,1\n2026-02-01,2\n2026-03-01,3\n';
  const fetchImpl = fakeFetch({ 'example.org': { body: fred } });
  const series = await collectSource(source({ adapter: 'fred', series: 'X', limit: 2 }), { fetchImpl, now: NOW });
  assert.deepEqual(series.observations.map(o => o.period), ['2026-02-01', '2026-03-01']);
  const counted = normalize(source(), { series: 'bodacc-7j:Ventes', value: 12 }, NOW.toISOString());
  assert.equal(counted.period, '2026-11-29');
});

test('les dates du gabarit d’URL sont résolues au moment de la collecte', async () => {
  const fetchImpl = fakeFetch({ 'example.org': { body: RSS } });
  await collectSource(source({ url: 'https://example.org/top/{d-2:YYYY/MM/DD}' }), { fetchImpl, now: NOW });
  assert.equal(fetchImpl.calls[0], 'https://example.org/top/2026/11/27');
});

test('collecte globale : sources prévues ignorées, pause de politesse par hôte, ordre conservé', async () => {
  const waits = [];
  const sources = [
    source({ id: 'a1', url: 'https://a.test/1', pace_ms: 6000 }), source({ id: 'b1', url: 'https://b.test/1' }),
    source({ id: 'a2', url: 'https://a.test/2' }), source({ id: 'p', status: 'planned', url: undefined })
  ];
  const fetchImpl = fakeFetch({ 'a.test': { body: RSS }, 'b.test': { body: RSS } });
  const results = await collectAll(sources, { fetchImpl, now: NOW, wait: async ms => waits.push(ms) });
  assert.deepEqual(results.map(r => r.id), ['a1', 'b1', 'a2']);
  assert.deepEqual(waits, [6000], 'une seule pause, entre les deux appels au même hôte');
});

test('le stockage n’ajoute que le nouveau et purge l’index au-delà de 45 jours', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'jarvis-store-'));
  try {
    const o = id => ({ id, kind: 'item', title: id });
    const seen = loadSeen(dir, NOW);
    assert.equal(saveObservations(dir, [o('x'), o('y')], seen, NOW), 2);
    assert.equal(saveObservations(dir, [o('y'), o('z')], loadSeen(dir, NOW), NOW), 1);
    const lines = readFileSync(path.join(dir, 'observations', '2026-11-29.jsonl'), 'utf8').trim().split('\n');
    assert.deepEqual(lines.map(l => JSON.parse(l).id), ['x', 'y', 'z']);
    assert.equal(loadSeen(dir, new Date('2027-02-01T00:00:00Z')).size, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('une limitation de débit est relancée une fois, après la pause demandée', async () => {
  const waits = [];
  const wait = async ms => waits.push(ms);
  const limited = { status: 429, headers: { 'retry-after': '2' } };
  const ok = await collectSource(source(), { fetchImpl: fakeFetch({ 'example.org': [limited, { body: RSS }] }), now: NOW, wait });
  assert.equal(ok.ok, true);
  assert.deepEqual(waits, [2000]);
  const ko = await collectSource(source(), { fetchImpl: fakeFetch({ 'example.org': [limited] }), now: NOW, wait });
  assert.equal(ko.error, 'HTTP_429', 'une seule relance');
});

test('un flux dont le dernier article est trop ancien est signalé périmé', async () => {
  const old = '<rss><channel><item><title>Vieux</title><link>https://a.test/v</link>'
    + '<pubDate>Tue, 30 Jan 2024 10:00:00 GMT</pubDate></item></channel></rss>';
  const [row] = await verifySources([source()], { fetchImpl: fakeFetch({ 'example.org': { body: old } }), now: NOW, wait: async () => {} });
  assert.deepEqual([row.ok, row.error], [false, 'STALE (2024-01-30)']);
  const [tolerant] = await verifySources([source({ max_age_days: 2000 })],
    { fetchImpl: fakeFetch({ 'example.org': { body: old } }), now: NOW, wait: async () => {} });
  assert.equal(tolerant.ok, true);
});

test('le rapport de vérification signale les sources vides ou en échec', async () => {
  const sources = [
    source({ id: 'ok' }), source({ id: 'vide', url: 'https://empty.test/' }), source({ id: 'ko', url: 'https://down.test/' })
  ];
  const rows = await verifySources(sources,
    { fetchImpl: fakeFetch({ 'example.org': { body: RSS }, 'empty.test': { body: '<rss></rss>' } }), now: NOW, wait: async () => {} });
  assert.deepEqual(rows.map(r => [r.id, r.ok, r.error]),
    [['ok', true, null], ['vide', false, 'EMPTY'], ['ko', false, 'HTTP_UNREACHABLE']]);
  assert.match(renderReport(rows), /1\/3 opérationnelles/);
});
