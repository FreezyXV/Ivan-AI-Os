import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYERS, loadCatalog, sourceErrors, summarize, validateCatalog } from '../src/sources/catalog.js';
import { source } from './helpers.js';

test('le catalogue réel est valide et couvre le monde entier, pas seulement la France', () => {
  const { sources } = loadCatalog();
  const summary = summarize(sources);
  assert.ok(summary.status.active >= 140, `${summary.status.active} sources actives`);
  assert.match(sourceErrors(source({ timeout_ms: 500 })).join(), /timeout_ms/);
  assert.ok(Object.keys(summary.zone).length >= 20, 'au moins 20 zones');
  for (const zone of ['WORLD', 'EU', 'US', 'CN', 'IN', 'JP', 'UA', 'RO', 'MD', 'RU', 'BR', 'NG', 'LATAM', 'AFRICA', 'ASIA', 'MENA']) {
    assert.ok(summary.zone[zone] > 0, `zone ${zone} couverte`);
  }
  assert.ok((summary.zone.FR ?? 0) / summary.total < 0.15,
    'la France reste minoritaire : elle est le lieu de transposition, pas la seule source');
  for (const layer of LAYERS) assert.ok(summary.layer[layer] > 0, `couche ${layer} couverte`);
});

test('règles du catalogue', () => {
  assert.deepEqual(sourceErrors(source()), []);
  assert.match(sourceErrors(source({ url: 'http://x.test' })).join(), /HTTPS/);
  assert.match(sourceErrors(source({ zone: 'MARS' })).join(), /zone inconnue/);
  assert.match(sourceErrors(source({ adapter: 'json' })).join(), /map.items/);
  assert.match(sourceErrors(source({ adapter: 'ecb' })).join(), /series requis/);
  assert.match(sourceErrors(source({ key_required: true })).join(), /planned/);
  assert.deepEqual(sourceErrors(source({ status: 'planned', url: undefined, adapter: 'json', key_required: true })), []);
  assert.match(sourceErrors(source({ exclude: '(' })).join(), /exclude/);
  assert.match(validateCatalog({ version: 2, sources: [source(), source()] }).join(), /double/);
});
