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
  /* licznik jak na ikonie programu: metalowa obudowa, ciemna tarcza, błękitne podziałki, pomarańczowy łuk i wskazówka; łuk 240°, środek (200,200) */
  const polar = (f, r) => { const a = (-120 + 240 * f - 90) * Math.PI / 180; return [+(200 + r * Math.cos(a)).toFixed(1), +(200 + r * Math.sin(a)).toFixed(1)]; };
  const arc = (r) => { const [x, y] = polar(0, r), [c, d] = polar(1, r); return `M${x} ${y}A${r} ${r} 0 1 1 ${c} ${d}`; };
  const tick = (f, out, inn, cls) => { const [a, b] = polar(f, out), [c, d] = polar(f, inn); return `<line class="${cls}" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`; };
  const steps = S.DIAL.length - 1;
  const dialSvg = `<svg id="dial" viewBox="0 0 400 400" role="img" aria-label="${T('Licznik prędkości')}">
    <defs>
      <linearGradient id="dgMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d939b"/><stop offset=".28" stop-color="#3b3f45"/><stop offset=".62" stop-color="#1f2226"/><stop offset="1" stop-color="#6d737b"/></linearGradient>
      <linearGradient id="dgRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#17191d"/><stop offset="1" stop-color="#565c64"/></linearGradient>
      <radialGradient id="dgFace" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#2a3038"/><stop offset=".6" stop-color="#161a20"/><stop offset="1" stop-color="#0c0f13"/></radialGradient>
      <linearGradient id="dgHub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7d838b"/><stop offset=".5" stop-color="#2d3136"/><stop offset="1" stop-color="#5a6068"/></linearGradient>
      <linearGradient id="dgArc" gradientUnits="userSpaceOnUse" x1="60" y1="300" x2="340" y2="120"><stop offset="0" stop-color="#ff8f3c"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient>
      <filter id="dgGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <circle cx="200" cy="200" r="197" fill="url(#dgMetal)"/><circle cx="200" cy="200" r="183" fill="url(#dgRim)"/><circle cx="200" cy="200" r="177" fill="url(#dgFace)"/>
    <circle class="ring" cx="200" cy="200" r="171" filter="url(#dgGlow)"/>
    <path class="dbg" d="${arc(151)}"/><path class="dfg" id="dialArc" d="${arc(151)}" pathLength="1000" stroke-dasharray="0 1000" filter="url(#dgGlow)"/>
    ${Array.from({ length: steps * 5 + 1 }, (_, i) => tick(i / (steps * 5), 137, i % 5 ? 129 : 121, i % 5 ? 'dt' : 'dt big')).join('')}
    ${S.DIAL.map((v, i) => { const [x, y] = polar(i / steps, 101); return `<text class="dl" x="${x}" y="${y + 5}">${v}</text>`; }).join('')}
    <circle cx="200" cy="200" r="38" fill="url(#dgHub)"/><circle cx="200" cy="200" r="30" fill="#15181d"/>
    <g id="needle"><path class="nb" d="M191 214 186 232 200 240 214 232 209 214 204 74 200 64 196 74z"/><path class="nc" d="M197 196 199 92 201 92 203 196z"/></g>
    <circle cx="200" cy="200" r="17" fill="url(#dgHub)"/><circle class="hub" cx="200" cy="200" r="12"/>
    <text id="dialV" x="200" y="305">–</text><text class="du" x="200" y="329">Mb/s</text>
  </svg>`;
  $('#app').innerHTML = `
  <header>
    <img class="logo" src="icon.png" alt="">
    <div><h1>${esc(NAME)}</h1><small>${T(I.TAGLINE_KEY)}</small></div>
    <div class="sp"></div>
    <select id="lang" style="width:auto" aria-label="${T('Język')}">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? ' selected' : ''}>${I.NAMES[c]}</option>`).join('')}</select>
  </header>
  <nav class="tabsbar" role="tablist">
    <button class="mtab on" id="tabTest" role="tab" aria-selected="true">${T('Test')}</button>
    <button class="mtab" id="tabIp" role="tab" aria-selected="false">${T('Adres IP')}</button>
    <button class="mtab" id="tabDns" role="tab" aria-selected="false">DNS</button>
    <button class="mtab" id="tabPing" role="tab" aria-selected="false">Ping</button>
    <button class="mtab" id="tabHist" role="tab" aria-selected="false">${T('Historia')}</button>
    <button class="mtab" id="howTo" type="button">${T('Jak to działa')}</button>
  </nav>

  <div class="page" id="pgTest">
    <section class="card" style="grid-column:1/-1"><div class="pad">
      <div class="testgrid"><div class="dialbox">
      ${dialSvg}
      <div class="note" id="tPhase" aria-live="polite"></div>
      </div><div class="testside">
      <div class="gauges">
        <div class="gauge" id="gDown"><span class="gl">${T('Pobieranie')}</span><b class="v">–</b><span class="u">Mb/s</span></div>
        <div class="gauge" id="gUp"><span class="gl">${T('Wysyłanie')}</span><b class="v">–</b><span class="u">Mb/s</span></div>
        <div class="gauge" id="gLat"><span class="gl">${T('Opóźnienie')}</span><b class="v">–</b><span class="u">ms</span></div>
        <div class="gauge" id="gJit"><span class="gl">${T('Drgania (jitter)')}</span><b class="v">–</b><span class="u">ms</span></div>
      </div>
      <svg id="chart" viewBox="0 0 600 110" preserveAspectRatio="none" role="img" aria-label="${T('Wykres prędkości')}"><path class="cgrid" d="M0 27.5H600M0 55H600M0 82.5H600"/><polygon id="chartFill" points=""/><polyline id="chartLine" points=""/></svg>
      <div class="row">
        <button class="btn pri" id="tStart">${T('Rozpocznij test')}</button>
        <button class="btn danger" id="tStop" hidden>${T('Stop')}</button>
        <select id="tDur" style="width:auto" aria-label="${T('Czas pomiaru')}">
          <option value="5">${T('Szybki (5 s)')}</option><option value="8" selected>${T('Normalny (8 s)')}</option><option value="15">${T('Dokładny (15 s)')}</option></select>
        <label class="chk"><input type="checkbox" id="tUp" checked> ${T('Mierz także wysyłanie')}</label>
      </div>
      </div></div>
      <div id="tErr" class="bad" hidden></div>
      <div class="note" id="tInfo" style="padding:8px 0 0"></div>
      <div class="note" style="padding:4px 0 0">${T('Test pobiera i wysyła dane – przy łączu komórkowym może to zużyć sto megabajtów lub więcej.')}</div>
    </div></section>
  </div>

  <div class="page" id="pgIp" hidden>
    <section class="card"><h2>${T('Twój adres IP')}<span class="sp"></span><button class="btn sm" id="iMine">${T('Sprawdź')}</button></h2><div class="pad" id="iMe"><div class="empty">${T('Naciśnij „Sprawdź”, aby zobaczyć, co o Twoim adresie widzą strony internetowe.')}</div></div></section>
    <section class="card"><h2>${T('Sprawdź adres IP albo stronę')}</h2><div class="pad">
      <form class="row" id="iForm"><input type="text" id="iQ" placeholder="allegro.pl, 8.8.8.8" aria-label="${T('Sprawdź adres IP albo stronę')}" maxlength="300" autocapitalize="off" autocomplete="off" spellcheck="false" style="flex:1;width:auto;min-width:0"><button class="btn pri" id="iGo">${T('Sprawdź')}</button></form>
      <div id="iErr" class="bad" hidden></div><div id="iOut" aria-live="polite"></div>
      <div class="note" style="padding:10px 0 0">${T('Adres IP wskazuje dostawcę i przybliżoną okolicę, czasem z dużym błędem. Nie pokazuje konkretnej osoby ani adresu domowego.')}</div>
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
  <div class="foot">${T('Program łączy się z internetem tylko na czas testu lub sprawdzania adresu.')} <a href="https://jkusa87-art.github.io/" target="_blank" rel="noopener">${T('Program z rodziny Paker')}</a></div>`;

  let toastTimer = 0;
  function toast(msg) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
  }
  $('#lang').onchange = () => { store.set('lang', $('#lang').value); location.reload(); };

  /* ====================== zakładki ====================== */
  const TABS = { Test: 'pgTest', Ip: 'pgIp', Dns: 'pgDns', Ping: 'pgPing', Hist: 'pgHist' };
  function showTab(k) {
    for (const [n, pg] of Object.entries(TABS)) { $('#tab' + n).classList.toggle('on', n === k); $('#tab' + n).setAttribute('aria-selected', n === k); $('#' + pg).hidden = n !== k; }
    if (k === 'Hist') renderHist();
  }
  for (const k of Object.keys(TABS)) $('#tab' + k).onclick = () => showTab(k);

  /* ====================== test prędkości ====================== */
  let ctl = null, series = [];
  const gv = (id, v, dec) => { $('#' + id + ' .v').textContent = v; };
  const setDial = (v) => { const f = S.dial(v); $('#needle').style.transform = 'rotate(' + (-120 + 240 * f) + 'deg)'; $('#dialArc').setAttribute('stroke-dasharray', Math.round(f * 1000) + ' 1000'); $('#dialV').textContent = v == null ? '–' : S.fmtSpeed(v); };
  const setSpeed = (id, v) => { gv(id, S.fmtSpeed(v)); setDial(v); };
  setDial(null);
  function drawChart() {
    if (series.length < 2) { $('#chartLine').setAttribute('points', ''); $('#chartFill').setAttribute('points', ''); return; }
    const t0 = series[0].t, tmax = series[series.length - 1].t - t0 || 1, vmax = Math.max.apply(null, series.map((p) => p.v)) * 1.15 || 1;
    const line = series.map((p) => ((p.t - t0) / tmax * 600).toFixed(1) + ',' + (108 - p.v / vmax * 104).toFixed(1)).join(' ');
    $('#chartLine').setAttribute('points', line);
    $('#chartFill').setAttribute('points', '0,110 ' + line + ' 600,110');
  }
  const tErr = (m) => { $('#tErr').textContent = m || ''; $('#tErr').hidden = !m; };
  function setRunning(on) {
    $('#tStart').hidden = on; $('#tStop').hidden = !on; $('#tDur').disabled = on; $('#tUp').disabled = on;
    for (const g of document.querySelectorAll('.gauge')) g.classList.remove('live');
  }
  const live = (id) => { for (const g of document.querySelectorAll('.gauge')) g.classList.toggle('live', g.id === id); };

  async function runTest() {
    tErr(''); ctl = new AbortController(); setRunning(true); series = []; drawChart(); setDial(null);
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
        setDial(0); $('#tPhase').textContent = T('Pomiar wysyłania…'); live('gUp'); series = [];
        const u = await S.upload({ durationMs: dur, signal: ctl.signal, onProgress: (p) => { setSpeed('gUp', p.mbps); series.push({ t: p.t, v: p.mbps }); drawChart(); } });
        rec.up = +u.mbps.toFixed(2); setSpeed('gUp', u.mbps);
      }
      $('#tPhase').textContent = T('Gotowe'); setDial(rec.down);
      const h = store.get('hist', []); h.unshift(rec); store.set('hist', h.slice(0, 100));
    } catch (e) {
      if (ctl.signal.aborted || (e && e.name === 'AbortError')) $('#tPhase').textContent = T('Przerwano');
      else { $('#tPhase').textContent = ''; tErr(T('Test nie powiódł się. Sprawdź połączenie z internetem.')); }
    }
    ctl = null; setRunning(false);
  }
  $('#tStart').onclick = runTest;
  $('#tStop').onclick = () => { if (ctl) ctl.abort(); };

  /* ====================== adres IP ====================== */
  const cname = (c) => { try { return new Intl.DisplayNames([LANG], { type: 'region' }).of(c) || c; } catch (e) { return c || ''; } };
  const day = (s) => { const t = Date.parse(s); return Number.isFinite(t) ? new Date(t).toLocaleDateString(LANG === 'zh' ? 'zh-CN' : LANG) : ''; };
  const rows = (l) => `<dl class="facts">${l.filter((x) => x[1] != null && x[1] !== '' && !(Array.isArray(x[1]) && !x[1].length)).map(([k, v]) => `<div><dt>${T(k)}</dt><dd>${(Array.isArray(v) ? v : [v]).map(esc).join('<br>')}</dd></div>`).join('')}</dl>`;
  const ownerRows = (o) => (!o ? [] : [['Właściciel sieci', o.owner], ['Kraj rejestracji sieci', o.country ? cname(o.country) : ''], ['Numer sieci', o.asn ? 'AS' + o.asn : ''], ['Zakres adresów', o.net], ['Nazwa adresu', o.host], ['Adres przydzielono', day(o.since)]]);
  $('#iMine').onclick = async () => {
    const b = $('#iMine'), out = $('#iMe'); b.disabled = true; out.innerHTML = '<div class="empty">…</div>';
    try {
      const l = await S.latency({ count: 3 }), m = l.meta; if (!m || !m.ip) throw new Error('ip');
      const o = await S.lookupIp(m.ip).catch(() => null), dec = (s) => { try { return decodeURIComponent(escape(s)); } catch (e) { return s; } };
      out.innerHTML = `<div class="bigip">${esc(m.ip)}</div>` + (o && o.hosting ? `<div class="flag">${T('Wygląda na VPN albo centrum danych, a nie zwykłe łącze domowe.')}</div>` : '') + rows([['Dostawca', o && o.owner], ['Przybliżona lokalizacja', [m.city && dec(m.city), m.country && cname(m.country)].filter(Boolean).join(', ')], ['Numer sieci', o && o.asn ? 'AS' + o.asn : m.asn ? 'AS' + m.asn : ''], ['Nazwa adresu', o && o.host], ['Zakres adresów', o && o.net], ['Najbliższy serwer pomiarowy', m.colo]]);
    } catch (e) { out.innerHTML = `<div class="bad">${T('Nie udało się pobrać informacji. Sprawdź połączenie z internetem.')}</div>`; }
    b.disabled = false;
  };
  const iErr = (m) => { $('#iErr').textContent = m || ''; $('#iErr').hidden = !m; };
  $('#iForm').onsubmit = async (e) => {
    e.preventDefault(); iErr(''); const h = S.hostOf($('#iQ').value), out = $('#iOut'); if (!h) { out.innerHTML = ''; iErr(T('Nieprawidłowy adres.')); return; }
    $('#iGo').disabled = true; out.innerHTML = '<div class="empty">…</div>';
    try {
      if (S.isIp(h)) {
        const o = await S.lookupIp(h);
        out.innerHTML = `<div class="bigip">${esc(h)}</div>` + (o.local ? `<div class="flag">${T('To adres z sieci lokalnej (domowej lub firmowej). W internecie nie ma o nim danych.')}</div>` : (o.hosting ? `<div class="flag">${T('Wygląda na serwer albo centrum danych.')}</div>` : '') + rows(ownerRows(o)));
      } else {
        const d = await S.lookupHost(h); if (d.missing) { out.innerHTML = ''; iErr(T('Taka domena nie istnieje.')); }
        else {
          const paint = (x) => { out.innerHTML = `<div class="bigip">${esc(h)}</div>` + (x && x.cert ? `<div class="flag ${x.cert.ok ? 'good' : ''}">${x.cert.ok ? T('Certyfikat strony jest ważny.') : T('Uwaga: certyfikat strony jest nieprawidłowy.')}</div>` : '') + rows([['Adresy IP', d.ips], ['Domena istnieje od', x && day(x.created)], ['Domena opłacona do', x && day(x.expires)], ['Rejestrator domeny', x && x.registrar], ['Certyfikat wystawił', x && x.cert && x.cert.issuer], ['Certyfikat ważny do', x && x.cert && day(x.cert.to)], ['Oprogramowanie serwera', x && x.server], ['Pocztę obsługuje', d.mx.slice(0, 4)], ['Serwery nazw', d.ns.slice(0, 4)]].concat(ownerRows(d.owner))); };
          paint(null); if (desktop && window.paker.site) window.paker.site(h).then((x) => { if (S.hostOf($('#iQ').value) === h && x) paint(x); }).catch(() => {});
        }
      }
    } catch (x) { out.innerHTML = ''; iErr(T('Nie udało się pobrać informacji. Sprawdź połączenie z internetem.')); }
    $('#iGo').disabled = false;
  };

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

  /* ====================== instrukcja „Jak to działa” (wspólna: pakersoft.com/pomoc) ====================== */
  $('#howTo').onclick = () => {
    const title = T('Jak to działa');
    if (!navigator.onLine) { toast(T('Do obejrzenia instrukcji potrzebny jest internet.')); return; }
    const g = { pgIp: 1, pgDns: 3, pgPing: 3, pgHist: 2 }[($('.page:not([hidden])') || {}).id] || 0;
    const d = document.createElement('div'); d.className = 'guide'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="gbox"><div class="ghead"><h2>${title}</h2><button class="btn sm" aria-label="${T('Zamknij')}">✕</button></div><iframe title="${title}" src="https://pakersoft.com/pomoc/?app=speedtest&amp;embed=1&amp;g=${g}&amp;lang=${LANG}&amp;theme=${document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'}"></iframe></div>`;
    const key = (e) => { if (e.key === 'Escape') close(); }, close = () => { d.remove(); document.removeEventListener('keydown', key); $('#howTo').focus(); };
    document.addEventListener('keydown', key); d.onclick = (e) => { if (e.target === d || e.target.closest('.ghead .btn')) close(); };
    document.body.appendChild(d); $('.ghead .btn', d).focus();
  };
})();
