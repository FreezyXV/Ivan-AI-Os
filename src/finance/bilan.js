/**
 * Bilan Finance mensuel : patrimoine réel (Registre) croisé avec le contexte macro collecté.
 * Faits uniquement, aucune recommandation d'achat : la lecture est laissée au LLM et à Ivan.
 */
const eur = value => `${Math.round(value).toLocaleString('fr-FR')} €`;
const CEILING_ALERT_PCT = 80;

/** Indicateurs macro suivis, pris dans les dernières observations collectées. */
export const MACRO = [
  ['ecb-deposit-rate', 'Taux de dépôt BCE', '%'],
  ['ecb-hicp-headline', 'Inflation zone euro', '%'],
  ['dbn-fr-unemployment', 'Chômage France', '%'],
  ['ecb-eurusd', 'EUR/USD', ''],
  ['fred-brent', 'Pétrole Brent', ' $'],
  ['kraken-btc', 'Bitcoin', ' €']
];

/** Dernière valeur (période la plus récente) de chaque source suivie. */
export function latestValues(observations) {
  const latest = new Map();
  for (const o of observations) {
    if (o.kind !== 'value') continue;
    const current = latest.get(o.source);
    if (!current || o.period > current.period) latest.set(o.source, o);
  }
  return latest;
}

export function renderBilan(snapshot, observations = [], now = new Date()) {
  const nw = snapshot.net_worth;
  const s = snapshot.savings_rate_3m;
  const latest = latestValues(observations);
  const alerts = (snapshot.regulatory_ceilings ?? [])
    .filter(c => c.used_pct >= CEILING_ALERT_PCT)
    .map(c => `${c.label} rempli à ${c.used_pct} % (reste ${eur(c.remaining)})`);
  const lines = [
    `# Bilan Finance — ${now.toISOString().slice(0, 7)}`, '',
    '## Patrimoine',
    `- Net : **${eur(nw.total)}** (actifs ${eur(nw.assets)}, dettes ${eur(nw.liabilities)})`,
    ...Object.entries(snapshot.allocation?.by_class ?? {}).map(([cls, v]) => `- ${cls} : ${eur(v.value)} (${v.share_pct} %)`),
    // Ivan n'importe pas ses relevés : sans opérations, le taux d'épargne n'est pas suivi (et non « 0 € »).
    ...(s.income || s.expense
      ? ['', '## Épargne (3 derniers mois)', `- Revenus ${eur(s.income)}, dépenses ${eur(s.expense)}, épargne ${eur(s.savings)}`
        + (s.rate_pct === null ? '' : ` — taux **${s.rate_pct} %**`)]
      : []),
    '', '## Allocation cible',
    snapshot.target_allocation_gap
      ? Object.entries(snapshot.target_allocation_gap.by_class).map(([cls, g]) =>
        `- ${cls} : ${g.actual_pct} % pour ${g.target_pct} % visés (écart ${g.gap_pct > 0 ? '+' : ''}${g.gap_pct} pts)`).join('\n')
      : '- Non définie dans Registre (à saisir pour activer le rééquilibrage).',
    '', '## Objectifs',
    ...(snapshot.goals.length
      ? snapshot.goals.map(g => `- ${g.id} : ${g.percent} % atteint, reste ${eur(g.remaining)}`
        + (g.monthly_needed ? `, soit ${eur(g.monthly_needed)}/mois` : '') + (g.target_date ? ` avant le ${g.target_date}` : ''))
      : ['- Aucun objectif.']),
    '', '## Plafonds réglementaires',
    ...(alerts.length ? alerts.map(a => `- ⚠ ${a}`) : ['- Aucune enveloppe au-delà de 80 %.']),
    '', '## Contexte macro (dernière valeur collectée)',
    ...MACRO.map(([id, label, unit]) => {
      const o = latest.get(id);
      return `- ${label} : ${o ? `${o.value}${unit} (${o.period})` : 'non disponible'}`;
    }),
    '', 'Faits seulement : aucune recommandation d’achat ni de vente.', ''
  ];
  return lines.join('\n');
}
