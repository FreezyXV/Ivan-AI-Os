import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDigest } from '../src/radar/digest.js';
import { seriesMoves } from '../src/radar/series.js';
import { crossThemes } from '../src/radar/themes.js';

const NOW = new Date('2026-11-30T07:00:00Z');
const value = (period, v) => ({ kind: 'value', source: 'ecb-x', series: 'X', zone: 'EA', period, value: v });
const item = (source, zone, title, hoursAgo = 2) => ({ kind: 'item', source, zone, title, url: `https://${source}.test/${title.length}`,
  published_at: new Date(NOW - hoursAgo * 3_600_000).toISOString() });

test('une variation inhabituelle d’une série est repérée, une variation ordinaire non', () => {
  const calm = [1, 1.1, 1.0, 1.1, 1.0, 1.1, 1.0].map((v, i) => value(`2026-0${i + 1}`, v));
  assert.deepEqual(seriesMoves(calm), []);
  const shock = [...calm, value('2026-08', 3)];
  const [move] = seriesMoves(shock);
  assert.equal(move.value, 3);
  assert.equal(move.previous, 1.0);
  assert.ok(move.z >= 2);
  assert.deepEqual(seriesMoves(calm.slice(0, 4)), [], 'trop peu de points pour juger');
});

test('un thème doit revenir chez au moins 4 éditeurs et dans 2 zones', () => {
  const items = [
    item('a', 'US', 'Layoffs spread across retail'), item('b', 'GB', 'Retail layoffs deepen'),
    item('c', 'FR', 'Vague de layoffs dans la tech'), item('d', 'DE', 'Layoffs bei Händlern'),
    item('e', 'US', 'Shortage of eggs'), item('f', 'US', 'Shortage of eggs again')
  ];
  const themes = crossThemes(items);
  assert.equal(themes[0].word, 'layoffs');
  assert.equal(themes[0].sources, 4);
  assert.ok(!themes.some(t => t.word === 'shortage'), 'un seul pays et deux éditeurs : pas un thème');
});

test('le relevé est borné aux 36 dernières heures et liste les sources en échec', () => {
  const results = [
    { id: 'a', ok: true, observations: [item('a', 'US', 'Fresh layoffs news'), item('a', 'US', 'Old layoffs story', 60)] },
    { id: 'down', ok: false, error: 'HTTP_429', observations: [] }
  ];
  const md = buildDigest(results, [{ id: 'a', layer: 'actualite' }, { id: 'down', layer: 'macro' }], NOW);
  assert.match(md, /1\/2 sources lues · 1 articles des dernières 36 h/);
  assert.match(md, /down \(HTTP_429\)/);
});
