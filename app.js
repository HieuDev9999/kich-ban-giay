/* app.js: nối giao diện với core.js. Chữ của người dùng luôn đi qua textContent. */
(function () {
  'use strict';
  const C = window.KichBanCore, M = window.Motion, X = window.XlsxLite, KEY = 'kich-ban-giay', HOOK = 3;
  const $ = (id) => document.getElementById(id), root = document.documentElement, SVG = 'http://www.w3.org/2000/svg';
  const h = (tag, props, ...kids) => { const e = document.createElement(tag); for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'text') e.textContent = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.filter((x) => x != null)); return e; };
  const s = (tag, props, ...kids) => { const e = document.createElementNS(SVG, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };
  const px = (n) => n.toFixed(2) + 'px', nf = (n) => n.toLocaleString('vi-VN');
  root.style.setProperty('--spring', M.ease.spring);

  /* ---------- dữ liệu ---------- */
  let S = null, saveOk = true, warned = false, saveT = 0;
  try { S = C.clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = null; }
  if (!S) S = C.clean(C.fresh());
  const cur = () => S.scripts.find((x) => x.id === S.active) || S.scripts[0];
  const voices = () => C.VOICES.concat(S.voices), voiceOf = (sc) => voices().find((v) => v.id === sc.voice) || C.VOICES[1];
  function saveNow() { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; if (!warned) { warned = true; toast('Trình duyệt này không cho lưu. Bạn vẫn dùng được, nhớ sao lưu ra tệp trước khi đóng trang.'); } } }
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); };
  window.addEventListener('pagehide', () => { if (saveT) saveNow(); });
  const memo = new Map(); let memoKey = '';
  function analyze(t) { const k = JSON.stringify([S.dict, S.num]); if (k !== memoKey) { memo.clear(); memoKey = k; } let a = memo.get(t); if (!a) { if (memo.size > 600) memo.clear(); a = C.analyze(t, Object.assign({ dict: S.dict }, C.numWords(S))); memo.set(t, a); } return a; }
  const timeOf = (sc) => C.timeline(sc.scenes, voiceOf(sc).rate, { analyze });

  /* ---------- thông báo ---------- */
  let toastT = 0, undoFn = null;
  function toast(msg, undo) { clearTimeout(toastT); undoFn = undo || null; $('toastmsg').textContent = msg; $('toastundo').hidden = !undo; const was = $('toast').hidden, host = document.querySelector('dialog[open]') || (R.open ? $('prompter') : document.body); if ($('toast').parentNode !== host) host.append($('toast')); $('toast').hidden = false; if (was) M.run($('toast'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); toastT = setTimeout(hideToast, undo ? 9000 : 6000); }
  function hideToast() { clearTimeout(toastT); $('toast').hidden = true; undoFn = null; if ($('toast').parentNode !== document.body) document.body.append($('toast')); }
  $('toastundo').onclick = () => { const f = undoFn; hideToast(); if (f) f(); };
  /** Chụp lại cả dữ liệu để hoàn tác một bước lớn. */
  function undoable(msg, fn) { const before = JSON.stringify(S); fn(); toast(msg, () => { stop(); S = C.clean(JSON.parse(before)); full(); save(); }); }

  /* ---------- tính ---------- */
  let T = null, flat = [], hk = null, cuts = [], nodes = new Map();
  function compute() {
    const sc = cur(); T = timeOf(sc); flat = []; T.scenes.forEach((x) => x.items.forEach((y) => { if (y.n || y.kind === 'rest') flat.push(y); }));
    hk = C.hook(T, HOOK); cuts = C.suggestCuts(T, sc.scenes, sc.target, HOOK);
  }

  /* ---------- vẽ một cảnh ---------- */
  function makeScene(sc) {
    const mi = h('div', { class: 'mi', 'aria-hidden': 'true' }), ta = h('textarea', { class: 'ta', rows: '1', spellcheck: 'false', autocapitalize: 'sentences', placeholder: 'Viết lời đọc của cảnh này' });
    const grow = (key, label, ph) => { const t = h('textarea', { class: 'gt', rows: '1', spellcheck: 'false', placeholder: ph, maxlength: key === 'title' ? '120' : '2000' }), g = h('span', { class: 'grow' }, t); t.addEventListener('input', () => { live(sc)[key] = t.value.replace(/\n/g, key === 'title' ? ' ' : '\n'); g.dataset.v = t.value; save(); if (key === 'title') label2(); }); if (key === 'title') t.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ta.focus(); } }); t._g = g; return t; };
    const title = grow('title', '', 'Tên cảnh'), screen = grow('screen', '', 'chưa có'), shot = grow('shot', '', 'chưa có');
    const n = { li: null, mi, ta, title, screen, shot, sig: '', spans: [] };
    n.ru = h('div', { class: 'ru', 'aria-hidden': 'true' }); n.vo = h('div', { class: 'vo' }, mi, ta); n.nn = h('span', { class: 'nn' }); n.du = h('span', { class: 'du' }); n.warn = h('p', { class: 'warn', hidden: true });
    const dots = s('svg', { class: 'i', viewBox: '0 0 20 20', fill: 'currentColor', 'aria-hidden': 'true' }, s('circle', { cx: 4.5, cy: 10, r: 1.4 }), s('circle', { cx: 10, cy: 10, r: 1.4 }), s('circle', { cx: 15.5, cy: 10, r: 1.4 }));
    n.more = h('button', { type: 'button', class: 'more', 'aria-haspopup': 'true', 'aria-expanded': 'false', on: { click: () => menu(sc.id, n.more) } }, dots);
    n.nt = h('div', { class: 'nt' }, n.nn, title._g, n.du, n.more);
    n.li = h('li', { class: 'sc' }, n.ru, n.vo, h('div', { class: 'no' }, n.nt, h('div', { class: 'fields' }, h('label', { class: 'fl' }, h('span', { text: 'Chữ' }), screen._g), h('label', { class: 'fl' }, h('span', { text: 'Hình' }), shot._g), n.warn)));
    n.li.dataset.id = sc.id;
    ta.addEventListener('input', (e) => typed(sc.id, n, e)); ta.addEventListener('keydown', (e) => keys(sc.id, n, e)); ta.addEventListener('compositionend', () => typed(sc.id, n, {}));
    return n;
  }
  const live = (sc) => cur().scenes.find((x) => x.id === sc.id) || sc;
  const setv = (t, v) => { if (t.value !== v) t.value = v; if (t._g) t._g.dataset.v = v; };
  /** Lớp chữ bên dưới ô nhập: mỗi cụm là một <span> để tô đúng tới từng tiếng. */
  function mirror(n, i) {
    const text = cur().scenes[i].voice, items = T.scenes[i].items, hook = new Map(hk.items.filter((x) => x.scene === i).map((x) => [x.at, x])), target = cur().target;
    const lastHook = hk.items.length ? hk.items[hk.items.length - 1] : null, cut = cuts.filter((c) => c.scene === i), cls = [], ks = [];
    items.forEach((x, k) => { const c = []; const q = hook.get(k); if (q) { c.push('hk'); if (q.part < 1) c.push('part'); } if (x.t0 >= target - 1e-6 && (x.n || x.kind === 'rest')) c.push('ov'); if (cut.some((y) => k >= y.from && k <= y.to)) c.push('cut'); if (x.kind === 'rest') c.push('rest'); if (x.kind === 'note') c.push('noteinl'); cls.push(c.join(' ')); ks.push(q && q.part < 1 ? Math.round(q.part * 100) : 0); });
    const sig = text + '\u0001' + cls.join('|') + ks.join(); if (sig === n.sig) return; n.sig = sig;
    const f = document.createDocumentFragment(); n.spans = []; let p = 0;
    items.forEach((x, k) => {
      if (x.s > p) f.append(text.slice(p, x.s)); let e = x.e; const next = items[k + 1], stopHere = lastHook && lastHook.scene === i && lastHook.at === k;
      if (next && !stopHere && cls[k] === cls[k + 1]) { const nl = text.slice(x.e, next.s).indexOf('\n'); e = nl < 0 ? next.s : x.e + nl; }
      const sp = document.createElement('span'); sp.textContent = text.slice(x.s, e); if (cls[k]) sp.className = cls[k]; if (ks[k]) sp.style.setProperty('--k', ks[k] + '%'); f.append(sp); n.spans.push(sp); p = e;
    });
    f.append(text.slice(p) + '\u200b'); n.mi.replaceChildren(f);
  }

  /* ---------- thước giây ----------
     Vị trí của giây t là đúng chỗ tiếng được đọc ở giây t, đo trên dòng chữ thật. Chưa đo được thì chia đều. */
  function geometry() {
    return T.scenes.map((sc, i) => { const n = nodes.get(cur().scenes[i].id), v = n.vo.getBoundingClientRect(), m = n.mi.getBoundingClientRect(); return { n, sc, h: v.height, top: v.top, left: v.left, w: v.width, text: m.height, lh: parseFloat(getComputedStyle(n.mi).lineHeight) || 40 }; });
  }
  function yAt(g, t) {
    const { sc } = g; if (!g.h) return sc.dur ? ((t - sc.start) / sc.dur) * 100 + '%' : '0%';
    const it = sc.items, spoken = it.some((x) => x.n || x.kind === 'rest'), end = sc.start + sc.voiceDur, base = spoken ? g.text : 0;
    if (t >= end - 1e-6) return sc.dur > sc.voiceDur + 0.02 ? px(base + (g.h - base) * ((t - end) / (sc.dur - sc.voiceDur))) : px(base);
    let lo = 0, hi = it.length - 1, k = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (it[m].t0 <= t + 1e-9) { k = m; lo = m + 1; } else hi = m - 1; }
    const q = spot(g, k, t); return px(Math.min(g.text, q.line * g.lh + g.lh * Math.min(1, q.x / g.w)));
  }
  /** Dòng và hoành độ của tiếng đang đọc trong khung chữ. */
  function spot(g, k, t) {
    const x = g.sc.items[k], sp = g.n.spans[k], rects = sp ? Array.from(sp.getClientRects()).filter((r) => r.width > 0) : []; if (!rects.length) return { line: 0, x: 0, x0: 0 };
    const vt = g.top, vl = g.left; let f = x.t1 > x.t0 ? Math.min(1, Math.max(0, (t - x.t0) / (x.t1 - x.t0))) : 1, all = rects.reduce((a, r) => a + r.width, 0) * f, r = rects[0];
    for (r of rects) { if (all <= r.width) break; all -= r.width; } all = Math.min(all, r.width);
    return { line: Math.max(0, Math.round((r.top + r.height / 2 - vt) / g.lh - 0.5)), x: r.left - vl + all };
  }
  function ruler(geo) {
    const target = cur().target, goalAt = T.total > target + 0.05;
    const plan = geo.map((g, i) => {
      const { sc } = g, a = sc.start, b = sc.start + sc.dur, cuts = [a, b]; for (const m of [HOOK, target]) if (m > a && m < b) cuts.push(m); for (let t = Math.ceil(a / 5 + 1e-9) * 5; t < b; t += 5) cuts.push(t);
      const pts = [...new Set(cuts)].sort((x, y) => x - y), segs = []; for (let k = 0; k < pts.length - 1; k++) { const p = pts[k], q = pts[k + 1]; if (q - p < 0.02) continue; segs.push({ k: `${cur().scenes[i].id}/${k}`, y: yAt(g, p), z: yAt(g, q), c: p < HOOK - 1e-6 ? 'h' : p >= target - 1e-6 ? 'o' : Math.floor(p / 5 + 1e-6) % 2 ? 'e' : 'b', e: Math.floor(p / 5 + 1e-6) % 2 }); }
      const ticks = []; if (T.total) for (let t = Math.ceil(a - 1e-6); t < b - 1e-6 || (i === geo.length - 1 && t <= b + 1e-6); t++) { if (goalAt && Math.abs(t - target) < 1e-6) continue; if (T.total > 600 && t % 5) continue; ticks.push({ t, y: yAt(g, t) }); }
      if (goalAt && target >= a && target < b) ticks.push({ t: target, goal: true, y: yAt(g, target) }); return { segs, ticks };
    });
    plan.forEach((p, i) => {
      const f = document.createDocumentFragment(), H = geo[i].h;
      p.segs.forEach((x) => { const e = h('div', { class: `sg ${x.c}${x.c === 'o' && x.e ? ' e' : ''}` }); e.dataset.k = x.k; e.style.top = x.y; e.style.height = H ? px(Math.max(2, parseFloat(x.z) - parseFloat(x.y) + 1.5)) : parseFloat(x.z) - parseFloat(x.y) + '%'; f.append(e); });
      p.ticks.forEach((x) => { const five = !x.goal && x.t % 5 === 0 && x.t > 0 && (!goalAt || Math.abs(x.t - target) > 1.2), e = h('div', { class: 'tk' + (five ? ' five' : '') + (x.goal ? ' goal' : '') + (x.t > target ? ' o' : '') }); e.dataset.k = 't' + (x.goal ? 'goal' : x.t); e.style.top = x.y; if (five || x.goal) e.append(h('b', { text: x.t < 60 || x.t % 1 ? C.dec(x.t) : C.clock(x.t) })); f.append(e); });
      geo[i].n.ru.replaceChildren(f);
    });
  }

  /* ---------- dải phim ---------- */
  function density(sc, a, b) { let v = 0; for (const x of sc.items) { if (x.t1 <= a) continue; if (x.t0 >= b) break; if (x.n) v += Math.min(b, x.t1) - Math.max(a, x.t0); } return v / (b - a); }
  function strip() {
    const sc = cur(), scale = Math.max(T.total, sc.target, 1), W = $('film').clientWidth || 860, H = $('film').clientHeight || 46, f = document.createDocumentFragment(), cell = 6, rows = Math.max(3, Math.floor((H - 6) / cell) | 1), mid = (rows - 1) / 2;
    T.scenes.forEach((x, i) => {
      if (!x.dur) return; const w = (x.dur / scale) * W, cols = Math.max(1, Math.round((w - 7) / cell)), d = { b: '', o: '' };
      for (let c = 0; c < cols; c++) { const t = x.start + ((c + 0.5) / cols) * x.dur, v = density(x, t - 0.16, t + 0.16), k = t >= sc.target ? 'o' : 'b'; for (let r = 0; r < rows; r++) { const e = Math.max(0.5, 2.85 * Math.min(1, Math.max(0, 0.12 + v * 1.18 - (Math.abs(r - mid) / mid) * 0.72))), cx = (c + 0.5) * cell, cy = (r + 0.5) * cell; d[k] += `M${(cx - e).toFixed(1)} ${cy}a${e.toFixed(2)} ${e.toFixed(2)} 0 1 0 ${(2 * e).toFixed(2)} 0a${e.toFixed(2)} ${e.toFixed(2)} 0 1 0 ${(-2 * e).toFixed(2)} 0`; } }
      const svg = s('svg', { viewBox: `0 0 ${cols * cell} ${rows * cell}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }); for (const k in d) if (d[k]) svg.append(s('path', { class: k, fill: k === 'o' ? '#27133d' : '#2737c4', d: d[k] }));
      const name = sc.scenes[i].title, b = h('button', { type: 'button', class: 'fr', 'aria-label': `Tới cảnh ${i + 1}${name ? ', ' + name : ''}, ${C.sec1(x.dur)} giây`, on: { click: () => seek(x.start, i) } }, svg, h('span', { class: 'n', text: `${i + 1}${name && w > 74 ? '  ' + name : ''}` }));
      b.dataset.k = 'f' + sc.scenes[i].id; b.style.left = (x.start / scale) * 100 + '%'; b.style.width = (x.dur / scale) * 100 + '%'; f.append(b);
    });
    if (scale > T.total + 0.05) { const v = h('div', { class: 'void' }); v.style.left = (T.total / scale) * 100 + '%'; v.style.right = '0'; f.append(v); }
    $('film').replaceChildren(f); $('mark').style.left = (sc.target / scale) * 100 + '%'; $('mark').classList.toggle('edge', sc.target / scale > 0.95); $('mark').firstChild.textContent = `mốc ${C.dec(sc.target)}`; $('strip').dataset.scale = scale; head(P.t);
  }

  /* ---------- lò xo: vật đang ở đâu thì trượt từ đó sang chỗ mới ---------- */
  const seen = (r) => r.bottom > -120 && r.top < innerHeight + 120;
  function glide(change) {
    if (M.reduced) { change(); return; }
    const at = new Map(), q = () => document.querySelectorAll('#scenes [data-k], #film [data-k]'); q().forEach((e) => { const r = e.getBoundingClientRect(); if (seen(r)) at.set(e.dataset.k, r); }); change();
    const jobs = []; q().forEach((e) => { const a = at.get(e.dataset.k), b = e.getBoundingClientRect(); if (!a || !b.height || !seen(b)) return; const dx = a.left - b.left, dy = a.top - b.top, sx = e.classList.contains('fr') && b.width ? a.width / b.width : 1, sy = e.classList.contains('sg') && b.height ? a.height / b.height : 1; if (Math.abs(dx) + Math.abs(dy) < 0.5 && Math.abs(sx - 1) + Math.abs(sy - 1) < 0.004) return; jobs.push([e, `translate(${dx}px,${dy}px) scale(${sx},${sy})`]); });
    jobs.forEach(([e, t]) => M.run(e, [{ transform: t }, { transform: 'none' }], { duration: 560, easing: M.ease.spring }));
  }

  /* ---------- con số lớn: hai bản in lệch nhau đúng bằng độ lệch so với mốc ---------- */
  function totals() {
    const sc = cur(), d = T.total - sc.target, near = Math.abs(d) < 0.5, long = T.total >= 99.95, str = long ? C.clock(T.total) : C.sec1(T.total);
    document.querySelectorAll('[data-total]').forEach((e) => { const big = !e.closest('.dock'), max = big ? 11 : 5, off = near || !T.total ? 0 : Math.sign(d) * Math.min(max, (big ? 2.5 : 1.5) + (Math.abs(d) / sc.target) * 40 * (max / 11)); e.classList.toggle('long', long); e.classList.toggle('over', d > 0 && !near); const [c, b] = e.children; c.textContent = str; b.textContent = str; c.style.transform = `translate(${off.toFixed(2)}px,${(Math.abs(off) * 0.35).toFixed(2)}px)`; });
    const goal = C.long(sc.target), say = !T.syl && !T.total ? 'Chưa có lời đọc.' : near ? `Vừa khít mốc ${goal}.` : d > 0 ? `Quá ${C.sec1(d)} giây so với mốc ${goal}.` : `Còn trống ${C.sec1(-d)} giây tới mốc ${goal}.`;
    const v = $('verdict'), sub = T.syl ? `${nf(T.syl)} tiếng, ${sc.scenes.length} cảnh, đọc ${C.dec(voiceOf(sc).rate, 1)} tiếng mỗi giây.` : 'Viết hoặc dán lời đọc để bắt đầu tính.'; if (v.dataset.v !== say + sub) { v.dataset.v = say + sub; v.replaceChildren(say, h('small', { text: sub })); }
    $('dockstate').textContent = !T.total ? 'giây' : near ? 'vừa khít' : d > 0 ? `quá ${C.sec1(d)}s` : `trống ${C.sec1(-d)}s`; $('allt').textContent = 'trên ' + C.clock(T.total); $('play').disabled = !flat.length; $('openprompt').disabled = !flat.length;
  }

  /* ---------- cột gợi ý ---------- */
  function advice() {
    const sc = cur(), hb = $('hookbox'), cb = $('cutbox'), rb = $('readbox');
    if (hk.syl) { const parts = []; let prev = -1; hk.items.forEach((x) => { const y = T.scenes[x.scene].items[x.at]; if (prev >= 0 && x.scene !== prev) parts.push('/'); prev = x.scene; parts.push(x.part < 1 ? y.read.split(' ').slice(0, x.k).join(' ') : sc.scenes[x.scene].voice.slice(y.s, y.e)); }); hb.replaceChildren(h('h2', { text: `Ba giây đầu, bạn nói được ${hk.syl} tiếng` }), h('p', { class: 'quote' }, h('span', { class: 'hk', text: parts.join(' ').replace(/\s*\n\s*/g, ' ') }))); } else hb.replaceChildren();
    if (cuts.length) { const over = T.total - sc.target, got = cuts.reduce((a, c) => a + c.save, 0), enough = got >= over; cb.replaceChildren(h('h2', { text: cuts.length > 1 ? 'Xem lại mấy câu này trước' : 'Xem lại câu này trước' }), h('p', { text: enough ? `Dài mà ít ý. Bỏ ${cuts.length > 1 ? 'hết' : 'đi'} thì bớt được ${C.sec1(got)} giây, vừa mốc.` : `Bắt đầu từ ${cuts.length > 1 ? cuts.length + ' câu' : 'câu'} này, bớt được ${C.sec1(got)} giây. Vẫn còn quá ${C.sec1(over - got)} giây, nên bỏ hẳn một ý hoặc chọn mốc dài hơn.` }), h('ul', { class: 'cuts' }, ...cuts.map((c) => h('li', {}, h('button', { type: 'button', 'aria-label': `Tới câu dài ${C.sec1(c.save)} giây ở cảnh ${c.scene + 1}`, on: { click: () => goText(c) } }, h('b', { text: '−' + C.sec1(c.save) + 's' }), h('span', { text: c.text.length > 130 ? c.text.slice(0, 126).replace(/\s+\S*$/, '') + '…' : c.text })))))); }
    else cb.replaceChildren();
    reads(rb);
  }
  let allReads = false, editing = '';
  function reads(rb) {
    const map = new Map(); T.scenes.forEach((x) => x.items.forEach((y) => { if (y.n && y.kind !== 'word' && !map.has(y.w)) map.set(y.w, y); })); const list = [...map.values()]; if (!list.length) { rb.replaceChildren(); return; }
    if (rb.contains(document.activeElement) && editing) return; const short = allReads ? list : list.slice(0, 5);
    rb.replaceChildren(h('h2', { text: 'Số và chữ tắt được tính như sau' }), h('ul', { class: 'reads' }, ...short.map((y) => {
      const k = y.w.toLowerCase(), li = h('li', {}), row = h('div', { class: 'rw' }, h('b', { text: y.w }), h('span', { class: 'rd', text: y.kind === 'foreign' ? `từ mượn, đếm ${y.n} tiếng` : y.read }), h('button', { type: 'button', class: 'link', text: 'Sửa', 'aria-label': `Sửa cách đọc ${y.w}`, on: { click: () => { editing = k; reads(rb); const i = rb.querySelector('form input'); if (i) i.focus(); } } })); li.append(row);
      if (editing === k) { const i = h('input', { value: '', maxlength: '120', 'aria-label': `Bạn đọc ${y.w} là`, placeholder: 'Bạn đọc thành…' }); i.value = S.dict[k] || (y.kind === 'foreign' ? '' : y.read); li.append(h('form', { on: { submit: (e) => { e.preventDefault(); const v = i.value.trim().normalize('NFC'); editing = ''; if (v && C.analyze(v).syl) S.dict[k] = v; else delete S.dict[k]; i.blur(); touch(); } } }, i, h('button', { class: 'btn', type: 'submit', text: 'Lưu' }))); i.addEventListener('keydown', (e) => { if (e.key === 'Escape') { editing = ''; i.blur(); reads(rb); } }); } return li; })),
      h('div', {}, list.length > 5 ? h('button', { type: 'button', class: 'link', text: allReads ? 'Thu gọn' : `Xem cả ${list.length} chỗ`, on: { click: () => { allReads = !allReads; reads(rb); } } }) : null, ' ', h('button', { type: 'button', class: 'link', style: 'margin-left:' + (list.length > 5 ? '14px' : '0'), text: S.num === 'lẻ' ? 'Đọc “linh, nghìn”' : 'Đọc “lẻ, ngàn”', on: { click: () => { S.num = S.num === 'lẻ' ? 'linh' : 'lẻ'; touch(); } } })));
  }

  /* ---------- vẽ cả trang ---------- */
  function label2() { const sc = cur(); sc.scenes.forEach((x, i) => { const n = nodes.get(x.id), nm = x.title ? ', ' + x.title : ''; n.nn.textContent = i + 1; n.ta.placeholder = sc.scenes.length === 1 ? 'Viết lời đọc, hoặc dán cả kịch bản vào đây' : 'Viết lời đọc của cảnh này'; n.ta.setAttribute('aria-label', `Lời đọc cảnh ${i + 1}${nm}`); n.title.setAttribute('aria-label', `Tên cảnh ${i + 1}`); n.screen.setAttribute('aria-label', `Chữ trên màn hình, cảnh ${i + 1}`); n.shot.setAttribute('aria-label', `Hình, góc máy, cảnh ${i + 1}`); n.more.setAttribute('aria-label', `Tùy chọn cảnh ${i + 1}`); }); }
  function paintScenes() {
    const sc = cur(), ol = $('scenes'), keep = new Set(); sc.scenes.forEach((x) => { if (!nodes.has(x.id)) nodes.set(x.id, makeScene(x)); keep.add(x.id); }); for (const [id, n] of nodes) if (!keep.has(id)) { n.li.remove(); nodes.delete(id); }
    sc.scenes.forEach((x, i) => {
      const n = nodes.get(x.id), y = T.scenes[i]; if (ol.children[i] !== n.li) ol.insertBefore(n.li, ol.children[i] || null);
      setv(n.ta, x.voice); setv(n.title, x.title); setv(n.screen, x.screen); setv(n.shot, x.shot); mirror(n, i); n.du.textContent = C.sec1(y.dur) + 's'; n.du.title = `${y.syl} tiếng${x.fixed ? ', giữ ít nhất ' + C.dec(x.fixed) + ' giây' : ''}`;
      n.vo.style.setProperty('--d', x.fixed ? y.dur.toFixed(2) : 0); const w = y.short ? `Lời dài hơn ${C.dec(x.fixed)} giây đã đặt là ${C.sec1(y.short)} giây.` : !y.dur && (x.shot || x.screen || x.title) ? 'Cảnh chưa có lời nên tính 0 giây. Bấm nút ba chấm để đặt thời lượng.' : ''; n.warn.textContent = w; n.warn.hidden = !w;
    }); label2();
  }
  /** Sau mỗi thay đổi: tính lại, rồi thước và dải phim tự cân lại bằng lò xo. */
  function touch(opts) { stop(); compute(); const go = () => { paintScenes(); ruler(geometry()); strip(); }; if (opts && opts.still) go(); else glide(go); totals(); advice(); chrome(); save(); }
  function chrome() { const sc = cur(), v = voiceOf(sc); $('sample').hidden = !sc.sample; setv($('name'), sc.name); $('name').parentNode.dataset.v = sc.name; $('voicename').textContent = v.name; $('voicerate').textContent = `, ${C.dec(v.rate, 1)} tiếng/giây`; $('openvoice').setAttribute('aria-label', `Giọng đọc: ${v.name}, ${C.dec(v.rate, 1)} tiếng mỗi giây. Bấm để đổi hoặc đo giọng`); document.title = `${sc.name} | Kịch Bản Giây`; }
  function full(intro) { nodes.forEach((n) => n.li.remove()); nodes.clear(); closeMenu(); editing = ''; allReads = false; P.t = 0; targets(); touch({ still: true }); if (intro !== false) press(!!intro); }

  /** Lượt in: bản san hô và bản xanh trượt vào khớp nhau, chữ hiện từ trên xuống, thước và dải phim theo sau. */
  function press(first) {
    if (M.reduced) return; const base = first ? 60 : 0;
    document.querySelectorAll('.plates').forEach((p) => { const [c, b] = p.children; M.run(c, [{ transform: 'translateX(46px)', opacity: 0 }, { transform: c.style.transform || 'none', opacity: 1 }], { duration: 640, delay: base, easing: M.ease.spring }); M.run(b, [{ transform: 'translateX(-46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 640, delay: base, easing: M.ease.spring }); });
    const on = [...document.querySelectorAll('.sc')].filter((e) => seen(e.getBoundingClientRect())); on.forEach((li, i) => { M.run(li.querySelector('.vo'), [{ clipPath: 'inset(0 -20px 100% -20px)' }, { clipPath: 'inset(0 -20px -10px -20px)' }], { duration: 480, delay: base + 60 + i * 70, easing: M.ease.inOut }); });
    M.stagger([...document.querySelectorAll('.sg')].filter((e) => seen(e.getBoundingClientRect())), [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 300, each: 24, delay: base + 80 }); M.stagger(document.querySelectorAll('#film .fr svg'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 380, each: 60, delay: base + 160 });
  }

  /* ---------- gõ chữ ---------- */
  const sceneIndex = (id) => cur().scenes.findIndex((x) => x.id === id);
  const room = () => C.LIMIT.chars - cur().scenes.reduce((a, x) => a + x.voice.length, 0);
  function typed(id, n, e) {
    const i = sceneIndex(id); if (i < 0) return; const sc = cur(), x = sc.scenes[i]; let v = n.ta.value.replace(/\r/g, '');
    if (e && e.isComposing) { x.voice = v; touch(); return; }
    const nfc = v.normalize('NFC'); if (nfc !== v) { const at = n.ta.value.slice(0, n.ta.selectionStart).normalize('NFC').length; n.ta.value = v = nfc; n.ta.setSelectionRange(at, at); }
    if (v.length > x.voice.length && v.length - x.voice.length > room()) { v = v.slice(0, x.voice.length + Math.max(0, room())); n.ta.value = v; toast(`Một kịch bản chứa tối đa ${nf(C.LIMIT.chars)} ký tự. Phần dư đã bỏ, bạn tách sang kịch bản khác nhé.`); }
    const pasted = /^insertFrom(Paste|Drop)/.test((e && e.inputType) || ''), heads = pasted && v.split('\n').filter(C.isHead).length > 0;
    if (heads || /\n[ \t]*\n/.test(v)) {
      let parts = heads ? C.parseScript(v) : v.split(/\n[ \t]*(?:\n[ \t]*)+/).map((t) => Object.assign(C.blank(), { voice: t.trim() })); if (heads && parts.length < 1) parts = [C.blank()];
      if (!heads && parts.length > 1) { while (parts.length > 2 && !parts[0].voice) parts.shift(); }
      parts = parts.slice(0, C.LIMIT.scenes - sc.scenes.length + 1).map(C.scene); const a = parts[0]; a.id = x.id; ['title', 'screen', 'shot', 'fixed'].forEach((k) => { if (!a[k]) a[k] = x[k]; }); sc.scenes.splice(i, 1, ...parts); if (sc.sample) delete sc.sample;
      touch(); const last = pasted ? parts[parts.length - 1] : parts[1] || a, m = nodes.get(last.id); if (m) { m.ta.focus({ preventScroll: true }); const p = pasted ? m.ta.value.length : 0; m.ta.setSelectionRange(p, p); m.li.scrollIntoView({ block: 'nearest', behavior: M.reduced ? 'auto' : 'smooth' }); } return;
    }
    x.voice = v; touch();
  }
  function keys(id, n, e) {
    if (e.isComposing) return; const i = sceneIndex(id), sc = cur(), t = n.ta, at = t.selectionStart, solo = at === t.selectionEnd;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); toggle(); return; }
    if (e.key === 'Escape' && P.on) { stop(); return; }
    if (e.key === 'Backspace' && solo && at === 0 && i > 0) { const a = sc.scenes[i - 1], b = sc.scenes[i]; if (b.title || b.screen || b.shot || b.fixed) return; e.preventDefault(); const join = a.voice.length; a.voice += (a.voice && b.voice ? (/[.!?…,;:]$/.test(a.voice) ? ' ' : '\n') : '') + b.voice; const cursor = a.voice.length - b.voice.length; sc.scenes.splice(i, 1); touch(); const m = nodes.get(a.id); m.ta.focus(); m.ta.setSelectionRange(b.voice ? cursor : join, b.voice ? cursor : join); return; }
    if (e.key === 'ArrowUp' && solo && at === 0 && i > 0) { e.preventDefault(); const m = nodes.get(sc.scenes[i - 1].id).ta; m.focus(); m.setSelectionRange(m.value.length, m.value.length); }
    if (e.key === 'ArrowDown' && solo && at === t.value.length && i < sc.scenes.length - 1) { e.preventDefault(); const m = nodes.get(sc.scenes[i + 1].id).ta; m.focus(); m.setSelectionRange(0, 0); }
  }
  function goText(c) { const n = nodes.get(cur().scenes[c.scene].id); n.ta.focus({ preventScroll: true }); n.ta.setSelectionRange(c.s, c.e); const sp = n.spans[c.from]; (sp || n.li).scrollIntoView({ block: 'center', behavior: M.reduced ? 'auto' : 'smooth' }); }
  $('name').addEventListener('input', () => { const sc = cur(); sc.name = $('name').value.replace(/\n/g, ' ').trim() || 'Kịch bản chưa đặt tên'; $('name').parentNode.dataset.v = $('name').value; document.title = `${sc.name} | Kịch Bản Giây`; save(); }); $('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('name').blur(); } });
  $('addscene').onclick = () => { const sc = cur(); if (sc.scenes.length >= C.LIMIT.scenes) return toast(`Một kịch bản có tối đa ${C.LIMIT.scenes} cảnh.`); const x = C.scene(); sc.scenes.push(x); touch(); const n = nodes.get(x.id); M.run(n.li, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); n.ta.focus(); };
  $('clearsample').onclick = () => undoable('Đã cất kịch bản mẫu.', () => { const x = C.emptyScript('Kịch bản của tôi'); x.target = cur().target; x.voice = cur().voice; S.scripts[S.scripts.indexOf(cur())] = x; S.active = x.id; full(); nodes.get(x.scenes[0].id).ta.focus(); });

  /* ---------- tùy chọn của cảnh ---------- */
  let menuEl = null, menuBtn = null;
  function closeMenu(back) { if (!menuEl) return; menuEl.remove(); menuEl = null; menuBtn.setAttribute('aria-expanded', 'false'); if (back) menuBtn.focus(); menuBtn = null; }
  function menu(id, btn) {
    if (menuBtn === btn) return closeMenu(true); closeMenu(); const sc = cur(), i = sceneIndex(id), x = sc.scenes[i], inp = h('input', { id: 'fixed', inputmode: 'decimal', autocomplete: 'off', placeholder: 'theo lời đọc' }); inp.value = x.fixed ? C.dec(x.fixed) : '';
    inp.addEventListener('input', () => { x.fixed = C.secOf(inp.value); inp.setAttribute('aria-invalid', String(!!inp.value.trim() && !x.fixed)); touch(); });
    const item = (t, dis, fn) => h('button', { type: 'button', class: 'mi2', text: t, disabled: dis, on: { click: () => { closeMenu(); fn(); } } }), move = (d) => () => { const a = sc.scenes, k = sceneIndex(id); [a[k], a[k + d]] = [a[k + d], a[k]]; const box = $('scenes'); [...box.children].forEach((e) => { e.dataset.flip = e.dataset.id; }); M.flip(box, () => touch({ still: true })); nodes.get(id).more.focus(); };
    menuEl = h('div', { class: 'menu', role: 'group', 'aria-label': `Tùy chọn cảnh ${i + 1}` }, h('label', { for: 'fixed', text: 'Giữ cảnh ít nhất mấy giây' }), inp, h('p', { class: 'hint', text: 'Để trống thì cảnh dài bằng lời đọc. Dùng cho cảnh chỉ có hình.' }), item('Đưa lên trên', i === 0, move(-1)), item('Đưa xuống dưới', i === sc.scenes.length - 1, move(1)), item('Chèn cảnh trống bên dưới', sc.scenes.length >= C.LIMIT.scenes, () => { const y = C.scene(); sc.scenes.splice(sceneIndex(id) + 1, 0, y); touch(); nodes.get(y.id).ta.focus(); }), item('Xóa cảnh này', false, () => undoable(`Đã xóa cảnh ${i + 1}.`, () => { sc.scenes.splice(sceneIndex(id), 1); if (!sc.scenes.length) sc.scenes.push(C.scene()); touch(); })));
    menuBtn = btn; btn.setAttribute('aria-expanded', 'true'); btn.closest('.nt').append(menuEl); menuEl.style.top = '44px'; const r = menuEl.getBoundingClientRect(); if (r.bottom > innerHeight - 110 && r.top > r.height + 60) { menuEl.style.top = 'auto'; menuEl.style.bottom = '40px'; } M.run(menuEl, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 160 }); if (innerWidth > 800) inp.focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(); });

  /* ---------- mốc thời gian ---------- */
  const GOALS = [[15, '15'], [30, '30'], [60, '60'], [90, '90'], [180, '3 phút']]; let custom = false;
  function targets() { const sc = cur(), std = GOALS.some((g) => g[0] === sc.target); custom = !std; const opt = (v, t, label, on) => { const i = h('input', { type: 'radio', name: 'goal', value: v, 'aria-label': label }); i.checked = on; i.addEventListener('change', () => { if (v === 'x') { custom = true; $('customrow').hidden = false; $('custom').value = C.dec(cur().target); $('custom').focus(); $('custom').select(); return; } custom = false; $('customrow').hidden = true; $('e-custom').textContent = ''; cur().target = +v; touch(); }); return h('label', {}, i, h('span', { text: t })); };
    $('targets').replaceChildren(...GOALS.map(([v, t]) => opt(v, t, C.long(v), !custom && v === sc.target)), opt('x', 'Khác', 'Mốc khác', custom)); $('customrow').hidden = !custom; $('custom').value = custom ? C.dec(sc.target) : ''; $('e-custom').textContent = ''; }
  $('custom').addEventListener('input', () => { const t = $('custom').value.trim(), m = /^(\d+):(\d{1,2})$/.exec(t), v = m ? +m[1] * 60 + +m[2] : /^\d+([.,]\d+)?$/.test(t) ? C.secOf(t) : 0; if (v < 1 || v > 3600) { $('e-custom').textContent = t ? 'Ghi số giây từ 1 đến 3600, ví dụ 45 hoặc 1:30.' : ''; $('custom').setAttribute('aria-invalid', String(!!t)); return; } $('e-custom').textContent = ''; $('custom').setAttribute('aria-invalid', 'false'); cur().target = v; touch(); });

  /* ---------- đọc thử ---------- */
  const R = {}, P = { on: false, t: 0, raf: 0, last: 0, follow: true, geo: null, k: -1, done: [], line: '' };
  function head(t) { const sc = +$('strip').dataset.scale || 1, p = Math.min(1, t / sc); $('played').style.transform = `scaleX(${p.toFixed(5)})`; $('head').style.transform = `translateX(${(p * 100).toFixed(3)}%)`; $('strip').classList.toggle('moved', t > 0); $('nowt').textContent = C.clock(t); }
  function flatSpans() { const out = []; T.scenes.forEach((x, i) => { const n = nodes.get(cur().scenes[i].id); x.items.forEach((y, k) => { if (y.n || y.kind === 'rest') out.push(n.spans[k]); }); }); return out; }
  function toggle() { if (P.on) stop(); else start(); }
  function start() { if (!flat.length || P.on) return; closeMenu(); if (P.t >= T.total - 0.05) P.t = 0; P.on = true; P.follow = true; P.k = -2; P.done = flatSpans(); P.line = ''; P.last = 0; P.geo = geometry(); $('ms').classList.add('playing'); $('strip').classList.add('playing'); $('play').classList.add('run'); $('playlabel').textContent = 'Dừng'; frame(performance.now()); }
  function stop() { if (!P.on) return; P.on = false; cancelAnimationFrame(P.raf); $('ms').classList.remove('playing'); $('strip').classList.remove('playing'); P.done.forEach((e) => e && e.classList.remove('on')); $('play').classList.remove('run'); $('playlabel').textContent = P.t > 0 && P.t < T.total - 0.05 ? 'Đọc tiếp' : 'Đọc thử'; document.querySelectorAll('.fr.cur').forEach((e) => e.classList.remove('cur')); }
  function frame(now) {
    if (!P.on) return; const dt = P.last ? Math.min(0.25, Math.max(0, (now - P.last) / 1000)) : 0; P.last = now; P.t = Math.min(T.total, P.t + dt); paintAt(P.t);
    if (P.t >= T.total) { const e = T.total; stop(); P.t = 0; $('playlabel').textContent = 'Đọc lại'; $('nowt').textContent = C.clock(e); return; } P.raf = requestAnimationFrame(frame);
  }
  function paintAt(t) {
    head(t); const { i: k } = C.at(flat, t); if (k !== P.k) { P.done.forEach((e, j) => { if (e && (j <= k) !== e.classList.contains('on')) e.classList.toggle('on', j <= k); }); P.k = k; }
    let si = 0; while (si < T.scenes.length - 1 && t >= T.scenes[si].start + T.scenes[si].dur) si++; const fr = document.querySelectorAll('#film .fr'); fr.forEach((e) => { const on = e.dataset.k === 'f' + cur().scenes[si].id; if (on !== e.classList.contains('cur')) e.classList.toggle('cur', on); });
    const g = P.geo && P.geo[si]; if (!g || !g.h) return; const box = $('ms').getBoundingClientRect(), v = g.n.vo.getBoundingClientRect(), y = parseFloat(yAt(Object.assign(g, { top: v.top, left: v.left }), t)), top = v.top - box.top, left = v.left - box.left;
    $('needle').style.transform = `translateY(${px(top + y)})`; const x = flat[Math.max(0, k)]; if (!x || x.scene !== si) return; const q = spot(g, x.at, t), R = $('reader'), ly = top + q.line * g.lh; R.style.transform = `translate(${px(left)},${px(ly)})`; R.children[0].style.transform = `scaleX(${(q.x / 100).toFixed(4)})`; R.children[1].style.transform = `translateX(${px(q.x)})`;
    const line = si + ':' + q.line; if (line !== P.line) { P.line = line; const sy = v.top + q.line * g.lh; if (P.follow && (sy < innerHeight * 0.2 || sy > innerHeight * 0.58)) window.scrollTo({ top: Math.max(0, scrollY + sy - innerHeight * 0.34), behavior: M.reduced ? 'auto' : 'smooth' }); }
  }
  /** Bấm một khung trên dải phim: đang đọc thì nhảy tới, đang nghỉ thì mở cảnh đó. */
  function seek(t, i) { P.t = t; if (P.on) { P.k = -2; P.line = ''; P.follow = true; paintAt(t); } else { head(t); $('playlabel').textContent = t > 0 ? 'Đọc từ đây' : 'Đọc thử'; nodes.get(cur().scenes[i].id).li.scrollIntoView({ block: 'center', behavior: M.reduced ? 'auto' : 'smooth' }); } }
  $('play').onclick = toggle; ['wheel', 'touchmove'].forEach((n) => window.addEventListener(n, () => { P.follow = false; }, { passive: true }));
  let rz = 0; const remeasure = () => { clearTimeout(rz); rz = setTimeout(() => { if (P.on) { P.geo = geometry(); P.line = ''; } ruler(geometry()); strip(); if (R.open) R.look(); }, 120); }; window.addEventListener('resize', remeasure); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(() => { if (!P.on) glide(() => { ruler(geometry()); strip(); }); }, 950));
  document.addEventListener('keydown', (e) => { if (R.open || document.querySelector('dialog[open]')) return; const f = e.target.closest && e.target.closest('input,textarea,button,a,[tabindex="0"]'); if (e.key === ' ' && !f) { e.preventDefault(); toggle(); } if (e.key === 'Escape') { if (menuEl) closeMenu(true); else if (P.on) stop(); } });

  /* ---------- hộp thoại ---------- */
  function open(id) { stop(); closeMenu(); const d = $(id); if (!d.open) d.showModal(); M.run(d, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 280 }); }
  document.querySelectorAll('.dlg').forEach((d) => { d.addEventListener('click', (e) => { const r = d.getBoundingClientRect(), out = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); if (out || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => { if ($('toast').parentNode === d) document.body.append($('toast')); }); });
  const act = (id, fn) => { $(id).onclick = fn; };

  function scriptsDialog() {
    $('e-restore').textContent = ''; $('scriptlist').replaceChildren(...S.scripts.map((sc) => { const t = timeOf(sc).total; return h('li', {}, h('button', { type: 'button', class: 'pick', 'aria-current': String(sc.id === S.active), on: { click: () => { $('dscripts').close(); if (sc.id === S.active) return; S.active = sc.id; full(); scrollTo(0, 0); } } }, h('b', { text: sc.name }), h('span', { text: `${C.sec1(t)} giây, mốc ${C.long(sc.target)}, ${sc.scenes.length} cảnh${sc.sample ? ', dữ liệu mẫu' : ''}` })), h('button', { type: 'button', class: 'link', text: 'Nhân bản', 'aria-label': `Nhân bản ${sc.name}`, on: { click: () => { if (full100()) return; const c = JSON.parse(JSON.stringify(sc)); c.id = C.uid('k'); c.name = (sc.name + ' (bản sao)').slice(0, 120); c.scenes.forEach((x) => { x.id = C.uid('c'); }); delete c.sample; S.scripts.splice(S.scripts.indexOf(sc) + 1, 0, c); save(); scriptsDialog(); } } }), h('button', { type: 'button', class: 'link', text: 'Xóa', 'aria-label': `Xóa ${sc.name}`, on: { click: () => { undoable(`Đã xóa “${sc.name.slice(0, 40)}”.`, () => { S.scripts.splice(S.scripts.indexOf(sc), 1); if (!S.scripts.length) S.scripts.push(C.emptyScript()); if (sc.id === S.active) { S.active = S.scripts[0].id; full(false); } save(); scriptsDialog(); }); const u = undoFn; undoFn = () => { u(); if ($('dscripts').open) scriptsDialog(); }; } } })); }));
    const add = (sc) => { if (full100()) return; S.scripts.unshift(sc); S.active = sc.id; $('dscripts').close(); full(); scrollTo(0, 0); if (!sc.scenes[0].voice) nodes.get(sc.scenes[0].id).ta.focus(); };
    $('tpllist').replaceChildren(h('li', {}, h('button', { type: 'button', class: 'pick', on: { click: () => add(C.emptyScript()) } }, h('b', { text: 'Trang trống' }), h('span', { text: 'tự viết từ đầu' }))), ...C.TEMPLATES.map((t) => h('li', {}, h('button', { type: 'button', class: 'pick', on: { click: () => add(C.fromTemplate(t, { sample: true, voice: cur().voice })) } }, h('b', { text: `${t.name}, ${t.target} giây` }), h('span', { text: `${t.scenes.length} cảnh, ví dụ: ${t.note.toLowerCase()}` })))));
  }
  const full100 = () => { if (S.scripts.length < C.LIMIT.scripts) return false; toast(`Đã đủ ${C.LIMIT.scripts} kịch bản. Bạn sao lưu rồi xóa bớt nhé.`); return true; };
  act('openscripts', () => { scriptsDialog(); open('dscripts'); });

  const read = (t) => { const v = $('pastetext').value; const list = C.parseScript(v.slice(0, C.LIMIT.chars)).map(C.scene); return { list, cut: v.length > C.LIMIT.chars }; };
  function pasteInfo() { const { list, cut } = read(); $('e-paste').textContent = ''; if (!list.length) { $('pasteinfo').textContent = ''; return; } const t = timeOf({ scenes: list, voice: cur().voice }).total; $('pasteinfo').textContent = `Thấy ${list.length} cảnh, đọc hết khoảng ${C.sec1(t)} giây.${cut ? ` Chữ dài quá ${nf(C.LIMIT.chars)} ký tự nên chỉ lấy phần đầu.` : ''}`; }
  function paste(over) { const { list } = read(); if (!list.length) { $('e-paste').textContent = 'Chưa có chữ nào. Bạn dán lời đọc vào khung trên rồi bấm lại.'; $('pastetext').focus(); return; } if (!over && full100()) return; $('dpaste').close(); const make = () => { const old = cur(), sc = C.emptyScript(list[0].title ? list[0].title : list[0].voice.split(/\s+/).slice(0, 6).join(' ') || 'Kịch bản mới'); sc.scenes = list; sc.voice = old.voice; sc.target = old.target; if (over) { sc.name = old.sample ? sc.name : old.name; S.scripts[S.scripts.indexOf(old)] = sc; } else S.scripts.unshift(sc); S.active = sc.id; full(); scrollTo(0, 0); }; if (over) undoable('Đã thay kịch bản đang mở.', make); else make(); $('pastetext').value = ''; pasteInfo(); }
  act('openpaste', () => { pasteInfo(); open('dpaste'); $('pastetext').focus(); }); $('pastetext').addEventListener('input', pasteInfo); act('pastenew', () => paste(false)); act('pasteover', () => paste(true));

  /* ---------- đo giọng ---------- */
  const V = { on: false, t0: 0, raf: 0, rate: 0, anims: [], mic: null };
  const PT = C.timeline([{ voice: C.PASSAGE }], 1);
  $('passage').replaceChildren(...PT.scenes[0].items.flatMap((x) => [h('span', { text: C.PASSAGE.slice(x.s, x.e) }), ' ']));
  /** Mỗi tiếng một nhịp nảy, chỗ nghỉ là nét đứt: đọc càng nhanh thì các nhịp càng khít. */
  function wave(rate, sec) {
    const W = Math.max(280, $('wave').clientWidth || 600), scale = W / Math.max(sec || 0, 60 / rate, 1), tl = C.timeline([{ voice: C.PASSAGE }], rate), y = 46; let d = '', p = '', dots = ''; tl.scenes[0].items.forEach((x) => { const a = x.t0 * scale, w = ((x.t1 - x.t0) / x.n) * scale; for (let k = 0; k < x.n; k++) d += `M${(a + k * w).toFixed(1)} ${y}q${(w / 2).toFixed(2)} ${-62 + (w > 14 ? 0 : 8)} ${w.toFixed(2)} 0`; if (x.p) p += `M${(x.t1 * scale + 1).toFixed(1)} ${y}H${((x.t1 + x.p / rate) * scale - 1).toFixed(1)}`; });
    const svg = s('svg', { viewBox: `0 0 ${W} 74`, role: 'img', 'aria-label': `Nhịp đọc ${C.dec(rate, 1)} tiếng mỗi giây` }, s('path', { d, class: 'bt', fill: 'none', stroke: '#2737c4', 'stroke-width': 1.8 }), s('path', { d: p, class: 'pz', fill: 'none', stroke: '#2737c4', 'stroke-width': 1.8, 'stroke-dasharray': '1.5 4' })); const step = tl.total > 24 ? 5 : tl.total > 12 ? 2 : 1; for (let t = 0; t <= tl.total; t += step) { const x = t * scale; svg.append(s('path', { d: `M${x.toFixed(1)} ${y + 5}v7`, stroke: '#2737c4', 'stroke-width': 1.8 })); const tx = s('text', { x: x.toFixed(1), y: y + 26, 'text-anchor': t ? 'middle' : 'start', fill: '#2737c4', 'font-size': 12 }); tx.textContent = t + (t ? '' : ' giây'); svg.append(tx); }
    $('wave').replaceChildren(svg); return tl;
  }
  function playWave(rate) {
    V.anims.forEach((a) => a.cancel()); V.anims = []; const tl = wave(rate), spans = $('passage').querySelectorAll('span'); if (M.reduced) return;
    tl.scenes[0].items.forEach((x, k) => V.anims.push(M.run(spans[k], [{ transform: 'none', backgroundColor: 'rgb(255 90 79 / 0)', easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: 'translateY(-13px)', backgroundColor: 'rgb(255 90 79 / 1)', offset: 0.38, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: 'translateY(0)', backgroundColor: 'rgb(255 90 79 / .9)', offset: 0.72 }, { transform: 'none', backgroundColor: 'rgb(255 90 79 / 0)' }], { delay: x.t0 * 1000, duration: (1900 / rate) * x.n, easing: 'linear', fill: 'none' })));
    const svg = $('wave').firstChild; V.anims.push(M.run(svg.querySelector('.bt'), [{ clipPath: 'inset(-20px 100% -20px 0)' }, { clipPath: 'inset(-20px 0 -20px 0)' }], { duration: tl.total * 1000, easing: 'linear' }));
  }
  function measureIdle() { cancelAnimationFrame(V.raf); V.on = false; V.anims.forEach((a) => a.cancel()); V.anims = []; $('passage').classList.remove('live'); $('tap').textContent = 'Bắt đầu đọc'; $('mclock').textContent = '0,0'; $('mres').textContent = ''; $('e-measure').textContent = ''; $('msave').hidden = true; wave(voiceOf(cur()).rate); }
  const tickClock = () => { if (!V.on) return; const t = (performance.now() - V.t0) / 1000; $('mclock').textContent = C.sec1(t); if (t > 120) { measureIdle(); $('e-measure').textContent = 'Đã quá hai phút nên máy tự dừng. Bấm “Bắt đầu đọc” để đo lại.'; return; } V.raf = requestAnimationFrame(tickClock); };
  act('tap', () => {
    if (!V.on) { measureIdle(); V.on = true; V.t0 = performance.now(); $('tap').textContent = 'Đọc xong, dừng'; $('passage').classList.add('live'); tickClock(); return; }
    const sec = (performance.now() - V.t0) / 1000, r = C.calibrate(C.PASSAGE, sec); V.on = false; cancelAnimationFrame(V.raf); $('passage').classList.remove('live'); $('mclock').textContent = C.sec1(sec); $('tap').textContent = 'Đo lại';
    if (!r.ok) { $('e-measure').textContent = r.why === 'fast' ? 'Bấm dừng hơi sớm: không ai đọc hết đoạn này nhanh vậy. Bạn đọc trọn đoạn rồi mới bấm dừng nhé.' : 'Thời gian dài quá, có lẽ bạn bấm dừng muộn. Bạn đo lại một lần nữa nhé.'; return; }
    V.rate = r.rate; const before = T.total, sc = cur(), after = C.timeline(sc.scenes, r.rate, { analyze }).total; $('mres').replaceChildren(h('b', { text: `${C.dec(r.rate, 2)} tiếng mỗi giây` }), T.syl ? ` Kịch bản này: ${C.sec1(before)} giây thành ${C.sec1(after)} giây.` : ''); $('msave').hidden = false; $('vname').value = 'Giọng của tôi' + (S.voices.length ? ' ' + (S.voices.length + 1) : ''); playWave(r.rate);
  });
  $('msave').addEventListener('submit', (e) => { e.preventDefault(); if (S.voices.length >= C.LIMIT.voices) return toast('Đã đủ số giọng lưu được. Bạn xóa bớt giọng cũ nhé.'); const v = { id: C.uid('g'), name: ($('vname').value.trim() || 'Giọng của tôi').slice(0, 60), rate: V.rate, own: true }; S.voices.push(v); cur().voice = v.id; $('dvoice').close(); touch(); toast(`Đang tính theo “${v.name}”: ${C.sec1(T.total)} giây.`); });
  function voiceList() {
    const sc = cur(); $('voicelist').replaceChildren(...S.voices.concat(C.VOICES).map((v) => { const t = C.timeline(sc.scenes, v.rate, { analyze }).total; const li = h('li', {}, h('button', { type: 'button', class: 'pick', 'aria-pressed': String(voiceOf(sc).id === v.id), on: { click: () => { sc.voice = v.id; touch(); voiceList(); if (!V.on) { measureIdle(); playWave(v.rate); } } } }, h('b', { text: v.name }), h('span', { text: C.dec(v.rate, 1) + ' tiếng/giây' }), h('span', { class: 'far', text: `${T.syl ? `Kịch bản này ${C.sec1(t)} giây. ` : ''}${v.own ? 'Đã đo.' : 'Mức ước chừng, chưa đo.'}` })));
      if (v.own) li.append(h('button', { type: 'button', class: 'link', text: 'Đổi tên', 'aria-label': `Đổi tên ${v.name}`, on: { click: () => { const i = h('input', { maxlength: '60', 'aria-label': 'Tên mới' }); i.value = v.name; const f = h('form', { class: 'line', style: 'flex:1;padding:6px 0;flex-direction:row' }, i, h('button', { class: 'btn', type: 'submit', text: 'Lưu' })); f.addEventListener('submit', (e) => { e.preventDefault(); v.name = i.value.trim().slice(0, 60) || v.name; chrome(); save(); voiceList(); }); li.replaceChildren(f); i.focus(); i.select(); } } }), h('button', { type: 'button', class: 'link', text: 'Xóa', 'aria-label': `Xóa ${v.name}`, on: { click: () => { undoable(`Đã xóa giọng “${v.name}”.`, () => { S.voices.splice(S.voices.indexOf(v), 1); S.scripts.forEach((x) => { if (x.voice === v.id) x.voice = 'vua'; }); touch(); voiceList(); }); const u = undoFn; undoFn = () => { u(); if ($('dvoice').open) voiceList(); }; } } })); return li; }));
  }
  act('openvoice', () => { measureIdle(); voiceList(); open('dvoice'); });
  // Vạch âm lượng: chỉ đọc mức to nhỏ để vẽ, không thu và không giữ lại gì.
  $('lv').append(...Array.from({ length: 9 }, () => document.createElement('i')));
  function micOff() { const m = V.mic; V.mic = null; if (m) { cancelAnimationFrame(m.raf); m.stream.getTracks().forEach((t) => t.stop()); if (m.ctx.close) m.ctx.close(); } $('micbtn').setAttribute('aria-pressed', 'false'); $('micbtn').textContent = 'Bật vạch âm lượng'; [...$('lv').children].forEach((e) => { e.style.scale = ''; e.className = ''; }); }
  act('micbtn', async () => {
    if (V.mic) { micOff(); return; } const say = (t) => { $('michint').textContent = t; }; const AC = window.AudioContext || window.webkitAudioContext, md = navigator.mediaDevices; if (!AC || !md || !md.getUserMedia) return say('Trình duyệt này không cho trang dùng micro. Việc đo giọng vẫn chạy bình thường.');
    try { const stream = await md.getUserMedia({ audio: true }); if (!$('dvoice').open) { stream.getTracks().forEach((t) => t.stop()); return; } const ctx = new AC(), an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an); const buf = new Uint8Array(an.fftSize), m = (V.mic = { stream, ctx, raf: 0 }), dots = [...$('lv').children]; $('micbtn').setAttribute('aria-pressed', 'true'); $('micbtn').textContent = 'Tắt vạch âm lượng'; say('Đang nghe mức to nhỏ. Không thu, không lưu.');
      const loop = () => { if (V.mic !== m) return; an.getByteTimeDomainData(buf); let q = 0; for (const b of buf) q += ((b - 128) / 128) ** 2; const L = Math.min(1, Math.sqrt(q / buf.length) * 5); dots.forEach((e, i) => { e.style.scale = String(0.22 + 0.78 * Math.min(1, Math.max(0, L * 9 - i))); e.className = i > 6 && L * 9 > i ? 'hot' : ''; }); m.raf = requestAnimationFrame(loop); }; loop();
    } catch (e) { micOff(); say('Chưa được phép dùng micro. Không sao, việc đo giọng không cần micro.'); }
  });
  $('dvoice').addEventListener('close', () => { micOff(); measureIdle(); });

  /* ---------- xuất ---------- */
  const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'kich-ban';
  function download(data, name, type) { const a = h('a', { download: name }); const url = URL.createObjectURL(new Blob([data], { type })); a.href = url; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast(`Đã tải ${name}`); }
  const table = (rows) => h('table', {}, h('thead', {}, h('tr', {}, ...rows[0].map((c) => h('th', { scope: 'col', text: c })))), h('tbody', {}, ...rows.slice(1).map((r) => h('tr', {}, ...r.map((c) => h('td', { text: String(c) }))))));
  const pretty = () => C.shotRows(cur(), T).map((r, i) => [r[0], r[1], i ? `${r[2]}\n${r[3]}` : 'Từ, đến', r[5], r[6], r[7], i ? r[4] : 'Giây']);
  const shape = () => +document.querySelector('[name=shape]:checked').value, srt = () => C.toSrt(C.cues(cur(), T, { chars: shape(), lines: 2 }));
  function tab(id) { ['shot', 'srt', 'txt'].forEach((k) => { const on = k === id; $('t-' + k).setAttribute('aria-selected', String(on)); $('t-' + k).tabIndex = on ? 0 : -1; $('p-' + k).hidden = !on; }); $('copyfail').hidden = true; if (id === 'shot') $('shottable').replaceChildren(table(pretty())); if (id === 'srt') $('srtview').textContent = srt().replace(/\r/g, '') || 'Chưa có lời đọc nên chưa có phụ đề.'; if (id === 'txt') $('txtview').textContent = C.toText(cur()); }
  ['shot', 'srt', 'txt'].forEach((k, i, all) => { $('t-' + k).onclick = () => tab(k); $('t-' + k).addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = all[(i + d + 3) % 3]; tab(n); $('t-' + n).focus(); } }); });
  document.querySelectorAll('[name=shape]').forEach((e) => e.addEventListener('change', () => tab('srt'))); act('openout', () => { tab('shot'); open('dout'); });
  const file = (ext) => slug(cur().name) + ext;
  act('dlxlsx', () => download(X.writeXlsx(C.shotRows(cur(), T), 'Bảng cảnh quay'), file('-canh-quay.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')); act('dlcsv', () => download(X.toCsv(C.shotRows(cur(), T)), file('-canh-quay.csv'), 'text/csv;charset=utf-8')); act('dlsrt', () => download(srt(), file('.srt'), 'application/x-subrip')); act('dltxt', () => download(C.toText(cur()), file('.txt'), 'text/plain;charset=utf-8'));
  const sheet = () => { const sc = cur(); $('print').replaceChildren(h('h1', { text: sc.name }), h('p', { text: `Dài ${C.sec1(T.total)} giây, mốc ${C.long(sc.target)}. Tính theo giọng ${voiceOf(sc).name}, ${C.dec(voiceOf(sc).rate, 1)} tiếng mỗi giây.` }), table(pretty())); };
  window.addEventListener('beforeprint', sheet); act('doprint', () => { sheet(); $('dout').close(); setTimeout(() => window.print(), 60); });
  async function copy(t, msg) { try { await navigator.clipboard.writeText(t); toast(msg); $('copyfail').hidden = true; } catch (e) { $('copyfail').hidden = false; $('copybox').value = t; $('copybox').focus(); $('copybox').select(); } } act('copysrt', () => copy(srt().replace(/\r/g, ''), 'Đã chép phụ đề.')); act('copytxt', () => copy(C.toText(cur()), 'Đã chép toàn văn.'));
  act('backup', () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); download(JSON.stringify(S, null, 1), `kich-ban-giay-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`, 'application/json'); }); act('restore', () => $('rfile').click());
  $('rfile').addEventListener('change', async () => { const f = $('rfile').files[0]; if (!f) return; const no = (t) => { $('e-restore').textContent = t; }; if (f.size > 2e7) return no('Tệp này lớn quá 20 MB nên không phải bản sao lưu của công cụ. Bạn chọn tệp kich-ban-giay-….json nhé.'); let o = null; try { o = C.clean(JSON.parse(await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsText(f); }))); } catch (e) { o = null; } try { $('rfile').value = ''; } catch (e) { /* trình duyệt cũ */ } if (!o) return no('Tệp này không phải bản sao lưu của Kịch Bản Giây. Bạn chọn tệp kich-ban-giay-….json đã tải về trước đó nhé.'); $('dscripts').close(); undoable(`Đã khôi phục ${o.scripts.length} kịch bản.`, () => { S = o; full(); save(); }); });

  /* ---------- máy nhắc chữ ---------- */
  Object.assign(R, { on: false, t: 0, raf: 0, last: 0, spans: [], pts: [], k: -2, lock: null, lead: 0,
    build() { const f = document.createDocumentFragment(); R.spans = []; T.scenes.forEach((x, i) => { const text = cur().scenes[i].voice, p = h('p', {}); let at = 0; x.items.forEach((y, k) => { if (y.s > at) p.append(text.slice(at, y.s)); at = y.e; if (y.kind === 'rest' || y.kind === 'note') { if (y.kind === 'rest') { const e = h('span', { text: '· · ·' }); R.spans.push(e); p.append(e); } return; } const e = h('span', { text: text.slice(y.s, y.e) }); p.append(e); if (y.n) R.spans.push(e); }); if (at < text.length) p.append(text.slice(at)); if (x.items.length) f.append(p); }); $('flow').replaceChildren(f); },
    measure() { const fl = $('flow'), top = fl.getBoundingClientRect().top, pts = []; let line = null; flat.forEach((x, i) => { const r = R.spans[i].getClientRects()[0]; if (!r) return; const y = r.top + r.height / 2 - top; if (line == null || y - line > r.height * 0.5) { pts.push([x.t0, y]); line = y; } }); if (pts.length) pts.push([T.total, pts[pts.length - 1][1] + 1]); R.pts = pts; R.place(); },
    place() { const p = R.pts; if (!p.length) return; let i = 0; while (i < p.length - 2 && p[i + 1][0] <= R.t) i++; const [a, ya] = p[i], [b, yb] = p[i + 1] || p[i], f = b > a ? Math.min(1, Math.max(0, (R.t - a) / (b - a))) : 0; $('flow').style.transform = `translateY(${px(innerHeight * 0.34 - (ya + (yb - ya) * f))})`; },
    paint() { const { i: k } = C.at(flat, R.t); if (k !== R.k || !R.t) { const c = R.t > 0 || R.on ? k : -1; R.spans.forEach((e, j) => { const v = j < c ? 'on' : j === c ? 'cur' : ''; if (e.className !== v) e.className = v; }); R.k = k; } R.place(); $('ptime').textContent = C.clock(R.t / S.prompt.trim); $('pall').textContent = 'trên ' + C.clock(T.total / S.prompt.trim); },
    look() { const p = S.prompt; $('prompter').classList.toggle('light', p.light); $('light').setAttribute('aria-pressed', String(p.light)); $('stage').classList.toggle('flip', p.mirror); $('mirror').setAttribute('aria-pressed', String(p.mirror)); $('trim').textContent = Math.round(p.trim * 100) + '%'; $('prompter').style.setProperty('--pf', Math.round(Math.min(92, Math.max(34, innerWidth * 0.062)) * p.size) + 'px'); R.measure(); R.paint(); save(); },
    ui() { $('prompter').classList.toggle('busy', R.on); $('pplay').classList.toggle('run', R.on); $('pplaylabel').textContent = R.on ? 'Dừng' : R.t > 0 && R.t < T.total ? 'Chạy tiếp' : 'Chạy chữ'; },
    play() { if (R.t >= T.total - 0.05) R.t = 0; R.on = true; R.last = 0; R.lead = R.t === 0 ? 3 : 0; R.ui(); wake(true); R.raf = requestAnimationFrame(R.step); }, pause() { R.on = false; R.lead = 0; $('count').hidden = true; cancelAnimationFrame(R.raf); R.ui(); }, flip() { if (R.on) R.pause(); else R.play(); },
    step(now) { if (!R.on) return; let dt = R.last ? Math.min(0.25, Math.max(0, (now - R.last) / 1000)) : 0; R.last = now; if (R.lead > 0) { R.lead -= dt; const n = Math.ceil(R.lead), c = $('count'); if (n > 0) { if (c.textContent !== String(n) || c.hidden) { c.hidden = false; c.textContent = n; M.run(c, [{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220 }); } R.raf = requestAnimationFrame(R.step); return; } c.hidden = true; } R.t = Math.min(T.total, R.t + dt * S.prompt.trim); R.paint(); if (R.t >= T.total) { R.pause(); return; } R.raf = requestAnimationFrame(R.step); },
    jump(d) { let i = T.scenes.findIndex((x) => R.t < x.start + x.dur - 1e-6); if (i < 0) i = T.scenes.length - 1; const x = T.scenes[i]; if (d < 0 && R.t - x.start < 1.2) i--; if (d > 0) i++; R.t = i >= T.scenes.length ? T.total : T.scenes[Math.max(0, i)].start; R.k = -2; R.paint(); R.ui(); } });
  async function wake(on) { const w = navigator.wakeLock; if (!on) { if (R.lock) { const l = R.lock; R.lock = null; try { await l.release(); } catch (e) { /* đã nhả */ } } return; } if (R.lock) return; if (!w || !w.request) { $('wl').textContent = 'Máy này không cho trang giữ sáng màn hình. Bạn tăng giờ tự tắt màn hình trong cài đặt nhé.'; return; } try { R.lock = await w.request('screen'); $('wl').textContent = 'Màn hình sẽ không tự tắt.'; if (R.lock.addEventListener) R.lock.addEventListener('release', () => { R.lock = null; }); if (!R.open) wake(false); } catch (e) { $('wl').textContent = 'Chưa giữ sáng được màn hình. Có thể máy đang tiết kiệm pin.'; } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && R.open && R.on) wake(true); else if (document.visibilityState === 'hidden' && saveT) saveNow(); });
  // Dùng div thay cho <dialog> vì trình duyệt không cho <dialog> bật toàn màn hình.
  function openP() { stop(); closeMenu(); hideToast(); const D = $('prompter'); R.t = 0; R.k = -2; R.on = false; R.open = true; R.full = false; R.build(); D.hidden = false; [...document.body.children].forEach((e) => { if (e !== D) e.inert = true; }); root.classList.add('locked'); if (D.requestFullscreen) { try { const q = D.requestFullscreen({ navigationUI: 'hide' }); if (q && q.catch) q.catch(() => {}); } catch (e) { /* không có toàn màn hình thì thôi */ } } R.look(); R.ui(); M.run(D, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: M.ease.inOut }); $('pplay').focus(); }
  function closeP() { if (!R.open) return; R.open = false; R.pause(); wake(false); $('wl').textContent = ''; if (!$('toast').hidden) hideToast(); $('prompter').hidden = true; [...document.body.children].forEach((e) => { e.inert = false; }); root.classList.remove('locked'); if (document.fullscreenElement && document.exitFullscreen) { const q = document.exitFullscreen(); if (q && q.catch) q.catch(() => {}); } $('openprompt').focus(); }
  act('openprompt', openP); document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) { R.full = true; if (R.open) R.look(); } else if (R.full) { R.full = false; closeP(); } });
  act('pclose', closeP); act('pplay', R.flip); $('stage').onclick = R.flip; const trim = (d) => { S.prompt.trim = Math.round(Math.min(1.6, Math.max(0.5, S.prompt.trim + d)) * 100) / 100; R.look(); }, size = (d) => { S.prompt.size = Math.round(Math.min(2, Math.max(0.6, S.prompt.size + d)) * 100) / 100; R.look(); }, flag = (k) => () => { S.prompt[k] = !S.prompt[k]; R.look(); };
  act('slower', () => trim(-0.05)); act('faster', () => trim(0.05)); act('smaller', () => size(-0.1)); act('bigger', () => size(0.1)); act('mirror', flag('mirror')); act('light', flag('light'));
  $('prompter').addEventListener('keydown', (e) => { const k = e.key; if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { Escape: closeP, ' ': R.flip, Enter: R.flip, ArrowUp: () => trim(0.05), ArrowDown: () => trim(-0.05), ArrowLeft: () => R.jump(-1), ArrowRight: () => R.jump(1), PageDown: () => R.jump(1), PageUp: () => R.jump(-1), '+': () => size(0.1), '-': () => size(-0.1), m: flag('mirror'), M: flag('mirror') }[k]; if (!f) return; if ((k === ' ' || k === 'Enter') && e.target.closest('button')) return; e.preventDefault(); f(); });

  full(true);
})();
