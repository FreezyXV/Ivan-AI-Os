import { fail } from '../core/errors.js';

/** Telegram limite un message à 4096 caractères : on coupe proprement et on renvoie au détail. */
const MAX = 3800;

export function telegramText({ body, html_url: url }) {
  const text = body.length > MAX ? `${body.slice(0, body.lastIndexOf('\n', MAX))}\n\n…` : body;
  return `${text}\n\nDétail : ${url}`;
}

/** Envoi via l'API Bot ; le jeton n'apparaît jamais dans une erreur. */
export async function sendTelegram({ token, chatId, text, fetchImpl = fetch }) {
  if (!token || !chatId) fail('TELEGRAM_NOT_CONFIGURED');
  let response;
  try {
    response = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(20_000)
    });
  } catch {
    fail('TELEGRAM_UNREACHABLE');
  }
  if (!response.ok) fail(`TELEGRAM_HTTP_${response.status}`);
}
