#!/usr/bin/env node
// Point d'entrée unique de Jarvis. Usage : node src/cli.js <commande> [options]
//   sources                          répartition du catalogue (zones, couches, statuts)
//   verify-sources [--only a,b] [--json F] [--markdown F]
//   collect [--out DIR] [--only a,b] collecte et ajoute les observations nouvelles
//   fiche <fiche.json>               valide, note sur 30 et affiche la fiche en Markdown
//   dca derive | repartir [montant] [--valeur V]
//   radar [--out FICHIER]             relevé quotidien (collecte complète en mémoire, sans LLM)
//   telegram <publication.json>       relaie une publication (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)
//   bilan [--obs DIR] [--out FICHIER]   bilan Finance (REGISTRE_URL, REGISTRE_JARVIS_TOKEN)
import { readFileSync, writeFileSync } from 'node:fs';
import { codeOf } from './core/errors.js';
import { loadCatalog, summarize } from './sources/catalog.js';
import { collectAll } from './sources/collect.js';
import { loadSeen, saveObservations } from './sources/store.js';
import { renderReport, verifySources } from './sources/verify.js';
import { renderFiche, validateFiche } from './opportunities/fiche.js';
import { scoreFiche } from './opportunities/score.js';
import { drift, readAllocation, split, toTarget } from './finance/dca.js';
import { fetchSnapshot } from './finance/registre.js';
import { renderBilan } from './finance/bilan.js';
import { buildDigest } from './radar/digest.js';
import { sendTelegram, telegramText } from './delivery/telegram.js';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const [command, ...args] = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? undefined : args[i + 1];
};
const selected = sources => {
  const only = option('only')?.split(',');
  return only ? sources.filter(s => only.includes(s.id)) : sources;
};
const print = value => console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));

const commands = {
  sources() {
    print(summarize(loadCatalog().sources));
  },

  async 'verify-sources'() {
    const rows = await verifySources(selected(loadCatalog().sources));
    const report = renderReport(rows);
    if (option('json')) writeFileSync(option('json'), JSON.stringify(rows, null, 2));
    if (option('markdown')) writeFileSync(option('markdown'), report);
    print(report);
  },

  async collect() {
    const dir = option('out') ?? 'data';
    const now = new Date();
    const results = await collectAll(selected(loadCatalog().sources), { now });
    const seen = loadSeen(dir, now);
    const added = saveObservations(dir, results.flatMap(r => r.observations), seen, now);
    print({
      date: now.toISOString(), sources: results.length, ok: results.filter(r => r.ok).length, nouvelles_observations: added,
      echecs: results.filter(r => !r.ok).map(r => ({ id: r.id, error: r.error }))
    });
  },

  fiche() {
    const fiche = JSON.parse(readFileSync(args[0], 'utf8'));
    const errors = validateFiche(fiche);
    if (errors.length) {
      console.error(`Fiche invalide :\n- ${errors.join('\n- ')}`);
      process.exitCode = 1;
      return;
    }
    print(renderFiche(fiche, scoreFiche(fiche)));
  },

  async radar() {
    const { sources } = loadCatalog();
    const now = new Date();
    const digest = buildDigest(await collectAll(sources, { now }), sources, now);
    if (option('out')) writeFileSync(option('out'), digest);
    else print(digest);
  },

  async telegram() {
    const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = process.env;
    if (!token || !chatId) return print('Telegram non configuré : rien envoyé.');
    await sendTelegram({ token, chatId, text: telegramText(JSON.parse(readFileSync(args[0], 'utf8'))) });
    print('Publication relayée sur Telegram.');
  },

  async bilan() {
    const snapshot = await fetchSnapshot({ baseUrl: process.env.REGISTRE_URL, token: process.env.REGISTRE_JARVIS_TOKEN });
    const dir = option('obs');
    const observations = dir
      ? readdirSync(dir).filter(f => f.endsWith('.jsonl')).flatMap(f =>
        readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)))
      : [];
    const markdown = renderBilan(snapshot, observations);
    // Données personnelles : écrites dans un fichier, jamais dans les journaux de CI.
    if (option('out')) writeFileSync(option('out'), markdown);
    else print(markdown);
  },

  dca() {
    const [sub, amount] = args;
    const allocation = readAllocation(process.env.IVAN_ALLOCATION_PATH);
    const valeur = option('valeur') !== undefined ? Number(option('valeur')) : allocation.valeur_portefeuille_eur;
    if (sub === 'derive') print({ lignes: drift(allocation), versement_pour_cible_sans_vente_eur: toTarget(allocation, valeur) });
    else if (sub === 'repartir') {
      const montant = amount && !amount.startsWith('--') ? Number(amount) : allocation.versement_mensuel_eur;
      print(split(allocation, montant, valeur));
    }
    else throw new Error('USAGE: dca derive | repartir [montant] [--valeur V]');
  }
};

try {
  if (!commands[command]) throw new Error(`Commande inconnue. Disponibles : ${Object.keys(commands).join(', ')}`);
  await commands[command]();
} catch (error) {
  console.error(codeOf(error, error.message));
  process.exitCode = 1;
}
