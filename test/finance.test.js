import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBilan } from '../src/finance/bilan.js';
import { fetchSnapshot } from '../src/finance/registre.js';
import { fakeFetch } from './helpers.js';

const SNAPSHOT = {
  generated_at: '2026-11-30T08:00:00+00:00', currency: 'EUR',
  net_worth: { total: 42000, assets: 45000, liabilities: 3000, by_group: {}, by_account_type: {} },
  allocation: { total: 40000, by_class: { actions: { value: 30000, share_pct: 75 }, liquidites: { value: 10000, share_pct: 25 } } },
  savings_rate_3m: { income: 9000, expense: 6300, savings: 2700, rate_pct: 30, months: [] },
  target_allocation_gap: null,
  goals: [{ name: 'Apport résidence principale', priority: 1, target_amount: 30000, target_date: '2028-06-30',
    current: 9000, remaining: 21000, percent: 30, monthly_needed: 1050, reached: false }],
  regulatory_ceilings: [
    { type: 'livret_a', label: 'Livret A', basis: 'solde', ceiling: 22950, used: 21000, remaining: 1950, used_pct: 91.5 }
  ]
};
const route = body => ({ 'registre.test': { body: JSON.stringify(body), contentType: 'application/json' } });

test('le snapshot est lu avec le jeton Jarvis et sans texte libre', async () => {
  const fetchImpl = fakeFetch(route(SNAPSHOT));
  const snapshot = await fetchSnapshot({ baseUrl: 'https://registre.test/', token: 'secret', fetchImpl });
  assert.equal(fetchImpl.calls[0], 'https://registre.test/api/jarvis/snapshot');
  assert.equal(fetchImpl.inits[0].headers.authorization, 'Bearer secret');
  assert.equal(snapshot.goals[0].id, 'objectif-1');
  assert.ok(!JSON.stringify(snapshot).includes('Apport résidence'), 'le nom d’objectif ne part pas vers le LLM');
});

test('refus et configuration manquante donnent un code clair', async () => {
  await assert.rejects(fetchSnapshot({ baseUrl: 'https://registre.test' }), /REGISTRE_NOT_CONFIGURED/);
  const expired = fakeFetch({ 'registre.test': { status: 401 } });
  await assert.rejects(fetchSnapshot({ baseUrl: 'https://registre.test', token: 't', fetchImpl: expired }),
    /REGISTRE_TOKEN_EXPIRED_OR_INVALID/);
  const wrong = fakeFetch(route({ currency: 'USD' }));
  await assert.rejects(fetchSnapshot({ baseUrl: 'https://registre.test', token: 't', fetchImpl: wrong }), /REGISTRE_INVALID_RESPONSE/);
});

test('le bilan croise patrimoine, plafonds et contexte macro', async () => {
  const snapshot = await fetchSnapshot({ baseUrl: 'https://registre.test', token: 't', fetchImpl: fakeFetch(route(SNAPSHOT)) });
  const observations = [
    { kind: 'value', source: 'ecb-deposit-rate', period: '2026-06-11', value: 2.25 },
    { kind: 'value', source: 'ecb-deposit-rate', period: '2026-09-16', value: 2 }
  ];
  const md = renderBilan(snapshot, observations, new Date('2026-12-01T00:00:00Z'));
  assert.match(md, /# Bilan Finance — 2026-12/);
  assert.match(md, /taux \*\*30 %\*\*/);
  assert.match(md, /⚠ Livret A rempli à 91.5 %/);
  assert.match(md, /Taux de dépôt BCE : 2% \(2026-09-16\)/, 'la période la plus récente l’emporte');
  assert.match(md, /objectif-1 : 30 % atteint/);
  assert.match(md, /Non définie dans Registre/);
});

test('sans opérations dans Registre, la section épargne est omise plutôt qu’affichée à 0 €', () => {
  const empty = { ...SNAPSHOT, goals: [], savings_rate_3m: { income: 0, expense: 0, savings: 0, rate_pct: null, months: [] } };
  const md = renderBilan(empty, [], new Date('2026-12-01T00:00:00Z'));
  assert.doesNotMatch(md, /Épargne/);
  assert.match(md, /## Patrimoine/);
});
