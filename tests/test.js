const assert = require('assert');
const http = require('http');
const S = require('../shared/core.js');
const I = require('../shared/i18n.js');

(async () => {
  // statystyki
  assert.strictEqual(S.median([3, 1, 2]), 2);
  assert.strictEqual(S.median([4, 1, 2, 3]), 2.5);
  assert.ok(Number.isNaN(S.median([])));
  assert.strictEqual(S.percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 90), 9);
  assert.strictEqual(S.jitter([10, 12, 9, 9]), (2 + 3 + 0) / 3);
  assert.strictEqual(S.jitter([5]), 0);
  assert.strictEqual(S.mbps(1250000, 1000), 10); // 1,25 MB w 1 s = 10 Mb/s
  assert.strictEqual(S.mbps(100, 0), 0);
  assert.strictEqual(S.fmtSpeed(123.4), '123'); assert.strictEqual(S.fmtSpeed(12.34), '12.3'); assert.strictEqual(S.fmtSpeed(1.234), '1.23'); assert.strictEqual(S.fmtSpeed(null), '–');
  assert.strictEqual(S.fmtMs(8.26), '8.3'); assert.strictEqual(S.fmtMs(NaN), '–');

  // nazwy i adresy
  for (const ok of ['example.com', 'a-b.example.co.uk', '_dmarc.example.com', 'xn--pda.pl', 'example.com.']) assert.ok(S.validName(ok), ok);
  for (const bad of ['', 'a b.com', 'exa$mple.com', '-a.com', 'a..com', 'a.com;ls', '../x', 'x'.repeat(64) + '.com', 'a.com\n']) assert.ok(!S.validName(bad), JSON.stringify(bad));
  for (const ok of ['1.1.1.1', '8.8.8.8', 'example.com', '2606:4700:4700::1111', 'localhost', 'my-router']) assert.ok(S.validHost(ok), ok);
  for (const bad of ['', '-n 100', '--help', '1.1.1.256', 'a b', 'a;b', '$(id)', '`id`', 'a|b', 'a&b', 'host\nname', '256.1.1.1', '"x"', 'x'.repeat(300)]) assert.ok(!S.validHost(bad), JSON.stringify(bad));

  // wynik polecenia ping w kilku językach
  assert.deepStrictEqual(S.parsePing('64 bytes from 1.1.1.1: icmp_seq=1 ttl=57 time=12.3 ms\n64 bytes: time=9.87 ms'), [12.3, 9.87]);
  assert.deepStrictEqual(S.parsePing('Odpowiedź z 1.1.1.1: bajtów=32 czas=14ms TTL=57\nOdpowiedź z 1.1.1.1: bajtów=32 czas<1ms TTL=57'), [14, 0.5]);
  assert.deepStrictEqual(S.parsePing('Antwort von 1.1.1.1: Bytes=32 Zeit=11ms TTL=57'), [11]);
  assert.deepStrictEqual(S.parsePing('64 octets de 1.1.1.1 : icmp_seq=1 ttl=57 temps=1,5 ms'), [1.5]);
  assert.deepStrictEqual(S.parsePing('brak wyników'), []);

  // CSV (cudzysłowy, daty ISO)
  const csv = S.csv([{ t: Date.UTC(2025, 0, 2, 3, 4, 5), down: 94.2, up: 20, lat: 8.1, jit: 1.2, server: 'WAW · "Warsaw", PL' }]);
  assert.strictEqual(csv.split('\r\n')[0], 'date,download_mbps,upload_mbps,latency_ms,jitter_ms,server');
  assert.strictEqual(csv.split('\r\n')[1], '"2025-01-02T03:04:05.000Z","94.2","20","8.1","1.2","WAW · ""Warsaw"", PL"');

  // pomiar na lokalnym serwerze udającym punkt Cloudflare
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-expose-headers', '*');
    if (u.pathname === '/__down') {
      const n = +u.searchParams.get('bytes') || 0; res.setHeader('cf-meta-ip', '203.0.113.9'); res.setHeader('cf-meta-colo', 'WAW'); res.setHeader('cf-meta-city', 'Warsaw'); res.setHeader('cf-meta-country', 'PL');
      res.setHeader('content-length', n); const chunk = Buffer.alloc(65536, 7); let left = n;
      (function pump() { while (left > 0) { const s = Math.min(left, chunk.length); left -= s; if (!res.write(chunk.subarray(0, s))) { res.once('drain', pump); return; } } res.end(); })();
    } else if (u.pathname === '/__up') { let n = 0; req.on('data', (d) => { n += d.length; }); req.on('end', () => res.end(String(n))); }
    else { res.statusCode = 404; res.end(); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  S.setBase('http://127.0.0.1:' + srv.address().port);
  const lat = await S.latency({ count: 6 });
  assert.ok(lat.ms >= 0 && lat.ms < 500 && lat.samples.length === 4, 'opóźnienie');
  assert.deepStrictEqual([lat.meta.ip, lat.meta.colo, lat.meta.city, lat.meta.country], ['203.0.113.9', 'WAW', 'Warsaw', 'PL']);
  let ticks = 0;
  const d = await S.download({ durationMs: 1500, parallel: 2, chunk: 4000000, onProgress: () => { ticks++; } });
  assert.ok(d.bytes > 1e6 && d.mbps > 1 && ticks >= 3, 'pobieranie: ' + JSON.stringify({ b: d.bytes, m: d.mbps, ticks }));
  const u = await S.upload({ durationMs: 1500, parallel: 2, chunk: 1 << 20 });
  assert.ok(u.bytes >= 1 << 20 && u.mbps > 1, 'wysyłanie: ' + JSON.stringify({ b: u.bytes, m: u.mbps }));
  // przerwanie
  const ac = new AbortController(); setTimeout(() => ac.abort(), 300);
  await assert.rejects(S.download({ durationMs: 5000, signal: ac.signal }), (e) => e.name === 'AbortError');
  const ac2 = new AbortController(); setTimeout(() => ac2.abort(), 300);
  await assert.rejects(S.upload({ durationMs: 5000, signal: ac2.signal }), (e) => e.name === 'AbortError');
  // ping HTTP: na 404 serwer nadal odpowiada (mode no-cors w Node nie ma znaczenia)
  const hp = await S.httpPing(S.getBase() + '/__down?bytes=0', 4);
  assert.strictEqual(hp.received, 4); assert.strictEqual(hp.loss, 0);
  srv.close();
  // serwer niedostępny → błąd, a nie zawieszenie
  S.setBase('http://127.0.0.1:1');
  await assert.rejects(S.latency({ count: 3 }));
  const hp2 = await S.httpPing('http://127.0.0.1:1/', 2); assert.strictEqual(hp2.received, 0); assert.strictEqual(hp2.loss, 1);
  // DNS: niepoprawne zapytania są odrzucane przed wysłaniem
  await assert.rejects(S.dohQuery('cloudflare', 'bad name', 'A'), /bad-query/);
  await assert.rejects(S.dohQuery('evil', 'example.com', 'A'), /bad-query/);
  await assert.rejects(S.dohQuery('google', 'example.com', 'ANY'), /bad-query/);

  // licznik, adresy i właściciel sieci (odpowiedzi DNS podstawione)
  assert.strictEqual(S.dial(0), 0); assert.strictEqual(S.dial(5000), 1); assert.ok(S.dial(5) < S.dial(60) && S.dial(60) < S.dial(300)); assert.strictEqual(S.dial(NaN), 0);
  assert.strictEqual(S.v6hex('2606:4700::1111'), '26064700000000000000000000001111'); for (const b of ['1::2::3', ':::', '12345::', '1:2:3']) assert.strictEqual(S.v6hex(b), null, b);
  assert.ok(S.isPrivate('192.168.1.5') && S.isPrivate('100.64.0.1') && S.isPrivate('::1') && !S.isPrivate('8.8.8.8') && !S.isPrivate('2606:4700::1111'));
  assert.strictEqual(S.hostOf('https://user:x@www.sklep.pl:8443/koszyk?a=1'), 'www.sklep.pl'); assert.strictEqual(S.hostOf('sklep.pl/a'), 'sklep.pl'); assert.strictEqual(S.hostOf('[2606:4700::1111]:53'), '2606:4700::1111'); assert.strictEqual(S.hostOf('8.8.8.8'), '8.8.8.8');
  assert.strictEqual(S.hostOf('żółw.pl'), 'xn--w-uga1v8h.pl'); for (const b of ['', 'a b', 'localhost', '-x', '<b>.pl']) assert.strictEqual(S.hostOf(b), '', b);
  const real = global.fetch, dns = { '8.8.8.8.origin.asn.cymru.com TXT': [[16, '"15169 | 8.8.0.0/16 | US | arin | 2000-01-01"'], [16, '"15169 | 8.8.8.0/24 | US | arin | 2023-12-28"']], '8.8.8.8.in-addr.arpa PTR': [[12, 'dns.google.']], 'AS15169.asn.cymru.com TXT': [[16, '"15169 | US | arin | 2000-03-30 | GOOGLE - Google LLC, US"']], 'www.sklep.pl A': [[5, 'sklep.pl.'], [1, '8.8.8.8']], 'sklep.pl MX': [[15, '10 poczta.sklep.pl.']], 'sklep.pl NS': [[2, 'ns1.sklep.pl.']] };
  global.fetch = async (u) => { const q = new URL(u).searchParams, k = q.get('name') + ' ' + q.get('type'); return { ok: true, json: async () => ({ Status: k.startsWith('nie-ma') ? 3 : 0, Answer: (dns[k] || []).map(([type, data]) => ({ name: q.get('name'), type, TTL: 60, data })) }) }; };
  try {
    const o = await S.lookupIp('8.8.8.8'); assert.strictEqual(o.owner, 'GOOGLE - Google LLC'); assert.strictEqual(o.net, '8.8.8.0/24'); assert.strictEqual(o.host, 'dns.google'); assert.strictEqual(o.country, 'US');
    assert.deepStrictEqual(await S.lookupIp('10.0.0.1'), { ip: '10.0.0.1', local: true }); await assert.rejects(S.lookupIp('x'), /bad-query/);
    const h = await S.lookupHost('www.sklep.pl'); assert.deepStrictEqual([h.ips, h.mx, h.ns, h.owner.asn], [['8.8.8.8'], ['poczta.sklep.pl'], ['ns1.sklep.pl'], '15169']); assert.strictEqual((await S.lookupHost('nie-ma.pl')).missing, true);
  } finally { global.fetch = real; }

  // tłumaczenia
  for (const [k, v] of Object.entries(I.D)) {
    assert.strictEqual(v.length, 13, k);
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    for (const t of v) assert.strictEqual(vars(t), vars(k), 'zmienne w „' + k + '” → „' + t + '”');
  }
  assert.strictEqual(I.APP_NAMES.pl, 'Speedtest by Paker');
  console.log('Speedtest: testy OK');
})().catch((e) => { console.error(e); process.exit(1); });

// Paker Design System: bound installer motion to one cycle and honor Windows preferences.
{
  const installer = require('node:fs').readFileSync(require('node:path').join(__dirname, '../desktop/installer/speedtest.nsi'), 'utf8');
  assert.match(installer, /SystemParametersInfoW\(i 0x1042/);
  assert.match(installer, /\$\{If\} \$1 != 0\s+\$\{AndIf\} \$0 != 0\s+\$\{NSD_CreateTimer\} WelcomeAnimTick 200/);
  assert.match(installer, /\$\{If\} \$AnimIdx >= 6\s+\$\{NSD_KillTimer\} WelcomeAnimTick/);
  assert.match(installer, /Function WelcomeAnimLeave\s+\$\{NSD_KillTimer\} WelcomeAnimTick/);
}
