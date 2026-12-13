// I wonder why · episode 04 · crowds. Plain ES module, no dependencies, nothing leaves the tab.
// Both interactives are toy models (see the figure captions); they are seeded so a "new" draw is reproducible.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => mqReduce.matches;
const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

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

/* ── 1 · a line of people (informational cascade, toy) ───────────── */
(function line() {
  const N = 20;
  const p = $('#ln-p'), pv = $('#ln-p-v'), row = $('#ln-row'), read = $('#ln-read');
  let seed = 7;
  function run() {
    const acc = +p.value / 100; pv.textContent = p.value + '%';
    const r = rng(seed * 977 + 13);
    let lead = 0, start = -1, overrode = 0, good = 0; const people = [];
    for (let i = 0; i < N; i++) {
      const hunch = r() < acc ? 'G' : 'B';
      let choice = hunch, casc = false;
      if (lead >= 2) { choice = 'G'; casc = true; } else if (lead <= -2) { choice = 'B'; casc = true; }
      if (casc && start < 0) start = i;
      if (choice !== hunch) overrode++;
      if (choice === 'G') good++;
      lead += choice === 'G' ? 1 : -1;
      people.push({ hunch, choice, casc });
    }
    row.textContent = '';
    people.forEach((q, i) => {
      const li = document.createElement('li'); if (q.casc) li.className = 'casc';
      const sr = document.createElement('span'); sr.className = 'k-sr';
      sr.textContent = 'Person ' + (i + 1) + ': hunch ' + (q.hunch === 'G' ? 'better' : 'worse') + ', chose ' + (q.choice === 'G' ? 'better' : 'worse') + (q.casc ? ', copying the crowd.' : ', following their hunch.');
      const h = document.createElement('span'); h.className = 'h'; h.setAttribute('aria-hidden', 'true'); h.textContent = q.hunch.toLowerCase();
      const c = document.createElement('span'); c.className = 'c'; c.dataset.v = q.choice; c.setAttribute('aria-hidden', 'true'); c.textContent = q.choice;
      li.append(sr, h, c); row.appendChild(li);
    });
    const wrong = start >= 0 && people[start].choice === 'B';
    read.textContent = start < 0
      ? 'No cascade in this line: the lead never reached two, so all ' + N + ' people followed their own hunch. ' + good + ' of ' + N + ' picked the better restaurant.'
      : (wrong ? 'Wrong cascade. ' : 'Cascade. ') + 'From person ' + (start + 1) + ' on, everyone copied the crowd and picked the ' + (wrong ? 'worse' : 'better') + ' restaurant. ' + overrode + ' people ignored a hunch that said otherwise; ' + good + ' of ' + N + ' picked the better one.';
  }
  p.addEventListener('input', run);
  $('#ln-new').addEventListener('click', () => { seed++; run(); });
  run();
})();

/* ── 2 · wire up a crowd (toy network model) ─────────────────────── */
(function net() {
  const N = 40, T = 1000, MAXR = 30;
  const cv = $('#nw-cv'), ctx = cv.getContext('2d'), st = $('#nw-strip'), sx = st.getContext('2d');
  const read = $('#nw-read'), m1 = $('#nw-m1'), m2 = $('#nw-m2'), m3 = $('#nw-m3'), m2l = $('#nw-m2-l'), m3l = $('#nw-m3-l'), key = $('#nw-key');
  const playB = $('#nw-play'), stepB = $('#nw-step'), resetB = $('#nw-reset'), leadB = $('#nw-leader');
  const R = { rewire: $('#nw-rewire'), self: $('#nw-self'), open: $('#nw-open'), th: $('#nw-th'), seed: $('#nw-seed') };
  const C = { geo: css('--k-geo') || '#00ff88', acc: css('--k-accent') || '#ff6600', lab: css('--k-label') || '#ffaa00', data: css('--k-data') || '#e8e000', err: css('--k-err') || '#ff5555', line: '#2a2a10', dim: '#3a3a14', body: '#ccccaa' };
  let seed = 1, S = null, timer = 0, playing = false, announceT = 0;
  const mode = () => $('#nw-mode input:checked').value;
  const struct = () => $('#nw-struct input:checked').value;
  const leaderOn = () => leadB.getAttribute('aria-pressed') === 'true';

  function build() {
    const r = rng(seed * 7919 + 1), p = +R.rewire.value / 100, kind = struct();
    const adj = Array.from({ length: N }, () => new Set());
    const add = (a, b) => { if (a !== b) { adj[a].add(b); adj[b].add(a); } };
    const rewire = (a, b, pp) => { if (r() < pp) { let c = Math.floor(r() * N), g = 0; while ((c === a || adj[a].has(c)) && g++ < 50) c = Math.floor(r() * N); add(a, c); } else add(a, b); };
    const pos = [];
    if (kind === 'clusters') {
      for (let k = 0; k < 4; k++) for (let j = 0; j < 10; j++) { const a = (k / 4) * 2 * Math.PI + Math.PI / 4, b = (j / 10) * 2 * Math.PI; pos.push([0.5 + 0.27 * Math.cos(a) + 0.15 * Math.cos(b), 0.5 + 0.27 * Math.sin(a) + 0.15 * Math.sin(b)]); }
      for (let k = 0; k < 4; k++) for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) if (r() < 0.6) rewire(k * 10 + i, k * 10 + j, p * 0.25);
      for (let k = 0; k < 4; k++) add(k * 10, ((k + 1) % 4) * 10 + 5);
    } else if (kind === 'hub') {
      pos.push([0.5, 0.5]);
      for (let i = 1; i < N; i++) { const a = ((i - 1) / (N - 1)) * 2 * Math.PI - Math.PI / 2; pos.push([0.5 + 0.43 * Math.cos(a), 0.5 + 0.43 * Math.sin(a)]); add(0, i); }
      for (let i = 1; i < N; i++) rewire(i, (i % (N - 1)) + 1, p);
    } else {
      for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI - Math.PI / 2; pos.push([0.5 + 0.43 * Math.cos(a), 0.5 + 0.43 * Math.sin(a)]); }
      for (let i = 0; i < N; i++) { rewire(i, (i + 1) % N, p); rewire(i, (i + 2) % N, p); }
    }
    const nb = adj.map(s => [...s]);
    const leader = kind === 'hub' ? 0 : 0;
    // guess state
    const x = Array.from({ length: N }, () => T * Math.exp(0.08 + 0.5 * gauss(r)));
    const th = Array.from({ length: N }, () => Math.min(0.95, Math.max(0.02, +R.th.value / 100 + 0.08 * gauss(r))));
    const order = Array.from({ length: N }, (_, i) => i).sort(() => r() - 0.5);
    S = { nb, pos, kind, x, x0: x.slice(), th, order, leader, round: 0, done: false, on: new Uint8Array(N), hist: [] };
    applyLeader(); seedAdopters(); S.x0 = S.x.slice(); S.hist = [count()];
  }
  function applyLeader() { if (leaderOn()) S.x[S.leader] = T * 2.5; }
  function seedAdopters() {
    S.on.fill(0); let k = +R.seed.value;
    if (leaderOn()) { S.on[S.leader] = 1; k--; }
    for (const i of S.order) { if (k <= 0) break; if (!S.on[i]) { S.on[i] = 1; k--; } }
  }
  const count = () => S.on.reduce((a, b) => a + b, 0);
  const median = (a) => { const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  const camps = (a) => { const s = a.slice().sort((p, q) => p - q); let c = 1; for (let i = 1; i < s.length; i++) if (s[i] / s[i - 1] > 1.05) c++; return c; };

  function step() {
    if (S.done) return false;
    if (mode() === 'guess') {
      const w = +R.self.value / 100, open = +R.open.value / 100, nx = S.x.slice(); let moved = 0;
      for (let i = 0; i < N; i++) {
        if (leaderOn() && i === S.leader) continue;
        const ls = S.nb[i].filter(j => open >= 1 || Math.abs(S.x[j] - S.x[i]) / S.x[i] <= open);
        if (!ls.length) continue;
        nx[i] = w * S.x[i] + (1 - w) * mean(ls.map(j => S.x[j]));
        moved = Math.max(moved, Math.abs(nx[i] - S.x[i]) / S.x[i]);
      }
      S.x = nx; S.round++;
      if (moved < 0.001 || S.round >= MAXR) S.done = true;
    } else {
      const nOn = S.on.slice(); let ch = 0;
      for (let i = 0; i < N; i++) { if (S.on[i]) continue; const nb = S.nb[i]; if (!nb.length) continue; const f = nb.reduce((a, j) => a + S.on[j], 0) / nb.length; if (f >= S.th[i]) { nOn[i] = 1; ch++; } }
      S.on = nOn; S.round++; S.hist.push(count());
      if (!ch || count() === N || S.round >= MAXR) S.done = true;
    }
    return !S.done;
  }

  function size(c, ratio) { const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth || 300, h = Math.round(w / ratio); if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); return [w, h]; }
  function color(i) {
    if (mode() === 'tip') return S.on[i] ? C.acc : C.dim;
    const e = S.x[i] / T; return e > 1.1 ? C.acc : e < 0.9 ? C.lab : C.geo;
  }
  function draw() {
    const [w, h] = size(cv, 1);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath();
    S.nb.forEach((ns, i) => ns.forEach(j => { if (j > i) { ctx.moveTo(S.pos[i][0] * w, S.pos[i][1] * h); ctx.lineTo(S.pos[j][0] * w, S.pos[j][1] * h); } }));
    ctx.stroke();
    const rad = Math.max(4, w / 60);
    for (let i = 0; i < N; i++) {
      const [px, py] = S.pos[i], big = (S.kind === 'hub' && i === 0) ? 1.6 : 1;
      ctx.fillStyle = color(i); ctx.fillRect(px * w - rad * big, py * h - rad * big, 2 * rad * big, 2 * rad * big);
      if (leaderOn() && i === S.leader) { ctx.strokeStyle = C.err; ctx.lineWidth = 2; ctx.strokeRect(px * w - rad * big - 4, py * h - rad * big - 4, 2 * rad * big + 8, 2 * rad * big + 8); }
    }
    const [sw, sh] = size(st, 5); sx.fillStyle = '#000'; sx.fillRect(0, 0, sw, sh);
    if (mode() === 'guess') {
      const X = (v) => 8 + (Math.log(v / (T / 4)) / Math.log(16)) * (sw - 16);
      sx.strokeStyle = C.dim; sx.beginPath(); sx.moveTo(8, sh * 0.62); sx.lineTo(sw - 8, sh * 0.62); sx.stroke();
      for (let i = 0; i < N; i++) { sx.fillStyle = color(i); sx.fillRect(Math.max(8, Math.min(sw - 10, X(S.x[i]))), sh * 0.42, 2, sh * 0.4); }
      sx.fillStyle = C.geo; sx.fillRect(X(T) - 1, sh * 0.12, 2, sh * 0.8);
      const md = median(S.x); sx.fillStyle = C.data; sx.beginPath(); const mx = Math.max(8, Math.min(sw - 8, X(md))); sx.moveTo(mx - 6, sh * 0.12); sx.lineTo(mx + 6, sh * 0.12); sx.lineTo(mx, sh * 0.32); sx.fill();
      sx.fillStyle = C.body; sx.font = '600 11px ' + (css('--k-font') || 'monospace'); sx.fillText('truth', Math.min(sw - 40, X(T) + 4), sh * 0.95);
    } else {
      const n = Math.max(MAXR / 3, S.hist.length), bw = (sw - 16) / n;
      S.hist.forEach((c, k) => { const bh = (c / N) * (sh - 16); sx.fillStyle = C.acc; sx.fillRect(8 + k * bw, sh - 8 - bh, Math.max(1, bw - 2), bh); });
    }
  }
  function metrics() {
    m1.textContent = S.round + (S.done ? ' (settled)' : '');
    if (mode() === 'guess') {
      m2l.textContent = 'Median off by'; m3l.textContent = 'Opinion camps';
      m2.textContent = fmt(Math.abs(median(S.x) - T) / T * 100, 1) + '%'; m3.textContent = String(camps(S.x));
      key.textContent = 'Squares: green within 10% of the truth, orange too high, amber too low. Strip: each tick is a guess (log scale); green line is the truth, yellow marker the median.' + (leaderOn() ? ' Red box: the loud leader.' : '');
    } else {
      m2l.textContent = 'Joined'; m3l.textContent = 'Still out';
      const c = count(); m2.textContent = c + ' of ' + N; m3.textContent = String(N - c);
      key.textContent = 'Orange: joined. Dark: not yet. Bars: how many have joined, round by round.' + (leaderOn() ? ' Red box: the loud leader, an early adopter.' : '');
    }
  }
  const sName = () => ({ equal: 'everyone-equal', hub: 'one-hub', clusters: 'tight-clusters' })[struct()];
  function summary() {
    if (mode() === 'guess') {
      const e0 = Math.abs(median(S.x0) - T) / T * 100, e1 = Math.abs(median(S.x) - T) / T * 100, k = camps(S.x);
      return 'Round ' + S.round + (S.done ? ', settled' : '') + ' in the ' + sName() + ' network. The median guess started ' + fmt(e0, 1) + '% off the truth and is now ' + fmt(e1, 1) + '% off' + (S.round ? (e1 < e0 - 0.05 ? ', better.' : e1 > e0 + 0.05 ? ', worse.' : ', about the same.') : '.') + (k > 1 ? ' The crowd is split into ' + k + ' camps.' : ' Everyone is in one camp.') + (leaderOn() ? ' A loud leader is guessing far too high and not budging.' : '');
    }
    const c = count();
    return 'Round ' + S.round + (S.done ? ', settled' : '') + ' in the ' + sName() + ' network. ' + c + ' of ' + N + ' people have joined' + (S.done ? (c === N ? ': a full cascade.' : c <= +R.seed.value ? ': it never caught on.' : ': it stalled partway.') : '.') + (leaderOn() ? ' The loud leader started it.' : '');
  }
  function render(announce) { draw(); metrics(); if (announce) { clearTimeout(announceT); announceT = setTimeout(() => { read.textContent = summary(); }, 250); } }
  function setPlaying(on) {
    playing = on; playB.textContent = on ? 'Pause' : 'Play'; playB.setAttribute('aria-pressed', on ? 'true' : 'false'); clearInterval(timer);
    if (on) { if (S.done) { reset(false); } timer = setInterval(() => { const more = step(); render(!more); if (!more) setPlaying(false); }, 650); }
    else render(true);
  }
  function reset(announce = true) { build(); render(announce); }
  function showCtrls() { const m = mode(); $$('#fig-net .ctrl[data-for]').forEach(c => { c.hidden = c.dataset.for !== m; }); }
  const outs = { rewire: v => v + '%', self: v => v + '%', open: v => +v >= 100 ? 'any' : 'within ' + v + '%', th: v => v + '%', seed: v => v };
  for (const k in R) R[k].addEventListener('input', () => { $('#nw-' + k + '-v').textContent = outs[k](R[k].value); if (playing) setPlaying(false); reset(); });
  $$('#nw-mode input, #nw-struct input').forEach(i => i.addEventListener('change', () => { showCtrls(); if (playing) setPlaying(false); reset(); }));
  leadB.addEventListener('click', () => { const on = !leaderOn(); leadB.setAttribute('aria-pressed', String(on)); leadB.textContent = 'Loud leader: ' + (on ? 'on' : 'off'); if (playing) setPlaying(false); reset(); });
  playB.addEventListener('click', () => setPlaying(!playing));
  stepB.addEventListener('click', () => { if (playing) setPlaying(false); if (S.done) { render(true); return; } step(); render(true); });
  resetB.addEventListener('click', () => { if (playing) setPlaying(false); seed++; reset(); });
  let rq = 0; addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => draw()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });
  showCtrls(); reset(true);
  // Motion-OK readers get one automatic run when the figure first scrolls into view; reduced motion stays paused.
  if (!reduced()) {
    const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (!playing && S.round === 0) setPlaying(true); } }, { threshold: 0.5 });
    io.observe(cv);
  }
})();
