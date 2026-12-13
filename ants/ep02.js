// I wonder why · episode 02 · ants. Plain ES module, no dependencies, nothing leaves the tab.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => mqReduce.matches;
const fmt = (n) => n.toLocaleString('en-US');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const onVisible = (el, cb) => { const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold: 0.15 }); io.observe(el); };

/* chrome: progress fallback, current section, read time */
(function chrome() {
  const bar = $('#progress');
  if (!CSS.supports('animation-timeline: scroll()')) {
    let q = false;
    const upd = () => { q = false; const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); bar.style.setProperty('--p', p.toFixed(4)); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }
  const links = new Map($$('.tb__nav a').map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { links.forEach(a => a.removeAttribute('aria-current')); const a = links.get(e.target.id); if (a) a.setAttribute('aria-current', 'true'); } }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  const words = ($('article').textContent || '').trim().split(/\s+/).length;
  $('#readtime').textContent = Math.max(1, Math.round(words / 230)) + ' min read';
  for (const b of $$('.ruler__bar')) b.style.setProperty('--mm', b.dataset.mm);
})();

/* 1 · stigmergy loop */
(function loop() {
  const nodes = $$('#loop-svg .loop__n'), items = $$('#loop-list li'), read = $('#loop-read');
  let i = -1;
  const show = () => {
    nodes.forEach(n => n.classList.toggle('on', +n.dataset.step === i));
    items.forEach(li => li.classList.toggle('on', +li.dataset.step === i));
    read.textContent = i < 0 ? 'Press Next step to walk the loop.' : 'Step ' + (i + 1) + ' of 5: ' + items[i].textContent;
  };
  $('#loop-next').addEventListener('click', () => { i = (i + 1) % 5; show(); });
  $('#loop-reset').addEventListener('click', () => { i = -1; show(); });
  show();
})();

/* 2 · nest-building simulation (toy model) */
(function sim() {
  const W = 96, H = 64, N = W * H, PILLAR = 10;
  const cv = $('#sim-cv'), ctx = cv.getContext('2d');
  const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'); const img = octx.createImageData(W, H);
  const ui = { n: $('#sim-n'), pick: $('#sim-pick'), bias: $('#sim-bias'), life: $('#sim-life') };
  const PRESETS = { humid: { life: 300, bias: 70 }, dry: { life: 30, bias: 70 }, none: { life: 10, bias: 0 } };
  let h, p, p2, ants, t, R, playing = false, raf = 0, visible = false, lastSay = 0;
  const P = () => ({ n: +ui.n.value, pick: +ui.pick.value / 100, bias: +ui.bias.value / 100, decay: 1 / +ui.life.value });
  function reset() {
    R = rng(20260213); h = new Uint16Array(N).fill(2); p = new Float32Array(N); p2 = new Float32Array(N); t = 0;
    ants = []; setAnts(); draw(); stats(true);
  }
  function setAnts() { const n = +ui.n.value; while (ants.length < n) ants.push({ x: (R() * W) | 0, y: (R() * H) | 0, load: 0 }); ants.length = n; }
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  function tick() {
    const k = P();
    for (const a of ants) {
      const d = (R() * 8) | 0; a.x = (a.x + DX[d] + W) % W; a.y = (a.y + DY[d] + H) % H;
      const i = a.y * W + a.x, s = p[i] / (p[i] + 2);
      if (!a.load) {
        if (h[i] > 0 && h[i] <= 3 && R() < k.pick * (k.bias > 0 ? 1 - s : 1)) { h[i]--; a.load = 1; }
      } else {
        const pr = 0.002 + k.bias * s;
        if (R() < pr) { h[i]++; a.load = 0; if (k.bias > 0) p[i] += 1; }
      }
    }
    // pheromone: decay + light diffusion (4-neighbour)
    const keep = 1 - k.decay, D = 0.3;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, l = y * W + (x + W - 1) % W, r = y * W + (x + 1) % W, u = ((y + H - 1) % H) * W + x, dn = ((y + 1) % H) * W + x;
      p2[i] = keep * ((1 - D) * p[i] + D * 0.25 * (p[l] + p[r] + p[u] + p[dn]));
    }
    const tmp = p; p = p2; p2 = tmp; t++;
  }
  function draw() {
    const d = img.data; let mx = 12; for (let i = 0; i < N; i++) if (h[i] > mx) mx = h[i];
    for (let i = 0; i < N; i++) {
      const v = Math.min(1, Math.max(0, h[i] - 4) / (mx - 4)), c = Math.min(1, p[i] / 3), o = i * 4;
      d[o] = Math.round(232 * Math.sqrt(v) + 8 * (1 - v)); d[o + 1] = Math.round(224 * Math.sqrt(v) + 8 + 50 * c * (1 - v)); d[o + 2] = Math.round(60 * c); d[o + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    const w = cv.width, hh = cv.height; ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, w, hh);
    const sx = w / W, sy = hh / H; ctx.fillStyle = '#ff6600';
    for (const a of ants) ctx.fillRect(a.x * sx + sx * 0.2, a.y * sy + sy * 0.2, Math.max(2, sx * 0.6), Math.max(2, sy * 0.6));
  }
  function pillars() {
    const seen = new Uint8Array(N), cents = []; let tall = 0;
    for (let i = 0; i < N; i++) { if (h[i] > tall) tall = h[i]; if (seen[i] || h[i] < PILLAR) continue;
      let sx = 0, sy = 0, n = 0; const st = [i]; seen[i] = 1; const x0 = i % W, y0 = (i / W) | 0;
      while (st.length) { const j = st.pop(); let x = j % W, y = (j / W) | 0; let ddx = x - x0, ddy = y - y0; if (ddx > W / 2) ddx -= W; if (ddx < -W / 2) ddx += W; if (ddy > H / 2) ddy -= H; if (ddy < -H / 2) ddy += H; sx += ddx; sy += ddy; n++;
        for (let k = 0; k < 4; k++) { const q = ((y + DY[k] + H) % H) * W + (x + DX[k] + W) % W; if (!seen[q] && h[q] >= PILLAR) { seen[q] = 1; st.push(q); } } }
      cents.push([x0 + sx / n, y0 + sy / n]); }
    let gap = null;
    if (cents.length > 1) { let s = 0; for (const a of cents) { let m = 1e9; for (const b of cents) if (a !== b) { let dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); dx = Math.min(dx, W - dx); dy = Math.min(dy, H - dy); m = Math.min(m, Math.hypot(dx, dy)); } s += m; } gap = s / cents.length; }
    return { n: cents.length, gap, tall };
  }
  function stats(say) {
    const s = pillars();
    $('#sim-t').textContent = fmt(t); $('#sim-p').textContent = String(s.n); $('#sim-g').textContent = s.gap == null ? '\u2013' : s.gap.toFixed(1) + ' cells';
    if (!say) return;
    let msg;
    if (t === 0) msg = 'Flat floor: every cell holds 2 pellets and there is no scent yet. Press Play or Skip ahead.';
    else if (s.n === 0) msg = 'After ' + fmt(t) + ' ticks no pillars yet. Tallest stack: ' + s.tall + ' pellets. ' + (P().bias === 0 ? 'With no scent to follow, drops land anywhere, so nothing gets amplified.' : 'Seeds are forming; give it time, or lengthen the scent lifetime.');
    else msg = 'After ' + fmt(t) + ' ticks: ' + s.n + ' pillar' + (s.n === 1 ? '' : 's') + ' at least ' + PILLAR + ' pellets tall, tallest ' + s.tall + (s.gap ? ', about ' + s.gap.toFixed(1) + ' cells apart on average' : '') + '. ' + (s.n >= 8 ? 'A spaced field of pillars, and no ant planned the spacing.' : 'A few strong piles won the competition for material.');
    $('#sim-read').textContent = msg;
  }
  function frame(now) {
    if (!playing) return;
    for (let i = 0; i < 6; i++) tick(); draw(); stats(false);
    if (now - lastSay > 4000) { lastSay = now; stats(true); }
    raf = requestAnimationFrame(frame);
  }
  function setPlay(on) { playing = on; const b = $('#sim-play'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Pause' : 'Play'; cancelAnimationFrame(raf); if (on) { lastSay = performance.now(); raf = requestAnimationFrame(frame); } else stats(true); }
  $('#sim-play').addEventListener('click', () => setPlay(!playing));
  $('#sim-step').addEventListener('click', () => { setPlay(false); for (let i = 0; i < 20; i++) tick(); draw(); stats(true); });
  $('#sim-ff').addEventListener('click', () => { setPlay(false); for (let i = 0; i < 2500; i++) tick(); draw(); stats(true); });
  $('#sim-reset').addEventListener('click', () => { setPlay(false); reset(); });
  const outs = () => { $('#sim-n-v').textContent = ui.n.value; $('#sim-pick-v').textContent = ui.pick.value + '%'; $('#sim-bias-v').textContent = ui.bias.value; $('#sim-life-v').textContent = ui.life.value; };
  for (const k in ui) ui[k].addEventListener('input', () => { outs(); if (k === 'n') setAnts(); if (!playing) draw(); });
  $$('#sim-preset input').forEach(r => r.addEventListener('change', () => { const pr = PRESETS[r.value]; ui.life.value = pr.life; ui.bias.value = pr.bias; outs(); setPlay(false); reset(); }));
  outs(); reset();
  onVisible(cv, (v) => { visible = v; if (!v && playing) setPlay(false); });
  // autoplay once, only if motion is welcome
  let auto = false; onVisible(cv, (v) => { if (v && !auto && !reduced()) { auto = true; setPlay(true); } });
})();

/* 4 · tug-of-war (cartoon) */
(function tug() {
  const cv = $('#tug-cv'), ctx = cv.getContext('2d'); const T = 240;
  let seed = 7;
  function gauss(R) { let u = 0, v = 0; while (!u) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function series() {
    const n = +$('#tug-n').value, mode = $('#tug-mode input:checked').value, R = rng(seed), out = [];
    for (let t = 0; t < T; t++) {
      if (mode === 'pool') { let sx = 0, sy = 0; for (let i = 0; i < n; i++) { const a = gauss(R) * 40 * Math.PI / 180; sx += Math.cos(a); sy += Math.sin(a); } out.push(Math.atan2(sy, sx) * 180 / Math.PI); }
      else { const amp = 8 + 1.5 * n, per = 30 + 2 * n; out.push(amp * Math.sin(2 * Math.PI * t / per) + gauss(R) * 3); }
    }
    return out;
  }
  function draw() {
    const s = series(), w = cv.clientWidth || 900, h = Math.round(w * 26 / 90), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const y = (d) => h / 2 - d / 90 * (h / 2 - 12);
    ctx.strokeStyle = '#3a3a14'; ctx.lineWidth = 1; for (const d of [-60, -30, 30, 60]) { ctx.beginPath(); ctx.moveTo(0, y(d)); ctx.lineTo(w, y(d)); ctx.stroke(); }
    ctx.strokeStyle = '#00ff88'; ctx.beginPath(); ctx.moveTo(0, y(0)); ctx.lineTo(w, y(0)); ctx.stroke();
    ctx.fillStyle = '#8f9c88'; ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.fillText('home', 6, y(0) - 4); ctx.fillText('+60\u00b0', 6, y(60) - 4); ctx.fillText('\u221260\u00b0', 6, y(-60) - 4);
    ctx.strokeStyle = '#e8e000'; ctx.lineWidth = 2; ctx.beginPath(); s.forEach((d, i) => { const x = i / (T - 1) * w; i ? ctx.lineTo(x, y(d)) : ctx.moveTo(x, y(d)); }); ctx.stroke();
    const m = s.reduce((a, b) => a + b, 0) / T, sd = Math.sqrt(s.reduce((a, b) => a + (b - m) * (b - m), 0) / T);
    const n = +$('#tug-n').value, mode = $('#tug-mode input:checked').value;
    $('#tug-read').textContent = (mode === 'pool' ? 'Everyone\u2019s pull counts, ' : 'Follow one leader, ') + n + ' ant' + (n === 1 ? '' : 's') + ': the heading wobbles by about ' + sd.toFixed(1) + '\u00b0 (standard deviation). ' + (mode === 'pool' ? 'Add ants and the wobble shrinks, with no regular rhythm.' : 'A regular swing that gets bigger as the team grows.');
  }
  $('#tug-n').addEventListener('input', () => { $('#tug-n-v').textContent = $('#tug-n').value; draw(); });
  $$('#tug-mode input').forEach(r => r.addEventListener('change', draw));
  $('#tug-again').addEventListener('click', () => { seed++; draw(); });
  let rw = 0; addEventListener('resize', () => { cancelAnimationFrame(rw); rw = requestAnimationFrame(draw); });
  draw();
})();

/* 5 · mound */
(function mound() {
  const svg = $('#mound-svg'), read = $('#mound-read');
  const TXT = { day: 'Day: the thin outer flutes warm faster than the thick central chimney, so air rises up the flutes and sinks down the chimney. Carbon dioxide builds up in the nest.', night: 'Night: the flutes cool faster, so the loop reverses. Air rises up the chimney, carrying the nest\u2019s carbon dioxide out, and sinks through the flutes.' };
  const set = (v) => { svg.dataset.time = v; read.textContent = TXT[v]; };
  $$('#mound-time input').forEach(r => r.addEventListener('change', () => set(r.value)));
  set('day');
})();
