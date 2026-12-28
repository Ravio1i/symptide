// Der Worker vor get.sympti.de (wrangler.website.jsonc): zählt Seitenaufrufe und Klicks auf „App öffnen“, ohne Bezug zu Personen.
// Je Aufruf ein Datenpunkt in Workers Analytics Engine: Art (seite, app), Pfad, die Domain, von der jemand kommt (nie die ganze Adresse),
// die Kampagne aus ?src=, das Land, und ob der Aufruf nach einem Suchroboter aussieht. Nie IP-Adresse, Browserkennung, Cookie oder
// Kennung: Zwei Aufrufe derselben Person lassen sich nicht verbinden. Im Browser läuft dafür nichts.
// Ändert sich etwas daran, ändert derselbe Pull Request den Abschnitt „Anonyme Zählung“ in website/datenschutz/index.html und website/en/privacy/index.html.
const APP = 'https://app.sympti.de/';
const ROBOTER = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|monitor|uptime|pingdom|lighthouse|headless|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|scrapy|httpclient/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Umweg zur App, damit der Klick ohne Skript zählt
    if (url.pathname === '/los') {
      zaehle(env, request, url, 'app');
      return new Response(null, { status: 302, headers: { Location: APP, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
    }
    const antwort = await env.ASSETS.fetch(request);
    if (request.method === 'GET' && antwort.status === 200 && (antwort.headers.get('Content-Type') || '').startsWith('text/html')) zaehle(env, request, url, 'seite');
    return antwort;
  },
};

function zaehle(env, request, url, art) {
  const kampagne = (url.searchParams.get('src') || '').toLowerCase();
  try {
    env.BESUCHE.writeDataPoint({
      indexes: [art],
      blobs: [art, url.pathname.slice(0, 200), herkunft(request.headers.get('Referer'), url.hostname), /^[a-z0-9_-]{1,32}$/.test(kampagne) ? kampagne : '',
        request.cf?.country || '', ROBOTER.test(request.headers.get('User-Agent') || '') ? 'bot' : 'mensch'],
      doubles: [1],
    });
  } catch { /* Zählen darf nie die Seite stören */ }
}

function herkunft(wert, eigene) {
  try { const host = new URL(wert).hostname; return host === eigene ? '' : host.replace(/^(www|m|l|lm)\./, '').slice(0, 100); }
  catch { return ''; }
}
