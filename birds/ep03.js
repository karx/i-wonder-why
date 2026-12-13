// I wonder why · episode 03 · birds. Plain ES module, no dependencies, nothing leaves the tab.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => mqReduce.matches;
const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const hidpi = (cv, w, h) => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c; };
const C = { bg: '#000', grid: '#1e1e00', line: '#3a3a14', label: '#ffaa00', data: '#e8e000', sel: '#00cccc', geo: '#00ff88', acc: '#ff6600', body: '#ccccaa', dim: '#8f9c88' };

/* ── chrome: progress fallback, current section, read time ── */
(function chrome() {
  const bar = $('#progress');
  if (!CSS.supports('animation-timeline: scroll()')) {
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

/* ── 1 · Perdeck-style displacement (schematic) ── */
(function perdeck() {
  const cv = $('#pd-map'), read = $('#pd-read');
  const LON0 = -12, LON1 = 22, LAT0 = 34, LAT1 = 60;
  const P = { nl: [52.2, 4.6, 'Netherlands (caught)'], ch: [46.9, 7.5, 'Switzerland (released)'], win: [51.0, -2.5, 'usual winter area'], es: [40.5, -3.7, 'Spain'] };
  let W = 900, H = 560, ctx, anim = 0, state = 'idle';
  const xy = (lat, lon) => [(lon - LON0) / (LON1 - LON0) * W, (LAT1 - lat) / (LAT1 - LAT0) * H];
  const who = () => $('#pd-who input:checked').value;
  function size() { W = cv.clientWidth || 900; H = Math.round(W * 560 / 900); ctx = hidpi(cv, W, H); }
  function arrow(a, b, col, t = 1, dash = []) {
    const [x0, y0] = xy(...a), [x1f, y1f] = xy(...b); const x1 = x0 + (x1f - x0) * t, y1 = y0 + (y1f - y0) * t;
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    if (t > 0.05) { const ang = Math.atan2(y1 - y0, x1 - x0); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 12 * Math.cos(ang - 0.4), y1 - 12 * Math.sin(ang - 0.4)); ctx.lineTo(x1 - 12 * Math.cos(ang + 0.4), y1 - 12 * Math.sin(ang + 0.4)); ctx.fill(); }
  }
  function dot(k, col) { const [x, y0] = xy(P[k][0], P[k][1]); const y = k === 'win' || k === 'ch' ? y0 + 30 : y0; ctx.fillStyle = col; ctx.fillRect(x - 5, y0 - 5, 10, 10); ctx.font = '600 ' + (W < 500 ? 11 : 13) + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = C.body; const tw = ctx.measureText(P[k][2]).width; ctx.fillText(P[k][2], Math.max(4, Math.min(W - tw - 4, k === 'win' ? x - tw / 2 : x + 9)), y - 8); }
  function draw(t) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (let lon = -10; lon <= 20; lon += 5) { const [x] = xy(0, lon); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let lat = 35; lat <= 60; lat += 5) { const [, y] = xy(lat, 0); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // the usual route, dashed: Netherlands -> winter area (heading ~SW)
    arrow(P.nl, P.win, C.line, 1, [6, 6]);
    if (state !== 'idle') arrow(P.nl, P.ch, C.dim, 1, [2, 6]);
    if (state === 'flown') {
      if (who() === 'juv') { const v = [P.win[0] - P.nl[0], P.win[1] - P.nl[1]]; arrow(P.ch, [P.ch[0] + v[0] * 2.6, P.ch[1] + v[1] * 2.6], C.data, t); }
      else arrow(P.ch, P.win, C.sel, t);
    }
    dot('nl', C.label); dot('win', C.geo); if (state !== 'idle') dot('ch', C.acc); if (state === 'flown' && who() === 'juv') dot('es', C.dim);
  }
  function text() {
    if (state === 'idle') read.textContent = 'Normal route: from the Netherlands, starlings head south-west to winter in north-west Europe (dashed). Press “Displace and release”.';
    else if (who() === 'juv') read.textContent = 'First-year bird: released in Switzerland, it keeps the same south-west heading and ends up toward Spain, far from where its population winters. It carried a direction, not a destination.';
    else read.textContent = 'Adult: released in Switzerland, it turns north-west, back toward the wintering area it already knows. It corrected for the move, so it has some sense of where it is.';
  }
  function fly() {
    state = 'flown'; text(); cancelAnimationFrame(anim);
    if (reduced()) { draw(1); return; }
    const t0 = performance.now(); const f = (n) => { const t = Math.min(1, (n - t0) / 1200); draw(1 - Math.pow(1 - t, 3)); if (t < 1) anim = requestAnimationFrame(f); }; anim = requestAnimationFrame(f);
  }
  $('#pd-fly').addEventListener('click', fly);
  $('#pd-reset').addEventListener('click', () => { cancelAnimationFrame(anim); state = 'idle'; text(); draw(1); });
  $('#pd-who').addEventListener('change', () => { if (state === 'flown') fly(); else text(); });
  size(); draw(1); text();
  new ResizeObserver(() => { size(); draw(1); }).observe(cv);
})();

/* ── 2 · radical-pair toy ── */
(function rp() {
  const cv = $('#rp-eye'), hS = $('#rp-h'), iS = $('#rp-i'), flip = $('#rp-flip'), noise = $('#rp-noise'), read = $('#rp-read');
  const N = 120; const off = document.createElement('canvas'); off.width = N; off.height = N; const oc = off.getContext('2d'); const img = oc.createImageData(N, N);
  let S = 360, ctx;
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function size() { S = cv.clientWidth || 360; ctx = hidpi(cv, S, S); }
  function draw() {
    const head = +hS.value * D2R, inc = +iS.value * D2R, pol = flip.getAttribute('aria-pressed') === 'true' ? -1 : 1, nz = noise.getAttribute('aria-pressed') === 'true';
    $('#rp-h-v').textContent = hS.value + '°'; $('#rp-i-v').textContent = iS.value + '°';
    // field in world frame (x east, y north, z up), pointing north and down by inclination; polarity flips it
    const f = [0, Math.cos(inc) * pol, -Math.sin(inc) * pol];
    // bird frame: forward = heading, right, up
    const fw = [Math.sin(head), Math.cos(head), 0], rt = [Math.cos(head), -Math.sin(head), 0], up = [0, 0, 1];
    const k = nz ? 0.12 : 0.9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, v = 1 - (j + 0.5) / N * 2, r2 = u * u + v * v, o = (j * N + i) * 4;
      if (r2 > 1) { img.data[o + 3] = 0; continue; }
      // view direction: forward hemisphere, u right, v up (simple azimuthal mapping, 90 deg at the rim)
      const th = Math.sqrt(r2) * Math.PI / 2, ph = Math.atan2(v, u);
      const a = Math.cos(th), b = Math.sin(th) * Math.cos(ph), c = Math.sin(th) * Math.sin(ph);
      const d = [fw[0] * a + rt[0] * b + up[0] * c, fw[1] * a + rt[1] * b + up[1] * c, fw[2] * a + rt[2] * b + up[2] * c];
      const cosA = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      let s = Math.pow(1 - k * cosA * cosA, 1.6);
      if (nz) s -= ((i * 7919 + j * 104729) % 97) / 97 * 0.15;
      const g = Math.max(0, Math.min(1, s));
      img.data[o] = 232 * g; img.data[o + 1] = 224 * g; img.data[o + 2] = 0; img.data[o + 3] = 255;
    }
    oc.putImageData(img, 0, 0);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S, S); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, S, S);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C.body; ctx.font = '600 12px "IBM Plex Mono", monospace'; ctx.fillText('up', S / 2 - 8, 16); ctx.fillText('ahead', S / 2 - 18, S / 2 + 4);
    const fac = dirs[Math.round(+hS.value / 45) % 8];
    let t = 'Facing ' + fac + ', field dipping ' + iS.value + '°. ';
    if (nz) t += 'With radio noise the pattern washes out: no usable compass, which is the kind of disruption Engels and colleagues reported.';
    else if (+iS.value === 0) t += 'Field lines are horizontal: the dark band sits on the horizon line ahead when you face north or south, and to the side when you face east or west.';
    else t += (fac === 'north' ? 'The darkest spot sits low ahead, where the field dips into the ground. ' : fac === 'south' ? 'The darkest spot sits high ahead, along the field axis rising out of the ground. ' : 'The dark band shifts sideways as you turn. ') + 'Turning your head moves the pattern, which is how a compass could work.';
    if (flip.getAttribute('aria-pressed') === 'true') t += ' Polarity flipped: the picture is identical, because the signal depends on the axis, not the arrow. That matches the robins’ inclination compass.';
    read.textContent = t;
  }
  const tog = (b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); draw(); });
  tog(flip); tog(noise); hS.addEventListener('input', draw); iS.addEventListener('input', draw);
  size(); draw(); new ResizeObserver(() => { size(); draw(); }).observe(cv);
})();

/* ── 3 · magnetic field explorer: simplified tilted dipole ── */
const B0 = 31200, PLAT = 80 * D2R, PLON = -72 * D2R;
export function field(latD, lonD) {
  const la = latD * D2R, lo = lonD * D2R, dl = lo - PLON;
  const sm = Math.sin(la) * Math.sin(PLAT) + Math.cos(la) * Math.cos(PLAT) * Math.cos(dl);
  const lm = Math.asin(Math.max(-1, Math.min(1, sm)));
  const F = B0 * Math.sqrt(1 + 3 * sm * sm), I = Math.atan(2 * Math.tan(lm)) * R2D;
  const D = Math.atan2(Math.sin(dl) * Math.cos(PLAT), Math.cos(la) * Math.sin(PLAT) - Math.sin(la) * Math.cos(PLAT) * Math.cos(dl)) * R2D;
  return { F, I, D };
}
(function explorer() {
  const cv = $('#mf-map'), latS = $('#mf-lat'), lonS = $('#mf-lon'), read = $('#mf-read');
  const PLACES = { ry: [55.15, 20.85, 'Rybachy'], zv: [55.73, 36.86, 'Zvenigorod'], sc: [56.5, -4.2, 'Scotland'] };
  const GW = 360, GH = 180; const off = document.createElement('canvas'); off.width = GW; off.height = GH; const oc = off.getContext('2d');
  let W = 960, H = 480, ctx, layer = 'I';
  const layerImg = {};
  const xy = (lat, lon) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  const ramp = (t) => { // black -> amber -> yellow, kaaro data colours
    t = Math.max(0, Math.min(1, t)); return t < 0.5 ? [255 * t * 2 * 0.9, 170 * t * 2 * 0.9, 0] : [255 - (255 - 232) * (t - 0.5) * 2, 170 + (224 - 170) * (t - 0.5) * 2, 0];
  };
  function bake(L) {
    const img = oc.createImageData(GW, GH); const val = new Float32Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const f = field(90 - (j + 0.5), -180 + (i + 0.5)); val[j * GW + i] = f[L]; }
    const rng = { I: [-90, 90, 15], F: [25000, 65000, 5000], D: [-180, 180, 30] }[L];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const v = val[j * GW + i], o = (j * GW + i) * 4, c = ramp(L === 'D' ? Math.abs(v) / 180 : (v - rng[0]) / (rng[1] - rng[0]));
      const band = Math.floor(v / rng[2]);
      const edge = (i + 1 < GW && Math.floor(val[j * GW + i + 1] / rng[2]) !== band && !(L === 'D' && Math.abs(val[j * GW + i + 1] - v) > 90)) || (j + 1 < GH && Math.floor(val[(j + 1) * GW + i] / rng[2]) !== band && !(L === 'D' && Math.abs(val[(j + 1) * GW + i] - v) > 90));
      const k = 0.45;
      img.data[o] = edge ? 0 : c[0] * k; img.data[o + 1] = edge ? 204 : c[1] * k; img.data[o + 2] = edge ? 204 : c[2] * k; img.data[o + 3] = 255;
    }
    return img;
  }
  function size() { W = cv.clientWidth || 960; H = Math.round(W / 2); ctx = hidpi(cv, W, H); }
  function solve(I, D, near) { // where in the toy does this (I, D) pair occur? nearest grid match, ignoring F (same info as I in a dipole)
    let best = null, bd = 1e9;
    for (let la = -80; la <= 80; la += 0.25) for (let lo = -180; lo < 180; lo += 0.25) { const f = field(la, lo); let dd = Math.abs(f.D - D); if (dd > 180) dd = 360 - dd; const e = Math.abs(f.I - I) + dd + 0.01 * Math.hypot(la - near[0], (lo - near[1]) * Math.cos(la * D2R)); if (e < bd) { bd = e; best = [la, lo]; } }
    return best;
  }
  const coil = () => $('#mf-coil input:checked').value;
  const sgn = (v, p, n) => (v >= 0 ? p : n);
  function render() {
    const lat = +latS.value, lon = +lonS.value;
    $('#mf-lat-v').textContent = Math.abs(lat) + '°' + sgn(lat, 'N', 'S'); $('#mf-lon-v').textContent = Math.abs(lon) + '°' + sgn(lon, 'E', 'W');
    const real = field(lat, lon); let felt = real, ghost = null, ref = null;
    const c = coil();
    if (c === 'zv') { felt = field(PLACES.zv[0], PLACES.zv[1]); ghost = solve(felt.I, felt.D, [lat, lon]); ref = PLACES.zv; }
    if (c === 'dec') { felt = { F: real.F, I: real.I, D: real.D + 8.5 }; ghost = solve(felt.I, felt.D, [lat, lon]); ref = PLACES.sc; }
    if (!layerImg[layer]) layerImg[layer] = bake(layer);
    oc.putImageData(layerImg[layer], 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, W, H);
    ctx.strokeStyle = 'rgba(204,204,170,0.12)'; ctx.lineWidth = 1;
    for (let lo = -150; lo <= 150; lo += 30) { const [x] = xy(0, lo); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let la = -60; la <= 60; la += 30) { const [, y] = xy(la, 0); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const fs = W < 500 ? 10 : 12; ctx.font = '600 ' + fs + 'px "IBM Plex Mono", monospace';
    const [px, py] = xy(PLAT * R2D, PLON * R2D); ctx.fillStyle = C.sel; ctx.fillText('model pole', px + 6, py + 14); ctx.fillRect(px - 3, py - 3, 6, 6);
    for (const k of ['ry', 'zv', 'sc']) { const [x, y] = xy(PLACES[k][0], PLACES[k][1]); ctx.strokeStyle = C.body; ctx.strokeRect(x - 3, y - 3, 6, 6); }
    if (ref) { const [x, y] = xy(ref[0], ref[1]); ctx.fillStyle = C.body; ctx.fillText(ref[2] + ' (paper)', x + 6, y - 6); }
    if (ghost) { const [gx, gy] = xy(ghost[0], ghost[1]); ctx.strokeStyle = C.sel; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); const [bx, by] = xy(lat, lon); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(gx, gy); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(gx, gy, 8, 0, Math.PI * 2); ctx.stroke(); }
    const [bx, by] = xy(lat, lon); ctx.fillStyle = C.acc; ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.PI / 4); ctx.fillRect(-7, -7, 14, 14); ctx.restore(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    $('#mf-F').textContent = fmt(Math.round(felt.F / 10) * 10) + ' nT'; $('#mf-I').textContent = fmt(felt.I, 1) + '°'; $('#mf-D').textContent = (felt.D >= 0 ? '+' : '') + fmt(felt.D, 1) + '°';
    const where = (la, lo) => Math.abs(la).toFixed(1) + '°' + sgn(la, 'N', 'S') + ' ' + Math.abs(lo).toFixed(1) + '°' + sgn(lo, 'E', 'W');
    let t = 'Model field at ' + where(lat, lon) + ': intensity ' + fmt(Math.round(felt.F / 10) * 10) + ' nanotesla, inclination ' + fmt(felt.I, 1) + '°, declination ' + fmt(felt.D, 1) + '°.';
    if (c === 'zv') t = 'Coil on, bird still at ' + where(lat, lon) + '. It now reads Zvenigorod’s model field: intensity ' + fmt(Math.round(felt.F / 10) * 10) + ' nT, inclination ' + fmt(felt.I, 1) + '°, declination ' + fmt(felt.D, 1) + '°. In this toy that reading places it near ' + where(ghost[0], ghost[1]) + ' (cyan ring). In the 2015 experiment birds turned as if they had been moved there.';
    if (c === 'dec') t = 'Coil turns declination by 8.5° and nothing else. Reading: inclination ' + fmt(felt.I, 1) + '°, declination ' + fmt(felt.D, 1) + '°. In this toy the nearest match is ' + where(ghost[0], ghost[1]) + ' (cyan ring); the 2017 paper says the real field puts it near Scotland. Adults turned 151°; juveniles lost their bearing.';
    read.textContent = t;
  }
  const setCoil = (v) => { $('#mf-coil input[value="' + v + '"]').checked = true; };
  latS.addEventListener('input', () => { setCoil('off'); render(); }); lonS.addEventListener('input', () => { setCoil('off'); render(); });
  $('#mf-coil').addEventListener('change', () => { if (coil() !== 'off') { latS.value = 55; lonS.value = 21; } render(); });
  $('#mf-layer').addEventListener('change', () => { layer = $('#mf-layer input:checked').value; render(); });
  cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(); const lon = Math.round((e.clientX - r.left) / r.width * 360 - 180); const lat = Math.round(90 - (e.clientY - r.top) / r.height * 180); latS.value = Math.max(-80, Math.min(80, lat)); lonS.value = Math.max(-180, Math.min(180, lon)); setCoil('off'); render(); });
  let drag = false;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') drag = true; });
  addEventListener('pointerup', () => { drag = false; });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; const r = cv.getBoundingClientRect(); lonS.value = Math.round((e.clientX - r.left) / r.width * 360 - 180); latS.value = Math.max(-80, Math.min(80, Math.round(90 - (e.clientY - r.top) / r.height * 180))); setCoil('off'); render(); });
  size(); render(); new ResizeObserver(() => { size(); render(); }).observe(cv);
})();
