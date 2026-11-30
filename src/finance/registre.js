import { fail } from '../core/errors.js';
import { fetchText } from '../core/http.js';

/**
 * Lecture du snapshot de Registre (Financial-Tracker) avec le jeton Jarvis en lecture seule.
 * Le jeton n'est jamais journalisé ; un refus devient un code lisible.
 */
export async function fetchSnapshot({ baseUrl, token, fetchImpl = fetch } = {}) {
  if (!baseUrl || !token) fail('REGISTRE_NOT_CONFIGURED');
  const url = `${baseUrl.replace(/\/+$/, '')}/api/jarvis/snapshot`;
  let text;
  try {
    text = await fetchText(url, { fetchImpl, accept: 'application/json', headers: { authorization: `Bearer ${token}` } });
  } catch (error) {
    if (error.code === 'HTTP_401') fail('REGISTRE_TOKEN_EXPIRED_OR_INVALID');
    if (error.code === 'HTTP_403') fail('REGISTRE_TOKEN_NOT_JARVIS');
    throw error;
  }
  let snapshot;
  try {
    snapshot = JSON.parse(text);
  } catch {
    fail('REGISTRE_INVALID_RESPONSE');
  }
  if (snapshot?.currency !== 'EUR' || !Number.isFinite(snapshot?.net_worth?.total)) fail('REGISTRE_INVALID_RESPONSE');
  return withoutFreeText(snapshot);
}

/**
 * Le snapshot part ensuite vers un LLM : les noms d'objectifs (texte écrit par Ivan)
 * sont remplacés par un rang. Seuls des montants et des catégories techniques restent.
 */
export function withoutFreeText(snapshot) {
  const goals = (snapshot.goals ?? []).map(({ name, ...goal }, i) => ({ ...goal, id: `objectif-${i + 1}` }));
  return { ...snapshot, goals };
}
