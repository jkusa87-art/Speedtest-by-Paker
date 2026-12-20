/* Speedtest by Paker — interfejs (komputer: Electron, Android: WebView, strona: przeglądarka) */
(function () {
  const S = window.PakerSpeed;
  const desktop = !!(window.paker && window.paker.net), android = !!window.PakerAndroid;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('paker-speedtest-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('paker-speedtest-' + k, JSON.stringify(v)); } catch (e) { /* brak miejsca */ } },
  };

  /* ====================== język ====================== */
  const I = window.PakerI18n;
  const LANG = I.pick(store.get('lang', ''), navigator.languages && navigator.languages.length ? navigator.languages : navigator.language);
  const T = I.translator(LANG);
  const NAME = I.APP_NAMES[LANG] || I.APP_NAMES.en;
  document.documentElement.lang = LANG;
  document.title = NAME;
  if (android && window.PakerAndroid.setLang) window.PakerAndroid.setLang(LANG);
  const fmtDate = (t) => { try { return new Date(t).toLocaleString(LANG === 'zh' ? 'zh-CN' : LANG); } catch (e) { return new Date(t).toISOString(); } };

  /* ====================== układ ====================== */
  const PRESETS = [
    { id: 'cf', name: 'Cloudflare', url: 'https://speed.cloudflare.com/__down?bytes=0' },
    { id: 'gg', name: 'Google DNS', url: 'https://dns.google/' },
  ];
  $('#app').innerHTML = `
  <header>
    <img class="logo" src="icon.png" alt="">
    <div><h1>${esc(NAME)}</h1><small>${T(I.TAGLINE_KEY)}</small></div>
    <div class="sp"></div>
    <select id="lang" style="width:auto" aria-label="${T('Język')}">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? ' selected' : ''}>${I.NAMES[c]}</option>`).join('')}</select>
  </header>
  <nav class="tabsbar" role="tablist">
    <button class="mtab on" id="tabTest" role="tab" aria-selected="true">${T('Test')}</button>
    <button class="mtab" id="tabDns" role="tab" aria-selected="false">DNS</button>
    <button class="mtab" id="tabPing" role="tab" aria-selected="false">Ping</button>
    <button class="mtab" id="tabHist" role="tab" aria-selected="false">${T('Historia')}</button>
  </nav>

  <div class="page" id="pgTest">
    <section class="card" style="grid-column:1/-1"><div class="pad">
      <div class="gauges">
        <div class="gauge" id="gDown"><span class="gl">${T('Pobieranie')}</span><b class="v">–</b><span class="u">Mb/s</span></div>
        <div class="gauge" id="gUp"><span class="gl">${T('Wysyłanie')}</span><b class="v">–</b><span class="u">Mb/s</span></div>
        <div class="gauge" id="gLat"><span class="gl">${T('Opóźnienie')}</span><b class="v">–</b><span class="u">ms</span></div>
        <div class="gauge" id="gJit"><span class="gl">${T('Drgania (jitter)')}</span><b class="v">–</b><span class="u">ms</span></div>
      </div>
      <svg id="chart" viewBox="0 0 600 110" preserveAspectRatio="none" role="img" aria-label="${T('Wykres prędkości')}"><polyline id="chartLine" fill="none" stroke="var(--acc)" stroke-width="2" points=""/></svg>
      <div class="note" id="tPhase" style="padding:6px 0" aria-live="polite"></div>
      <div class="row">
        <button class="btn pri" id="tStart">${T('Rozpocznij test')}</button>
        <button class="btn danger" id="tStop" hidden>${T('Stop')}</button>
        <select id="tDur" style="width:auto" aria-label="${T('Czas pomiaru')}">
          <option value="5">${T('Szybki (5 s)')}</option><option value="8" selected>${T('Normalny (8 s)')}</option><option value="15">${T('Dokładny (15 s)')}</option></select>
        <label class="chk"><input type="checkbox" id="tUp" checked> ${T('Mierz także wysyłanie')}</label>
      </div>
      <div id="tErr" class="bad" hidden></div>
      <div class="note" id="tInfo" style="padding:8px 0 0"></div>
      <div class="note" style="padding:4px 0 0">${T('Test pobiera i wysyła dane – przy łączu komórkowym może to zużyć sto megabajtów lub więcej.')}</div>
    </div></section>
  </div>

  <div class="page" id="pgDns" hidden>
    <section class="card"><h2>DNS</h2><div class="pad">
      <div class="two"><div class="fld"><label for="dName">${T('Domena')}</label><input type="text" id="dName" value="example.com" maxlength="253" autocapitalize="off" spellcheck="false"></div>
        <div class="fld"><label for="dType">${T('Typ rekordu')}</label><select id="dType"><option>A</option><option>AAAA</option><option>MX</option><option>TXT</option><option>NS</option><option>CNAME</option></select></div></div>
      <div class="fld"><label for="dRes">${T('Serwer DNS')}</label><select id="dRes"><option value="both">${T('Porównaj oba')}</option><option value="cloudflare">Cloudflare 1.1.1.1</option><option value="google">Google 8.8.8.8</option></select></div>
      <div class="row"><button class="btn pri" id="dGo">${T('Sprawdź')}</button></div>
      <div id="dErr" class="bad" hidden></div>
      <div class="note" style="padding:8px 0 0">${T('Zapytania idą przez HTTPS (DoH) do publicznych serwerów DNS, a nie przez resolver systemu.')}</div>
    </div></section>
    <section class="card"><h2>${T('Wynik')}</h2><div class="pad" id="dOut"><div class="empty">—</div></div></section>
  </div>

  <div class="page" id="pgPing" hidden>
    <section class="card"><h2>${T('Ping HTTP')}</h2><div class="pad">
      <div class="fld"><label for="pTarget">${T('Serwer')}</label><select id="pTarget">${PRESETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('')}</select></div>
      <div class="row"><button class="btn pri" id="pGo">${T('Wyślij')}</button><button class="btn danger" id="pStop" hidden>${T('Stop')}</button></div>
      <div id="pOut" class="pstats"></div>
      <div class="note" style="padding:8px 0 0">${T('Ping HTTP mierzy czas odpowiedzi serwera, a nie ICMP – wartości są wyższe niż w poleceniu ping.')}</div>
    </div></section>
    <section class="card" id="sysCard" hidden><h2>${T('Polecenia systemowe')}</h2><div class="pad">
      <div class="fld"><label for="nHost">${T('Adres lub nazwa hosta')}</label><input type="text" id="nHost" value="1.1.1.1" maxlength="253" autocapitalize="off" spellcheck="false"></div>
      <div class="row"><button class="btn pri" id="nPing">${T('Ping systemowy')}</button><button class="btn" id="nTrace">Traceroute</button><button class="btn danger" id="nStop" hidden>${T('Stop')}</button></div>
      <div id="nErr" class="bad" hidden></div>
      <div id="nStats" class="pstats"></div>
      <pre id="nOut" class="termout" hidden></pre>
    </div></section>
  </div>

  <div class="page" id="pgHist" hidden>
    <section class="card" style="grid-column:1/-1"><h2>${T('Historia')} <span class="sp"></span><button class="btn sm" id="hCsv">${T('Eksport CSV')}</button><button class="btn sm danger" id="hClear">${T('Wyczyść')}</button></h2><div class="pad">
      <div class="note" id="hSum" style="padding:0 0 8px"></div><div id="hList"></div></div></section>
  </div>
  <div class="foot">${T('Program łączy się z internetem tylko na czas testu (serwery Cloudflare).')} <a href="https://jkusa87-art.github.io/" target="_blank" rel="noopener">${T('Program z rodziny Paker')}</a></div>`;

  let toastTimer = 0;
  function toast(msg) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
  }
  $('#lang').onchange = () => { store.set('lang', $('#lang').value); location.reload(); };

  /* ====================== zakładki ====================== */
  const TABS = { Test: 'pgTest', Dns: 'pgDns', Ping: 'pgPing', Hist: 'pgHist' };
  function showTab(k) {
    for (const [n, pg] of Object.entries(TABS)) { $('#tab' + n).classList.toggle('on', n === k); $('#tab' + n).setAttribute('aria-selected', n === k); $('#' + pg).hidden = n !== k; }
    if (k === 'Hist') renderHist();
  }
  for (const k of Object.keys(TABS)) $('#tab' + k).onclick = () => showTab(k);

  /* ====================== test prędkości ====================== */
  let ctl = null, series = [];
  const gv = (id, v, dec) => { $('#' + id + ' .v').textContent = v; };
  const setSpeed = (id, v) => { gv(id, S.fmtSpeed(v)); };
  function drawChart() {
    if (series.length < 2) { $('#chartLine').setAttribute('points', ''); return; }
    const tmax = series[series.length - 1].t || 1, vmax = Math.max.apply(null, series.map((p) => p.v)) * 1.15 || 1;
    $('#chartLine').setAttribute('points', series.map((p) => (p.t / tmax * 600).toFixed(1) + ',' + (108 - p.v / vmax * 104).toFixed(1)).join(' '));
  }
  const tErr = (m) => { $('#tErr').textContent = m || ''; $('#tErr').hidden = !m; };
  function setRunning(on) {
    $('#tStart').hidden = on; $('#tStop').hidden = !on; $('#tDur').disabled = on; $('#tUp').disabled = on;
    for (const g of document.querySelectorAll('.gauge')) g.classList.remove('live');
  }
  const live = (id) => { for (const g of document.querySelectorAll('.gauge')) g.classList.toggle('live', g.id === id); };

  async function runTest() {
    tErr(''); ctl = new AbortController(); setRunning(true); series = []; drawChart();
    for (const id of ['gDown', 'gUp', 'gLat', 'gJit']) gv(id, '–');
    $('#tInfo').textContent = '';
    const dur = (parseInt($('#tDur').value, 10) || 8) * 1000, withUp = $('#tUp').checked, rec = { t: Date.now(), down: null, up: null, lat: null, jit: null, server: '' };
    try {
      $('#tPhase').textContent = T('Pomiar opóźnienia…'); live('gLat');
      const l = await S.latency({ signal: ctl.signal, onSample: (ms) => gv('gLat', S.fmtMs(ms)) });
      rec.lat = +l.ms.toFixed(1); rec.jit = +l.jitter.toFixed(1); gv('gLat', S.fmtMs(l.ms)); gv('gJit', S.fmtMs(l.jitter));
      if (l.meta) {
        const place = [l.meta.city, l.meta.country].filter(Boolean).join(', ');
        rec.server = [l.meta.colo, place].filter(Boolean).join(' · ');
        $('#tInfo').textContent = T('Serwer: {s}', { s: rec.server || 'Cloudflare' }) + (l.meta.ip ? ' · ' + T('Twój adres IP: {ip}', { ip: l.meta.ip }) : '');
      }
      $('#tPhase').textContent = T('Pomiar pobierania…'); live('gDown'); series = [];
      const d = await S.download({ durationMs: dur, signal: ctl.signal, onProgress: (p) => { setSpeed('gDown', p.mbps); series.push({ t: p.t, v: p.mbps }); drawChart(); } });
      rec.down = +d.mbps.toFixed(2); setSpeed('gDown', d.mbps);
      if (withUp) {
        $('#tPhase').textContent = T('Pomiar wysyłania…'); live('gUp'); series = [];
        const u = await S.upload({ durationMs: dur, signal: ctl.signal, onProgress: (p) => { setSpeed('gUp', p.mbps); series.push({ t: p.t, v: p.mbps }); drawChart(); } });
        rec.up = +u.mbps.toFixed(2); setSpeed('gUp', u.mbps);
      }
      $('#tPhase').textContent = T('Gotowe');
      const h = store.get('hist', []); h.unshift(rec); store.set('hist', h.slice(0, 100));
    } catch (e) {
      if (ctl.signal.aborted || (e && e.name === 'AbortError')) $('#tPhase').textContent = T('Przerwano');
      else { $('#tPhase').textContent = ''; tErr(T('Test nie powiódł się. Sprawdź połączenie z internetem.')); }
    }
    ctl = null; setRunning(false);
  }
  $('#tStart').onclick = runTest;
  $('#tStop').onclick = () => { if (ctl) ctl.abort(); };

  /* ====================== DNS ====================== */
  const TYPE_NAME = {}; for (const [k, v] of Object.entries(S.TYPES)) TYPE_NAME[v] = k;
  const dErr = (m) => { $('#dErr').textContent = m || ''; $('#dErr').hidden = !m; };
  $('#dGo').onclick = async () => {
    dErr(''); const name = $('#dName').value.trim().replace(/\.$/, ''), type = $('#dType').value, which = $('#dRes').value;
    if (!S.validName(name)) { dErr(T('Nieprawidłowa nazwa domeny.')); return; }
    $('#dGo').disabled = true; $('#dOut').innerHTML = `<div class="empty">…</div>`;
    const list = which === 'both' ? ['cloudflare', 'google'] : [which];
    const parts = await Promise.all(list.map(async (r) => {
      try {
        const q = await S.dohQuery(r, name, type);
        const rows = q.answers.length ? q.answers.map((a) => `<li><span class="k">${esc(TYPE_NAME[a.type] || a.type)}</span><span class="path">${esc(a.data)}</span><span class="k">TTL ${a.ttl}</span></li>`).join('') : `<li class="note">${T('Brak rekordów tego typu.')}</li>`;
        return `<div class="dres"><div class="jh"><b>${esc(S.RESOLVERS[r].name)}</b> <span class="tag s3">${S.fmtMs(q.ms)} ms</span> <span class="tag ${q.status === 0 ? 's1' : 's2'}">${esc(S.RCODE[q.status] || ('RCODE ' + q.status))}</span></div><ul class="flist">${rows}</ul></div>`;
      } catch (e) { return `<div class="dres"><div class="jh"><b>${esc(S.RESOLVERS[r].name)}</b></div><div class="bad">${T('Błąd')}: ${esc((e && e.message) || e)}</div></div>`; }
    }));
    $('#dOut').innerHTML = parts.join(''); $('#dGo').disabled = false;
  };
  $('#dName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#dGo').click(); });

  /* ====================== ping HTTP ====================== */
  let pCtl = null;
  const statsHtml = (s) => `<div class="stat"><span>${T('Wysłane: {s}, odebrane: {r}, utracone: {l}%', { s: s.sent, r: s.received, l: Math.round(s.loss * 100) })}</span></div>` +
    (s.received > 1 ? `<div class="stat"><span>${T('min / śr. / maks.: {a} / {b} / {c} ms', { a: S.fmtMs(s.min), b: S.fmtMs(s.avg), c: S.fmtMs(s.max) })}</span> · <span>${T('Drgania (jitter)')}: ${S.fmtMs(s.jitter)} ms</span></div>` : '');
  $('#pGo').onclick = async () => {
    const p = PRESETS.find((x) => x.id === $('#pTarget').value) || PRESETS[0]; pCtl = new AbortController();
    $('#pGo').hidden = true; $('#pStop').hidden = false; $('#pOut').innerHTML = '';
    try {
      const r = await S.httpPing(p.url, 8, pCtl.signal, (ms, i) => { $('#pOut').innerHTML = `<div class="stat">${i}/8 · ${S.fmtMs(ms)} ms</div>`; });
      $('#pOut').innerHTML = statsHtml(r);
    } catch (e) { $('#pOut').innerHTML = `<div class="stat">${T('Przerwano')}</div>`; }
    pCtl = null; $('#pGo').hidden = false; $('#pStop').hidden = true;
  };
  $('#pStop').onclick = () => { if (pCtl) pCtl.abort(); };

  /* ====================== polecenia systemowe (komputer) ====================== */
  if (desktop) {
    $('#sysCard').hidden = false;
    const nErr = (m) => { $('#nErr').textContent = m || ''; $('#nErr').hidden = !m; };
    let nBusy = false;
    window.paker.onNet((line) => { const o = $('#nOut'); o.hidden = false; o.textContent += String(line).slice(0, 300) + '\n'; o.scrollTop = o.scrollHeight; });
    async function net(kind) {
      if (nBusy) return; nErr(''); const host = $('#nHost').value.trim();
      if (!S.validHost(host)) { nErr(T('Nieprawidłowy adres.')); return; }
      nBusy = true; $('#nPing').hidden = $('#nTrace').hidden = true; $('#nStop').hidden = false; $('#nOut').textContent = ''; $('#nStats').innerHTML = '';
      try {
        const r = await window.paker.net(kind, host);
        if (r.error) nErr(r.error === 'notfound' ? T('Brak tego polecenia w systemie.') : r.error === 'host' ? T('Nieprawidłowy adres.') : T('Błąd') + ': ' + r.error);
        else if (kind === 'ping') {
          const xs = S.parsePing(r.out);
          if (xs.length) { const sent = r.count || xs.length; $('#nStats').innerHTML = statsHtml({ sent, received: xs.length, loss: Math.max(0, 1 - xs.length / sent), min: Math.min.apply(null, xs), avg: xs.reduce((a, b) => a + b, 0) / xs.length, max: Math.max.apply(null, xs), jitter: S.jitter(xs) }); }
        }
      } catch (e) { nErr(T('Błąd')); }
      nBusy = false; $('#nPing').hidden = $('#nTrace').hidden = false; $('#nStop').hidden = true;
    }
    $('#nPing').onclick = () => net('ping'); $('#nTrace').onclick = () => net('trace');
    $('#nStop').onclick = () => window.paker.netCancel();
    $('#nHost').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#nPing').click(); });
  }

  /* ====================== historia ====================== */
  const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  function renderHist() {
    const h = store.get('hist', []);
    if (!h.length) { $('#hSum').textContent = ''; $('#hList').innerHTML = `<div class="empty">${T('Brak wyników. Wykonaj pierwszy test.')}</div>`; return; }
    const md = S.median(h.map((x) => x.down).filter((x) => x != null)), mu = S.median(h.map((x) => x.up).filter((x) => x != null)), ml = S.median(h.map((x) => x.lat).filter((x) => x != null));
    $('#hSum').textContent = T('Mediana z {n} testów: pobieranie {d} Mb/s, wysyłanie {u} Mb/s, opóźnienie {l} ms', { n: h.length, d: S.fmtSpeed(md), u: S.fmtSpeed(mu), l: S.fmtMs(ml) });
    $('#hList').innerHTML = `<table class="htab"><thead><tr><th>${T('Data')}</th><th>↓ Mb/s</th><th>↑ Mb/s</th><th>ms</th><th>jitter</th></tr></thead><tbody>${h.map((x) => `<tr><td>${esc(fmtDate(x.t))}${x.server ? `<br><small>${esc(x.server)}</small>` : ''}</td><td>${S.fmtSpeed(x.down)}</td><td>${S.fmtSpeed(x.up)}</td><td>${S.fmtMs(x.lat)}</td><td>${S.fmtMs(x.jit)}</td></tr>`).join('')}</tbody></table>`;
  }
  $('#hClear').onclick = () => { if (confirm(T('Usunąć całą historię wyników?'))) { store.set('hist', []); renderHist(); } };
  $('#hCsv').onclick = async () => {
    const h = store.get('hist', []); if (!h.length) return;
    const bytes = new TextEncoder().encode('\ufeff' + S.csv(h)), name = 'speedtest-' + new Date().toISOString().slice(0, 10) + '.csv', mime = 'text/csv';
    let ok = true;
    if (desktop) ok = !!(await window.paker.saveAs(name, b64(bytes)));
    else if (android) ok = window.PakerAndroid.saveFile(b64(bytes), name, mime);
    else { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([bytes], { type: mime })); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
    if (ok) toast(T('Zapisano'));
  };
  window.pakerPause = () => { if (ctl) ctl.abort(); };
})();
