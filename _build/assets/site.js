/* TNUSRB SI Prep — shell + study features. No dependencies. */
(function () {
  'use strict';
  const D = document, W = window;
  const SITE = W.SITE || { pages: {}, order: [], groups: [], papers: [], real: [], plan: [], fast: [] };
  const BASE = W.BASE || '';
  const KIND = W.PAGE_KIND || 'study';
  const PID = W.PAGE_ID || '';
  const $ = (s, r) => (r || D).querySelector(s);
  const $$ = (s, r) => Array.from((r || D).querySelectorAll(s));
  const el = (tag, attrs, html) => { const e = D.createElement(tag); if (attrs) for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const href = u => BASE + u;

  /* ---------- storage (never throws) ---------- */
  const mem = {};
  const Store = {
    get(k, d) { try { const v = localStorage.getItem('tnusrb2:' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem('tnusrb2:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  };

  /* ---------- preferences ---------- */
  const prefs = Object.assign({ theme: 'system', mode: 'learn', lang: 'both', fs: 17, focus: false, sideOff: false, tocOff: false, grpOff: {} }, Store.get('prefs', {}));
  const savePrefs = () => Store.set('prefs', prefs);
  const desktop = () => W.matchMedia('(min-width: 901px)').matches;
  const toggleSide = () => { if (desktop()) { prefs.sideOff = !prefs.sideOff; savePrefs(); applyPrefs(); } else { D.body.classList.toggle('nav-open'); applyPrefs(); } };
  const toggleToc = () => { prefs.tocOff = !prefs.tocOff; savePrefs(); applyPrefs(); };
  // anchor jumps land a heading at scroll-padding-top; the spy threshold must sit just below that or a clicked topic never becomes current
  const SPY_OFFSET = (parseFloat(getComputedStyle(D.documentElement).scrollPaddingTop) || 148) + 12;
  function applyPrefs() {
    const r = D.documentElement;
    if (prefs.theme === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', prefs.theme);
    r.style.setProperty('--fs', prefs.fs + 'px');
    D.body.setAttribute('data-mode', prefs.mode);
    D.body.setAttribute('data-lang', prefs.lang);
    D.body.classList.toggle('focus', !!prefs.focus);
    r.classList.toggle('side-off', !!prefs.sideOff); r.classList.toggle('toc-off', !!prefs.tocOff);
    const mb = $('#menuBtn'); if (mb) { const open = desktop() ? !prefs.sideOff : D.body.classList.contains('nav-open'); mb.setAttribute('aria-expanded', open ? 'true' : 'false'); mb.title = desktop() ? (prefs.sideOff ? 'Show menu ([)' : 'Hide menu ([)') : 'Menu'; }
    const tt = $('#tocTab'); if (tt) tt.hidden = !prefs.tocOff || D.body.classList.contains('no-toc');
    $$('[data-pref-mode]').forEach(b => b.classList.toggle('on', b.dataset.prefMode === prefs.mode));
    $$('[data-pref-lang]').forEach(b => b.classList.toggle('on', b.dataset.prefLang === prefs.lang));
    const fb = $('#focusBtn'); if (fb) fb.classList.toggle('on', !!prefs.focus);
  }
  // apply theme as early as possible (before paint of body content)
  (function early() { const r = D.documentElement; r.classList.toggle('side-off', !!prefs.sideOff); r.classList.toggle('toc-off', !!prefs.tocOff); if (prefs.theme !== 'system') r.setAttribute('data-theme', prefs.theme); r.style.setProperty('--fs', prefs.fs + 'px'); })();

  /* ---------- toast ---------- */
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', { class: 'toast', role: 'status' }); D.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------- progress model ---------- */
  const doneMap = () => Store.get('done', {});
  const mastMap = () => Store.get('mast', {});
  function pageProgress(id) {
    const p = SITE.pages[id]; if (!p || !p.topics.length) return 0;
    const d = doneMap()[id] || {}; let n = 0; p.topics.forEach(t => { if (d[t.id]) n++; });
    return Math.round(n / p.topics.length * 100);
  }
  function topicState(pid, tid) {
    const d = (doneMap()[pid] || {})[tid], m = (mastMap()[pid] || {})[tid];
    if (m && m.mastered) return 'mast';
    if (d) return 'done';
    if (m && m.a > 0) return 'part';
    return '';
  }
  function totals() {
    let done = 0, all = 0, ans = 0, cor = 0;
    Object.keys(SITE.pages).filter(k => k !== 'HB').forEach(id => { const p = SITE.pages[id]; all += p.topics.length; const d = doneMap()[id] || {}; p.topics.forEach(t => { if (d[t.id]) done++; }); });
    const m = mastMap(); Object.keys(m).forEach(id => Object.keys(m[id]).forEach(t => { ans += m[id][t].a || 0; cor += m[id][t].c || 0; }));
    return { done, all, ans, cor };
  }

  /* ---------- study timer ---------- */
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const Timer = {
    running: false, log: Store.get('time', {}),
    secs() { return this.log[todayKey()] || 0; },
    toggle() { this.running = !this.running; Store.set('timerRun', this.running); this.paint(); toast(this.running ? 'Study timer started' : 'Study timer paused'); },
    reset() { delete this.log[todayKey()]; Store.set('time', this.log); this.running = false; Store.set('timerRun', false); this.paint(); toast('Today\'s timer reset to 0:00:00'); },
    tick() { if (this.running && D.visibilityState === 'visible') { const k = todayKey(); this.log[k] = (this.log[k] || 0) + 1; if (this.log[k] % 15 === 0) Store.set('time', this.log); this.paint(); } },
    paint() {
      const b = $('#timerBtn'); if (!b) return; const s = this.secs(); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      const lbl = $('.lbl', b); if (lbl) lbl.textContent = h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
      const rb = $('#timerReset'); if (rb && !rb.dataset.sure) rb.hidden = !s && !this.running;
      b.classList.toggle('run', this.running); const bar = $('.bar', b); if (bar) bar.style.width = Math.min(100, s / 14400 * 100) + '%';
      b.title = (this.running ? 'Pause' : 'Start') + ' study timer — ' + Math.round(s / 60) + ' of 240 min today';
    },
    streak() { let n = 0; const d = new Date(); for (let i = 0; i < 400; i++) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if ((this.log[k] || 0) >= 600) n++; else if (i > 0) break; d.setDate(d.getDate() - 1); } return n; },
    week() { let t = 0; const d = new Date(); for (let i = 0; i < 7; i++) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); t += this.log[k] || 0; d.setDate(d.getDate() - 1); } return t; }
  };
  Timer.running = !!Store.get('timerRun', false);
  setInterval(() => Timer.tick(), 1000);
  W.addEventListener('beforeunload', () => Store.set('time', Timer.log));

  /* ---------- today's plan ---------- */
  function planDay() {
    const start = Store.get('start', null); if (!start) return null;
    const n = Math.floor((new Date(todayKey()) - new Date(start)) / 864e5) + 1; return n;
  }
  const fmtH = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + 'h ' + m + 'm' : m + ' min'; };
  function todayHTML(compact) {
    const track = Store.get('track', '90');
    const plan = track === '60' ? SITE.fast : SITE.plan; const max = plan.length ? plan[plan.length - 1].d : 90;
    let n = planDay();
    if (n == null) {
      return '<div class="today"><div class="dh"><b>Set your starting point</b></div><div style="font-size:14px;color:var(--fg-2)">Pick a plan and the day you are on. Today\'s tasks then appear here and on the home page.</div>' +
        '<div class="row" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><select id="trk" class="nbtn" style="height:36px"><option value="90">90-day plan</option><option value="60">60-day fast track</option></select>' +
        '<label style="font-size:13.5px">Day <input id="dayIn" type="number" min="1" max="90" value="1" style="width:64px;height:36px;border:1px solid var(--line);border-radius:9px;padding:0 8px;background:var(--surface);color:var(--fg)"></label>' +
        '<button class="btn primary" id="startPlan">Start</button></div></div>';
    }
    const dn = Math.min(Math.max(n, 1), max); const row = plan.find(r => r.d === dn) || plan[0];
    if (!row) return '<div class="today">No plan data.</div>';
    const names = ['Session 1 · ~2.5 h', 'Session 2 · 45 min', 'Session 3 · 45 min'];
    const times = ['2.5h', '45m', '45m'];
    let h = '<div class="today"><div class="dh"><span class="dn">Day ' + dn + ' of ' + max + (row.r ? ' · Review day' : '') + '</span><span style="font-size:13px;color:var(--fg-3)">' + (track === '60' ? '60-day fast track' : '90-day plan') + (n > max ? ' · plan finished, keep revising' : '') + '</span></div>';
    h += '<div class="ss">' + row.s.map(x => x ? x.replace(/href="([^"]+)"/g, (m, u) => 'href="' + BASE + u + '"') : x).map((x, i) => x ? '<span class="tm">' + times[i] + '</span><div>' + x + '</div>' : '').join('') + (row.p ? '<span class="tm">Do</span><div>' + row.p.replace(/href="([^"]+)"/g, (m, u) => 'href="' + BASE + u + '"') + '</div>' : '') + '</div>';
    if (!compact) h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="dayPrev">← Previous day</button><button class="btn" id="dayNext">Next day →</button><button class="btn" id="resetPlan">Change plan</button></div>';
    return h + '</div>';
  }
  function bindToday(root) {
    const sp = $('#startPlan', root);
    if (sp) sp.onclick = () => { const d = Math.max(1, Math.min(90, +$('#dayIn', root).value || 1)); const t = new Date(todayKey()); t.setDate(t.getDate() - (d - 1)); Store.set('start', t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0')); Store.set('track', $('#trk', root).value); refreshToday(); };
    const shift = k => { const s = new Date(Store.get('start')); s.setDate(s.getDate() - k); Store.set('start', s.getFullYear() + '-' + String(s.getMonth() + 1).padStart(2, '0') + '-' + String(s.getDate()).padStart(2, '0')); refreshToday(); };
    const nx = $('#dayNext', root), pv = $('#dayPrev', root), rs = $('#resetPlan', root);
    if (nx) nx.onclick = () => shift(1); if (pv) pv.onclick = () => shift(-1);
    if (rs) rs.onclick = () => { Store.set('start', null); refreshToday(); };
  }
  function refreshToday() {
    const p = $('#popToday'); if (p && p.classList.contains('show')) { p.innerHTML = '<h3>Today\'s plan</h3>' + todayHTML(false); bindToday(p); }
    const h = $('#homeToday'); if (h) { h.innerHTML = todayHTML(false); bindToday(h); }
    const dn = planDay(); const b = $('#todayBtn .lbl'); if (b) b.textContent = dn ? 'Day ' + Math.min(dn, 90) : 'Today';
  }

  /* ---------- top bar ---------- */
  const IC = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.500-3.500"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    aa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 4L3 19h2.300l1.300-3.500h6L13.900 19h2.300L10.200 4zm-1.700 9.600L9.500 7.700l2.200 5.900zM17 10l-2.200 6h1.600l.5-1.500h2.500l.5 1.500H21.500L19.300 10z"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 010 18" fill="currentColor"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    logo: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#0052cc"/><path d="M16 5.500l8 3v6c0 5-3.200 8.600-8 10.500-4.800-1.900-8-5.500-8-10.500v-6z" fill="#fff" opacity=".95"/><path d="M12.200 15.400l2.700 2.700 5-5.400" fill="none" stroke="#0052cc" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function buildNav() {
    const nav = $('#nav'); if (!nav) return;
    const first = SITE.order[0] ? SITE.pages[SITE.order[0]].url : 'index.html';
    const links = [['Study', first, KIND === 'study'], ['Handbook', 'D2-Exam-Intelligence-Handbook.html', KIND === 'handbook'], ['Flashcards', 'flashcards.html', KIND === 'flash'], ['Mock tests', 'index.html#mocks', KIND === 'paper'], ['Past papers', 'question-papers.html', KIND === 'pyq' || KIND === 'pyqview'], ['Progress', 'dashboard.html', KIND === 'dash']];
    nav.innerHTML = '<button class="nbtn icon menu-btn" id="menuBtn" aria-label="Open navigation">' + IC.menu + '</button>' +
      '<a class="brand" href="' + href('index.html') + '">' + IC.logo + '<span>TNUSRB SI Prep</span></a>' +
      '<nav class="nav-links" aria-label="Main">' + links.map(l => '<a href="' + href(l[1]) + '"' + (l[2] ? ' class="on"' : '') + '>' + l[0] + '</a>').join('') + '</nav><span class="nav-spacer"></span>' +
      '<button class="nbtn" id="searchBtn" aria-label="Search">' + IC.search + '<span class="lbl">Search topics</span><kbd>⌘K</kbd></button>' +
      '<button class="nbtn tp" id="todayBtn" aria-label="Today\'s plan">' + IC.cal + '<span class="lbl">Today</span></button>' +
      '<button class="nbtn timer-pill" id="timerBtn" aria-label="Study timer">' + IC.clock + '<span class="lbl">0:00:00</span><i class="bar"></i></button>' +
      '<button class="nbtn icon timer-reset" id="timerReset" aria-label="Reset today\'s timer" title="Reset today\'s timer" hidden>' + IC.reset + '</button>' +
      '<button class="nbtn icon" id="setBtn" aria-label="Reading settings">' + IC.aa + '</button>' +
      '<button class="nbtn icon" id="themeBtn" aria-label="Switch theme">' + IC.theme + '</button>';
    D.body.appendChild(el('div', { class: 'pop', id: 'popToday' }));
    D.body.appendChild(el('div', { class: 'pop', id: 'popSet' }));
    $('#menuBtn').onclick = toggleSide;
    $('#searchBtn').onclick = openPalette;
    $('#timerBtn').onclick = () => Timer.toggle();
    // two-step reset so a stray click cannot wipe the day's time
    const rb = $('#timerReset'); let rbT = 0; const rbOff = () => { clearTimeout(rbT); delete rb.dataset.sure; rb.classList.remove('sure'); rb.title = 'Reset today\'s timer'; rb.innerHTML = IC.reset; Timer.paint(); };
    rb.onclick = e => { e.stopPropagation(); if (rb.dataset.sure) { rbOff(); Timer.reset(); return; } rb.dataset.sure = 1; rb.classList.add('sure'); rb.title = 'Click again to reset'; rb.innerHTML = '<span class="rs-t">Reset?</span>'; rbT = setTimeout(rbOff, 3000); };
    $('#themeBtn').onclick = () => { const cur = D.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); prefs.theme = cur === 'dark' ? 'light' : 'dark'; savePrefs(); applyPrefs(); };
    $('#todayBtn').onclick = e => { e.stopPropagation(); const p = $('#popToday'); $('#popSet').classList.remove('show'); p.innerHTML = '<h3>Today\'s plan</h3>' + todayHTML(false); bindToday(p); p.classList.toggle('show'); };
    $('#setBtn').onclick = e => { e.stopPropagation(); const p = $('#popSet'); $('#popToday').classList.remove('show'); p.innerHTML = settingsHTML(); bindSettings(p); p.classList.toggle('show'); };
    D.addEventListener('click', e => { if (!e.target.closest('.pop') && !e.target.closest('#todayBtn') && !e.target.closest('#setBtn')) $$('.pop').forEach(p => p.classList.remove('show')); });
    Timer.paint(); refreshToday();
  }
  function settingsHTML() {
    return '<h3>Reading settings</h3>' +
      '<div class="row"><label>Text size<small>Bigger is easier on the eyes</small></label><span class="seg"><button id="fsM">A−</button><button id="fsP">A+</button></span></div>' +
      '<div class="row"><label>Theme</label><span class="seg">' + ['system', 'light', 'dark'].map(t => '<button data-th="' + t + '" class="' + (prefs.theme === t ? 'on' : '') + '">' + t[0].toUpperCase() + t.slice(1) + '</button>').join('') + '</span></div>' +
      '<div class="row"><label>Language<small>For explanations and questions</small></label><span class="seg"><button data-pref-lang="both">EN + த</button><button data-pref-lang="en">EN</button><button data-pref-lang="ta">த</button></span></div>' +
      '<div class="row"><label>Study mode<small>Learn: all detail · Revise: key points · Test: questions only</small></label></div><div class="row" style="margin-top:-4px"><span class="seg"><button data-pref-mode="learn">Learn</button><button data-pref-mode="revise">Revise</button><button data-pref-mode="test">Test</button></span></div>' +
      '<div class="row"><label>Focus mode<small>Hides the side panels</small></label><button class="btn" id="focusBtn2">Toggle</button></div>' +
      '<div class="row"><label>My data<small>Progress is stored in this browser</small></label><button class="btn" id="resetAll">Reset all</button></div>';
  }
  function bindSettings(p) {
    $('#fsM', p).onclick = () => { prefs.fs = Math.max(14, prefs.fs - 1); savePrefs(); applyPrefs(); };
    $('#fsP', p).onclick = () => { prefs.fs = Math.min(24, prefs.fs + 1); savePrefs(); applyPrefs(); };
    $$('[data-th]', p).forEach(b => b.onclick = () => { prefs.theme = b.dataset.th; savePrefs(); applyPrefs(); $$('[data-th]', p).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-pref-lang]', p).forEach(b => b.onclick = () => { prefs.lang = b.dataset.prefLang; savePrefs(); applyPrefs(); });
    $$('[data-pref-mode]', p).forEach(b => b.onclick = () => { prefs.mode = b.dataset.prefMode; savePrefs(); applyPrefs(); });
    $('#focusBtn2', p).onclick = () => { prefs.focus = !prefs.focus; savePrefs(); applyPrefs(); };
    $('#resetAll', p).onclick = function () { if (this.dataset.sure) { try { Object.keys(localStorage).filter(k => k.indexOf('tnusrb') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); } else { this.dataset.sure = 1; this.textContent = 'Tap again to erase everything'; } };
    applyPrefs();
  }

  /* ---------- sidebar ---------- */
  function buildSide() {
    const side = $('#side'); if (!side) return;
    let h = '<nav class="tree" aria-label="Site">';
    h += '<a class="it' + (KIND === 'home' ? ' on' : '') + '" href="' + href('index.html') + '"><span class="ico">⌂</span><span class="lbl">Home</span></a>';
    (SITE.groups || []).forEach(g => {
      const hasCur = g.items.some(i => (i === PID && KIND === 'study') || (i === 'HB' && KIND === 'handbook') || (i === 'FL' && KIND === 'flash') || (i === 'DB' && KIND === 'dash') || (i === 'MK' && KIND === 'paper'));
      const gOff = !!(prefs.grpOff || {})[g.name] && !hasCur;
      h += '<button type="button" class="grp' + (gOff ? ' shut' : '') + '" data-g="' + esc(g.name) + '" aria-expanded="' + (gOff ? 'false' : 'true') + '"><span>' + esc(g.name) + '</span></button><div class="grpbody"' + (gOff ? ' hidden' : '') + '>';
      g.items.forEach(id => {
        if (id === 'HB') { h += '<a class="it' + (KIND === 'handbook' ? ' on' : '') + '" href="' + href('D2-Exam-Intelligence-Handbook.html') + '"><span class="ico">🎯</span><span class="lbl">Exam handbook &amp; cheat sheets</span></a>'; return; }
        if (id === 'FL') { h += '<a class="it' + (KIND === 'flash' ? ' on' : '') + '" href="' + href('flashcards.html') + '"><span class="ico">🃏</span><span class="lbl">Flashcards</span></a>'; return; }
        if (id === 'PQ') {
          const on = KIND === 'pyq' || KIND === 'pyqview'; const list = SITE.pyq || [];
          const ys = Array.from(new Set(list.map(p => p.year))).sort((a, b) => b - a);
          const cid = KIND === 'pyqview' ? new URLSearchParams(location.search).get('p') : ''; const cp = list.find(p => p.id === cid);
          const vurl = p => href('D4-Question-Papers/viewer.html?p=' + encodeURIComponent(p.id));
          let s = '<a data-all="1" href="' + href('question-papers.html') + '"' + (KIND === 'pyq' ? ' class="on"' : '') + '><span>All papers</span><span class="pct">' + list.length + '</span></a><div class="h2">By year</div>';
          ys.forEach(y => {
            const yp = list.filter(p => p.year === y), open = !!cp && cp.year === y;
            s += '<a data-year="' + y + '" href="' + href('question-papers.html#y' + y) + '"' + (open ? ' class="on"' : '') + '><span>' + y + '</span><span class="pct">' + yp.length + '</span></a>';
            if (open) s += '<div class="sub2">' + yp.map(p => '<a href="' + vurl(p) + '"' + (p.id === cp.id ? ' class="on" aria-current="page"' : '') + '>' + esc(p.title) + '</a>').join('') + '</div>';
          });
          h += '<details' + (on ? ' open' : '') + '><summary><span class="ico">🗂️</span><span class="lbl">Past question papers</span></summary><div class="sub">' + s + '</div></details>';
          return;
        }
        if (id === 'DB') { h += '<a class="it' + (KIND === 'dash' ? ' on' : '') + '" href="' + href('dashboard.html') + '"><span class="ico">📊</span><span class="lbl">My progress</span></a>'; return; }
        if (id === 'MK') {
          const link = q => '<a href="' + href(q.url) + '"' + (W.PAPER_URL === q.url ? ' class="on"' : '') + '>' + esc(q.short) + '</a>';
          h += '<details' + (KIND === 'paper' ? ' open' : '') + '><summary><span class="ico">📝</span><span class="lbl">Mock &amp; real papers</span></summary><div class="sub"><div class="h2">Mock papers</div>' + (SITE.papers || []).map(link).join('') + '<div class="h2">Real past papers</div>' + (SITE.real || []).map(link).join('') + '</div></details>';
          return;
        }
        const p = SITE.pages[id]; if (!p) return; const cur = id === PID && (KIND === 'study');
        const pc = pageProgress(id);
        if (cur) {
          h += '<details open><summary class="cur"><span class="ico">' + p.icon + '</span><span class="lbl">' + esc(p.short) + '</span><span class="pct' + (pc === 100 ? ' full' : '') + '">' + pc + '%</span></summary><div class="sub">';
          let last = '';
          p.topics.forEach(t => { if (t.h2 !== last) { last = t.h2; h += '<div class="h2">' + esc(t.h2) + '</div>'; } h += '<a href="#' + t.id + '" data-tid="' + t.id + '"><span class="dot ' + topicState(id, t.id) + '"></span><span>' + esc(t.t) + '</span></a>'; });
          h += '</div></details>';
        } else {
          h += '<a class="it" data-pid="' + id + '" href="' + href(p.url) + '"><span class="ico">' + p.icon + '</span><span class="lbl">' + esc(p.short) + '</span><span class="pct' + (pc === 100 ? ' full' : '') + '">' + (pc ? pc + '%' : '') + '</span></a>';
        }
      });
      h += '</div>';
    });
    side.innerHTML = h + '</nav>';
    $$('.grp', side).forEach(b => b.onclick = () => { const shut = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', shut ? 'false' : 'true'); b.classList.toggle('shut', shut); b.nextElementSibling.hidden = shut; prefs.grpOff = Object.assign({}, prefs.grpOff); if (shut) prefs.grpOff[b.dataset.g] = 1; else delete prefs.grpOff[b.dataset.g]; savePrefs(); });
    const on = $('.sub a.on', side); const cur = $('summary.cur', side);
    if (cur) { const sr = side.getBoundingClientRect(), cr = cur.getBoundingClientRect(); side.scrollTop = Math.max(0, side.scrollTop + cr.top - sr.top - 80); }
  }
  function refreshSideDots() {
    const p = SITE.pages[PID]; if (!p) return; const side = $('#side'); if (!side) return;
    $$('.sub a[data-tid]', side).forEach(a => { const d = $('.dot', a); if (d) d.className = 'dot ' + topicState(PID, a.dataset.tid); });
    const pct = $('summary.cur .pct', side); if (pct) { const v = pageProgress(PID); pct.textContent = v + '%'; pct.classList.toggle('full', v === 100); }
    $$('a.it[data-pid] .pct', side).forEach(e => { const v = pageProgress(e.parentNode.dataset.pid); e.textContent = v ? v + '%' : ''; e.classList.toggle('full', v === 100); });
  }

  /* ---------- command palette ---------- */
  let palIdx = [], palSel = 0;
  function palItems() {
    const out = [];
    const cmd = (t, s, ic, fn) => out.push({ t, s, ic, fn, type: 'Actions' });
    cmd('Open today\'s plan', 'See what to study today', '📅', () => $('#todayBtn').click());
    cmd('Switch to Revise mode', 'Key points only, concepts folded', '⚡', () => { prefs.mode = 'revise'; savePrefs(); applyPrefs(); toast('Revise mode'); });
    cmd('Switch to Learn mode', 'Everything visible', '📘', () => { prefs.mode = 'learn'; savePrefs(); applyPrefs(); toast('Learn mode'); });
    cmd('Switch to Test mode', 'Questions only', '🎯', () => { prefs.mode = 'test'; savePrefs(); applyPrefs(); toast('Test mode'); });
    cmd('Toggle dark / light', 'Switch the theme', '🌓', () => $('#themeBtn').click());
    cmd('Toggle focus mode', 'Hide side panels', '🔍', () => { prefs.focus = !prefs.focus; savePrefs(); applyPrefs(); });
    cmd('Reset today\'s study timer', 'Set today\'s studied time back to 0', '↺', () => { if (confirm('Reset today\'s study timer to 0:00:00?')) Timer.reset(); });
    cmd('Start / pause study timer', 'Track your 4 hours', '⏱', () => Timer.toggle());
    out.push({ t: 'Home', s: 'Overview and your progress', ic: '🏠', type: 'Pages', url: 'index.html' });
    out.push({ t: 'Flashcards', s: 'Spaced repetition on all questions', ic: '🃏', type: 'Pages', url: 'flashcards.html' });
    out.push({ t: 'My progress', s: 'Scores and weak topics', ic: '📊', type: 'Pages', url: 'dashboard.html' });
    out.push({ t: 'Exam handbook', s: 'Patterns, formulas, last-15-day plan', ic: '🎯', type: 'Pages', url: 'D2-Exam-Intelligence-Handbook.html' });
    SITE.order.forEach(id => { const p = SITE.pages[id]; out.push({ t: p.title, s: p.topics.length + ' topics', ic: p.icon, type: 'Pages', url: p.url }); });
    (SITE.pyq || []).forEach(p => out.push({ t: p.title + ' (' + p.year + ')', s: [p.kind, p.lang, p.src].join(' · '), ic: '🗂️', type: 'Past papers', url: 'D4-Question-Papers/viewer.html?p=' + encodeURIComponent(p.id) }));
    (SITE.papers || []).concat(SITE.real || []).forEach(p => out.push({ t: p.title, s: p.purpose || '', ic: '📝', type: 'Mock tests', url: p.url }));
    SITE.order.forEach(id => { const p = SITE.pages[id]; p.topics.forEach(t => out.push({ t: t.t, s: p.short + ' › ' + t.h2, ic: '•', type: 'Topics', url: p.url + '#' + t.id })); });
    (SITE.hb || []).forEach(t => out.push({ t: t.t, s: 'Handbook', ic: '🎯', type: 'Handbook', url: 'D2-Exam-Intelligence-Handbook.html#' + t.id }));
    return out;
  }
  function openPalette() {
    let back = $('#pal'); if (!back) {
      back = el('div', { class: 'pal-back', id: 'pal' }, '<div class="pal" role="dialog" aria-label="Search"><input id="palIn" placeholder="Search topics, papers, actions…  (தமிழ் also works)" autocomplete="off" spellcheck="false"><div class="pal-list" id="palList"></div><div class="pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>');
      D.body.appendChild(back); palIdx = palItems();
      back.addEventListener('mousedown', e => { if (e.target === back) closePalette(); });
      $('#palIn').addEventListener('input', paintPal);
      $('#palIn').addEventListener('keydown', e => {
        const items = $$('#palList a'); if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(items.length - 1, palSel + 1); markSel(); } else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); markSel(); } else if (e.key === 'Enter') { e.preventDefault(); if (items[palSel]) items[palSel].click(); } else if (e.key === 'Escape') closePalette();
      });
    }
    back.classList.add('show'); const i = $('#palIn'); i.value = ''; paintPal(); setTimeout(() => i.focus(), 20);
  }
  function closePalette() { const b = $('#pal'); if (b) b.classList.remove('show'); }
  function markSel() { $$('#palList a').forEach((a, i) => a.classList.toggle('sel', i === palSel)); const s = $('#palList a.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); }
  function paintPal() {
    const q = $('#palIn').value.trim().toLowerCase(); let res;
    if (!q) res = palIdx.filter(x => x.type === 'Actions' || x.type === 'Pages').slice(0, 14);
    else {
      const terms = q.split(/\s+/);
      res = palIdx.map(x => { const hay = (x.t + ' ' + x.s).toLowerCase(); let sc = 0; for (const t of terms) { const i = hay.indexOf(t); if (i < 0) return null; sc += (x.t.toLowerCase().indexOf(t) === 0 ? 3 : x.t.toLowerCase().indexOf(t) > 0 ? 2 : 1); } return { x, sc }; }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 40).map(r => r.x);
    }
    let h = '', last = ''; res.forEach((x, i) => { if (x.type !== last) { last = x.type; h += '<div class="sec">' + x.type + '</div>'; } h += '<a data-i="' + i + '"><span class="ic">' + x.ic + '</span><span><div class="t">' + esc(x.t) + '</div><div class="s">' + esc(x.s) + '</div></span></a>'; });
    $('#palList').innerHTML = h || '<div class="sec">No results. Try a shorter word.</div>'; palSel = 0; markSel();
    $$('#palList a').forEach((a, i) => a.onclick = () => { const x = res[i]; closePalette(); if (x.fn) x.fn(); else location.href = href(x.url); });
  }

  /* ---------- study page enhancer ---------- */
  function enhanceStudy() {
    const page = $('#page'); if (!page) return;
    const pid = PID || 'x';
    $$('table', page).forEach(t => { if (!t.parentElement.classList.contains('tbl')) { const w = el('div', { class: 'tbl' }); t.before(w); w.appendChild(t); } });

    // wrap every h3 + following siblings into a topic section
    const topics = [];
    $$('h3', page).forEach(h => {
      const sec = el('section', { class: 'topic', id: 't-' + h.id }); const nodes = []; let n = h.nextSibling;
      while (n && !(n.nodeType === 1 && (n.tagName === 'H2' || n.tagName === 'H3'))) { nodes.push(n); n = n.nextSibling; }
      h.before(sec); sec.appendChild(h); nodes.forEach(x => sec.appendChild(x)); topics.push({ sec, h });
      // done checkbox
      const d = (doneMap()[pid] || {})[h.id]; const lab = el('label', { class: 'topic-check' + (d ? ' on' : '') }, '<input type="checkbox"' + (d ? ' checked' : '') + ' aria-label="Mark topic done"><span>' + (d ? 'Done' : 'Mark done') + '</span>');
      lab.querySelector('input').onchange = e => { setDone(pid, h.id, e.target.checked, lab); };
      h.appendChild(lab);
      // fold button for Revise mode
      const concept = $('.callout.en, .callout.ta', sec);
      if (concept) { const fb = el('button', { class: 'fold-btn', type: 'button' }, '＋ Show full explanation'); fb.onclick = () => { const on = sec.classList.toggle('topic-concept-on'); fb.textContent = on ? '－ Hide explanation' : '＋ Show full explanation'; }; concept.before(fb); }
    });
    // MCQ sets
    topics.forEach(({ sec, h }) => initMCQ(sec, h, pid));
    // handbook / other pages without h3 sections still get table wrapping only
    buildToc(page, topics, pid);
    buildModebar(page);
    initHighlighter(page, pid);
    buildPager(page);
    // continue where you left off
    scrollSpy(page, pid);
    restoreHash();
  }
  function setDone(pid, tid, v, lab) {
    const m = doneMap(); m[pid] = m[pid] || {}; if (v) m[pid][tid] = 1; else delete m[pid][tid]; Store.set('done', m);
    if (lab) { lab.classList.toggle('on', v); lab.querySelector('span').textContent = v ? 'Done' : 'Mark done'; const cb = lab.querySelector('input'); cb.checked = v; }
    refreshSideDots(); paintTocDone(pid);
    if (v) toast('Topic done ✓ — keep going');
  }
  function initMCQ(sec, h, pid) {
    const sets = $$('.mcq-set', sec); if (!sets.length) return;
    const store = Store.get('mcqa', {}); store[pid] = store[pid] || {}; const saved = store[pid][h.id] || {};
    const set = sets[0]; const qs = $$('.mcq', set);
    if (!$('.mcq-head', set)) set.prepend(el('div', { class: 'mcq-head' }, '<span class="tt">Practice questions</span><span class="mastered-badge">★ Mastered</span><span class="score"><span class="meter"><i></i></span><span class="sc"></span><button class="btn rs" type="button">Reset</button></span>'));
    const L = 'ABCD';
    function recalc(announce) {
      let a = 0, c = 0; qs.forEach(q => { if (q.classList.contains('answered')) { a++; if (q.classList.contains('ok')) c++; } });
      $('.sc', set).textContent = a + '/' + qs.length + ' answered · ' + c + ' correct'; $('.meter i', set).style.width = (a / qs.length * 100) + '%';
      const mastered = qs.length >= 5 && a === qs.length && c / qs.length >= 0.8; set.classList.toggle('mastered', mastered);
      const m = mastMap(); m[pid] = m[pid] || {}; m[pid][h.id] = { a, c, n: qs.length, mastered }; Store.set('mast', m);
      if (announce && mastered) toast('★ Topic mastered — great work!'); refreshSideDots();
    }
    qs.forEach((q, i) => {
      const ans = (q.dataset.ans || '').toUpperCase(); const lis = $$('ol.opts > li', q); const exp = $('.exp', q); if (exp) exp.dataset.ans = ans;
      lis.forEach((li, j) => { li.dataset.l = L[j]; li.tabIndex = 0; if (L[j] === ans) li.dataset.correct = '1'; });
      const pick = (j, silent) => { if (q.classList.contains('answered')) return; q.classList.add('answered'); const good = L[j] === ans; q.classList.add(good ? 'ok' : 'no'); lis.forEach((x, k) => { if (L[k] === ans) x.classList.add('correct'); }); if (!good) lis[j].classList.add('wrong'); store[pid][h.id] = store[pid][h.id] || {}; store[pid][h.id][i] = L[j]; Store.set('mcqa', store); recalc(!silent); };
      lis.forEach((li, j) => { li.onclick = () => pick(j); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(j); } }; });
      if (saved[i]) pick(L.indexOf(saved[i]), true);
    });
    $('.rs', set).onclick = () => { qs.forEach(q => { q.classList.remove('answered', 'ok', 'no'); $$('li', q).forEach(li => li.classList.remove('correct', 'wrong')); }); store[pid][h.id] = {}; Store.set('mcqa', store); recalc(false); };
    recalc(false);
  }
  function buildToc(page, topics, pid) {
    const toc = $('#toc'); if (!toc) return;
    const heads = $$('h2, h3', page); if (heads.length < 3) { D.body.classList.add('no-toc'); return; }
    let h = '<h4><span>On this page</span><button type="button" id="tocHide" class="colbtn" aria-label="Hide this panel" title="Hide this panel (])"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg></button></h4>'; heads.forEach(x => { h += '<a class="' + (x.tagName === 'H3' ? 'l3' : 'l2') + '" href="#' + x.id + '" data-id="' + x.id + '">' + esc(x.textContent.replace(/Mark done|Done/g, '').trim()) + '</a>'; });
    h += '<div class="mini" id="tocMini"></div>'; toc.innerHTML = h; paintTocDone(pid);
    $('#tocHide').onclick = toggleToc;
    const tab = el('button', { type: 'button', class: 'toc-tab', id: 'tocTab', 'aria-label': 'Show the On this page panel', title: 'Show On this page (])' }, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg><span>On this page</span>'); tab.hidden = !prefs.tocOff; tab.onclick = toggleToc; D.body.appendChild(tab);
  }
  function paintTocDone(pid) {
    const p = SITE.pages[pid]; const d = doneMap()[pid] || {};
    $$('#toc a.l3').forEach(a => a.classList.toggle('done', !!d[a.dataset.id]));
    const mini = $('#tocMini'); if (!mini || !p) return; const n = p.topics.filter(t => d[t.id]).length;
    mini.innerHTML = '<b>' + n + ' of ' + p.topics.length + '</b> topics done<div class="meter" style="width:100%;margin-top:8px"><i style="width:' + (p.topics.length ? n / p.topics.length * 100 : 0) + '%"></i></div><div style="margin-top:8px;color:var(--fg-3)">Press <kbd style="font:600 11px var(--mono)">j</kbd> / <kbd style="font:600 11px var(--mono)">k</kbd> for next / previous topic, <kbd style="font:600 11px var(--mono)">m</kbd> to mark done.</div>';
  }
  function buildModebar(page) {
    const bar = el('div', { class: 'modebar', id: 'modebar' }, '<span class="seg" role="group" aria-label="Study mode"><button data-pref-mode="learn" title="Full explanations, examples and practice">📘 Learn</button><button data-pref-mode="revise" title="Key facts, exam points and memory tricks only">⚡ Revise</button><button data-pref-mode="test" title="Practice questions only">🎯 Test</button></span>' +
      '<span class="hint" id="modeHint"></span>' +
      '<span class="seg" role="group" aria-label="Language"><button data-pref-lang="both">EN + த</button><button data-pref-lang="en">EN</button><button data-pref-lang="ta">த</button></span>' +
      '<span class="seg"><button id="focusBtn" title="Hide side panels (f)">Focus</button><button id="revealBtn" title="Show every answer">Answers</button></span>');
    const h1 = $('h1', page); const sub = $('.subtitle', page); (sub || h1).after(bar);
    const hints = { learn: 'Full detail: concept, examples, facts and practice.', revise: 'Key facts, exam points and tricks. Tap “Show full explanation” anywhere.', test: 'Just the questions. Answer, then read the explanation.' };
    const paint = () => { $('#modeHint').textContent = hints[prefs.mode]; };
    $$('[data-pref-mode]', bar).forEach(b => b.onclick = () => { prefs.mode = b.dataset.prefMode; savePrefs(); applyPrefs(); paint(); });
    $$('[data-pref-lang]', bar).forEach(b => b.onclick = () => { prefs.lang = b.dataset.prefLang; savePrefs(); applyPrefs(); });
    $('#focusBtn', bar).onclick = () => { prefs.focus = !prefs.focus; savePrefs(); applyPrefs(); };
    $('#revealBtn', bar).onclick = function () { const on = D.body.classList.toggle('revealall'); this.classList.toggle('on', on); this.textContent = on ? 'Hide answers' : 'Answers'; };
    paint(); applyPrefs();
  }
  function buildPager(page) {
    const i = SITE.order.indexOf(PID); if (i < 0) return;
    const prev = SITE.pages[SITE.order[i - 1]], next = SITE.pages[SITE.order[i + 1]];
    const pg = el('nav', { class: 'pager', 'aria-label': 'Previous and next page' }, (prev ? '<a href="' + href(prev.url) + '"><small>← Previous</small><b>' + esc(prev.title) + '</b></a>' : '<span></span>') + (next ? '<a class="next" href="' + href(next.url) + '"><small>Next →</small><b>' + esc(next.title) + '</b></a>' : '<span></span>'));
    page.appendChild(pg);
  }
  function scrollSpy(page, pid) {
    const heads = $$('h2[id], h3[id]', page); if (!heads.length) return;
    const tocA = {}, sideA = {}; $$('#toc a').forEach(a => tocA[a.dataset.id] = a); $$('#side .sub a[data-tid]').forEach(a => sideA[a.dataset.tid] = a);
    const rp = $('#rp'); let curId = '', tops = [], raf = 0;
    const measure = () => { const y = W.scrollY; tops = heads.map(h => h.getBoundingClientRect().top + y); };
    // keep the highlighted link visible inside its own scroll panel without ever moving the page itself
    const reveal = (a, box) => { if (!a || !box || !box.offsetParent) return; const ar = a.getBoundingClientRect(), br = box.getBoundingClientRect(); if (ar.top < br.top + 48) box.scrollTop += ar.top - br.top - 64; else if (ar.bottom > br.bottom - 48) box.scrollTop += ar.bottom - br.bottom + 64; };
    const setOn = (map, box, id, sel) => { $$(sel).forEach(a => { if (a !== map[id]) a.classList.remove('on'); }); const a = map[id]; if (a) { a.classList.add('on'); reveal(a, box); } };
    const upd = force => {
      const de = D.documentElement; const max = de.scrollHeight - de.clientHeight; if (rp) rp.style.width = (max > 0 ? Math.min(100, W.scrollY / max * 100) : 0) + '%';
      const find = () => { const y = W.scrollY + SPY_OFFSET; let lo = 0, hi = tops.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (tops[m] <= y) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
      let idx = find();
      // self-heal: if the cached positions are stale (layout moved), the live rects disagree with the answer, so re-measure once
      const lim = SPY_OFFSET + 0.5; const stale = (idx >= 0 && heads[idx].getBoundingClientRect().top > lim) || (idx + 1 < heads.length && heads[idx + 1].getBoundingClientRect().top <= lim);
      if (stale) { measure(); idx = find(); }
      if (max > 0 && W.scrollY >= max - 4) idx = heads.length - 1; // at the very bottom the last heading wins
      const cur = idx >= 0 ? heads[idx] : null; const id = cur ? cur.id : '';
      if (!force && id === curId) return; curId = id;
      // the left menu lists topics (h3) only; on a section heading (h2) point at its first topic
      let sideId = id; if (cur && cur.tagName === 'H2') { const n = heads[idx + 1]; sideId = n && n.tagName === 'H3' ? n.id : ''; }
      setOn(tocA, $('#toc'), id, '#toc a.on'); setOn(sideA, $('#side'), sideId, '#side .sub a.on');
      if (cur && cur.tagName === 'H3') Store.set('last', { page: pid, tid: id, t: cur.textContent.replace(/Mark done|Done/g, '').trim(), ts: Date.now() });
    };
    const relayout = () => { measure(); upd(true); };
    W.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; upd(false); }); }, { passive: true });
    W.addEventListener('resize', relayout); W.addEventListener('load', relayout); W.addEventListener('hashchange', () => setTimeout(relayout, 30));
    // heights change when fonts load, modes or languages toggle, answers open: re-measure instead of drifting
    if (W.ResizeObserver) { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(relayout, 60); }).observe(page); }
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(relayout);
    relayout();
  }
  function restoreHash() { if (location.hash) { const t = D.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => t.scrollIntoView(), 60); } }

  /* ---------- highlighter (select text → colour; saved per page) ---------- */
  function initHighlighter(page, pid) {
    const EX = '.mcq-head,.modebar,.topic-check,.fold-btn,.seltool,.pager,.exp';
    const textNodes = () => { const out = []; const w = D.createTreeWalker(page, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && n.parentElement.closest(EX)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }); let n, c = 0; while ((n = w.nextNode())) { out.push({ n, s: c }); c += n.nodeValue.length; } out.total = c; return out; };
    const posOf = (c, o, list) => {
      if (c.nodeType === 3) { const f = list.find(x => x.n === c); if (f) return f.s + o; }
      const r = D.createRange(); try { r.setStart(c, o); } catch (e) { return null; } r.collapse(true);
      for (const x of list) { if (r.comparePoint(x.n, 0) > 0) return x.s; } return list.total;
    };
    function wrap(s, e, color, id) {
      const list = textNodes(); const hits = list.filter(x => x.s < e && x.s + x.n.nodeValue.length > s);
      hits.forEach(x => { let n = x.n; const a = Math.max(s - x.s, 0), b = Math.min(e - x.s, n.nodeValue.length); if (b <= a) return; if (b < n.nodeValue.length) n.splitText(b); let mid = n; if (a > 0) mid = n.splitText(a); const m = el('mark', { class: 'hl-' + color, 'data-hid': id }); mid.before(m); m.appendChild(mid); });
    }
    const list = () => Store.get('hl', {})[pid] || [];
    const save = arr => { const a = Store.get('hl', {}); a[pid] = arr; Store.set('hl', a); };
    // restore
    list().forEach(h => wrap(h.s, h.e, h.c, h.id));
    // toolbar
    const tb = el('div', { class: 'seltool', id: 'seltool' }, '<button class="y" data-c="y" title="Highlight: key point">A</button><button class="r" data-c="r" title="Highlight: hard / revise again">A</button><button class="g" data-c="g" title="Highlight: got it">A</button><button class="p" data-c="p" title="Highlight: memory trick">A</button><button class="x" data-c="x" title="Remove highlight">✕</button>');
    D.body.appendChild(tb); let pending = null, removeId = null;
    const hide = () => { tb.classList.remove('show'); pending = null; removeId = null; };
    function showAt(rect) { tb.classList.add('show'); const w = tb.offsetWidth || 160; tb.style.left = Math.max(8, Math.min(W.scrollX + D.documentElement.clientWidth - w - 8, W.scrollX + rect.left + rect.width / 2 - w / 2)) + 'px'; tb.style.top = (W.scrollY + rect.top - 46) + 'px'; }
    D.addEventListener('mouseup', e => { if (e.target.closest('.seltool')) return; setTimeout(() => {
      const sel = W.getSelection(); const mk = e.target.closest && e.target.closest('mark[data-hid]');
      if (sel && !sel.isCollapsed && sel.rangeCount) { const r = sel.getRangeAt(0); if (!page.contains(r.commonAncestorContainer) || (r.commonAncestorContainer.parentElement && r.commonAncestorContainer.parentElement.closest(EX))) { hide(); return; } if (r.toString().trim().length < 3) { hide(); return; } pending = r.cloneRange(); removeId = null; $$('button:not(.x)', tb).forEach(b => b.style.display = ''); showAt(r.getBoundingClientRect()); }
      else if (mk) { pending = null; removeId = mk.dataset.hid; $$('button:not(.x)', tb).forEach(b => b.style.display = 'none'); showAt(mk.getBoundingClientRect()); }
      else hide(); }, 10); });
    D.addEventListener('scroll', () => { if (tb.classList.contains('show') && !removeId) { /* keep */ } }, { passive: true });
    tb.addEventListener('mousedown', e => e.preventDefault());
    tb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c;
      if (c === 'x') { if (removeId) { $$('mark[data-hid="' + removeId + '"]').forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); m.remove(); p.normalize(); }); save(list().filter(h => h.id !== removeId)); } hide(); return; }
      if (!pending) return; const l = textNodes(); const s = posOf(pending.startContainer, pending.startOffset, l), en = posOf(pending.endContainer, pending.endOffset, l);
      if (s == null || en == null || en <= s) { hide(); return; } const id = 'h' + Date.now().toString(36); wrap(s, en, c, id); save(list().concat([{ id, s, e: en, c }])); W.getSelection().removeAllRanges(); hide(); toast('Highlighted — click a highlight to remove it');
    });
  }

  /* ---------- keyboard ---------- */
  function keys() {
    D.addEventListener('keydown', e => {
      const t = e.target; const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); openPalette(); return; }
      if (e.key === '[') { toggleSide(); return; }
      if (e.key === ']') { if ($('#toc') && !D.body.classList.contains('no-toc')) toggleToc(); return; }
      if (e.key === 'Escape') { closePalette(); $$('.pop').forEach(p => p.classList.remove('show')); D.body.classList.remove('nav-open'); return; }
      if (KIND !== 'study' && KIND !== 'handbook') return;
      const secs = $$('section.topic h3'); const cur = (() => { let c = -1; secs.forEach((h, i) => { if (h.getBoundingClientRect().top <= SPY_OFFSET + 10) c = i; }); return c; })();
      if (e.key === 'j') { const n = secs[Math.min(secs.length - 1, cur + 1)]; if (n) n.scrollIntoView({ behavior: 'smooth' }); }
      else if (e.key === 'k') { const n = secs[Math.max(0, cur - 1)]; if (n) n.scrollIntoView({ behavior: 'smooth' }); }
      else if (e.key === 'm' && cur >= 0) { const cb = $('.topic-check input', secs[cur]); if (cb) { cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); } }
      else if (e.key === 'f') { prefs.focus = !prefs.focus; savePrefs(); applyPrefs(); }
      else if (e.key === 'r') { prefs.mode = prefs.mode === 'revise' ? 'learn' : 'revise'; savePrefs(); applyPrefs(); const h = $('#modeHint'); if (h) h.textContent = ''; toast(prefs.mode === 'revise' ? 'Revise mode' : 'Learn mode'); }
      else if (e.key === 't') { $('#themeBtn').click(); }
    });
  }

  /* ---------- home ---------- */
  function enhanceHome() {
    const T = totals(); const acc = T.ans ? Math.round(T.cor / T.ans * 100) : 0; const pct = T.all ? Math.round(T.done / T.all * 100) : 0;
    const set = (id, v) => { const e = D.getElementById(id); if (e) e.innerHTML = v; };
    let mocks = 0; for (let i = 1; i <= 10; i++) { try { const s = JSON.parse(Store.raw('tnusrb:paper:' + i) || 'null'); if (s && s.submitted) mocks++; } catch (e) {} }
    set('hsDone', '<div class="k">Topics done</div><div class="v">' + T.done + '<span style="font-size:15px;color:var(--fg-3)"> / ' + T.all + '</span></div><div class="s">' + pct + '% of the syllabus</div>');
    set('hsAcc', '<div class="k">Practice accuracy</div><div class="v">' + (T.ans ? acc + '%' : '—') + '</div><div class="s">' + T.ans + ' questions answered</div>');
    set('hsMock', '<div class="k">Mock papers</div><div class="v">' + mocks + '<span style="font-size:15px;color:var(--fg-3)"> / 10</span></div><div class="s">submitted</div>');
    set('hsTime', '<div class="k">Studied today</div><div class="v">' + fmtH(Timer.secs()) + '</div><div class="s">' + Timer.streak() + ' day streak · ' + fmtH(Timer.week()) + ' this week</div>');
    $$('[data-pg]').forEach(t => { const id = t.dataset.pg; const v = pageProgress(id); const i = $('.pb i', t); if (i) i.style.width = v + '%'; const f = $('.pf', t); if (f) f.textContent = v ? v + '% done' : 'Not started'; });
    $$('[data-paper]').forEach(t => { const n = t.dataset.paper; try { const s = JSON.parse(Store.raw('tnusrb:paper:' + n) || 'null'); const f = $('.pf', t); if (f && s && s.submitted) f.textContent = '✓ attempted'; else if (f && s && Object.keys(s.ans || {}).length) f.textContent = 'In progress'; } catch (e) {} });
    const ht = D.getElementById('homeTodayBtn'), hs = D.getElementById('homeSearchBtn');
    if (ht) ht.onclick = e => { e.stopPropagation(); const t = D.getElementById('homeToday'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); else $('#todayBtn').click(); };
    if (hs) hs.onclick = e => { e.stopPropagation(); openPalette(); };
    const last = Store.get('last', null); const c = D.getElementById('homeContinue');
    if (c && last && SITE.pages[last.page]) { c.href = href(SITE.pages[last.page].url + '#' + last.tid); c.innerHTML = 'Continue: ' + esc(last.t).slice(0, 38) + ' →'; c.hidden = false; }
  }

  /* ---------- boot ---------- */
  W.TN = { Store, SITE, toast, Timer, prefs, applyPrefs, savePrefs, esc, el, $, $$, BASE, href, openPalette, pageProgress, totals, doneMap, mastMap, fmtH };
  function boot() {
    buildNav(); buildSide(); applyPrefs(); keys();
    if (KIND === 'study' || KIND === 'handbook') { if (KIND === 'handbook') { $$('#page table').forEach(t => { if (!t.parentElement.classList.contains('tbl')) { const w = el('div', { class: 'tbl' }); t.before(w); w.appendChild(t); } }); } enhanceStudy(); }
    if (KIND === 'home') enhanceHome();
    D.body.addEventListener('click', e => { if (e.target.closest('.side a')) D.body.classList.remove('nav-open'); });
    // progress changed in another tab or window: repaint menu and TOC so every open view agrees
    W.addEventListener('storage', e => { if (e.key && e.key.indexOf('tnusrb2:') !== 0) return; if (e.key === 'tnusrb2:prefs') { Object.assign(prefs, Store.get('prefs', {})); applyPrefs(); } refreshSideDots(); paintTocDone(PID); });
    W.addEventListener('pageshow', e => { if (e.persisted) { refreshSideDots(); paintTocDone(PID); } });
    W.matchMedia('(min-width: 901px)').addEventListener('change', () => { D.body.classList.remove('nav-open'); applyPrefs(); });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {});
    W.dispatchEvent(new Event('tn:ready'));
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
