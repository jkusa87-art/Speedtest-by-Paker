const tls = require('tls');
const limit = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms, null))]);
function cert(host) {
  return new Promise((ok) => {
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false, timeout: 9000 }, () => { const c = s.getPeerCertificate(); ok(c && c.valid_to ? { ok: s.authorized, issuer: [].concat((c.issuer || {}).O || (c.issuer || {}).CN || '')[0], to: new Date(c.valid_to).toISOString() } : null); s.destroy(); });
    s.on('error', () => ok(null)); s.on('timeout', () => { s.destroy(); ok(null); });
  });
}
/* rejestr zna domenę główną, więc z „www.sklep.com.pl” próbujemy po kolei coraz krótszych nazw */
async function domain(host, get) {
  const p = host.split('.');
  for (let i = 0; i <= p.length - 2 && i < 4; i++) {
    try {
      const r = await get('https://rdap.org/domain/' + encodeURIComponent(p.slice(i).join('.')), { headers: { accept: 'application/rdap+json' }, signal: AbortSignal.timeout(9000) }); if (!r.ok) continue;
      const j = await r.json(), ev = (n) => ((j.events || []).find((x) => x.eventAction === n) || {}).eventDate || '', reg = (j.entities || []).find((x) => (x.roles || []).includes('registrar'));
      const name = reg && reg.vcardArray && (reg.vcardArray[1] || []).find((x) => x[0] === 'fn');
      return { created: ev('registration'), expires: ev('expiration'), registrar: name ? String(name[3]).slice(0, 120) : '' };
    } catch (e) { /* ten rejestr nie odpowiada */ }
  }
  return {};
}
async function server(host, get) { try { const r = await get('https://' + host + '/', { method: 'HEAD', credentials: 'omit', signal: AbortSignal.timeout(9000) }); return String(r.headers.get('server') || '').slice(0, 80); } catch (e) { return ''; } }
module.exports = async function site(host, get) { const [c, d, s] = await Promise.all([limit(cert(host), 10000), limit(domain(host, get), 20000), limit(server(host, get), 10000)]); return Object.assign({ cert: c, server: s || '' }, d || {}); };
