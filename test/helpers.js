/** Faux `fetch` : associe un fragment d'URL à une réponse { status, body, contentType, finalUrl }. */
export function fakeFetch(routes) {
  const calls = [];
  const impl = async url => {
    calls.push(url);
    const match = Object.entries(routes).find(([fragment]) => url.includes(fragment));
    if (!match) throw new TypeError('network down');
    const { status = 200, body = '', contentType = 'text/plain', finalUrl = url } = match[1];
    const bytes = typeof body === 'string' ? Buffer.from(body) : body;
    return {
      ok: status >= 200 && status < 300,
      status,
      url: finalUrl,
      headers: new Headers({ 'content-type': contentType }),
      body: new Response(bytes).body
    };
  };
  impl.calls = calls;
  return impl;
}

export const source = overrides => ({
  id: 'test-source', name: 'Test', publisher: 'Test', zone: 'WORLD', layer: 'actualite', lang: 'en',
  reliability: 'presse', adapter: 'feed', status: 'active', url: 'https://example.org/feed', ...overrides
});
