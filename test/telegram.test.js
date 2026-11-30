import test from 'node:test';
import assert from 'node:assert/strict';
import { sendTelegram, telegramText } from '../src/delivery/telegram.js';

test('un long texte est coupé sur une ligne et renvoie au détail', () => {
  const body = Array.from({ length: 400 }, (_, i) => `ligne ${i}`).join('\n');
  const text = telegramText({ body, html_url: 'https://github.test/issue#1' });
  assert.ok(text.length <= 4096);
  assert.match(text, /\n…\n\nDétail : https:\/\/github\.test\/issue#1$/);
  assert.equal(telegramText({ body: 'court', html_url: 'u' }), 'court\n\nDétail : u');
});

test('envoi : configuration manquante, refus et requête attendue', async () => {
  await assert.rejects(sendTelegram({ text: 'x' }), /TELEGRAM_NOT_CONFIGURED/);
  const seen = [];
  const ok = async (url, init) => { seen.push([url, JSON.parse(init.body)]); return { ok: true, status: 200 }; };
  await sendTelegram({ token: 'T', chatId: '42', text: 'bonjour', fetchImpl: ok });
  const expected = { chat_id: '42', text: 'bonjour', disable_web_page_preview: true };
  assert.deepEqual(seen[0], ['https://api.telegram.org/botT/sendMessage', expected]);
  const refused = async () => ({ ok: false, status: 401 });
  await assert.rejects(sendTelegram({ token: 'T', chatId: '42', text: 'x', fetchImpl: refused }), /TELEGRAM_HTTP_401/);
});
