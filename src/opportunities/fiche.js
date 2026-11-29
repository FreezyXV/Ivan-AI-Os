/**
 * Fiche opportunité au format « chaîne d'effets » :
 * phénomène (n'importe où dans le monde) → précédents → projection → comportements → besoins
 * → solutions → transposition en France → test.
 */
export const FORMES = [
  'service', 'service-local', 'app-saas', 'marketplace', 'produit-physique', 'abonnement',
  'contenu-media', 'formation-communaute', 'agence', 'reprise-entreprise', 'autre'
];
export const CAPITAL = ['moins-1k', '1k-10k', 'plus-10k'];
export const TENDANCES = ['hausse', 'stable', 'baisse'];
export const CRITERES = ['phenomene', 'besoin', 'paiement', 'timing', 'faisabilite', 'concurrence'];
export const CHOIX = ['creuser', 'surveiller', 'ecarter'];
/** Ivan vit en France : un signal mondial ne vaut que transposé au marché français. */
export const PRESENCE_FRANCE = ['absent', 'emergent', 'installe'];

const filled = value => typeof value === 'string' && value.trim().length > 0;
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
const isScore = value => Number.isInteger(value) && value >= 0 && value <= 5;

export function validateFiche(fiche) {
  const errors = [];
  const need = (condition, message) => condition || errors.push(message);
  const texts = (object, keys, prefix) => keys.forEach(k => need(filled(object?.[k]), `${prefix}.${k} manquant`));

  need(fiche?.version === 1, 'version 1 attendue');
  need(/^[a-z0-9-]{3,80}$/.test(fiche?.id ?? ''), 'id invalide (slug)');
  need(isDay(fiche?.date), 'date AAAA-MM-JJ attendue');

  const p = fiche?.phenomene;
  texts(p, ['titre', 'horizon'], 'phenomene');
  need(isScore(p?.confiance) && p.confiance >= 1, 'phenomene.confiance entre 1 et 5');
  need(TENDANCES.includes(p?.tendance), `phenomene.tendance parmi ${TENDANCES.join(', ')}`);
  need(Array.isArray(p?.zones) && p.zones.length > 0, 'phenomene.zones requis');

  texts(fiche?.constat, ['texte'], 'constat');
  const sources = fiche?.constat?.sources;
  need(Array.isArray(sources) && sources.length > 0, 'constat.sources : au moins une source');
  for (const [i, s] of (sources ?? []).entries()) {
    need(typeof s?.url === 'string' && s.url.startsWith('https://'), `constat.sources[${i}].url HTTPS`);
    need(filled(s?.editeur), `constat.sources[${i}].editeur manquant`);
    need(isDay(s?.date), `constat.sources[${i}].date AAAA-MM-JJ`);
  }

  need(Array.isArray(fiche?.precedents) && fiche.precedents.length > 0, 'precedents : au moins un');
  for (const [i, x] of (fiche?.precedents ?? []).entries()) texts(x, ['periode', 'lieu', 'comportements', 'gagnants'], `precedents[${i}]`);

  texts(fiche?.projection, ['favorable', 'central', 'defavorable'], 'projection');
  need(Array.isArray(fiche?.projection?.indicateurs) && fiche.projection.indicateurs.length > 0, 'projection.indicateurs requis');
  texts(fiche?.comportements, ['menages', 'entreprises'], 'comportements');

  need(Array.isArray(fiche?.besoins) && fiche.besoins.length > 0, 'besoins : au moins un');
  for (const [i, b] of (fiche?.besoins ?? []).entries()) texts(b, ['qui', 'probleme', 'cout_actuel', 'contournement'], `besoins[${i}]`);

  need(Array.isArray(fiche?.solutions) && fiche.solutions.length === 3, 'solutions : exactement 3');
  for (const [i, s] of (fiche?.solutions ?? []).entries()) {
    texts(s, ['idee', 'modele_revenu'], `solutions[${i}]`);
    need(FORMES.includes(s?.forme), `solutions[${i}].forme parmi ${FORMES.join(', ')}`);
    need(CAPITAL.includes(s?.capital), `solutions[${i}].capital parmi ${CAPITAL.join(', ')}`);
    need(typeof s?.micro_entreprise === 'boolean', `solutions[${i}].micro_entreprise booléen`);
  }

  texts(fiche?.france, ['adaptation', 'contraintes'], 'france');
  need(PRESENCE_FRANCE.includes(fiche?.france?.presence), `france.presence parmi ${PRESENCE_FRANCE.join(', ')}`);

  texts(fiche?.pourquoi_maintenant, ['fenetre', 'fermeture'], 'pourquoi_maintenant');
  texts(fiche?.avocat_du_diable, ['argument', 'modele'], 'avocat_du_diable');
  texts(fiche?.test_7_jours, ['action', 'critere_succes'], 'test_7_jours');
  need(Number.isFinite(fiche?.test_7_jours?.cout_eur) && fiche.test_7_jours.cout_eur >= 0, 'test_7_jours.cout_eur ≥ 0');
  need(Array.isArray(fiche?.patrimoine?.secteurs), 'patrimoine.secteurs (liste, éventuellement vide)');

  for (const c of CRITERES) need(isScore(fiche?.score?.[c]), `score.${c} entier de 0 à 5`);

  const d = fiche?.decision;
  if (d !== null && d !== undefined) {
    need(CHOIX.includes(d.choix), `decision.choix parmi ${CHOIX.join(', ')}`);
    need(filled(d.pari), 'decision.pari : prédiction chiffrée attendue');
    need(isDay(d.echeance), 'decision.echeance AAAA-MM-JJ');
  }
  return errors;
}

const list = items => items.map(x => `- ${x}`).join('\n');
const joinOrDash = items => (items?.length ? items.join(', ') : '—');

/** Les onze sections numérotées de la fiche, dans l'ordre du format. */
function sections(f) {
  const p = f.projection;
  const c = f.comportements;
  const patrimoine = f.patrimoine.secteurs.length || f.patrimoine.actifs?.length
    ? `Secteurs : ${joinOrDash(f.patrimoine.secteurs)} · Actifs : ${joinOrDash(f.patrimoine.actifs)}`
      + ' (à étudier depuis la France : PEA, assurance-vie, CTO ; jamais un ordre)'
    : 'Aucun effet identifié.';
  return [
    ['Constat', `${f.constat.texte}\n\nSources : ${f.constat.sources.map(s => `[${s.editeur}, ${s.date}](${s.url})`).join(' · ')}`],
    ['Précédents', list(f.precedents.map(x => `**${x.periode}, ${x.lieu}** : ${x.comportements} Gagnants : ${x.gagnants}`))],
    ['Projection', `${list([`Favorable : ${p.favorable}`, `Central : ${p.central}`, `Défavorable : ${p.defavorable}`])}\n`
      + `Indicateurs à surveiller : ${p.indicateurs.join(' · ')}`],
    ['Comportements', list([`Ménages : ${c.menages}`, `Entreprises : ${c.entreprises}`, ...(c.etat ? [`État : ${c.etat}`] : [])])],
    ['Besoins → problèmes', list(f.besoins.map(b =>
      `**${b.qui}** : ${b.probleme} Coût actuel : ${b.cout_actuel} Aujourd'hui : ${b.contournement}`))],
    ['Solutions', list(f.solutions.map(s =>
      `**${s.idee}** · ${s.forme} · ${s.modele_revenu} · capital ${s.capital} · `
      + (s.micro_entreprise ? 'micro-entreprise OK' : 'hors micro-entreprise')))],
    ['Transposition en France', `Présence en France : ${f.france.presence}. ${f.france.adaptation} Contraintes : ${f.france.contraintes}`],
    ['Pourquoi maintenant', `${f.pourquoi_maintenant.fenetre} Ce qui fermera la fenêtre : ${f.pourquoi_maintenant.fermeture}`],
    ['Avocat du diable', `${f.avocat_du_diable.argument} (${f.avocat_du_diable.modele})`],
    ['Test en 7 jours', `${f.test_7_jours.action} Coût : ${f.test_7_jours.cout_eur} €. Succès si : ${f.test_7_jours.critere_succes}`],
    ['Effet sur le patrimoine', patrimoine]
  ];
}

/** Rendu Markdown (Obsidian, Telegram) d'une fiche valide, enrichi de son score. */
export function renderFiche(fiche, scored) {
  const p = fiche.phenomene;
  const decision = fiche.decision
    ? `${fiche.decision.choix}, pari « ${fiche.decision.pari} » à vérifier le ${fiche.decision.echeance}`
    : '[Creuser] [Surveiller] [Écarter] + ton pari';
  return [
    `# ${p.titre}`,
    `Confiance ${scored.confiance}/5 (${p.tendance}) · Horizon ${p.horizon} · Zones ${p.zones.join(', ')}`
      + ` · Score ${scored.total}/30 → **${scored.recommandation}**`,
    ...(scored.alertes.length ? ['', list(scored.alertes.map(a => `⚠ ${a}`))] : []),
    ...sections(fiche).flatMap(([title, body], i) => ['', `## ${i + 1}. ${title}`, body]),
    '', `Décision : ${decision}`, ''
  ].join('\n');
}
