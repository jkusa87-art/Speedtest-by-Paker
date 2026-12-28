/* Wydanie dla starszych Windows: prawdziwy program na Electronie 22 (32 bity w Windows), zapytania bez net.fetch i ping.
   Uruchamianie: cd desktop && <electron 22> ../tests/win7.cjs */
const { app, BrowserWindow } = require('electron'), http = require('http'), assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'paker7-')); app.setPath('userData', path.join(T, 'dane'));
process.on('unhandledRejection', (e) => { console.error(e); process.exit(1); });
setTimeout(() => { console.error('Za długo'); process.exit(1); }, 90000);
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errs = [];
app.on('web-contents-created', (_e, wc) => { wc.on('console-message', (e, l, m) => { if (l > 2 && !/net::|Failed to load resource/.test(m)) errs.push(m); }); wc.on('preload-error', (e, p, x) => errs.push('preload: ' + x)); });
require('../desktop/main.js');
(async () => {
  assert.equal(parseInt(process.versions.electron, 10), 22); if (process.platform === 'win32') assert.equal(process.arch, 'ia32');
  await app.whenReady(); let w; for (let i = 0; i < 60 && !((w = BrowserWindow.getAllWindows()[0]) && !w.webContents.isLoading()); i++) await wait(300); await wait(1500);
  const js = (c) => w.webContents.executeJavaScript(c);
  assert.equal(await js("document.getElementById('app').children.length > 0"), true, 'okno ma być narysowane');
  assert.equal(await js("Promise.resolve(window.pakerFolder('state')).then((s) => typeof s.dir)"), 'string');
  const F = require('../desktop/starsze.js'); assert.equal(F, F.old);
  const srv = http.createServer((q, s) => { if (q.url === '/cisza') return; s.writeHead(q.url === '/brak' ? 404 : 200, { Server: 'proba' }); s.end(q.method === 'HEAD' ? undefined : JSON.stringify({ a: q.headers.accept })); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const U = 'http://127.0.0.1:' + srv.address().port;
  const a = await F(U + '/', { headers: { accept: 'application/rdap+json' }, signal: AbortSignal.timeout(9000) }); assert.equal(a.ok, true); assert.deepEqual(await a.json(), { a: 'application/rdap+json' });
  const h = await F(U + '/', { method: 'HEAD', credentials: 'omit', signal: AbortSignal.timeout(9000) }); assert.equal(h.headers.get('Server'), 'proba'); assert.equal(h.headers.get('brak'), null);
  assert.equal((await F(U + '/brak', {})).ok, false); await assert.rejects(F(U + '/cisza', { signal: AbortSignal.timeout(500) }));
  srv.close();
  assert.equal(await js("window.paker.site('zla nazwa')"), null);
  if (process.platform === 'win32') { // serwer pomiaru: pobieranie strumieniem i wysyłanie, jak w programie
    const go = `(async () => { const B = 'https://speed.cloudflare.com'; const r = await fetch(B + '/__down?bytes=200000', { cache: 'no-store' }), d = r.body.getReader(); let n = 0; for (;;) { const x = await d.read(); if (x.done) break; n += x.value.length; } const u = await fetch(B + '/__up', { method: 'POST', body: new Uint8Array(50000), cache: 'no-store' }); return [n, u.ok]; })()`;
    let v; for (let i = 0; i < 3 && !v; i++) v = await js(go).catch((e) => { console.log(String(e)); return wait(3000).then(() => null); }); assert.deepEqual(v, [200000, true], 'pomiar');
  }
  if (process.platform === 'win32') { const p = await js("window.paker.net('ping', '127.0.0.1')"); assert.equal(p.ok, true, JSON.stringify(p)); assert.equal(p.code, 0); }
  if (process.env.OBRAZ) fs.writeFileSync(process.env.OBRAZ, (await w.webContents.capturePage()).toPNG());
  assert.deepEqual(errs, []); console.log('Wydanie dla starszych Windows: OK'); app.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
