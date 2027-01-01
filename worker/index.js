/* natgrn.com — worker/index.js
 * Answers /api/status with the latest status.json from cloud-status-watch, so the
 * status page needs no third-party request and the CSP can stay at 'self'.
 * - Reads one fixed public file. It takes no input from the visitor and forwards nothing about them.
 * - No secrets, no storage, no logging.
 */
const SOURCE = 'https://raw.githubusercontent.com/xGRNx/cloud-status-watch/main/state/status.json';
const CACHE_SECONDS = 120;
const TIMEOUT_MS = 8000;
const MAX_CHARS = 300000;

/* _headers only covers files in ./public, so the Worker sets its own. */
function reply(body, status, cache) {
  return new Response(body, {
    status: status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cache,
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex'
    }
  });
}

async function status() {
  try {
    const res = await fetch(SOURCE, {
      headers: { accept: 'application/json', 'user-agent': 'natgrn.com status page' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': CACHE_SECONDS, '300-599': 0 } }
    });
    const text = await res.text();
    if (!res.ok) { throw new Error('source answered ' + res.status); }
    if (text.length > MAX_CHARS) { throw new Error('source too large'); }
    const data = JSON.parse(text);
    if (!data || typeof data.schema !== 'number' || !Array.isArray(data.providers)) {
      throw new Error('unexpected format');
    }
    return reply(text, 200, 'public, max-age=60');
  } catch (e) {
    return reply('{"error":"status data unavailable"}', 502, 'no-store');
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/status') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        const res = reply('{"error":"method not allowed"}', 405, 'no-store');
        res.headers.set('allow', 'GET, HEAD');
        return res;
      }
      return status();
    }
    return env.ASSETS.fetch(request);      // everything else, including the 404 page
  }
};
