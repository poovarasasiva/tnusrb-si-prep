/* Flashcards: Leitner spaced repetition over every study-page question */
(function () {
  'use strict';
  const D = document, W = window;
  function start() {
    const TN = W.TN, C = W.CARDS || [], app = D.getElementById('flashApp'); if (!app) return;
    const esc = TN.esc, KEY = 'tnusrb:flash';
    let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { st = {}; }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
    const pages = [...new Set(C.map(c => c.p))]; const GAP = [0, 1, 3, 7, 14, 30], DAY = 864e5;
    let order = C.map((_, i) => i).sort(() => Math.random() - .5), queue = [], cur = -1, shown = false;
    app.innerHTML = '<div class="fbar"><select id="fPage" aria-label="Subject"><option value="">All subjects</option>' + pages.map(p => '<option>' + esc(p) + '</option>').join('') + '</select>' +
      '<select id="fMode" aria-label="Which cards"><option value="due">Due and new</option><option value="new">New only</option><option value="weak">Missed (box 1)</option><option value="all">Everything</option></select>' +
      '<button class="btn" id="fShuf">Shuffle</button><span class="grow"></span><div class="fstats" id="fStats"></div></div>' +
      '<div class="fcard" id="fCard" tabindex="0"></div><div class="fact"><button class="btn primary" id="fRev">Show answer <kbd>space</kbd></button><button class="btn good" id="fOk" disabled>I knew it <kbd>→</kbd></button><button class="btn bad" id="fNo" disabled>Again <kbd>←</kbd></button></div>' +
      '<div class="fboxes" id="fBoxes"></div>';
    const $ = id => D.getElementById(id);
    function stats() {
      const seen = Object.keys(st).length, mast = Object.values(st).filter(s => s.b >= 4).length; const boxes = [0, 0, 0, 0, 0, 0];
      Object.values(st).forEach(s => boxes[s.b]++); boxes[0] = C.length - seen;
      $('fStats').innerHTML = '<span><b>' + queue.length + '</b> in queue</span><span><b>' + seen + '</b>/' + C.length + ' seen</span><span><b>' + mast + '</b> mastered</span>';
      $('fBoxes').innerHTML = ['New', 'Box 1 · daily', 'Box 2 · 3 days', 'Box 3 · week', 'Box 4 · 2 weeks', 'Box 5 · monthly'].map((n, i) => '<div class="fb"><b>' + boxes[i] + '</b><small>' + n + '</small></div>').join('');
    }
    function build() {
      const mode = $('fMode').value, pg = $('fPage').value, now = Date.now();
      queue = order.filter(i => { const c = C[i]; if (pg && c.p !== pg) return false; const s = st[i]; if (mode === 'all') return true; if (mode === 'new') return !s; if (mode === 'weak') return s && s.b === 1; return !s || s.due <= now; });
      cur = -1; next(); stats();
    }
    function next() {
      cur++; shown = false; const c = C[queue[cur]]; const el = $('fCard'); $('fRev').disabled = !c; $('fOk').disabled = true; $('fNo').disabled = true;
      if (!c) { el.className = 'fcard empty'; el.innerHTML = '<div class="q">🎉 Queue finished</div><p>Change the subject or filter, or come back later when more cards are due.</p>'; return; }
      el.className = 'fcard';
      el.innerHTML = '<div class="meta">' + esc(c.p) + ' · ' + esc(c.t) + '</div><div class="q">' + esc(c.q) + '</div>' + (c.qa ? '<div class="qa ta">' + esc(c.qa) + '</div>' : '') +
        '<ul class="fopts">' + c.o.map((o, i) => '<li>' + '<span class="L">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></li>').join('') + '</ul><div class="fback"><div class="fa">Answer: (' + 'ABCD'[c.a] + ') ' + esc(c.o[c.a]) + '</div><div class="fe">' + esc(c.e) + '</div></div>';
    }
    function reveal() { const c = C[queue[cur]]; if (!c || shown) return; shown = true; const el = $('fCard'); el.classList.add('show'); el.querySelectorAll('.fopts li')[c.a].classList.add('ok'); $('fOk').disabled = false; $('fNo').disabled = false; $('fRev').disabled = true; }
    function mark(good) { if (!shown) return; const k = queue[cur]; const s = st[k] || { b: 1 }; s.b = good ? Math.min(5, s.b + 1) : 1; s.due = Date.now() + GAP[s.b] * DAY; st[k] = s; save(); next(); stats(); if (good && s.b === 4) TN.toast('★ Card mastered'); }
    $('fRev').onclick = reveal; $('fOk').onclick = () => mark(true); $('fNo').onclick = () => mark(false);
    $('fShuf').onclick = () => { order.sort(() => Math.random() - .5); build(); }; $('fPage').onchange = build; $('fMode').onchange = build;
    D.addEventListener('keydown', e => { const t = e.target; if (t && (t.tagName === 'SELECT' || t.tagName === 'INPUT') || e.metaKey || e.ctrlKey) return; if (e.key === ' ') { e.preventDefault(); reveal(); } else if (e.key === 'ArrowRight') mark(true); else if (e.key === 'ArrowLeft') mark(false); });
    build();
  }
  if (W.TN) start(); else W.addEventListener('tn:ready', start);
})();
