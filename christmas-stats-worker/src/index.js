const ALLOWED_EVENTS = [
  'visit',
  'play_ucieczka',
  'play_santa',
  'play_bombka',
  'yt_ucieczka',
  'yt_santa',
  'yt_bombka'
];

const STATS_KEY = 'madeby2026';

function corsHeaders(origin) {
  const allowed =
    origin === 'https://films.madeby.agency' ||
    origin === 'http://localhost:8787'
      ? origin
      : 'https://films.madeby.agency';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method === 'POST' && url.pathname === '/hit') {
      try {
        const body = await request.json();
        const event = body && typeof body.event === 'string' ? body.event : '';
        if (!ALLOWED_EVENTS.includes(event)) {
          return new Response(JSON.stringify({ ok: false }), {
            status: 400,
            headers: { ...headers, 'Content-Type': 'application/json' }
          });
        }
        const key = `count:${event}`;
        const current = parseInt((await env.CHRISTMAS_STATS.get(key)) || '0', 10);
        await env.CHRISTMAS_STATS.put(key, String(current + 1));
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { ...headers, 'Content-Type': 'application/json' }
        });
      } catch {
        return new Response(JSON.stringify({ ok: false }), {
          status: 400,
          headers: { ...headers, 'Content-Type': 'application/json' }
        });
      }
    }

    if (request.method === 'GET' && url.pathname === '/stats') {
      if (url.searchParams.get('key') !== STATS_KEY) {
        return new Response('Not found', { status: 404, headers });
      }
      const results = {};
      await Promise.all(
        ALLOWED_EVENTS.map(async (ev) => {
          results[ev] = parseInt(
            (await env.CHRISTMAS_STATS.get(`count:${ev}`)) || '0',
            10
          );
        })
      );
      return new Response(JSON.stringify(results), {
        status: 200,
        headers: { ...headers, 'Content-Type': 'application/json' }
      });
    }

    return new Response('Not found', { status: 404, headers });
  }
};
