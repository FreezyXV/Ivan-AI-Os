import { JarvisError, fail } from './errors.js';

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const USER_AGENT = process.env.JARVIS_USER_AGENT || 'veille-bot/2.0 (personal research)';

/** Jeu de caractères déclaré par l'en-tête HTTP ou le prologue XML, sinon UTF-8. */
function charsetOf(contentType, head) {
  const declared = /charset=["']?([\w-]+)/i.exec(contentType ?? '')?.[1]
    ?? /<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(head)?.[1];
  try {
    return new TextDecoder(declared ?? 'utf-8');
  } catch {
    return new TextDecoder('utf-8');
  }
}

const RETRY_STATUSES = new Set([429, 503]);
const MAX_RETRY_WAIT_MS = 30_000;

/** Délai demandé par `Retry-After` (secondes), borné ; 10 s par défaut. */
function retryDelay(response) {
  const seconds = Number(response.headers?.get?.('retry-after'));
  return Math.min(MAX_RETRY_WAIT_MS, Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 10_000);
}

/**
 * Lecture HTTPS bornée : délai, taille maximale, aucune redirection hors HTTPS.
 * Une limitation de débit (429, 503) est relancée une fois après la pause demandée.
 * Le corps d'une réponse en erreur n'est jamais lu ni propagé.
 */
export async function fetchText(url, options = {}) {
  const { fetchImpl = fetch, timeoutMs = 20_000, maxBytes = 3_000_000, accept = '*/*', retries = 1, wait = sleep, headers = {} } = options;
  if (!url.startsWith('https://')) fail('HTTP_NOT_HTTPS');
  let response;
  try {
    response = await fetchImpl(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': USER_AGENT, accept, ...headers }
    });
  } catch (error) {
    fail(error?.name === 'TimeoutError' ? 'HTTP_TIMEOUT' : 'HTTP_UNREACHABLE');
  }
  if (response.url && !response.url.startsWith('https://')) fail('HTTP_REDIRECT_NOT_HTTPS');
  if (RETRY_STATUSES.has(response.status) && retries > 0) {
    await response.body?.cancel?.().catch(() => {});
    await wait(retryDelay(response));
    return fetchText(url, { ...options, retries: retries - 1 });
  }
  if (!response.ok) fail(`HTTP_${response.status}`);

  const bytes = await readBounded(response, maxBytes);
  const decoder = charsetOf(response.headers?.get?.('content-type'), bytes.subarray(0, 200).toString('latin1'));
  return decoder.decode(bytes);
}

async function readBounded(response, maxBytes) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) fail('HTTP_TOO_LARGE');
    return buffer;
  }
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) fail('HTTP_TOO_LARGE');
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof JarvisError) throw error;
    fail(error?.name === 'TimeoutError' ? 'HTTP_TIMEOUT' : 'HTTP_READ_FAILED');
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks);
}

