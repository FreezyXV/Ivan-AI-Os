/** Faux `fetch` : associe un fragment d'URL à une réponse { status, body, contentType, finalUrl }. */
export function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push(url);
    impl.inits.push(init);
    const match = Object.entries(routes).find(([fragment]) => url.includes(fragment));
    if (!match) throw new TypeError('network down');
    // Une liste de réponses est servie dans l'ordre (la dernière se répète).
    const queue = match[1];
    const spec = Array.isArray(queue) ? (queue.length > 1 ? queue.shift() : queue[0]) : queue;
    const { status = 200, body = '', contentType = 'text/plain', finalUrl = url, headers = {} } = spec;
    const bytes = typeof body === 'string' ? Buffer.from(body) : body;
    return {
      ok: status >= 200 && status < 300,
      status,
      url: finalUrl,
      headers: new Headers({ 'content-type': contentType, ...headers }),
      body: new Response(bytes).body
    };
  };
  impl.calls = calls;
  impl.inits = [];
  return impl;
}

export const source = overrides => ({
  id: 'test-source', name: 'Test', publisher: 'Test', zone: 'WORLD', layer: 'actualite', lang: 'en',
  reliability: 'presse', adapter: 'feed', status: 'active', url: 'https://example.org/feed', ...overrides
});
