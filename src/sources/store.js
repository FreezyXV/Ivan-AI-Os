import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isoDay } from '../core/dates.js';

const RETENTION_DAYS = 45;

/** Identifiants déjà vus (avec leur date), purgés au-delà de la rétention. */
export function loadSeen(dir, now = new Date()) {
  const file = path.join(dir, 'state', 'seen.json');
  if (!existsSync(file)) return new Map();
  const limit = isoDay(new Date(now.getTime() - RETENTION_DAYS * 86_400_000));
  return new Map(Object.entries(JSON.parse(readFileSync(file, 'utf8'))).filter(([, day]) => day >= limit));
}

/** Ajoute les seules observations nouvelles au fichier du jour et met à jour l'index. */
export function saveObservations(dir, observations, seen, now = new Date()) {
  const day = isoDay(now);
  const fresh = observations.filter(o => !seen.has(o.id));
  mkdirSync(path.join(dir, 'observations'), { recursive: true });
  mkdirSync(path.join(dir, 'state'), { recursive: true });
  if (fresh.length) {
    appendFileSync(path.join(dir, 'observations', `${day}.jsonl`), `${fresh.map(o => JSON.stringify(o)).join('\n')}\n`);
  }
  for (const o of fresh) seen.set(o.id, day);
  writeFileSync(path.join(dir, 'state', 'seen.json'), JSON.stringify(Object.fromEntries(seen)));
  return fresh.length;
}
