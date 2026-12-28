/* Braki Electrona 22 (wydanie dla starszych Windows); w nowszym nic nie zmienia. Włączane na początku main.js.
   crypto: w Node 16 nie jest globalne. Zapytania sieciowe: zamiast net.fetch to samo robi net.request; odpowiedź ma status, ok, headers.get(), text() i json(). */
const { net } = require('electron');
if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;
function old(url, o = {}) {
  return new Promise((ok, no) => {
    const s = o.signal; if (s && s.aborted) return no(s.reason || new Error('aborted'));
    const r = net.request({ method: o.method || 'GET', url, redirect: o.redirect || 'follow' }); let done = false;
    const end = (f, v) => { if (done) return; done = true; if (s) s.removeEventListener('abort', stop); f(v); }, stop = () => { end(no, s.reason || new Error('aborted')); r.abort(); };
    if (s) s.addEventListener('abort', stop);
    for (const [k, v] of Object.entries(o.headers || {})) r.setHeader(k, String(v));
    r.on('error', (e) => end(no, e)); r.on('abort', () => end(no, new Error('aborted')));
    r.on('response', (a) => { const c = []; a.on('data', (d) => c.push(d)); a.on('error', (e) => end(no, e)); a.on('aborted', () => end(no, new Error('aborted')));
      a.on('end', () => { const t = Buffer.concat(c).toString('utf8'); end(ok, { status: a.statusCode, ok: a.statusCode >= 200 && a.statusCode < 300, headers: { get: (n) => { const v = a.headers[String(n).toLowerCase()]; return v === undefined ? null : [].concat(v).join(', '); } }, text: async () => t, json: async () => JSON.parse(t) }); }); });
    if (o.body) r.write(o.body); r.end();
  });
}
module.exports = typeof net.fetch === 'function' ? (url, o) => net.fetch(url, o) : old;
module.exports.old = old; // dla testów
