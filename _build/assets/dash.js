/* Progress dashboard */
(function () {
  'use strict';
  const D = document, W = window;
  function start() {
    const TN = W.TN, K = W.PAPERKEYS || {}, app = D.getElementById('dashApp'); if (!app) return; const esc = TN.esc;
    const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const T = TN.totals(); const pct = T.all ? Math.round(T.done / T.all * 100) : 0; const acc = T.ans ? Math.round(T.cor / T.ans * 100) : 0;
    const rows = [], bySub = {}, byTopic = {}; let any = 0;
    Object.keys(K).forEach(pid => { let st = null; try { st = JSON.parse(raw('tnusrb:paper:' + pid) || 'null'); } catch (e) { /* ignore */ } if (!st || !st.submitted) return; any++; const sec = {};
      K[pid].q.forEach(q => { const id = q[0], sj = q[1], tp = q[2], ans = q[3]; const s = id.split('-')[0]; sec[s] = sec[s] || { n: 0, ok: 0 }; sec[s].n++; const a = st.ans[id]; const ok = a && a === ans; if (ok) sec[s].ok++;
        const k = s + ' · ' + sj; bySub[k] = bySub[k] || { t: 0, ok: 0 }; bySub[k].t++; if (ok) bySub[k].ok++; const tk = sj + ' — ' + tp; byTopic[tk] = byTopic[tk] || { t: 0, ok: 0 }; byTopic[tk].t++; if (ok) byTopic[tk].ok++; });
      rows.push({ pid, title: K[pid].title, sec }); });
    const ring = (p, t) => '<div class="ring" style="--p:' + p + '" data-t="' + t + '"></div>';
    let h = '<div class="statrow"><div class="stat"><div class="k">Syllabus done</div><div style="display:flex;gap:12px;align-items:center;margin-top:6px">' + ring(pct, pct + '%') + '<div><div class="v">' + T.done + '/' + T.all + '</div><div class="s">topics</div></div></div></div>' +
      '<div class="stat"><div class="k">Practice accuracy</div><div style="display:flex;gap:12px;align-items:center;margin-top:6px">' + ring(acc, T.ans ? acc + '%' : '—') + '<div><div class="v">' + T.cor + '/' + T.ans + '</div><div class="s">correct answers</div></div></div></div>' +
      '<div class="stat"><div class="k">Study time today</div><div class="v">' + TN.fmtH(TN.Timer.secs()) + '</div><div class="s">' + TN.Timer.streak() + ' day streak</div></div>' +
      '<div class="stat"><div class="k">Mock papers</div><div class="v">' + any + '<span style="font-size:15px;color:var(--fg-3)"> / ' + Object.keys(K).length + '</span></div><div class="s">submitted</div></div></div>';
    // last 7 days
    const days = []; const d = new Date(); for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); const k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); days.push([x.toLocaleDateString(undefined, { weekday: 'short' }), TN.Timer.log[k] || 0]); }
    const mx = Math.max(14400, ...days.map(x => x[1]));
    h += '<div class="sectitle"><h2>Last 7 days</h2><small>Goal: 4 hours a day</small></div><div class="wk">' + days.map(x => '<div class="wc"><div class="wb"><i style="height:' + Math.round(x[1] / mx * 100) + '%"></i></div><b>' + Math.round(x[1] / 60) + 'm</b><small>' + x[0] + '</small></div>').join('') + '</div>';
    // pages progress
    h += '<div class="sectitle"><h2>Study progress by subject</h2></div>';
    TN.SITE.order.forEach(id => { const p = TN.SITE.pages[id]; const v = TN.pageProgress(id); h += '<div class="bar-row"><a href="' + TN.href(p.url) + '">' + esc(p.short) + '</a><span class="b"><i style="width:' + v + '%;background:var(--primary)"></i></span><span class="n">' + v + '%</span></div>'; });
    if (!any) h += '<div class="sectitle"><h2>Mock papers</h2></div><div class="callout note"><div>No submitted papers yet. Take a <a href="' + TN.href('index.html#mocks') + '">mock paper</a>, press Submit, and your scores and weak topics appear here.</div></div>';
    else {
      h += '<div class="sectitle"><h2>Mock paper scores</h2></div><div class="tbl"><table><tr><th>Paper</th><th>Tamil (TET) /100</th><th>GK /40</th><th>Psychology /30</th><th>Main /70</th></tr>';
      rows.forEach(r => { const t = r.sec.TET, g = r.sec.GK, p = r.sec.PSY; const tm = t ? t.ok : 0, gm = g ? g.ok * .5 : 0, pm = p ? p.ok * .5 : 0, mm = +(gm + pm).toFixed(1); h += '<tr><td>' + esc(r.title) + '</td><td class="' + (tm >= 40 ? 'okc' : 'noc') + '">' + tm + (tm >= 40 ? ' ✓' : ' ✕ (min 40)') + '</td><td>' + gm + '</td><td>' + pm + '</td><td class="' + (mm >= 25 ? 'okc' : 'noc') + '">' + mm + (mm >= 25 ? ' ✓' : ' ✕ (min 25)') + '</td></tr>'; });
      h += '</table></div>';
      const sub = Object.entries(bySub).filter(([k, v]) => v.t >= 3).sort((a, b) => a[1].ok / a[1].t - b[1].ok / b[1].t);
      h += '<div class="sectitle"><h2>Accuracy by subject</h2><small>Weakest first</small></div>' + sub.map(([k, v]) => { const pc = Math.round(v.ok / v.t * 100); return '<div class="bar-row"><span>' + esc(k) + '</span><span class="b"><i style="width:' + pc + '%;background:' + (pc >= 70 ? 'var(--good)' : pc >= 45 ? 'var(--warn)' : 'var(--bad)') + '"></i></span><span class="n">' + v.ok + '/' + v.t + '</span></div>'; }).join('');
      const weak = Object.entries(byTopic).filter(([k, v]) => v.t >= 2).sort((a, b) => a[1].ok / a[1].t - b[1].ok / b[1].t || b[1].t - a[1].t).slice(0, 20);
      h += '<div class="sectitle"><h2>Repair these first</h2><small>Your 20 weakest topics</small></div><div class="tbl"><table><tr><th>Subject — topic</th><th>Correct</th></tr>' + weak.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td>' + v.ok + '/' + v.t + '</td></tr>').join('') + '</table></div>';
    }
    app.innerHTML = h;
  }
  if (W.TN) start(); else W.addEventListener('tn:ready', start);
})();
