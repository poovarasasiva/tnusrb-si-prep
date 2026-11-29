/* Past question papers: library page */
(function () {
  'use strict';
  const D = document, W = window;
  function start() {
    const TN = W.TN, app = D.getElementById('pyqApp'); if (!app) return;
    const esc = TN.esc, Store = TN.Store;
    const P = (TN.SITE.pyq || []).slice();
    const done = () => Store.get('pyqdone', {}); const seen = () => Store.get('pyqseen', {});
    const TYPES = [['all', 'All'], ['main', 'Main exam'], ['dept', 'Departmental'], ['tet', 'Tamil eligibility'], ['tech', 'Technical']];
    const ICON = { main: '📄', dept: '🏢', tet: 'த', tech: '🔧', scan: '🖨' };
    const viewUrl = p => TN.href('D4-Question-Papers/viewer.html?p=' + encodeURIComponent(p.id));
    const years = Array.from(new Set(P.map(p => p.year))).sort((a, b) => b - a);
    let q = '', type = 'all', scans = false;

    app.innerHTML =
      '<div class="statrow" id="qpStats"></div><div id="qpAccess"></div><div id="qpContinue"></div>' +
      '<div class="qp-bar"><label class="qp-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="qpQ" type="search" placeholder="Search papers" aria-label="Search papers" autocomplete="off"></label>' +
      '<div class="qp-chips" role="group" aria-label="Paper type">' + TYPES.map(t => '<button type="button" class="qp-chip' + (t[0] === 'all' ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<label class="qp-toggle"><input type="checkbox" id="qpScan"> <span>Expand scans &amp; extra copies</span></label></div>' +
      '<nav class="qp-years" aria-label="Jump to year">' + years.map(y => '<a href="#y' + y + '">' + y + '</a>').join('') + '</nav>' +
      '<div id="qpList"></div>' +
      '<p class="qp-note">For personal study only. Not for commercial use. Papers belong to TNUSRB and the sources named on each card.</p>';

    const matches = p => { if (!q) return true; const hay = [p.year, p.title, p.date, p.lang, p.kind, p.src].join(' ').toLowerCase(); return q.split(/\s+/).every(w => hay.indexOf(w) >= 0); };
    function tile(p) {
      const d = done(), s = seen(); const st = d[p.id] ? '✓ Done' : (s[p.id] ? 'Opened' : 'Not opened');
      return '<a class="tile qp-tile' + (d[p.id] ? ' qp-done' : '') + '" href="' + viewUrl(p) + '"><div class="ti"><span class="em">' + (ICON[p.group] || '📄') + '</span><span>' + esc(p.title) + '</span></div>' +
        '<div class="d">' + esc([p.date, p.lang, p.pages + ' pages', p.mb + ' MB'].join(' · ')) + '</div>' +
        (p.interactive ? '<div class="meta" style="margin:2px 0 0"><span class="pill time">Also available as an interactive test</span></div>' : '') +
        '<div class="foot"><span class="pf">' + st + '</span><span>' + esc(p.src) + '</span></div></a>';
    }
    function paint() {
      const d = done(); const shown = P.filter(p => matches(p) && (type === 'all' || p.group === type));
      let h = '';
      years.forEach(y => {
        const ys = shown.filter(p => p.year === y); if (!ys.length) return;
        const main = ys.filter(p => p.group !== 'scan'), alts = type === 'all' ? ys.filter(p => p.group === 'scan') : [];
        const n = P.filter(p => p.year === y && d[p.id]).length;
        h += '<section class="qp-year" id="y' + y + '"><div class="sectitle"><h2>' + y + '</h2><small>' + ys.length + (ys.length === 1 ? ' paper' : ' papers') + (n ? ' · ' + n + ' done' : '') + '</small></div>';
        if (main.length) h += '<div class="grid2">' + main.map(tile).join('') + '</div>';
        if (alts.length) h += '<details class="qp-alts"' + (scans || q ? ' open' : '') + '><summary>Scanned originals and extra copies (' + alts.length + ')</summary><div class="grid2">' + alts.map(tile).join('') + '</div></details>';
        h += '</section>';
      });
      if (!h) h = '<div class="qp-empty"><b>No papers match.</b><p>Try a different word, or clear the filters.</p></div>';
      D.getElementById('qpList').innerHTML = h;
      const doneN = P.filter(p => d[p.id]).length, pages = P.reduce((a, p) => a + (p.pages || 0), 0);
      D.getElementById('qpStats').innerHTML =
        '<div class="stat"><div class="k">Papers</div><div class="v">' + P.length + '</div><div class="s">from ' + years.length + ' exams</div></div>' +
        '<div class="stat"><div class="k">Years</div><div class="v" style="font-size:22px;white-space:nowrap">' + years[years.length - 1] + '–' + years[0] + '</div><div class="s">oldest to newest</div></div>' +
        '<div class="stat"><div class="k">Marked done</div><div class="v">' + doneN + '<span style="font-size:15px;color:var(--fg-3)"> / ' + P.length + '</span></div><div class="s">' + (P.length ? Math.round(doneN / P.length * 100) : 0) + '% of papers</div></div>' +
        '<div class="stat"><div class="k">Total pages</div><div class="v">' + pages + '</div><div class="s">to practise from</div></div>';
      const last = Store.get('pyqlast', null), lp = last && P.find(p => p.id === last.id);
      D.getElementById('qpContinue').innerHTML = lp ? '<a class="btn primary" href="' + viewUrl(lp) + '">Continue: ' + esc(lp.title).slice(0, 48) + ' →</a>' : '';
    }
    // The PDFs are encrypted: unlock once here and every paper opens until the tab is closed.
    function paintAccess() {
      const host = D.getElementById('qpAccess'), V = W.TNVault; if (!host || !V) return;
      if (V.unlocked()) { host.innerHTML = '<div class="qp-unlocked"><span>🔓 Papers unlocked</span><button type="button" class="btn" id="qpRelock">Lock</button></div>'; D.getElementById('qpRelock').onclick = () => V.lock(); }
      else V.form(host, { onUnlock: () => {} });
    }
    W.addEventListener('tn:vault', paintAccess);
    D.getElementById('qpQ').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); paint(); });
    D.getElementById('qpScan').addEventListener('change', e => { scans = e.target.checked; paint(); });
    app.querySelectorAll('.qp-chip').forEach(b => b.addEventListener('click', () => { type = b.dataset.t; app.querySelectorAll('.qp-chip').forEach(x => x.classList.toggle('on', x === b)); paint(); }));
    W.addEventListener('storage', e => { if (e.key && e.key.indexOf('tnusrb2:pyq') === 0) paint(); });
    W.addEventListener('pageshow', e => { if (e.persisted) paint(); });
    // Year links (menu and pills) scroll inside this page instead of reloading it, and follow you as you scroll.
    const yearLinks = () => Array.from(D.querySelectorAll('#side a[data-year], .qp-years a'));
    const yearOf = a => a.dataset.year || (a.getAttribute('href') || '').replace(/^.*#y/, '');
    function goYear(y) {
      const t = D.getElementById('y' + y); if (!t) return false;
      t.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', '#y' + y);
      t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1300);
      forced = String(y); forcedUntil = Date.now() + 1800; curY = ''; spy(); return true;
    }
    D.addEventListener('click', e => {
      const a = e.target.closest('#side a[data-year], #side a[data-all], .qp-years a'); if (!a) return;
      if (a.dataset.all) { e.preventDefault(); W.scrollTo({ top: 0, behavior: 'smooth' }); history.replaceState(null, '', location.pathname); return; }
      if (goYear(yearOf(a))) e.preventDefault();
    });
    let curY = '', raf = 0, forced = '', forcedUntil = 0;
    function spy() {
      raf = 0; let y = '';
      const secs = Array.from(D.querySelectorAll('.qp-year'));
      secs.forEach(s => { if (s.getBoundingClientRect().top <= 150) y = s.id.slice(1); });
      // The last years can never reach the top of the page, so near the bottom pick the last one that is clearly on screen.
      const de = D.documentElement; if (de.scrollHeight - W.scrollY - W.innerHeight < 8) secs.forEach(s => { if (s.getBoundingClientRect().top < W.innerHeight * 0.6) y = s.id.slice(1); });
      // A year the user just clicked stays highlighted until they scroll on their own.
      if (forced && Date.now() < forcedUntil) y = forced; else forced = '';
      if (y === curY) return; curY = y;
      yearLinks().forEach(a => { const on = !!y && yearOf(a) === y; a.classList.toggle('on', on); if (on) { const box = a.closest('#side') || a.closest('.qp-years'); if (box && box.offsetParent) { const ar = a.getBoundingClientRect(), br = box.getBoundingClientRect(); if (box.id === 'side') { if (ar.top < br.top + 40 || ar.bottom > br.bottom - 40) box.scrollTop += ar.top - br.top - br.height / 2; } else { box.scrollLeft += ar.left - br.left - br.width / 2; } } } });
      const all = D.querySelector('#side a[data-all]'); if (all) all.classList.toggle('on', !y);
    }
    W.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
    paint(); paintAccess(); spy();
    if (location.hash) { const t = D.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => t.scrollIntoView(), 60); }
  }
  if (W.TN) start(); else W.addEventListener('tn:ready', start);
})();
