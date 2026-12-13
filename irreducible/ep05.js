// I wonder why · episode 05 · irreducible. Plain ES module, no dependencies, nothing leaves the tab.
// All three interactives are exact simulations of the stated rules (see the figure captions).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => mqReduce.matches;
const fmt = (n) => Number(n).toLocaleString('en-US');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const css = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
const C = { data: css('--k-data', '#e8e000'), acc: css('--k-accent', '#ff6600'), sel: css('--k-select', '#00cccc'), geo: css('--k-geo', '#00ff88'), lab: css('--k-label', '#ffaa00'), dim: '#1e1e00' };

/* elementary CA step on a row with a tracked background value */
function caStep(a, b, rule, bg) {
  const n = a.length;
  for (let i = 0; i < n; i++) {
    const l = i > 0 ? a[i - 1] : bg, c = a[i], r = i < n - 1 ? a[i + 1] : bg;
    b[i] = (rule >> ((l << 2) | (c << 1) | r)) & 1;
  }
  return (rule >> (bg * 7)) & 1; // next background
}

/* ── chrome: progress fallback, current section, read time ───────── */
(function chrome() {
  const bar = $('#progress');
  if (bar && !CSS.supports('animation-timeline: scroll()')) {
    let q = false;
    const upd = () => { q = false; const h = document.documentElement; bar.style.setProperty('--p', (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)).toFixed(4)); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }
  const links = new Map($$('.tb__nav a').map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { links.forEach(a => a.removeAttribute('aria-current')); const a = links.get(e.target.id); if (a) a.setAttribute('aria-current', 'true'); } }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  const words = ($('article').textContent || '').trim().split(/\s+/).length;
  $('#readtime').textContent = Math.max(1, Math.round(words / 230)) + ' min read';
})();

/* ── hero: a static rule 30 triangle ─────────────────────────────── */
(function hero() {
  const cv = $('#hero-cv'); if (!cv) return;
  const ctx = cv.getContext('2d'), W = 120, H = 60;
  let a = new Uint8Array(W), b = new Uint8Array(W); a[W >> 1] = 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) if (a[x]) { ctx.fillStyle = (x === W >> 1) ? C.acc : C.data; ctx.fillRect(x * 2, y * 2, 2, 2); }
    caStep(a, b, 30, 0); [a, b] = [b, a];
  }
})();

/* ── 1 · rule explorer + shortcut panel ──────────────────────────── */
(function explorer() {
  const W = 161, ROWS = 80, PX = 4, MAXN = 5000;
  const cv = $('#ca-cv'), ctx = cv.getContext('2d');
  const ruleIn = $('#ca-rule'), startSel = $('#ca-start'), table = $('#ca-table'), read = $('#ca-read');
  const playB = $('#ca-play'), stepB = $('#ca-step'), resetB = $('#ca-reset');
  let rule = 30, rows = [], bg = 0, t = 0, timer = 0, seed = 3;
  function drawTable() {
    table.textContent = '';
    for (let p = 7; p >= 0; p--) {
      const li = document.createElement('li');
      const bits = [(p >> 2) & 1, (p >> 1) & 1, p & 1], out = (rule >> p) & 1;
      const sr = document.createElement('span'); sr.className = 'k-sr';
      sr.textContent = bits.map(v => v ? 'black' : 'white').join(', ') + ' becomes ' + (out ? 'black' : 'white') + '.';
      const tri = document.createElement('span'); tri.className = 'tri'; tri.setAttribute('aria-hidden', 'true');
      bits.forEach(v => { const i = document.createElement('i'); if (v) i.className = 'on'; tri.appendChild(i); });
      const o = document.createElement('span'); o.className = 'out'; o.setAttribute('aria-hidden', 'true');
      const oi = document.createElement('i'); if (out) oi.className = 'on'; o.appendChild(oi);
      li.append(sr, tri, o); table.appendChild(li);
    }
  }
  function first() {
    const a = new Uint8Array(W);
    if (startSel.value === 'one') a[W >> 1] = 1; else { const r = rng(seed * 131 + 7); for (let i = 0; i < W; i++) a[i] = r() < 0.5 ? 1 : 0; }
    return a;
  }
  function draw() {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = C.data;
    rows.forEach((r, y) => { for (let x = 0; x < W; x++) if (r[x]) ctx.fillRect(x * PX, y * PX, PX, PX); });
  }
  function describe(announce) {
    const last = rows[rows.length - 1]; let k = 0; for (let i = 0; i < W; i++) k += last[i];
    const msg = 'Rule ' + rule + ', step ' + fmt(t) + '. ' + fmt(k) + ' of ' + W + ' squares in the newest row are black.';
    if (announce !== false) read.textContent = msg; return msg;
  }
  function reset() { stop(); rows = [first()]; bg = 0; t = 0; while (rows.length < 40) addRow(); draw(); describe(); }
  function addRow() {
    const a = rows[rows.length - 1], b = new Uint8Array(W);
    bg = caStep(a, b, rule, bg); rows.push(b); t++; if (rows.length > ROWS) rows.shift();
  }
  function stop() { if (timer) { clearInterval(timer); timer = 0; } playB.textContent = 'Play'; playB.setAttribute('aria-pressed', 'false'); }
  function play() { if (timer) { stop(); describe(); return; } playB.textContent = 'Pause'; playB.setAttribute('aria-pressed', 'true'); timer = setInterval(() => { addRow(); draw(); if (t % 20 === 0) describe(false); }, 60); }
  function setRule(v, fromPreset) {
    v = Math.max(0, Math.min(255, Math.round(+v || 0))); rule = v; ruleIn.value = String(v);
    if (!fromPreset) $$('#ca-preset input').forEach(i => { i.checked = (+i.value === v); });
    drawTable(); reset(); clearAsk();
  }
  $$('#ca-preset input').forEach(i => i.addEventListener('change', () => setRule(i.value, true)));
  ruleIn.addEventListener('change', () => setRule(ruleIn.value, false));
  startSel.addEventListener('change', () => { seed++; reset(); });
  playB.addEventListener('click', play);
  stepB.addEventListener('click', () => { stop(); addRow(); draw(); describe(); });
  resetB.addEventListener('click', () => { seed++; reset(); });

  /* shortcut panel */
  const nIn = $('#ask-n'), xIn = $('#ask-x'), go = $('#ask-go'), stopB = $('#ask-stop');
  const mOut = $('#ask-m'), sOut = $('#ask-s'), uOut = $('#ask-u'), aRead = $('#ask-read');
  let job = 0;
  function clearAsk() { job++; stopB.disabled = true; go.disabled = false; mOut.textContent = '—'; sOut.textContent = '0'; uOut.textContent = '0'; aRead.textContent = ''; }
  function rule90(n, x) { // Pascal's triangle mod 2 + Lucas's theorem, BigInt so huge n works
    const N = BigInt(n), X = BigInt(x);
    if ((X < 0n ? -X : X) > N || ((N + X) & 1n)) return 0;
    const k = (N + X) / 2n; return (k & N) === k ? 1 : 0;
  }
  function brute(n, x, done) { // run every step from one black square; chunked so the page stays responsive
    const my = ++job, w = 2 * n + 3, c = n + 1;
    let a = new Uint8Array(w), b = new Uint8Array(w), g = 0, s = 0, upd = 0; a[c] = 1;
    const tick = () => {
      if (my !== job) return;
      const t0 = performance.now();
      while (s < n && performance.now() - t0 < 12) { g = caStep(a, b, rule, g); [a, b] = [b, a]; s++; upd += w; }
      sOut.textContent = fmt(s); uOut.textContent = fmt(upd);
      if (s < n) setTimeout(tick, 0); else done(a[c + x], upd);
    };
    tick();
  }
  go.addEventListener('click', () => {
    let n = Math.round(+nIn.value), x = Math.round(+xIn.value);
    if (!(n >= 1)) { aRead.textContent = 'Pick a step number of 1 or more.'; return; }
    if (rule === 90) {
      if (n > 1e12) { n = 1e12; nIn.value = String(n); }
      if (Math.abs(x) > n) { x = 0; xIn.value = '0'; }
      const v = rule90(n, x);
      mOut.textContent = 'shortcut'; sOut.textContent = '0'; uOut.textContent = '0';
      let msg = 'Shortcut: square ' + fmt(x) + ' at step ' + fmt(n) + ' is ' + (v ? 'black' : 'white') + '. One check of binary digits (Lucas’s theorem), no steps computed.';
      aRead.textContent = msg;
      if (n <= MAXN) {
        go.disabled = true; stopB.disabled = false;
        brute(n, x, (sim, upd) => { go.disabled = false; stopB.disabled = true; mOut.textContent = 'shortcut + check'; aRead.textContent = msg + ' Simulation check: ran all ' + fmt(n) + ' steps, ' + fmt(upd) + ' square updates, and got ' + (sim ? 'black' : 'white') + (sim === v ? '. They match.' : '. MISMATCH.'); });
      } else aRead.textContent = msg + ' Too far to check by simulation here; that is the point of a shortcut.';
      return;
    }
    if (n > MAXN) { n = MAXN; nIn.value = String(n); }
    if (Math.abs(x) > n) { x = 0; xIn.value = '0'; }
    mOut.textContent = 'every step'; go.disabled = true; stopB.disabled = false;
    aRead.textContent = 'No shortcut known on this page for rule ' + rule + '. Computing every step up to ' + fmt(n) + '…';
    brute(n, x, (v, upd) => { go.disabled = false; stopB.disabled = true; aRead.textContent = 'Rule ' + rule + ': square ' + fmt(x) + ' at step ' + fmt(n) + ' is ' + (v ? 'black' : 'white') + '. No shortcut, so it took all ' + fmt(n) + ' steps and ' + fmt(upd) + ' square updates.'; });
  });
  stopB.addEventListener('click', () => { job++; go.disabled = false; stopB.disabled = true; aRead.textContent = 'Stopped after ' + sOut.textContent + ' steps. No answer without the rest.'; });
  drawTable(); reset();
})();

/* ── 2 · Langton's ant ───────────────────────────────────────────── */
(function ant() {
  const G = 240, PX = 2, PERIOD = 104, MAXT = 40000;
  const cv = $('#ant-cv'), ctx = cv.getContext('2d'), img = ctx.createImageData(G, G);
  const off = document.createElement('canvas'); off.width = G; off.height = G; const octx = off.getContext('2d');
  const tOut = $('#ant-t'), bOut = $('#ant-b'), pOut = $('#ant-p'), read = $('#ant-read');
  const playB = $('#ant-play'), stepB = $('#ant-step'), jumpB = $('#ant-jump'), resetB = $('#ant-reset'), speed = $('#ant-speed'), speedV = $('#ant-speed-v');
  const g = new Uint8Array(G * G), hx = new Int16Array(MAXT + 1), hy = new Int16Array(MAXT + 1);
  let x, y, d, t, black, hw, edge, raf = 0, lastPhase = '';
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const ON = hex(C.data.length === 7 ? C.data : '#e8e000');
  function reset() { stop(); g.fill(0); x = G >> 1; y = G >> 1; d = 0; t = 0; black = 0; hw = -1; edge = false; hx[0] = x; hy[0] = y; lastPhase = ''; draw(); say(true); }
  function step1() {
    if (edge || t >= MAXT) return false;
    const i = y * G + x;
    if (g[i] === 0) { d = (d + 1) & 3; g[i] = 1; black++; } else { d = (d + 3) & 3; g[i] = 0; black--; }
    x += DX[d]; y += DY[d]; t++;
    if (x < 0 || y < 0 || x >= G || y >= G) { x = Math.max(0, Math.min(G - 1, x)); y = Math.max(0, Math.min(G - 1, y)); edge = true; }
    hx[t] = x; hy[t] = y;
    if (hw < 0 && t >= 3 * PERIOD) {
      let okp = true; const vx = hx[t] - hx[t - PERIOD], vy = hy[t] - hy[t - PERIOD];
      if (Math.abs(vx) !== 2 || Math.abs(vy) !== 2) okp = false;
      for (let s = t - 3 * PERIOD; okp && s <= t - PERIOD; s++) if (hx[s + PERIOD] - hx[s] !== vx || hy[s + PERIOD] - hy[s] !== vy) okp = false;
      if (okp) { let s = t - 3 * PERIOD; while (s > 0 && hx[s - 1 + PERIOD] - hx[s - 1] === vx && hy[s - 1 + PERIOD] - hy[s - 1] === vy) s--; hw = s; }
    }
    return true;
  }
  function phase() { return edge ? 'edge' : hw >= 0 ? 'highway' : t < 500 ? 'symmetric start' : 'chaotic'; }
  function say(force) {
    const p = phase(); tOut.textContent = fmt(t); bOut.textContent = fmt(black); pOut.textContent = p;
    if (!force && p === lastPhase) return; lastPhase = p;
    const msg = p === 'highway' ? 'Highway: from step ' + fmt(hw) + ' the ant repeats a ' + PERIOD + '-step cycle that moves it two squares diagonally. Now at step ' + fmt(t) + '.'
      : p === 'edge' ? 'The highway reached the edge of the grid at step ' + fmt(t) + '. It started at step ' + fmt(hw) + '.'
      : p === 'chaotic' ? 'Step ' + fmt(t) + ': chaotic phase. No road yet, and nothing in the rule says when one will come.'
      : 'Step ' + fmt(t) + ': the early, roughly symmetric phase.';
    read.textContent = msg;
  }
  function draw() {
    const D = img.data;
    for (let i = 0, j = 0; i < g.length; i++, j += 4) { if (g[i]) { D[j] = ON[0]; D[j + 1] = ON[1]; D[j + 2] = ON[2]; } else { D[j] = 0; D[j + 1] = 0; D[j + 2] = 0; } D[j + 3] = 255; }
    const k = (y * G + x) * 4; D[k] = 255; D[k + 1] = 102; D[k + 2] = 0;
    octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, G * PX, G * PX);
  }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } playB.textContent = 'Play'; playB.setAttribute('aria-pressed', 'false'); }
  function frame() { const n = +speed.value; for (let i = 0; i < n; i++) if (!step1()) break; draw(); say(false); if (edge || t >= MAXT) { stop(); say(true); return; } raf = requestAnimationFrame(frame); }
  playB.addEventListener('click', () => { if (raf) { stop(); say(true); return; } playB.textContent = 'Pause'; playB.setAttribute('aria-pressed', 'true'); raf = requestAnimationFrame(frame); });
  stepB.addEventListener('click', () => { stop(); for (let i = 0; i < 100; i++) step1(); draw(); say(true); });
  jumpB.addEventListener('click', () => { stop(); while (t < 12000 && step1()); draw(); say(true); });
  resetB.addEventListener('click', reset);
  speed.addEventListener('input', () => { speedV.textContent = speed.value; });
  mqReduce.addEventListener?.('change', () => { if (reduced()) { stop(); say(true); } });
  reset();
})();

/* ── 3 · coarse-graining rule 146 → rule 128 ─────────────────────── */
(function coarse() {
  const W = 300, FT = 150, CW = W / 3, CT = FT / 3;
  const cv = $('#cg-cv'), ctx = cv.getContext('2d'), read = $('#cg-read');
  let seed = 5, fine = [], pred = [];
  const P = (v) => { const o = new Uint8Array(CW); for (let j = 0; j < CW; j++) o[j] = v[3 * j] & v[3 * j + 1] & v[3 * j + 2]; return o; };
  function ring(a, rule) { const n = a.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (rule >> ((a[(i - 1 + n) % n] << 2) | (a[i] << 1) | a[(i + 1) % n])) & 1; return b; }
  function run() {
    const r = rng(seed * 977 + 1); let a = new Uint8Array(W); for (let i = 0; i < W; i++) a[i] = r() < 0.75 ? 1 : 0;
    fine = [a]; for (let s = 1; s < FT; s++) fine.push(ring(fine[s - 1], 146));
    pred = [P(fine[0])]; for (let s = 1; s < CT; s++) pred.push(ring(pred[s - 1], 128));
    let ok = 0, tot = 0, alive = 0; for (let s = 0; s < CT; s++) { const pf = P(fine[3 * s]); for (let j = 0; j < CW; j++) { tot++; if (pf[j] === pred[s][j]) ok++; } }
    for (let j = 0; j < CW; j++) alive += pred[CT - 1][j];
    draw();
    const coarseView = $('#cg-view input:checked').value === 'coarse';
    read.textContent = (coarseView ? 'Coarse view: blocks of three, one row per three fine steps. ' : 'Fine view: rule 146 looks random. ') + 'Rule 128 predicted ' + fmt(ok) + ' of ' + fmt(tot) + ' coarse cells exactly, without running rule 146. ' + fmt(alive) + ' all-black blocks remain at the end.';
  }
  function draw() {
    const coarseView = $('#cg-view input:checked').value === 'coarse';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!coarseView) { ctx.fillStyle = C.data; fine.forEach((row, yy) => { for (let i = 0; i < W; i++) if (row[i]) ctx.fillRect(i * 2, yy * 2, 2, 2); }); }
    else { ctx.fillStyle = C.sel; pred.forEach((row, yy) => { for (let j = 0; j < CW; j++) if (row[j]) ctx.fillRect(j * 6, yy * 6, 6, 6); }); }
  }
  $$('#cg-view input').forEach(i => i.addEventListener('change', run));
  $('#cg-new').addEventListener('click', () => { seed++; run(); });
  run();
})();
