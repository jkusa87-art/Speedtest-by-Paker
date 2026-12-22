/* Speedtest by Paker — logika wspólna: pomiar opóźnienia, pobierania i wysyłania, DNS przez HTTPS, statystyki.
   Działa w przeglądarce, w Electronie, w WebView na Androidzie i w Node (testy). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PakerSpeed = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  /* Publiczne punkty pomiarowe Cloudflare (to nie jest oficjalne, stabilne API – mogą się zmienić). */
  let BASE = 'https://speed.cloudflare.com';
  const setBase = (u) => { BASE = String(u).replace(/\/+$/, ''); };
  const getBase = () => BASE;

  /* ---------- statystyki ---------- */
  const sorted = (a) => a.slice().sort((x, y) => x - y);
  function median(a) { if (!a.length) return NaN; const s = sorted(a), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function percentile(a, p) { if (!a.length) return NaN; const s = sorted(a); const i = Math.min(s.length - 1, Math.max(0, Math.ceil(p / 100 * s.length) - 1)); return s[i]; }
  /* jitter = średnia różnica między kolejnymi pomiarami (jak w RFC 3550, w wersji prostej) */
  function jitter(a) { if (a.length < 2) return 0; let t = 0; for (let i = 1; i < a.length; i++) t += Math.abs(a[i] - a[i - 1]); return t / (a.length - 1); }
  const mbps = (bytes, ms) => (ms > 0 ? bytes * 8 / ms / 1000 : 0); // bajty i milisekundy → Mb/s (dziesiętnie)
  function fmtSpeed(v) { if (typeof v !== 'number' || !(v >= 0)) return '–'; return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2); }
  function fmtMs(v) { if (typeof v !== 'number' || !(v >= 0)) return '–'; return v >= 100 ? v.toFixed(0) : v.toFixed(1); }

  /* ---------- pomiar opóźnienia ---------- */
  async function latency(o) {
    o = o || {};
    const n = o.count || 14, warm = 2, xs = [];
    let meta = null;
    for (let i = 0; i < n; i++) {
      if (o.signal && o.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const t0 = performance.now();
      const r = await fetch(BASE + '/__down?bytes=0&r=' + Math.random().toString(36).slice(2), { cache: 'no-store', signal: o.signal });
      await r.arrayBuffer();
      const dt = performance.now() - t0;
      if (!meta) meta = readMeta(r.headers);
      if (i >= warm) xs.push(dt);
      if (o.onSample) o.onSample(dt, i + 1, n);
    }
    return { ms: median(xs), min: Math.min.apply(null, xs), jitter: jitter(xs), samples: xs, meta };
  }
  function readMeta(h) {
    const g = (k) => { try { return h.get(k) || ''; } catch (e) { return ''; } };
    const m = { ip: g('cf-meta-ip'), colo: g('cf-meta-colo'), city: g('cf-meta-city'), country: g('cf-meta-country'), asn: g('cf-meta-asn') };
    return m.ip || m.colo || m.city ? m : null;
  }

  /* ---------- pobieranie ---------- */
  async function download(o) {
    o = o || {};
    const dur = o.durationMs || 8000, par = o.parallel || 4, warm = Math.min(1200, dur / 5);
    const ctl = new AbortController(), t0 = performance.now();
    if (o.signal) o.signal.addEventListener('abort', () => ctl.abort());
    let bytes = 0, bytesAtWarm = 0, tWarm = 0; const series = [];
    const tick = setInterval(() => {
      const t = performance.now() - t0;
      if (!tWarm && t >= warm) { tWarm = t; bytesAtWarm = bytes; }
      series.push({ t, mbps: mbps(bytes, t) });
      if (o.onProgress) o.onProgress({ t, frac: Math.min(1, t / dur), mbps: tWarm && t - tWarm >= 600 ? mbps(bytes - bytesAtWarm, t - tWarm) : mbps(bytes, t) }); // tuż po rozgrzewce okno jest za krótkie i pokazywałoby 0,00
      if (t >= dur) ctl.abort();
    }, 200);
    const worker = async () => {
      while (!ctl.signal.aborted) {
        try {
          const r = await fetch(BASE + '/__down?bytes=' + (o.chunk || 25000000) + '&r=' + Math.random().toString(36).slice(2), { cache: 'no-store', signal: ctl.signal });
          if (!r.ok || !r.body) throw new Error('http-' + r.status);
          const rd = r.body.getReader();
          for (;;) { const x = await rd.read(); if (x.done) break; bytes += x.value.length; }
        } catch (e) { if (ctl.signal.aborted) break; throw e; }
      }
    };
    try { await Promise.all(Array.from({ length: par }, worker)); }
    catch (e) { if (!(o.signal && o.signal.aborted)) throw e; }
    finally { clearInterval(tick); }
    if (o.signal && o.signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const t = Math.min(performance.now() - t0, dur + 400);
    return { mbps: tWarm && t > tWarm ? mbps(bytes - bytesAtWarm, t - tWarm) : mbps(bytes, t), bytes, ms: t, series };
  }

  /* ---------- wysyłanie ---------- */
  function randomBlob(size) {
    const buf = new Uint8Array(size);
    for (let i = 0; i < size; i += 65536) crypto.getRandomValues(buf.subarray(i, Math.min(size, i + 65536)));
    return buf;
  }
  async function upload(o) {
    o = o || {};
    const dur = o.durationMs || 8000, par = o.parallel || 3, warm = Math.min(1200, dur / 5), chunk = o.chunk || 4 * 1024 * 1024;
    const data = randomBlob(chunk), t0 = performance.now();
    let done = 0, active = 0, stop = false; const loaded = new Map(); let id = 0, bytesAtWarm = 0, tWarm = 0; const xhrs = new Set(); const series = [];
    const total = () => done + [...loaded.values()].reduce((a, b) => a + b, 0);
    const finished = new Promise((resolve, reject) => {
      const finish = (err) => { if (stop) return; stop = true; clearInterval(tick); for (const x of xhrs) x.abort(); err ? reject(err) : resolve(); };
      const tick = setInterval(() => {
        const t = performance.now() - t0, b = total();
        if (!tWarm && t >= warm) { tWarm = t; bytesAtWarm = b; }
        series.push({ t, mbps: mbps(b, t) });
        if (o.onProgress) o.onProgress({ t, frac: Math.min(1, t / dur), mbps: tWarm && t - tWarm >= 600 ? mbps(b - bytesAtWarm, t - tWarm) : mbps(b, t) });
        if (t >= dur) finish();
      }, 200);
      if (o.signal) o.signal.addEventListener('abort', () => finish(new DOMException('Aborted', 'AbortError')));
      const send = () => {
        if (stop) return;
        const k = id++; active++;
        const url = BASE + '/__up?r=' + Math.random().toString(36).slice(2);
        if (typeof XMLHttpRequest !== 'undefined') {
          const x = new XMLHttpRequest(); xhrs.add(x);
          x.open('POST', url); x.timeout = 30000;
          x.upload.onprogress = (e) => loaded.set(k, e.loaded);
          x.onload = () => { done += data.length; loaded.delete(k); xhrs.delete(x); active--; send(); };
          x.onerror = x.ontimeout = () => { xhrs.delete(x); if (!stop) finish(new Error('upload')); };
          x.send(data);
        } else {
          fetch(url, { method: 'POST', body: data, cache: 'no-store' }).then((r) => r.arrayBuffer()).then(() => { done += data.length; active--; send(); }, (e) => { if (!stop) finish(e); });
        }
      };
      for (let i = 0; i < par; i++) send();
    });
    await finished;
    const t = Math.min(performance.now() - t0, dur + 400), b = total();
    return { mbps: tWarm && t > tWarm ? mbps(b - bytesAtWarm, t - tWarm) : mbps(b, t), bytes: b, ms: t, series };
  }

  /* ---------- ping HTTP (czas do pierwszej odpowiedzi) ---------- */
  async function httpPing(url, count, signal, onSample) {
    const xs = [];
    for (let i = 0; i < (count || 8); i++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const t0 = performance.now();
      try { await fetch(url + (url.includes('?') ? '&' : '?') + 'r=' + Math.random().toString(36).slice(2), { mode: 'no-cors', cache: 'no-store', signal }); xs.push(performance.now() - t0); if (onSample) onSample(xs[xs.length - 1], i + 1); }
      catch (e) { if (signal && signal.aborted) throw e; if (onSample) onSample(NaN, i + 1); }
    }
    const ok = xs.slice(1); // pierwszy pomiar zawiera nawiązanie połączenia
    return { sent: count || 8, received: xs.length, loss: 1 - xs.length / (count || 8), min: ok.length ? Math.min.apply(null, ok) : NaN, avg: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : NaN, max: ok.length ? Math.max.apply(null, ok) : NaN, jitter: jitter(ok), samples: xs };
  }

  /* ---------- DNS przez HTTPS (JSON) ---------- */
  const RESOLVERS = {
    cloudflare: { name: 'Cloudflare 1.1.1.1', url: 'https://cloudflare-dns.com/dns-query' },
    google: { name: 'Google 8.8.8.8', url: 'https://dns.google/resolve' },
  };
  const TYPES = { A: 1, AAAA: 28, MX: 15, TXT: 16, NS: 2, CNAME: 5, PTR: 12 };
  const validName = (h) => typeof h === 'string' && h.length <= 253 && /^(?=.{1,253}$)([A-Za-z0-9_](?:[A-Za-z0-9_-]{0,61}[A-Za-z0-9_])?\.)*[A-Za-z0-9_](?:[A-Za-z0-9_-]{0,61}[A-Za-z0-9_])?\.?$/.test(h);
  async function dohQuery(resolver, name, type, signal) {
    const r0 = RESOLVERS[resolver]; if (!r0 || !validName(name) || !TYPES[type]) throw new Error('bad-query');
    const t0 = performance.now();
    const r = await fetch(r0.url + '?name=' + encodeURIComponent(name) + '&type=' + type, { headers: { accept: 'application/dns-json' }, cache: 'no-store', signal });
    if (!r.ok) throw new Error('http-' + r.status);
    const j = await r.json(), ms = performance.now() - t0;
    return { ms, status: j.Status, answers: (j.Answer || []).map((a) => ({ name: a.name, type: a.type, ttl: a.TTL, data: String(a.data) })) };
  }
  /* ---------- do kogo należy adres (publiczne rejestry: Team Cymru i PTR przez DNS) ---------- */
  const isV4 = (h) => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) && h.split('.').every((x) => +x <= 255);
  function v6hex(h) { // pełny zapis IPv6: 32 cyfry szesnastkowe
    if (typeof h !== 'string' || !/^[0-9a-f:]{2,39}$/i.test(h) || (h.match(/::/g) || []).length > 1 || /:::/.test(h)) return null;
    const p = h.split('::'), a = p[0] ? p[0].split(':') : [], b = p.length > 1 && p[1] ? p[1].split(':') : [], gap = 8 - a.length - b.length;
    if (p.length > 1 ? gap < 1 : gap !== 0) return null;
    const all = a.concat(Array(p.length > 1 ? gap : 0).fill('0'), b); if (!all.every((x) => /^[0-9a-f]{1,4}$/i.test(x))) return null;
    return all.map((x) => x.padStart(4, '0')).join('').toLowerCase();
  }
  const isIp = (h) => isV4(h) || !!v6hex(h);
  function isPrivate(ip) {
    if (isV4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || a >= 224 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b < 32) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b < 128); }
    const h = v6hex(ip); return !h || /^(0{31}[01]|f[cdef])/.test(h);
  }
  const reversed = (ip) => (isV4(ip) ? ip.split('.').reverse().join('.') : v6hex(ip).split('').reverse().join('.'));
  const HOSTING = /amazon|aws|google cloud|google-cloud|microsoft|azure|digitalocean|linode|akamai|hetzner|ovh|contabo|vultr|choopa|constant company|m247|datacamp|cdn77|leaseweb|cloudflare|oracle|alibaba|tencent|hostinger|scaleway|ionos|packethub|clouvider|tzulo|quadranet|psychz|worldstream|nord|proton|mullvad|surfshark|expressvpn|hosting|data ?cent|server|vps|vpn/i;
  const txt = (s) => String(s).replace(/^"|"$/g, '').replace(/" "/g, '');
  async function many(q) { try { return (await q).answers; } catch (e) { return []; } }
  async function lookupIp(ip, signal) {
    if (!isIp(ip)) throw new Error('bad-query'); if (isPrivate(ip)) return { ip, local: true };
    const rev = reversed(ip), [o, p] = await Promise.all([dohQuery('cloudflare', rev + (isV4(ip) ? '.origin.asn.cymru.com' : '.origin6.asn.cymru.com'), 'TXT', signal), many(dohQuery('cloudflare', rev + (isV4(ip) ? '.in-addr.arpa' : '.ip6.arpa'), 'PTR', signal))]);
    const r = { ip, host: (p.filter((a) => a.type === 12)[0] || { data: '' }).data.replace(/\.$/, '') }, best = o.answers.filter((a) => a.type === 16).map((a) => txt(a.data).split('|').map((x) => x.trim())).sort((a, b) => +String(b[1]).split('/')[1] - +String(a[1]).split('/')[1])[0];
    if (best) { r.asn = best[0].split(' ')[0]; r.net = best[1]; r.country = best[2]; r.registry = best[3]; r.since = best[4]; }
    if (/^\d{1,10}$/.test(r.asn || '')) { const n = (await many(dohQuery('cloudflare', 'AS' + r.asn + '.asn.cymru.com', 'TXT', signal))).filter((a) => a.type === 16)[0]; if (n) r.owner = txt(n.data).split('|').slice(4).join('|').trim().replace(/,\s*[A-Z]{2}$/, ''); }
    r.hosting = HOSTING.test(r.owner || '') || HOSTING.test(r.host || ''); return r;
  }
  /* z „https://sklep.pl/koszyk” robi „sklep.pl” */
  function hostOf(s) { s = String(s || '').trim(); const m = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)/i.exec(s); s = m ? m[1].replace(/^[^@]*@/, '') : s.replace(/[/?#].*$/, ''); if (/^\[.*\](:\d+)?$/.test(s)) s = s.replace(/^\[|\](:\d+)?$/g, ''); else if (!v6hex(s)) s = s.replace(/:\d+$/, ''); if (isIp(s)) return s; try { s = new URL('http://' + s).hostname; } catch (e) { return ''; } return validName(s) && s.includes('.') ? s.replace(/\.$/, '') : ''; }
  async function lookupHost(name, signal) {
    const get = (t) => many(dohQuery('cloudflare', name, t, signal)).then((l) => l.filter((a) => a.type === TYPES[t]).map((a) => a.data.replace(/\.$/, '')));
    const first = await dohQuery('cloudflare', name, 'A', signal); if (first.status === 3) return { name, missing: true };
    const root = name.replace(/^www\./, ''), up = (t) => many(dohQuery('cloudflare', root, t, signal)).then((l) => l.filter((a) => a.type === TYPES[t]).map((a) => a.data.replace(/\.$/, '')));
    const [v6, mx, ns] = await Promise.all([get('AAAA'), up('MX'), up('NS')]), ips = first.answers.filter((a) => a.type === 1).map((a) => a.data).concat(v6);
    return { name, ips, mx: mx.map((x) => x.replace(/^\d+\s+/, '')).filter(Boolean), ns, owner: ips.length ? await lookupIp(ips[0], signal).catch(() => null) : null };
  }
  /* skala licznika: na początku dokładna, dalej coraz rzadsza – 0..1 dla wskazówki */
  const DIAL = [0, 5, 10, 50, 100, 250, 500, 1000];
  function dial(v) { if (!(v > 0)) return 0; const last = DIAL.length - 1; if (v >= DIAL[last]) return 1; let i = 0; while (v >= DIAL[i + 1]) i++; return (i + (v - DIAL[i]) / (DIAL[i + 1] - DIAL[i])) / last; }
  const RCODE = { 0: 'NOERROR', 1: 'FORMERR', 2: 'SERVFAIL', 3: 'NXDOMAIN', 4: 'NOTIMP', 5: 'REFUSED' };

  /* ---------- desktop: nazwy hostów i wynik polecenia ping ---------- */
  function validHost(h) {
    if (typeof h !== 'string' || h.length > 253 || /^-/.test(h)) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return h.split('.').every((x) => +x <= 255);
    if (/^[0-9a-fA-F:]{2,45}$/.test(h) && h.includes(':')) return true;
    return validName(h) && !h.endsWith('.') && h.includes('.') || /^[A-Za-z0-9-]{1,63}$/.test(h);
  }
  /* Parsuje wynik systemowego polecenia ping (Windows i Linux/macOS, w dowolnym języku – liczą się „time=…”/„czas=…”). */
  function parsePing(text) {
    const ms = [];
    for (const m of String(text).matchAll(/(?:time|czas|zeit|temps|tiempo|tempo|tijd|čas|время|zaman|时间)\s*([=<])\s*([\d.,]+)\s*ms/gi)) ms.push(m[1] === '<' ? 0.5 : parseFloat(m[2].replace(',', '.')));
    return ms;
  }
  function csv(history) {
    const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    return ['date,download_mbps,upload_mbps,latency_ms,jitter_ms,server'].concat(history.map((h) => [new Date(h.t).toISOString(), h.down, h.up, h.lat, h.jit, h.server || ''].map(q).join(','))).join('\r\n') + '\r\n';
  }

  return { setBase, getBase, median, percentile, jitter, mbps, fmtSpeed, fmtMs, latency, download, upload, httpPing, dohQuery, RESOLVERS, TYPES, RCODE, validName, validHost, parsePing, csv, readMeta, isIp, isPrivate, v6hex, hostOf, lookupIp, lookupHost, dial, DIAL };
});
