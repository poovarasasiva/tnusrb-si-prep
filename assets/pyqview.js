/* Past question papers: single paper viewer (encrypted PDFs, opened in the browser after unlock) */
(function () {
  'use strict';
  const D = document, W = window;
  function start() {
    const TN = W.TN, V = W.TNVault, app = D.getElementById('pyqView'); if (!app) return;
    const esc = TN.esc, Store = TN.Store;
    const P = (TN.SITE.pyq || []).slice();
    const id = new URLSearchParams(location.search).get('p');
    const p = P.find(x => x.id === id);
    const lib = TN.href('question-papers.html');
    const crumb = tail => '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + TN.href('index.html') + '">Home</a><span class="sep">›</span><a href="' + lib + '">Past papers</a><span class="sep">›</span>' + tail + '</nav>';
    if (!p) {
      app.innerHTML = crumb('<span class="cur">Not found</span>') + '<div class="qp-empty"><b>That paper was not found.</b><p>It may have been renamed. <a href="' + lib + '">See all past papers</a>.</p></div>';
      return;
    }
    D.title = (p.title.indexOf(String(p.year)) >= 0 ? p.title : p.title + ' (' + p.year + ')') + ' · TNUSRB SI Prep';
    const encUrl = TN.href(p.file), isDone = () => !!Store.get('pyqdone', {})[p.id];
    const seen = Store.get('pyqseen', {}); seen[p.id] = 1; Store.set('pyqseen', seen); Store.set('pyqlast', { id: p.id, ts: Date.now() });
    const order = P.slice().sort((a, b) => b.year - a.year || P.indexOf(a) - P.indexOf(b)); const i = order.indexOf(p);
    const prev = order[i - 1], next = order[i + 1];
    const vurl = q => TN.href('D4-Question-Papers/viewer.html?p=' + encodeURIComponent(q.id));
    const link = (q, cls, dir) => '<a ' + (cls ? 'class="' + cls + '" ' : '') + 'href="' + vurl(q) + '"><small>' + dir + '</small><b>' + esc(q.title) + ' (' + q.year + ')</b></a>';
    const same = order.filter(q => q.year === p.year && q.id !== p.id);
    const fine = W.matchMedia('(min-width: 901px) and (hover: hover)').matches;
    let blobUrl = null;

    app.innerHTML =
      crumb('<a href="' + lib + '#y' + p.year + '">' + p.year + '</a><span class="sep">›</span><span class="cur">' + esc(p.title) + '</span>') +
      '<h1>' + esc(p.title) + '</h1>' +
      '<div class="meta"><span class="pill day">' + p.year + '</span><span class="pill ref">' + esc(p.kind) + '</span><span class="pill">' + esc(p.lang) + '</span><span class="pill">' + p.pages + ' pages</span><span class="pill">' + p.mb + ' MB</span><span class="pill">Source: ' + esc(p.src) + '</span></div>' +
      '<div class="qp-actions">' +
      (p.interactive ? '<a class="btn primary" href="' + TN.href(p.interactive) + '">Practise this paper interactively →</a>' : '') +
      '<a class="btn" id="qpNew" href="#" target="_blank" rel="noopener" aria-disabled="true">Open in new tab</a>' +
      '<a class="btn" id="qpDl" href="#" download="' + esc(p.name || (p.id + '.pdf')) + '" aria-disabled="true">Download PDF</a>' +
      '<button class="btn" id="qpDone" type="button"></button><button class="btn" id="qpLock" type="button" hidden>Lock papers</button></div>' +
      '<div id="qpBody"></div>' +
      '<nav class="pager" aria-label="Previous and next paper">' + (prev ? link(prev, '', '← Newer') : '<span></span>') + (next ? link(next, 'next', 'Older →') : '<span></span>') + '</nav>' +
      (same.length ? '<div class="sectitle"><h2>More from ' + p.year + '</h2></div><div class="qp-more">' + same.map(q => '<a class="qp-chip" href="' + vurl(q) + '">' + esc(q.title) + '</a>').join('') + '</div>' : '') +
      '<p class="qp-note">For personal study only. Not for commercial use. Papers belong to TNUSRB and the sources named above.</p>';

    const body = D.getElementById('qpBody'), nb = D.getElementById('qpNew'), dl = D.getElementById('qpDl'), lk = D.getElementById('qpLock');
    const setLinks = on => { [nb, dl].forEach(a => { a.setAttribute('aria-disabled', on ? 'false' : 'true'); if (on) a.href = blobUrl; else a.removeAttribute('href'); }); };
    const hint = '<p class="qp-hint">PDF not showing? Use “Open in new tab” above.</p>';

    async function show() {
      setLinks(false); lk.hidden = true;
      if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
      if (!V || !V.supported()) {
        body.innerHTML = '<div class="qp-lock"><span class="em">⚠️</span><b>This browser can\'t open protected papers</b><p>Please use a current Chrome, Edge, Firefox or Safari, and open the site over https (or localhost).</p></div>'; return;
      }
      const k = await V.key();
      if (!k) { V.form(body, { onUnlock: show }); return; }
      body.innerHTML = '<div class="qp-lock"><span class="em qp-spin" aria-hidden="true">⏳</span><b>Opening the paper…</b><p>Downloading and unlocking ' + p.mb + ' MB. This takes a few seconds.</p></div>';
      try {
        blobUrl = await V.open(p, encUrl);
      } catch (e) {
        if (e.message === 'locked') { V.form(body, { onUnlock: show }); return; }
        body.innerHTML = '<div class="qp-lock"><span class="em">⚠️</span><b>Could not open this paper</b><p>' + esc(e.message) + '</p><button class="btn" id="qpRetry" type="button">Try again</button></div>';
        D.getElementById('qpRetry').onclick = show; return;
      }
      setLinks(true); lk.hidden = false;
      body.innerHTML = fine
        ? '<div class="qp-frame-wrap"><iframe class="qp-frame" src="' + blobUrl + '#view=FitH" title="' + esc(p.title) + '"></iframe></div>' + hint
        : '<div class="qp-mobile"><span class="em">📄</span><b>' + esc(p.title) + '</b><p>Your phone opens PDFs in its own viewer, which has the best zoom, search and scrolling.</p><a class="btn primary" href="' + blobUrl + '" target="_blank" rel="noopener">Open the PDF</a></div>';
    }

    const db = D.getElementById('qpDone');
    const paint = () => { const on = isDone(); db.textContent = on ? '✓ Marked done' : 'Mark as done'; db.classList.toggle('good', on); };
    db.onclick = () => { const m = Store.get('pyqdone', {}); if (m[p.id]) delete m[p.id]; else m[p.id] = 1; Store.set('pyqdone', m); paint(); TN.toast(m[p.id] ? 'Paper marked done ✓' : 'Mark removed'); };
    lk.onclick = () => { V.lock(); show(); };
    W.addEventListener('pagehide', () => { if (blobUrl) URL.revokeObjectURL(blobUrl); });
    paint(); show();
  }
  if (W.TN) start(); else W.addEventListener('tn:ready', start);
})();
