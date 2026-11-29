/* Mock / real paper runner */
(function () {
  'use strict';
  const D = document, W = window, P = W.PAPER; if (!P) return;
  let TNo = null; const $ = (s, r) => (r || D).querySelector(s), $$ = (s, r) => Array.from((r || D).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rich = s => esc(s).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const L = 'ABCD';
  const KEY = 'tnusrb:paper:' + P.id;
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { st = {}; }
  st.ans = st.ans || {}; st.flag = st.flag || {}; st.mode = st.mode || 'exam'; st.view = st.view || 'one';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  let secI = 0, cur = 0, tick = null, filter = 'all';
  const secs = P.sections; secs.forEach(s => s.questions.forEach(q => { q._id = s.key + '-' + q.n; q._s = s; }));
  const all = secs.flatMap(s => s.questions);
  const ACC = q => (q.acc && q.acc.length ? q.acc : [q.ans]).map(x => String(x).toUpperCase());
  const lang = () => (TNo && TNo.prefs.lang) || 'both';
  const app = $('#paperApp');
  D.body.classList.add('no-toc'); D.body.classList.add('paper-page');

  function reveal(q) { return st.submitted || st.mode === 'study' || (st.mode === 'practice' && st.ans[q._id]); }
  function fmtT(sec) { sec = Math.max(0, sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); }

  /* ---------- question card ---------- */
  function qCard(q, showNo) {
    const a = st.ans[q._id], rv = reveal(q), acc = ACC(q), tOk = a && acc.includes(a);
    const both = lang() === 'both', onlyTa = lang() === 'ta', onlyEn = lang() === 'en';
    const qa = (q.q_ta ? '<div class="qt ta' + (q.q_en && !both && onlyEn ? ' hide' : '') + '">' + rich(q.q_ta) + '</div>' : '');
    const qe = (q.q_en ? '<div class="qt en' + (q.q_ta && !both && onlyTa ? ' hide' : '') + (q.q_ta ? ' sub' : '') + '">' + rich(q.q_en) + '</div>' : '');
    let qhtml = (lang() === 'en' && q.q_en) ? qe.replace(' sub', '') : (lang() === 'ta' && q.q_ta) ? qa : qa + qe;
    if (!qhtml) qhtml = qa || qe;
    const oA = q.o_ta || [], oE = q.o_en || [];
    const opts = [0, 1, 2, 3].map(i => {
      let c = ''; if (rv) { if (acc.includes(L[i])) c = 'correct'; else if (a === L[i]) c = 'wrong'; } else if (a === L[i]) c = 'sel';
      const ta = oA[i] != null ? '<span class="ta">' + rich(oA[i]) + '</span>' : '', en = oE[i] != null ? '<span class="en' + (oA[i] != null ? ' sub' : '') + '">' + rich(oE[i]) + '</span>' : '';
      let body = (lang() === 'en' && oE.length) ? en.replace(' sub', '') : (lang() === 'ta' && oA.length) ? ta : ta + en; if (!body) body = ta || en;
      return '<li class="' + c + '" data-o="' + L[i] + '" data-q="' + q._id + '" tabindex="0" role="button"><span class="L">' + L[i] + '</span><span class="ot">' + body + '</span></li>';
    }).join('');
    const key = acc.length > 1 ? (acc.length === 4 ? 'any option' : acc.join(' or ')) : acc[0];
    const exp = rv ? '<div class="pexp ' + (a ? (tOk ? 'ok' : 'no') : 'skip') + '"><div class="pa">' + (a ? (tOk ? '✓ Correct' : '✕ Not quite') : 'Skipped') + ' · Answer: (' + key + ')</div>' +
      (q.exp_en ? '<div class="x en">' + rich(q.exp_en) + '</div>' : '') + (q.exp_ta ? '<div class="x ta">' + rich(q.exp_ta) + '</div>' : '') + '</div>' : '';
    return '<div class="pq' + (rv ? ' reveal' : '') + '" id="q-' + q._id + '"><div class="pqh"><span class="qno">Q' + q.n + '</span><span class="tag">' + esc(q.subject) + '</span><span class="tag">' + esc(q.topic) + '</span><span class="tag d' + q.diff + '">' + ({ E: 'Easy', M: 'Medium', H: 'Hard' }[q.diff] || q.diff) + '</span><button class="flag' + (st.flag[q._id] ? ' on' : '') + '" data-f="' + q._id + '" title="Mark for review (F)">⚑ ' + (st.flag[q._id] ? 'Flagged' : 'Flag') + '</button></div>' + qhtml + '<ol class="popts">' + opts + '</ol>' + exp + '</div>';
  }

  /* ---------- layout ---------- */
  function shellHTML() {
    const secRows = secs.map(s => '<tr><td><b>' + esc(s.name_en) + '</b><div class="ta s2">' + esc(s.name_ta || '') + '</div></td><td>' + s.questions.length + '</td><td>' + s.marks + '</td><td>' + s.minutes + ' min</td><td>' + esc(s.rule || '') + '</td></tr>').join('');
    return '<nav class="crumbs"><a href="' + (W.BASE || '') + 'index.html">Home</a><span class="sep">›</span><a href="' + (W.BASE || '') + 'index.html#mocks">Papers</a><span class="sep">›</span><span class="cur">' + esc(P.title_en) + '</span></nav>' +
      '<div class="phead"><div class="cover-icon">' + esc(P.icon || '📝') + '</div><h1>' + esc(P.title_en) + '</h1><div class="ta sub2">' + esc(P.title_ta || '') + '</div>' +
      '<div class="chips"><span class="pill ref">' + esc(P.purpose || '') + '</span><span class="pill high">Difficulty: ' + esc(P.difficulty || '') + '</span><span class="pill time">' + all.length + ' questions</span></div>' +
      (P.instructions_html ? '<div class="callout official"><div>' + P.instructions_html + '</div></div>' : '') +
      '<div class="tbl"><table><tr><th>Part</th><th>Questions</th><th>Marks</th><th>Time</th><th>Rule</th></tr>' + secRows + '</table></div></div>' +
      '<div class="ptools" id="ptools"></div><div class="pgrid"><div id="pq"></div><aside class="ppal" id="ppal"></aside></div><div id="pres"></div>';
  }
  function tools() {
    const t = $('#ptools'); const sec = secs[secI];
    t.innerHTML = '<span class="seg" id="segMode" title="How you want to take it"><button data-m="exam">Exam</button><button data-m="practice">Practice</button><button data-m="study">Study</button></span>' +
      '<span class="seg" id="segView"><button data-v="one">One at a time</button><button data-v="all">All questions</button></span>' +
      '<span class="seg" id="segLang"><button data-l="both">EN + த</button><button data-l="en">EN</button><button data-l="ta">த</button></span>' +
      '<span class="grow"></span><span class="seg" id="tmr"></span><button class="btn primary" id="submitBtn">Submit paper</button>';
    const tabs = '<div class="ptabs" id="ptabs">' + secs.map((s, i) => '<button data-i="' + i + '" class="' + (i === secI ? 'on' : '') + '">' + esc(s.short || s.name_en) + '<small>' + s.questions.filter(q => st.ans[q._id]).length + '/' + s.questions.length + '</small></button>').join('') + '</div>';
    $('.pgrid').insertAdjacentHTML('beforebegin', tabs);
    $$('#segMode button').forEach(b => { b.classList.toggle('on', b.dataset.m === st.mode); b.onclick = () => { st.mode = b.dataset.m; save(); render(); }; });
    $$('#segView button').forEach(b => { b.classList.toggle('on', b.dataset.v === st.view); b.onclick = () => { st.view = b.dataset.v; save(); render(); }; });
    $$('#segLang button').forEach(b => { b.classList.toggle('on', b.dataset.l === lang()); b.onclick = () => { TNo.prefs.lang = b.dataset.l; TNo.savePrefs(); TNo.applyPrefs(); render(); }; });
    $('#submitBtn').onclick = submitFlow; paintTimer();
  }
  function paintTimer() {
    const t = $('#tmr'); if (!t) return;
    if (st.submitted) { t.innerHTML = '<button disabled>Submitted</button>'; return; }
    if (st.endAt && st.endAt > Date.now()) { const left = Math.round((st.endAt - Date.now()) / 1000); t.innerHTML = '<button class="on' + (left < 600 ? ' low' : '') + '" id="tmrStop" title="Stop timer">⏱ ' + fmtT(left) + '</button>'; $('#tmrStop').onclick = () => { st.endAt = 0; save(); clearInterval(tick); paintTimer(); }; return; }
    t.innerHTML = '<button id="tmrGo">⏱ Start timer</button>'; $('#tmrGo').onclick = openTimerMenu;
  }
  function openTimerMenu() {
    const t = $('#tmr'); const total = secs.reduce((a, s) => a + s.minutes, 0);
    t.innerHTML = secs.map((s, i) => '<button data-i="' + i + '">' + esc(s.short || s.name_en).replace(/^Part\s*/, 'P') + ' · ' + s.minutes + 'm</button>').join('') + '<button data-i="all">Full · ' + total + 'm</button>';
    $$('button', t).forEach(b => b.onclick = () => { const min = b.dataset.i === 'all' ? total : secs[+b.dataset.i].minutes; if (b.dataset.i !== 'all') { secI = +b.dataset.i; cur = 0; } st.endAt = Date.now() + min * 60000; save(); runTimer(); render(); });
  }
  function runTimer() { clearInterval(tick); tick = setInterval(() => { if (st.endAt && st.endAt <= Date.now() && !st.submitted) { clearInterval(tick); if (TNo) TNo.toast('Time is up. Your paper was submitted.'); submit(); } else paintTimer(); }, 1000); }

  function palette() {
    const p = $('#ppal'); let h = '';
    secs.forEach((s, si) => {
      h += '<div class="pbox"><h4>' + esc(s.short || s.name_en) + '</h4><div class="pg">';
      s.questions.forEach((q, qi) => { const a = st.ans[q._id]; let c = ''; if (st.submitted || st.mode === 'study') c = a ? (ACC(q).includes(a) ? 'ok' : 'bad') : ''; else if (st.mode === 'practice') c = a ? (ACC(q).includes(a) ? 'ok' : 'bad') : ''; else if (a) c = 'ans'; if (st.flag[q._id]) c += ' flg'; if (si === secI && qi === cur && st.view === 'one' && !st.submitted) c += ' cur'; h += '<a href="#q-' + q._id + '" class="' + c + '" data-s="' + si + '" data-i="' + qi + '">' + q.n + '</a>'; });
      h += '</div></div>';
    });
    h += '<div class="plegend"><span><i class="ans"></i>answered</span><span><i class="ok"></i>correct</span><span><i class="bad"></i>wrong</span><span><i class="flg"></i>flagged</span></div>';
    const att = all.filter(q => st.ans[q._id]).length; h += '<div class="pstat"><b>' + att + '</b> of ' + all.length + ' answered<div class="meter"><i style="width:' + att / all.length * 100 + '%"></i></div><button class="btn" id="rstBtn" style="margin-top:10px;width:100%">Reset this paper</button></div>';
    p.innerHTML = h;
    $$('a', p).forEach(a => a.onclick = e => { e.preventDefault(); secI = +a.dataset.s; cur = +a.dataset.i; if (st.view === 'all') { render(); const t = D.getElementById('q-' + secs[secI].questions[cur]._id); if (t) t.scrollIntoView({ block: 'start' }); } else render(); });
    $('#rstBtn').onclick = function () { if (this.dataset.s) { st = { ans: {}, flag: {}, mode: st.mode, view: st.view }; save(); clearInterval(tick); secI = 0; cur = 0; $('#pres').innerHTML = ''; render(); } else { this.dataset.s = 1; this.textContent = 'Tap again to erase answers'; } };
  }

  function render() {
    const qs = secs[secI].questions; const box = $('#pq');
    D.body.setAttribute('data-pmode', st.submitted ? 'review' : st.mode);
    if (st.view === 'one' && !st.submitted) {
      if (cur >= qs.length) cur = qs.length - 1; const q = qs[cur];
      box.innerHTML = qCard(q) + '<div class="pnav"><button class="btn" id="pPrev"' + (cur === 0 && secI === 0 ? ' disabled' : '') + '>← Previous</button><span class="pcnt">Question ' + (cur + 1) + ' of ' + qs.length + '</span><button class="btn primary" id="pNext">' + (cur === qs.length - 1 && secI === secs.length - 1 ? 'Finish ✓' : 'Next →') + '</button></div><div class="phint">Keys: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> answer · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>F</kbd> flag</div>';
      $('#pPrev').onclick = () => go(-1); $('#pNext').onclick = () => { if (cur === qs.length - 1 && secI === secs.length - 1) { submitFlow(); } else go(1); };
    } else {
      const list = qs.filter(q => st.submitted ? filter === 'all' || (filter === 'wrong' && st.ans[q._id] && !ACC(q).includes(st.ans[q._id])) || (filter === 'skip' && !st.ans[q._id]) || (filter === 'flag' && st.flag[q._id]) : true);
      box.innerHTML = (st.submitted ? '<div class="pfilter"><span class="seg" id="segF"><button data-f="all">All</button><button data-f="wrong">Wrong</button><button data-f="skip">Skipped</button><button data-f="flag">Flagged</button></span></div>' : '') + (list.map(q => qCard(q)).join('') || '<div class="callout note"><div>Nothing here. Great.</div></div>');
      $$('#segF button').forEach(b => { b.classList.toggle('on', b.dataset.f === filter); b.onclick = () => { filter = b.dataset.f; render(); }; });
    }
    $$('#ptabs').forEach(x => x.remove()); $('#ptools').innerHTML = ''; tools(); palette();
    $$('.popts li', box).forEach(li => { li.onclick = () => choose(li.dataset.q, li.dataset.o); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(li.dataset.q, li.dataset.o); } }; });
    $$('[data-f]', box).forEach(b => { if (b.classList.contains('flag')) b.onclick = () => { st.flag[b.dataset.f] = !st.flag[b.dataset.f]; save(); render(); }; });
    $$('#ptabs button').forEach(b => b.onclick = () => { secI = +b.dataset.i; cur = 0; render(); window.scrollTo({ top: $('#ptools').offsetTop - 70, behavior: 'smooth' }); });
  }
  function choose(id, o) {
    if (st.submitted) return; const q = all.find(x => x._id === id); if (!q) return;
    if (st.mode === 'practice' && st.ans[id]) return; if (st.mode === 'study') return;
    st.ans[id] = st.ans[id] === o && st.mode === 'exam' ? '' : o; if (!st.ans[id]) delete st.ans[id]; save(); const y = W.scrollY; render(); if (st.view === 'all') W.scrollTo(0, y);
  }
  function go(d) { const qs = secs[secI].questions; cur += d; if (cur < 0) { if (secI > 0) { secI--; cur = secs[secI].questions.length - 1; } else cur = 0; } else if (cur >= qs.length) { if (secI < secs.length - 1) { secI++; cur = 0; } else cur = qs.length - 1; } render(); W.scrollTo({ top: Math.max(0, $('#ptools').offsetTop - 70), behavior: 'smooth' }); }

  /* ---------- submit & results ---------- */
  function submitFlow() {
    if (st.submitted) { $('#pres').scrollIntoView({ behavior: 'smooth' }); return; }
    const un = all.length - all.filter(q => st.ans[q._id]).length; const fl = all.filter(q => st.flag[q._id]).length;
    const m = el('div', { class: 'pal-back show', id: 'confirm' }, '<div class="pal" style="max-width:440px;padding:24px"><h3 style="margin:0 0 8px;font-size:19px">Submit the paper?</h3><p style="margin:0 0 18px;color:var(--fg-2)">' + (un ? '<b>' + un + '</b> question' + (un > 1 ? 's are' : ' is') + ' unanswered. ' : 'All questions are answered. ') + (fl ? fl + ' flagged for review. ' : '') + 'You can retake it later from “Reset this paper”.</p><div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn" id="cNo">Keep working</button><button class="btn primary" id="cYes">Submit</button></div></div>');
    D.body.appendChild(m); $('#cNo').onclick = () => m.remove(); $('#cYes').onclick = () => { m.remove(); submit(); };
  }
  function el(t, a, h) { const e = D.createElement(t); for (const k in a) e.setAttribute(k, a[k]); e.innerHTML = h; return e; }
  function submit() { st.submitted = true; st.endAt = 0; clearInterval(tick); save(); filter = 'all'; render(); result(); $('#pres').scrollIntoView({ behavior: 'smooth' }); }
  function ring(pct, label, color) { return '<div class="ring" style="--p:' + pct + ';' + (color ? '--ringc:' + color : '') + '" data-t="' + label + '"></div>'; }
  function result() {
    const rows = secs.map(s => { const qs = s.questions; const att = qs.filter(q => st.ans[q._id]).length; const ok = qs.filter(q => st.ans[q._id] && ACC(q).includes(st.ans[q._id])).length; const mk = ok * (s.marks / qs.length); return { s, att, ok, mk, wr: att - ok, sk: qs.length - att }; });
    const bySub = {}; all.forEach(q => { const k = q._s.short + ' · ' + q.subject; bySub[k] = bySub[k] || { t: 0, ok: 0 }; bySub[k].t++; if (st.ans[q._id] && ACC(q).includes(st.ans[q._id])) bySub[k].ok++; });
    const cards = rows.map(r => { const pass = r.s.qualify != null ? r.mk >= r.s.qualify : null; const pc = Math.round(r.ok / r.s.questions.length * 100); return '<div class="rcard ' + (pass === null ? '' : pass ? 'pass' : 'fail') + '">' + ring(pc, pc + '%') + '<div><div class="k">' + esc(r.s.short || r.s.name_en) + '</div><div class="v">' + (+r.mk.toFixed(2)) + ' <small>/ ' + r.s.marks + '</small></div><div class="d">' + r.ok + ' right · ' + r.wr + ' wrong · ' + r.sk + ' skipped</div>' + (r.s.qualify != null ? '<div class="q">' + (pass ? '✓ Above' : '✕ Below') + ' the cut-off (' + r.s.qualify + ')</div>' : '') + '</div></div>'; }).join('');
    const subs = Object.entries(bySub).sort((a, b) => a[1].ok / a[1].t - b[1].ok / b[1].t).map(([k, v]) => { const pc = Math.round(v.ok / v.t * 100); return '<div class="bar-row"><span>' + esc(k) + '</span><span class="b"><i style="width:' + pc + '%;background:' + (pc >= 70 ? 'var(--good)' : pc >= 45 ? 'var(--warn)' : 'var(--bad)') + '"></i></span><span class="n">' + v.ok + '/' + v.t + '</span></div>'; }).join('');
    const main = rows.filter(r => r.s.key !== 'TET'); let mainLine = ''; if (main.length > 1) { const mm = +main.reduce((a, r) => a + r.mk, 0).toFixed(1); const mt = main.reduce((a, r) => a + r.s.marks, 0); mainLine = '<div class="callout ' + (mm >= mt * 25 / 70 ? 'facts' : 'warn') + '"><div><span class="ct">Main exam total</span><b>' + mm + ' / ' + mt + '</b> — the real minimum to qualify is 25 of 70.</div></div>'; }
    $('#pres').innerHTML = '<h2>Your result</h2><div class="rcards">' + cards + '</div>' + mainLine + '<h3>Weakest areas first</h3><div class="rbars">' + subs + '</div><div class="callout tip"><div><span class="ct">Next step</span>Use the filters above the questions (Wrong / Skipped / Flagged) to review every mistake. Then open the matching study page and drill its questions in Flashcards.</div></div>';
  }

  /* ---------- keys ---------- */
  D.addEventListener('keydown', e => {
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (st.submitted || $('#pal.show') || $('#confirm')) return;
    const qs = secs[secI].questions; const q = qs[cur]; const k = e.key.toLowerCase();
    if (st.view === 'one') {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if ('abcd'.includes(k) && k.length === 1 && q) { choose(q._id, k.toUpperCase()); } else if ('1234'.includes(k) && k.length === 1 && q) { choose(q._id, L[+k - 1]); }
      else if (k === 'f' && q) { st.flag[q._id] = !st.flag[q._id]; save(); render(); }
    }
  });
  D.addEventListener('keydown', e => { /* avoid global single-key shortcuts of the study pages interfering */ }, true);

  /* ---------- boot ---------- */
  function start() {
    TNo = W.TN; app.innerHTML = shellHTML(); render(); if (st.submitted) result(); else if (st.endAt && st.endAt > Date.now()) runTimer();
    W.addEventListener('beforeunload', save);
  }
  if (W.TN) start(); else W.addEventListener('tn:ready', start);
})();
