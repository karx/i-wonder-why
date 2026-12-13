// I wonder why · episode 01 · ports. Plain ES module, no dependencies, nothing leaves the tab.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => mqReduce.matches;
const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const tween = (from, to, ms, step) => {
  if (reduced() || ms <= 0) { step(to); return; }
  const t0 = performance.now();
  const f = (t) => { const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3); step(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};

/* ── chrome: progress fallback, current section, read time ───────── */
(function chrome() {
  const bar = $('#progress');
  if (!CSS.supports('animation-timeline: scroll()')) {
    let q = false;
    const upd = () => { q = false; const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); bar.style.setProperty('--p', p.toFixed(4)); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }
  const links = new Map($$('.tb__nav a').map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { links.forEach(a => a.removeAttribute('aria-current')); const a = links.get(e.target.id); if (a) { a.setAttribute('aria-current', 'true'); } }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  const words = ($('article').textContent || '').trim().split(/\s+/).length;
  $('#readtime').textContent = Math.max(1, Math.round(words / 230)) + ' min read';
})();

/* ── 1 · how many ports ──────────────────────────────────────────── */
(function count() {
  const DEF = {
    417: 'ports classed physically large or medium in the NGA World Port Index, in one widely used list. Another count of large and medium ports in the same index gives 550; see the note above.',
    2065: 'ports in 180 countries tracked by the IMF\u2019s PortWatch, which together carry 99% of seaborne trade, about $14 trillion a year.',
    3805: 'ports, shipping facilities and oil terminals in the full NGA World Port Index, across 195 countries and territories (3,807 in another edition).',
    17305: 'seaports in commercial freight directories that merge UN/LOCODE with local harbour lists. Shiportrade alone credits the U.S. with 1,762.',
  };
  const MAX = 17305, UNIT = 10;
  const big = $('#count-big'), what = $('#count-what'), cv = $('#count-dots'), ctx = cv.getContext('2d');
  let shown = 417, filled = Math.ceil(417 / UNIT), raf = 0;
  function layout() {
    const dpr = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth || 960; const h = Math.round(w * 5 / 16);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const N = Math.ceil(MAX / UNIT); let s = Math.floor(Math.sqrt((w * h) / N)); let cols, rows;
    for (;;) { cols = Math.floor((w - 8) / s); rows = Math.ceil(N / cols); if (rows * s <= h - 8 || s <= 2) break; s--; }
    const hh = rows * s + 8; cv.height = Math.round(hh * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); cv.style.height = hh + 'px';
    return { w, h: hh, s, cols, N };
  }
  let L = layout();
  function draw(n) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, L.w, L.h);
    const g = Math.max(1, Math.round(L.s * 0.18));
    for (let i = 0; i < L.N; i++) {
      const x = 4 + (i % L.cols) * L.s, y = 4 + Math.floor(i / L.cols) * L.s;
      ctx.fillStyle = i < n ? '#e8e000' : '#1e1e00';
      ctx.fillRect(x, y, L.s - g, L.s - g);
    }
  }
  function set(v, animate = true) {
    v = +v; const from = shown; shown = v;
    what.textContent = fmt(v) + ' ' + DEF[v] + (v > 417 ? ' That\u2019s ' + fmt(v / 417, 1) + '\u00d7 the smallest count.' : ' The strictest count on the board.');
    tween(from, v, animate ? 700 : 0, x => { big.textContent = fmt(Math.round(x)); });
    const target = Math.ceil(v / UNIT), start = filled; cancelAnimationFrame(raf);
    if (reduced() || !animate) { filled = target; draw(filled); return; }
    const t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 700); filled = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3))); draw(filled); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  }
  $('#count-defs').addEventListener('change', e => set(e.target.value));
  let lastCW = 0; new ResizeObserver(() => { const w = cv.clientWidth; if (Math.abs(w - lastCW) > 4) { lastCW = w; L = layout(); draw(filled); } }).observe(cv);
  set(417, false);
})();

/* ── 2 · count vs muscle ─────────────────────────────────────────── */
(function muscle() {
  const M = {
    harbours: { us: 662, cn: 68, f: v => fmt(v), say: 'The U.S. has nearly ten times as many indexed harbours as China (662 to 68).' },
    share: { us: 9.2, cn: 23.5, f: v => fmt(v, 1) + '%', say: 'Only 9.2% of U.S. harbours are medium or large, against 23.5% of China\u2019s.' },
    teu: { us: 59.71, cn: 299.7, f: v => fmt(v, v < 100 ? 2 : 1) + 'M TEU', say: 'In 2024 China moved 299.7 million TEU, about five times the U.S. total of 59.71 million.' },
    top8: { us: 0, cn: 6, f: v => v + ' of 8', say: 'Six of the eight busiest container ports in 2025 were Chinese. The other two were Singapore and Busan.' },
  };
  const fills = { us: $('.bar__fill[data-c="us"]'), cn: $('.bar__fill[data-c="cn"]') };
  const vals = { us: $('.bar__val[data-c="us"]'), cn: $('.bar__val[data-c="cn"]') };
  const say = $('#muscle-verdict');
  function set(k) {
    const m = M[k], max = Math.max(m.us, m.cn) || 1;
    for (const c of ['us', 'cn']) { fills[c].style.width = (m[c] / max * 100).toFixed(1) + '%'; vals[c].textContent = m.f(m[c]); }
    say.textContent = m.say;
  }
  $('#muscle-metric').addEventListener('change', e => set(e.target.value));
  set('harbours');
})();

/* ── 3 · who owns which layer ────────────────────────────────────── */
(function owners() {
  const P = 'public', V = 'private';
  const MODELS = {
    public: { land: P, quay: P, cranes: P, handling: P, note: 'Public service port: the authority owns all the infrastructure and runs the services itself; most staff are civil servants. This model is in decline.' },
    tool: { land: P, quay: P, cranes: P, handling: V, note: 'Tool port: the authority still owns the land, the quays and even the cranes, but private companies handle the cargo. Often a halfway house to landlord.' },
    landlord: { land: P, quay: P, cranes: V, handling: V, note: 'Landlord port, the most common model: the authority keeps the land and leases terminals on long concessions. The tenant brings the cranes and the crews.' },
    corp: { land: P, quay: P, cranes: P, handling: P, tag: 'Public, run like a company', note: 'Corporatized port: ownership stays public, often as majority shareholder, but the authority behaves like a private company. The only model where ownership and control are separated.' },
    private: { land: V, quay: V, cranes: V, handling: V, tag: 'Private, state regulates', note: 'Private service port: almost every function is under private control; the public sector keeps regulatory oversight.' },
  };
  const svg = $('#port-svg');
  const defs = el('defs', {}, svg); svg.insertBefore(defs, svg.firstChild);
  const pat = el('pattern', { id: 'stripes', width: '8', height: '8', patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: '8', height: '8', fill: '#2a1c00' }, pat); el('rect', { width: '4', height: '8', fill: '#ffaa00' }, pat);
  const note = $('#owner-note');
  function set(k) {
    const m = MODELS[k];
    $$('g[data-layer]', svg).forEach(g => g.setAttribute('data-own', m[g.dataset.layer]));
    $$('#owner-rows tr').forEach(tr => {
      const own = m[tr.dataset.layer], td = tr.querySelector('td');
      td.className = own === P ? 'is-public' : 'is-private';
      td.textContent = m.tag || (own === P ? 'Public authority' : 'Private operator');
    });
    note.textContent = m.note;
  }
  $('#owner-model').addEventListener('change', e => set(e.target.value));
  set('landlord');

  const waffle = $('#waffle');
  for (let i = 0; i < 100; i++) { const c = document.createElement('i'); if (i < 50) { c.className = 'on'; c.style.setProperty('--i', String(i)); } waffle.appendChild(c); }
  const wf = waffle.closest('.waffle');
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { wf.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.4 }).observe(wf);
})();

/* ── 4 · radio horizon ───────────────────────────────────────────── */
(function horizon() {
  const KR = 4 / 3 * 6371000;                // effective Earth radius, m (four-thirds rule)
  const NM = 1852, FT = 0.3048;
  const horizon = h => Math.sqrt(2 * KR * Math.max(0, h)); // m
  const TXMAX = 13716;                       // 45,000 ft
  const DMIN = 0.5, DMAX = 300;              // nm, log slider
  const rx = $('#hz-rx'), tx = $('#hz-tx'), dd = $('#hz-d');
  const txH = () => Math.pow(TXMAX, tx.value / 1000);
  const txV = h => Math.round(1000 * Math.log(Math.max(1, h)) / Math.log(TXMAX));
  const dNm = () => DMIN * Math.pow(DMAX / DMIN, dd.value / 1000);
  const dV = n => Math.round(1000 * Math.log(n / DMIN) / Math.log(DMAX / DMIN));
  const PRE = {
    plane: { rx: 9.1, tx: 35000 * FT, d: 200, kind: 'plane' },
    ship: { rx: 30, tx: 30, d: 40, kind: 'ship' },
    boat: { rx: 4, tx: 4, d: 12, kind: 'ship' },
  };
  let kind = 'plane', txExact = null;
  const txHeight = () => txExact ?? txH();
  const svg = $('#hz'), read = $('#hz-read');
  const hft = h => h >= 1000 ? fmt(Math.round(h / FT / 100) * 100) + ' ft' : fmt(h, h < 10 ? 1 : 0) + ' m (' + fmt(h / FT) + ' ft)';
  function draw() {
    const h1 = +rx.value, h2 = txHeight(), d = dNm() * NM;
    const d1 = horizon(h1), d2 = horizon(h2), R = d1 + d2, seen = d <= R;
    $('#hz-rx-v').textContent = fmt(h1, 1) + ' m';
    $('#hz-tx-v').textContent = hft(h2);
    $('#hz-d-v').textContent = fmt(dNm(), dNm() < 10 ? 1 : 0) + ' nm';
    // view box mapping
    const W = Math.round(Math.min(800, Math.max(340, svg.clientWidth || 800))), H = W < 560 ? 240 : 320, padL = W < 560 ? 24 : 40, padR = W < 560 ? 16 : 30, top = 30, X = Math.max(d, R) * 1.12;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const drop = x => x * x / (2 * KR);
    const yMin = -drop(X), yMax = Math.max(h1, h2) * 1.35;
    const sx = x => padL + x / X * (W - padL - padR);
    const sy = y => top + (yMax - y) / (yMax - yMin) * (H - top - 10);
    svg.textContent = '';
    // sky grid
    for (let i = 1; i < 5; i++) el('line', { x1: padL, x2: W - padR, y1: top + i * (H - top) / 5, y2: top + i * (H - top) / 5, stroke: '#101008' }, svg);
    // earth
    let p = 'M' + sx(0) + ' ' + sy(0);
    for (let i = 1; i <= 60; i++) { const x = X * i / 60; p += ' L' + sx(x).toFixed(1) + ' ' + sy(-drop(x)).toFixed(1); }
    el('path', { d: p + ' L' + (W - padR) + ' ' + H + ' L' + padL + ' ' + H + ' Z', fill: '#0b1a12', stroke: '#00ff88', 'stroke-width': 1.5 }, svg);
    // max-range tangent line through horizon point
    const slope = -d1 / KR; const yAt = x => h1 + slope * x;
    el('line', { x1: sx(0), y1: sy(h1), x2: sx(R), y2: sy(yAt(R)), stroke: '#00cccc', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, svg);
    el('circle', { cx: sx(d1), cy: sy(-drop(d1)), r: 4, fill: '#00cccc' }, svg);
    const tH = el('text', { x: sx(d1), y: sy(-drop(d1)) + 18, fill: '#00cccc', 'text-anchor': 'middle' }, svg); tH.textContent = 'horizon';
    // receiver mast
    el('line', { x1: sx(0), y1: sy(0), x2: sx(0), y2: sy(h1), stroke: '#ffaa00', 'stroke-width': 3 }, svg);
    el('circle', { cx: sx(0), cy: sy(h1), r: 5, fill: '#ffaa00' }, svg);
    const tR = el('text', { x: sx(0) + 8, y: sy(h1) - 8, fill: '#ffaa00' }, svg); tR.textContent = 'receiver';
    // target
    const gx = sx(d), gy = sy(-drop(d)), ty = sy(-drop(d) + h2);
    const col = seen ? '#00ff88' : '#ff5555';
    el('line', { x1: sx(0), y1: sy(h1), x2: gx, y2: ty, stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': seen ? '' : '6 5' }, svg);
    if (kind === 'plane') {
      el('path', { d: 'M' + (gx - 14) + ' ' + ty + ' L' + (gx + 14) + ' ' + ty + ' M' + gx + ' ' + (ty - 3) + ' L' + (gx - 6) + ' ' + (ty + 9) + ' M' + gx + ' ' + (ty - 3) + ' L' + (gx + 6) + ' ' + (ty + 9), stroke: '#e8e000', 'stroke-width': 3, fill: 'none' }, svg);
      el('line', { x1: gx, y1: gy, x2: gx, y2: ty, stroke: '#3a3a14', 'stroke-dasharray': '2 4' }, svg);
    } else {
      el('line', { x1: gx, y1: gy, x2: gx, y2: ty, stroke: '#e8e000', 'stroke-width': 3 }, svg);
      el('path', { d: 'M' + (gx - 16) + ' ' + (gy - 2) + ' L' + (gx + 16) + ' ' + (gy - 2) + ' L' + (gx + 11) + ' ' + (gy + 6) + ' L' + (gx - 11) + ' ' + (gy + 6) + ' Z', fill: '#e8e000' }, svg);
    }
    const tT = el('text', { x: Math.min(gx, W - padR - 4), y: ty - 12, fill: col, 'text-anchor': 'end' }, svg); tT.textContent = seen ? 'in view' : 'below the horizon';
    // scale
    const sc = el('text', { x: W - padR, y: H - 8, fill: '#8f9c88', 'text-anchor': 'end' }, svg); sc.textContent = fmt(X / NM, X / NM < 10 ? 1 : 0) + ' nm';
    const s0 = el('text', { x: padL, y: H - 8, fill: '#8f9c88' }, svg); s0.textContent = '0';
    // readout
    read.textContent = '';
    const b = document.createElement('span'); b.className = seen ? 'ok' : 'bad';
    b.textContent = seen ? 'In view. ' : 'Below the horizon. ';
    read.append(b, 'Line of sight reaches ' + fmt(R / NM) + ' nm (' + fmt(R / 1000) + ' km); the target is ' + fmt(dNm(), dNm() < 10 ? 1 : 0) + ' nm away. ' +
      (seen ? 'A rooftop receiver hears it for free.' : (kind === 'plane' ? 'Only a satellite or another receiver would hear it now.' : 'Hand it to a satellite: satellite AIS sits behind paid tiers.')));
  }
  function preset(k) {
    const p = PRE[k]; kind = p.kind; rx.value = p.rx; tx.value = txV(p.tx); txExact = p.tx; dd.value = dV(p.d);
    $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === k)));
    draw();
  }
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => preset(b.dataset.preset)));
  [rx, dd].forEach(i => i.addEventListener('input', draw));
  tx.addEventListener('input', () => { txExact = null; kind = txH() > 300 ? 'plane' : 'ship'; $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', 'false')); draw(); });
  rx.addEventListener('input', () => $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', 'false')));
  dd.addEventListener('input', () => $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', 'false')));
  preset('plane');
  let lastW = 0; new ResizeObserver(() => { const w = svg.clientWidth; if (Math.abs(w - lastW) > 4) { lastW = w; draw(); } }).observe(svg);
})();

/* ── 5 · one minute of AIS (toy model) ───────────────────────────── */
(function slots() {
  const SLOTS = 2250, COLS = 50, ROWS = 45, PER_MIN = 6;
  const cv = $('#slots'), ctx = cv.getContext('2d'), nI = $('#sl-n'), kI = $('#sl-k'), read = $('#sl-read');
  let seed = 1, shuffle = 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  function run() {
    const n = +nI.value, k = +kI.value; $('#sl-n-v').textContent = n; $('#sl-k-v').textContent = k;
    seed = 7 + n * 131 + k * 7919 + shuffle * 104729;
    const use = new Uint16Array(SLOTS); const per = Math.min(SLOTS, k * PER_MIN);
    const idx = Array.from({ length: SLOTS }, (_, i) => i);
    for (let c = 0; c < n; c++) {
      for (let i = 0; i < per; i++) { const j = i + Math.floor(rnd() * (SLOTS - i)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; use[idx[i]]++; }
    }
    let one = 0, clash = 0, lost = 0;
    for (const u of use) { if (u === 1) one++; else if (u > 1) { clash++; lost += u; } }
    const sent = n * per, overflow = n * k * PER_MIN - sent;
    // draw
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 900, h = w * ROWS / COLS * 0.9;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = w / COLS, ch = h / ROWS; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < SLOTS; i++) {
      const x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch, u = use[i];
      ctx.fillStyle = u === 0 ? '#101008' : u === 1 ? '#00ff88' : '#ff5555';
      ctx.fillRect(x + 0.5, y + 0.5, cw - 1.5, ch - 1.5);
      if (u > 1 && cw > 6) { ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + cw - 3, y + ch - 3); ctx.stroke(); }
    }
    const heard = one, pct = sent ? heard / (sent + overflow) * 100 : 100;
    read.textContent = 'Sent ' + fmt(sent + overflow) + ' reports in one minute. Heard cleanly: ' + fmt(heard) + ' (' + fmt(pct, 0) + '%). Slots with a collision: ' + fmt(clash) + '.' +
      (n === 1 ? ' One cluster coordinates itself, so nothing collides.' : '') + (overflow ? ' Some clusters wanted more slots than a minute has.' : '');
  }
  $('#sl-shuffle').addEventListener('click', () => { shuffle++; run(); });
  [nI, kI].forEach(i => i.addEventListener('input', run));
  let lastSW = 0; new ResizeObserver(() => { const w = cv.clientWidth; if (Math.abs(w - lastSW) > 4) { lastSW = w; run(); } }).observe(cv);
  run();
})();

/* ── AIS type decoder ────────────────────────────────────────────── */
(function types() {
  const inp = $('#ty-in'), out = $('#ty-out');
  const name = (c) => {
    if (!Number.isInteger(c) || c < 0 || c > 99) return 'Enter a whole number from 0 to 99.';
    if (c >= 70 && c <= 79) return c + ': Cargo' + (c >= 71 && c <= 74 ? ', carrying hazardous cargo' : '') + '. Keep it on the map.';
    if (c >= 80 && c <= 89) return c + ': Tanker (crude, chemical, LNG/LPG). Keep it on the map.';
    if (c >= 60 && c <= 69) return c + ': Passenger ship. Filter it out if you only want freight.';
    return ({ 30: '30: Fishing. Filter out.', 35: '35: Military. Filter out.', 36: '36: Sailing. Filter out.', 37: '37: Pleasure craft. Filter out.' })[c] || c + ': not one of the codes this page covers.';
  };
  const upd = () => { out.textContent = name(inp.value === '' ? NaN : Number(inp.value)); };
  inp.addEventListener('input', upd);
  $$('[data-code]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.code; upd(); }));
  upd();
})();

/* ── 6 · container number (ISO 6346 check digit) ─────────────────── */
(function box() {
  const VAL = {}; { let v = 10; for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { if (v % 11 === 0) v++; VAL[ch] = v; v++; } }
  const check = (s10) => { let sum = 0; for (let i = 0; i < 10; i++) { const ch = s10[i]; const n = /[A-Z]/.test(ch) ? VAL[ch] : Number(ch); sum += n * Math.pow(2, i); } return (sum % 11) % 10; };
  const inp = $('#box-in'), read = $('#box-read'), parts = {};
  $$('#box-parts span').forEach(s => { parts[s.dataset.p] = s; });
  parts.owner.dataset.label = 'owner'; parts.cat.dataset.label = 'category'; parts.serial.dataset.label = 'serial'; parts.check.dataset.label = 'check';
  inp.value = 'MAEU123456' + check('MAEU123456');
  function upd() {
    const s = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    parts.owner.textContent = s.slice(0, 3) || '___'; parts.cat.textContent = s.slice(3, 4) || '_'; parts.serial.textContent = s.slice(4, 10) || '______'; parts.check.textContent = s.slice(10, 11) || '?';
    parts.check.classList.remove('bad');
    if (!/^[A-Z]{4}\d{6}\d?$/.test(s)) { read.textContent = 'Needs 4 letters, then 6 digits, then (optionally) the check digit.'; return; }
    const c = check(s.slice(0, 10));
    if (s.length === 10) { parts.check.textContent = String(c); read.textContent = 'The check digit would be ' + c + '. Now you have a valid-looking number, but without the bill of lading or booking it still tells you nothing about the cargo.'; return; }
    if (Number(s[10]) === c) read.textContent = 'Valid: owner ' + s.slice(0, 3) + ', category ' + s[3] + ', serial ' + s.slice(4, 10) + ', check digit ' + c + '. One mistyped digit and the arithmetic catches it.';
    else { parts.check.classList.add('bad'); read.textContent = 'Typo caught: the check digit should be ' + c + ', not ' + s[10] + '.'; }
  }
  inp.addEventListener('input', upd); upd();
})();

/* ── 7 · the stack ───────────────────────────────────────────────── */
(function stack() {
  const ALLOW = 192000, svg = $('#stack-svg'), nI = $('#st-n'), wI = $('#st-w');
  const HUES = ['#ff6600', '#00cccc', '#e8e000', '#ffaa00', '#00ff88', '#cc4422', '#3399aa', '#aaaa33', '#cc8800', '#33aa66'];
  let mode = 'box';
  function draw() {
    const n = +nI.value, w = +wI.value, load = n * w, pct = load / ALLOW * 100, over = load > ALLOW;
    $('#st-n-v').textContent = n; $('#st-w-v').textContent = fmt(w) + ' kg';
    $('#st-load').textContent = fmt(load) + ' kg'; $('#st-post').textContent = fmt(load / 4) + ' kg'; $('#st-pct').textContent = fmt(pct) + '%';
    $$('#st-meter dd').forEach(d => d.classList.toggle('over', over));
    const g = $('#st-gauge'); g.style.width = Math.min(100, pct) + '%'; g.classList.toggle('over', over);
    svg.textContent = '';
    const deck = 490, bh = 42, bw = 180, x0 = 120, tiers = n + 1;
    el('rect', { x: 0, y: deck, width: 360, height: 30, fill: '#1e1e00' }, svg);
    const dt = el('text', { x: 8, y: deck + 20, fill: '#8f9c88' }, svg); dt.textContent = 'deck';
    const postCol = over ? '#ff5555' : (pct > 75 ? '#ffaa00' : '#00ff88');
    for (let i = 0; i < tiers; i++) {
      const y = deck - (i + 1) * bh, hue = HUES[i % HUES.length];
      if (mode === 'box') {
        el('rect', { x: x0, y: y + 1, width: bw, height: bh - 2, fill: '#101008', stroke: hue, 'stroke-opacity': 0.5 }, svg);
        for (let k = 1; k < 12; k++) el('line', { x1: x0 + k * bw / 12, x2: x0 + k * bw / 12, y1: y + 6, y2: y + bh - 6, stroke: hue, 'stroke-opacity': 0.25 }, svg);
        // corner posts carry the load (bottom box gets the strongest colour)
        const pw = i === 0 ? 5 : 3;
        for (const px of [x0 + 3, x0 + bw - 3]) el('line', { x1: px, x2: px, y1: y + 2, y2: y + bh - 2, stroke: postCol, 'stroke-width': pw, class: i < tiers - 1 ? 'post' : '' }, svg);
        for (const px of [x0, x0 + bw - 9]) for (const py of [y + 1, y + bh - 10]) el('rect', { x: px, y: py, width: 9, height: 9, fill: '#ccccaa' }, svg);
      } else {
        el('rect', { x: x0, y: y + 1, width: bw, height: bh - 2, fill: hue, 'fill-opacity': 0.75 }, svg);
        for (let k = 0; k < 6; k++) el('rect', { x: x0 + 8 + k * 29, y: y - 6, width: 18, height: 7, fill: hue }, svg);
      }
    }
    if (mode === 'box' && tiers > 2) {
      // lashing rods from the deck to the bottom of tiers 2 and 3
      for (const t of [1, 2].filter(t => t < tiers)) {
        const ty = deck - t * bh;
        el('line', { x1: x0 - 40 + t * 6, y1: deck, x2: x0 + 2, y2: ty, stroke: '#00cccc', 'stroke-width': 2 }, svg);
        el('line', { x1: x0 + bw + 40 - t * 6, y1: deck, x2: x0 + bw - 2, y2: ty, stroke: '#00cccc', 'stroke-width': 2 }, svg);
      }
      const lt = el('text', { x: 6, y: deck - 8, fill: '#00cccc' }, svg); lt.textContent = 'lashing';
    }
    const arrow = el('text', { x: x0 + bw / 2, y: deck - tiers * bh - 12, fill: mode === 'box' ? postCol : '#ccccaa', 'text-anchor': 'middle' }, svg);
    arrow.textContent = mode === 'box' ? '\u2193 load runs down the corners \u2193' : '\u2193 friction on studs \u2193';
    const r = $('#st-read');
    if (mode === 'lego') r.textContent = 'LEGO mode: studs grip by friction and the whole wall carries the weight. Steel boxes have neither; without twistlocks a container would simply slide off its neighbour.';
    else r.textContent = (over ? 'Over the 192,000 kg rating: lighten the boxes above, or stack fewer. ' : 'Within the 192,000 kg rating. ') +
      (tiers > 2 ? 'At ' + tiers + ' tiers on deck, twistlocks alone aren\u2019t enough, so lashing rods join in.' : 'At ' + tiers + ' tier' + (tiers > 1 ? 's' : '') + ', twistlocks alone can hold it.');
  }
  nI.addEventListener('input', draw); wI.addEventListener('input', draw);
  $('#st-plus').addEventListener('click', () => { nI.value = Math.min(9, +nI.value + 1); draw(); });
  $('#st-minus').addEventListener('click', () => { nI.value = Math.max(0, +nI.value - 1); draw(); });
  $('#st-mode').addEventListener('change', e => { mode = e.target.value; draw(); });
  draw();
})();
