// BISTRO POS — cinematic motion-design ad renderer (deterministic: render(t) draws frame at time t)
const W = 1080, H = 1920, DUR = 75;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

// ---------- utils ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  expo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  in: t => t * t * t,
};
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function env(t, a, b, fi = .35, fo = .35) { if (t < a || t > b) return 0; return Math.min(clamp((t - a) / fi), clamp((b - t) / fo)); }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function mix(h1, h2, t) { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16); const r = Math.round(lerp(a >> 16 & 255, b >> 16 & 255, t)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function wrap(s, maxW) {
  const out = [];
  for (const para of s.split('\n')) {
    const words = para.split(' '); let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW && cur) { out.push(cur); cur = w; } else cur = test; }
    if (cur) out.push(cur);
  }
  return out;
}
function txt(s, x, y, o = {}) {
  const { size = 60, weight = 700, font = 'Cairo', color = '#fff', alpha = 1, align = 'center', glow = 0, glowColor = color,
    dir = 'rtl', maxW = 960, lh = 1.4, shadow = true, ls = 0, scale = 1, fill = null } = o;
  if (alpha <= 0.001) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.direction = dir;
  if (ls) ctx.letterSpacing = ls + 'px';
  const lines = wrap(s, maxW); const tot = (lines.length - 1) * size * lh;
  lines.forEach((ln, i) => {
    const yy = -tot / 2 + i * size * lh;
    if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 4; }
    if (glow) { ctx.shadowColor = glowColor; ctx.shadowBlur = glow; ctx.shadowOffsetY = 0; }
    ctx.fillStyle = fill || color; ctx.fillText(ln, 0, yy);
  });
  ctx.restore();
}
// animated headline: rises, fades, settles from slight scale
function atext(s, t, t0, t1, x, y, o = {}) {
  const a = env(t, t0, t1, o.fi || .45, o.fo || .3); if (!a) return;
  const p = E.out(prog(t, t0, t0 + .8));
  txt(s, x, y + (1 - p) * 46, { ...o, alpha: a * (o.alpha ?? 1), scale: lerp(1.08, 1, p) * (o.scale || 1) });
}

// ---------- cached layers ----------
const grain = [];
for (let k = 0; k < 4; k++) {
  const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const id = g.createImageData(540, 960); const r = rng(100 + k);
  for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); grain.push(c);
}
const vign = (() => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return c;
})();

// ---------- Annaba skyline ----------
const CITY = (() => {
  const r = rng(7); const b = []; let x = -260;
  while (x < 1340) {
    const w = 34 + r() * 66;
    const center = Math.exp(-Math.pow((x - 720) / 330, 2));
    const h = 50 + r() * 90 + center * (90 + r() * 140) + (r() < .08 ? 120 : 0);
    const wins = []; const cols = Math.max(1, Math.floor((w - 10) / 14)), rows = Math.floor((h - 16) / 20);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (r() < .55) wins.push([8 + i * 14, 12 + j * 20, r()]);
    b.push({ x, w, h, wins, roof: r() < .25 ? 1 : 0, tone: r() });
    x += w + r() * 4;
  }
  const mts = []; for (let i = 0; i <= 40; i++) { const xx = -300 + i * 45; mts.push([xx, 980 - Math.sin(i * .37) * 70 - Math.sin(i * 1.3 + 1) * 25 - Math.exp(-Math.pow((xx - 250) / 420, 2)) * 120 + Math.max(0, xx - 800) * .18]); }
  const trees = []; for (let i = 0; i < 70; i++) trees.push([-120 + r() * 860, r(), 8 + r() * 14]);
  return { b, mts, trees };
})();
const COAST = 1265;
function hillY(x) { return COAST - 330 * Math.exp(-Math.pow((x - 330) / 300, 2)) + 10; }

function drawBasilica(x, y, col, rim, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  // towers
  [-82, 82].forEach(dx => { ctx.fillRect(dx - 13, -120, 26, 120); ctx.beginPath(); ctx.arc(dx, -120, 13, Math.PI, 0); ctx.fill(); ctx.fillRect(dx - 2, -146, 4, 16); });
  ctx.fillRect(-75, -70, 150, 70); // nave
  ctx.fillRect(-40, -100, 80, 32); // drum
  ctx.beginPath(); ctx.ellipse(0, -100, 44, 52, 0, Math.PI, 0); ctx.fill(); // dome
  ctx.fillRect(-7, -168, 14, 20); ctx.beginPath(); ctx.arc(0, -168, 7, Math.PI, 0); ctx.fill(); ctx.fillRect(-1.5, -186, 3, 14);
  // rim light
  ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -100, 44, 52, 0, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  // windows
  ctx.fillStyle = hexA('#ffd9a0', .25); for (let i = -3; i <= 3; i++) { ctx.fillRect(i * 18 - 3, -55, 6, 18); }
  ctx.restore();
}

function drawAnnaba(t, mode, cam) {
  // mode: 0 = dawn, 1 = dusk ; cam = {s, y}
  const dusk = mode === 1;
  const k = dusk ? clamp(t / 6) : clamp(t / 8); // time progression
  // sky
  const top = dusk ? mix('#2a2350', '#0b0f26', k) : mix('#0c1030', '#28406e', k);
  const midc = dusk ? mix('#c45a6a', '#5b2a5e', k) : mix('#4a2c58', '#e0826a', k);
  const hor = dusk ? mix('#ffb36b', '#d66a4a', k) : mix('#a2566a', '#ffd49a', k);
  const g = ctx.createLinearGradient(0, 0, 0, COAST); g.addColorStop(0, top); g.addColorStop(.62, midc); g.addColorStop(1, hor);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // stars (fade out at dawn / in at dusk)
  const starA = dusk ? k * .8 : (1 - k * 1.6);
  if (starA > 0) { const r = rng(3); for (let i = 0; i < 120; i++) { const sx = r() * W, sy = r() * 760; ctx.fillStyle = `rgba(255,255,255,${starA * (.3 + .7 * r()) * (.6 + .4 * Math.sin(t * 3 + i))})`; ctx.fillRect(sx, sy, 2, 2); } }

  ctx.save();
  ctx.translate(W / 2, 1150); ctx.scale(cam.s, cam.s); ctx.translate(-W / 2, -1150 + cam.y);
  // sun
  const sunX = dusk ? 140 : 860, sunY = dusk ? lerp(1000, 1230, k) : lerp(1250, 900, E.out(k));
  const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 620);
  sg.addColorStop(0, 'rgba(255,240,200,.95)'); sg.addColorStop(.06, 'rgba(255,214,150,.75)'); sg.addColorStop(.25, 'rgba(255,150,90,.25)'); sg.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = sg; ctx.fillRect(sunX - 640, sunY - 640, 1280, 1280);
  ctx.fillStyle = '#fff4dc'; ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
  // mountains (Edough)
  ctx.save(); ctx.translate(-cam.y * .3, 0);
  ctx.fillStyle = dusk ? mix('#6a3f6a', '#2a1f40', k) : mix('#3a2a52', '#a7768a', k);
  ctx.beginPath(); ctx.moveTo(-300, COAST); CITY.mts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(1500, COAST); ctx.fill();
  // haze
  const hz = ctx.createLinearGradient(0, 850, 0, COAST); hz.addColorStop(0, 'rgba(255,200,160,0)'); hz.addColorStop(1, dusk ? 'rgba(255,140,110,.35)' : 'rgba(255,210,170,.45)');
  ctx.fillStyle = hz; ctx.fillRect(-300, 850, 1800, COAST - 850);
  ctx.restore();
  // hill + basilica
  const hillCol = dusk ? mix('#3b2446', '#1a1328', k) : mix('#241a38', '#5a3d58', k);
  const rim = dusk ? 'rgba(255,170,110,.7)' : `rgba(255,215,160,${.3 + .6 * k})`;
  ctx.fillStyle = hillCol; ctx.beginPath(); ctx.moveTo(-200, COAST + 5); for (let x = -200; x <= 860; x += 10) ctx.lineTo(x, hillY(x)); ctx.lineTo(860, COAST + 5); ctx.fill();
  ctx.fillStyle = mix(hillCol, '#000000', .25); CITY.trees.forEach(([x, , rad]) => { ctx.beginPath(); ctx.arc(x, hillY(x) + rad * .4, rad, 0, Math.PI * 2); ctx.fill(); });
  drawBasilica(330, hillY(330) + 8, hillCol, rim, 1);
  // city
  const cityCol = dusk ? mix('#26182f', '#0e0a17', k) : mix('#140f22', '#33253f', k);
  const lights = dusk ? clamp((t - 1) / 4) : clamp(1 - t / 5);
  CITY.b.forEach((b, i) => {
    const yb = COAST + 8; ctx.fillStyle = mix(cityCol, '#000000', b.tone * .25); ctx.fillRect(b.x, yb - b.h, b.w, b.h);
    if (b.roof) { ctx.beginPath(); ctx.moveTo(b.x - 2, yb - b.h); ctx.lineTo(b.x + b.w / 2, yb - b.h - 16); ctx.lineTo(b.x + b.w + 2, yb - b.h); ctx.fill(); }
    ctx.fillStyle = `rgba(255,${200 + 30 * b.tone | 0},140,1)`;
    b.wins.forEach(([wx, wy, th]) => { if (th < lights * .95) { ctx.globalAlpha = .55 + .45 * Math.sin(t * 2 + th * 40) * .2 + .2; ctx.fillRect(b.x + wx, yb - b.h + wy, 5, 8); } });
    ctx.globalAlpha = 1;
    // rim on tops facing sun
    ctx.fillStyle = dusk ? 'rgba(255,150,100,.35)' : `rgba(255,210,150,${.15 + .4 * k})`; ctx.fillRect(b.x, yb - b.h, b.w, 2);
  });
  // street lights along corniche
  if (dusk) { for (let i = 0; i < 26; i++) { const x = 20 + i * 42; ctx.fillStyle = hexA('#ffcf7a', clamp(lights * 1.4 - i * .02)); ctx.beginPath(); ctx.arc(x, COAST + 4, 3.5, 0, Math.PI * 2); ctx.fill(); } }
  // sea
  const sea = ctx.createLinearGradient(0, COAST, 0, H + 200);
  sea.addColorStop(0, dusk ? mix('#7a4a6a', '#2a2045', k) : mix('#3a3560', '#d9a283', k)); sea.addColorStop(.25, dusk ? '#1b1838' : mix('#141a3a', '#2d5d7a', k)); sea.addColorStop(1, '#050816');
  ctx.fillStyle = sea; ctx.fillRect(-200, COAST + 8, W + 400, H);
  // reflections
  const r = rng(11);
  for (let i = 0; i < 160; i++) {
    const yy = COAST + 14 + Math.pow(r(), 1.6) * 640; const spread = 30 + (yy - COAST) * .45;
    const xx = sunX + (r() - .5) * spread * 2 + Math.sin(t * 1.5 + i) * 8;
    const w = 10 + r() * 50 * (1 + (yy - COAST) / 300);
    ctx.fillStyle = `rgba(255,${200 + r() * 40 | 0},150,${(.15 + .5 * r()) * (.5 + .5 * Math.sin(t * 3 + i * 1.7)) * (dusk ? .6 : .3 + .7 * k)})`;
    ctx.fillRect(xx - w / 2, yy, w, 2 + (yy - COAST) / 160);
  }
  if (dusk) for (let i = 0; i < 120; i++) { const xx = r() * W, yy = COAST + 16 + r() * 200; ctx.fillStyle = `rgba(255,200,120,${lights * .25 * r() * (.5 + .5 * Math.sin(t * 4 + i))})`; ctx.fillRect(xx, yy, 2 + r() * 14, 2); }
  // boat
  const bx = lerp(-80, 700, (t / 14) % 1), by = COAST + 130;
  ctx.fillStyle = '#0b0a14'; ctx.beginPath(); ctx.moveTo(bx - 40, by); ctx.lineTo(bx + 40, by); ctx.lineTo(bx + 28, by + 12); ctx.lineTo(bx - 28, by + 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(bx, by - 2); ctx.lineTo(bx, by - 80); ctx.lineTo(bx + 34, by - 6); ctx.fill();
  ctx.restore();
  // birds
  ctx.strokeStyle = 'rgba(20,15,30,.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const bx2 = 1150 - ((t * 60 + i * 140) % 1400), by2 = 520 + i * 38 + Math.sin(t + i) * 20, f = Math.sin(t * 9 + i) * 10;
    ctx.beginPath(); ctx.moveTo(bx2 - 16, by2 - f); ctx.quadraticCurveTo(bx2 - 6, by2 - 6, bx2, by2); ctx.quadraticCurveTo(bx2 + 6, by2 - 6, bx2 + 16, by2 - f); ctx.stroke();
  }
}

// ---------- generic atmospherics ----------
function bokeh(t, seed, col, n = 26, a = .18) {
  const r = rng(seed); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = (r() * W + Math.sin(t * .2 + i) * 40), y = ((r() * H - t * (8 + r() * 20)) % H + H) % H, rad = 20 + r() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, hexA(col, a * (.4 + .6 * r()))); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}
function dust(t, seed, col, n = 60, a = .6) {
  const r = rng(seed); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const x = (r() * W + Math.sin(t * .7 + i) * 30), y = ((r() * H - t * (20 + r() * 40)) % H + H) % H; ctx.fillStyle = hexA(col, a * r() * (.5 + .5 * Math.sin(t * 2 + i))); ctx.beginPath(); ctx.arc(x, y, 1 + r() * 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function rays(t, x, y, col, a = .12, n = 7) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y);
  for (let i = 0; i < n; i++) {
    const ang = .5 + i * .16 + Math.sin(t * .3 + i) * .03; ctx.save(); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 2400, 0); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2400, -60 - i * 10); ctx.lineTo(2400, 60 + i * 10); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function burst(t, x, y, col, a = .3, n = 18, rot = 0) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(rot);
  for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i / n * Math.PI * 2); const g = ctx.createLinearGradient(0, 0, 1400, 0); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -40); ctx.lineTo(1400, 40); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function glowBall(x, y, rad, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }

// ---------- logo (placeholder wordmark — will be replaced by the official logo file) ----------
function wordmark(cx, cy, size, t, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `900 ${size}px Montserrat`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; ctx.letterSpacing = (size * .06) + 'px';
  const w = ctx.measureText('BISTRO POS').width; const p = ((t * .45) % 1.6) - .3;
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  const s0 = clamp(p - .12), s1 = clamp(p), s2 = clamp(p + .12);
  g.addColorStop(0, '#f3d79a'); g.addColorStop(s0, '#f3d79a'); g.addColorStop(s1, '#ffffff'); g.addColorStop(s2, '#f3d79a'); g.addColorStop(1, '#d9a85a');
  ctx.shadowColor = 'rgba(255,190,90,.55)'; ctx.shadowBlur = size * .5; ctx.fillStyle = g; ctx.fillText('BISTRO POS', cx, cy);
  ctx.shadowBlur = 0; ctx.restore();
}

// ---------- POS terminal ----------
function terminal(cx, cy, w, t, theme, screenFn, power = 1) {
  const h = w * .64, x = cx - w / 2, y = cy - h / 2;
  ctx.save();
  glowBall(cx, cy, w * 1.0, theme.accent, .28 * power);
  // stand
  const ng = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0); ng.addColorStop(0, '#1a1b20'); ng.addColorStop(.5, '#4a4d57'); ng.addColorStop(1, '#16171b');
  ctx.fillStyle = ng; ctx.beginPath(); ctx.moveTo(cx - w * .07, y + h); ctx.lineTo(cx + w * .07, y + h); ctx.lineTo(cx + w * .1, y + h + w * .2); ctx.lineTo(cx - w * .1, y + h + w * .2); ctx.fill();
  const fg = ctx.createLinearGradient(0, y + h + w * .2, 0, y + h + w * .26); fg.addColorStop(0, '#3a3d46'); fg.addColorStop(1, '#0d0e11');
  ctx.fillStyle = fg; rr(cx - w * .28, y + h + w * .19, w * .56, w * .06, 16); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(cx, y + h + w * .265, w * .34, 14, 0, 0, Math.PI * 2); ctx.fill();
  // body
  const bg = ctx.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, '#34363e'); bg.addColorStop(1, '#0c0d10');
  ctx.fillStyle = bg; rr(x - 16, y - 16, w + 32, h + 32, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
  // screen
  ctx.save(); rr(x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = '#050608'; ctx.fillRect(x, y, w, h);
  if (power > 0) { ctx.globalAlpha = power; screenFn(x, y, w, h, t); ctx.globalAlpha = 1; }
  const gl = ctx.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.45, 'rgba(255,255,255,.02)'); gl.addColorStop(.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.restore();
}
function screenHeader(x, y, w, h, theme) {
  ctx.fillStyle = '#0b0c10'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#15171d'; ctx.fillRect(x, y, w, h * .11);
  txt('BISTRO POS', x + 22, y + h * .055, { font: 'Montserrat', weight: 800, size: h * .05, dir: 'ltr', align: 'left', color: theme.light, shadow: false, ls: 2 });
  [0, 1, 2].forEach(i => { ctx.fillStyle = i ? '#2a2d36' : theme.accent; ctx.beginPath(); ctx.arc(x + w - 30 - i * 26, y + h * .055, 7, 0, Math.PI * 2); ctx.fill(); });
}
const SCREENS = {
  boot(x, y, w, h, t, theme) {
    const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#12131a'); g.addColorStop(1, '#050507'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    glowBall(x + w / 2, y + h / 2, w * .5, '#d9a85a', .25);
    wordmark(x + w / 2, y + h * .44, h * .13, t, 1);
    const p = clamp((t - 20.3) / 1.1);
    ctx.fillStyle = '#22242c'; rr(x + w * .3, y + h * .66, w * .4, 8, 4); ctx.fill();
    ctx.fillStyle = '#f3d79a'; rr(x + w * .3, y + h * .66, w * .4 * p, 8, 4); ctx.fill();
  },
  restaurant(x, y, w, h, t, th) {
    screenHeader(x, y, w, h, th);
    const gx = x + 20, gy = y + h * .16, cw = (w * .62 - 20) / 4, chh = (h * .8) / 3;
    for (let i = 0; i < 12; i++) {
      const c = i % 4, r = i / 4 | 0, on = t > .8 + ((i * 7) % 12) * .35;
      ctx.fillStyle = on ? hexA(th.accent, .85) : '#1c1f27'; rr(gx + c * cw + 6, gy + r * chh + 6, cw - 12, chh - 12, 10); ctx.fill();
      txt(String(i + 1), gx + c * cw + cw / 2, gy + r * chh + chh / 2, { font: 'Montserrat', weight: 800, size: h * .07, dir: 'ltr', color: on ? '#1a0d05' : '#6b7080', shadow: false });
    }
    const px = x + w * .66, pw = w * .32; ctx.fillStyle = '#14161c'; rr(px, gy + 6, pw, h * .8 - 12, 10); ctx.fill();
    for (let i = 0; i < 6; i++) { const a = clamp((t - 1.5 - i * .5) / .3); ctx.globalAlpha = a; ctx.fillStyle = '#2a2e38'; rr(px + 14, gy + 24 + i * h * .085, pw * .55, 12, 6); ctx.fill(); ctx.fillStyle = '#3a3f4c'; rr(px + pw * .72, gy + 24 + i * h * .085, pw * .2, 12, 6); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillStyle = th.accent; rr(px + 14, gy + h * .8 - 70, pw - 28, 44, 10); ctx.fill();
  },
  beauty(x, y, w, h, t, th) {
    screenHeader(x, y, w, h, th);
    for (let i = 0; i < 5; i++) {
      const a = clamp((t - .8 - i * .45) / .35), yy = y + h * .17 + i * h * .15, off = (1 - E.out(a)) * 40;
      ctx.globalAlpha = a; ctx.fillStyle = '#161820'; rr(x + 20 + off, yy, w - 40, h * .12, 12); ctx.fill();
      ctx.fillStyle = hexA(th.accent, .9); ctx.beginPath(); ctx.arc(x + 58 + off, yy + h * .06, h * .035, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a3e4a'; rr(x + 100 + off, yy + h * .03, w * .35, 12, 6); ctx.fill(); ctx.fillStyle = '#272a33'; rr(x + 100 + off, yy + h * .07, w * .22, 10, 5); ctx.fill();
      ctx.fillStyle = hexA(th.accent, .25); rr(x + w - 150 + off, yy + h * .03, 110, h * .06, 10); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  phones(x, y, w, h, t, th) {
    screenHeader(x, y, w, h, th);
    const cw = (w - 40) / 3, chh = h * .4;
    for (let i = 0; i < 6; i++) {
      const c = i % 3, r = i / 3 | 0, a = clamp((t - .6 - i * .25) / .3), cx = x + 20 + c * cw, cy = y + h * .15 + r * (chh + 10);
      ctx.globalAlpha = a; ctx.fillStyle = '#14171f'; rr(cx + 6, cy, cw - 12, chh, 12); ctx.fill();
      ctx.fillStyle = '#2b3242'; rr(cx + cw / 2 - 22, cy + 18, 44, 80, 9); ctx.fill(); ctx.fillStyle = hexA(th.accent, .6); rr(cx + cw / 2 - 17, cy + 24, 34, 66, 6); ctx.fill();
      ctx.fillStyle = '#262b36'; rr(cx + 20, cy + chh - 40, cw - 52, 10, 5); ctx.fill();
      ctx.fillStyle = th.accent; rr(cx + 20, cy + chh - 40, (cw - 52) * clamp((t - 1 - i * .2) / 1) * (.35 + ((i * 37) % 60) / 100), 10, 5); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  clothing(x, y, w, h, t, th) {
    screenHeader(x, y, w, h, th);
    const cw = (w - 40) / 3, chh = h * .4, cols = ['#e8c07a', '#7aa7e8', '#e87a8c', '#8ce8a5', '#f2f2f2', '#2c2c2c'];
    for (let i = 0; i < 6; i++) {
      const c = i % 3, r = i / 3 | 0, a = clamp((t - .6 - i * .25) / .3), cx = x + 20 + c * cw, cy = y + h * .15 + r * (chh + 10);
      ctx.globalAlpha = a; ctx.fillStyle = '#17150f'; rr(cx + 6, cy, cw - 12, chh, 12); ctx.fill();
      shirtPath(cx + cw / 2, cy + 62, .42); ctx.fillStyle = cols[i]; ctx.fill();
      for (let k = 0; k < 3; k++) { ctx.fillStyle = cols[(i + k + 1) % 6]; ctx.beginPath(); ctx.arc(cx + 30 + k * 22, cy + chh - 30, 8, 0, Math.PI * 2); ctx.fill(); }
      txt('S M L', cx + cw - 50, cy + chh - 30, { font: 'Montserrat', weight: 800, size: 15, dir: 'ltr', color: '#a99a80', shadow: false });
      ctx.globalAlpha = 1;
    }
  },
};

// ---------- illustrations ----------
function shirtPath(cx, cy, s) {
  ctx.beginPath(); const p = [[-40, -60], [-15, -66], [0, -56], [15, -66], [40, -60], [78, -28], [58, -2], [42, -14], [42, 70], [-42, 70], [-42, -14], [-58, -2], [-78, -28]];
  p.forEach(([a, b], i) => i ? ctx.lineTo(cx + a * s * 2, cy + b * s * 2) : ctx.moveTo(cx + a * s * 2, cy + b * s * 2)); ctx.closePath();
}
function icoCup(cx, cy, s, t, th) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  glowBall(0, 0, 260, th.accent, .3);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 112, 170, 26, 0, 0, Math.PI * 2); ctx.fill();
  let g = ctx.createLinearGradient(-170, 0, 170, 0); g.addColorStop(0, '#d8d2c8'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#bdb5a8');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 95, 165, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = g; ctx.lineWidth = 22; ctx.beginPath(); ctx.ellipse(112, 10, 40, 44, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-110, -60); ctx.lineTo(110, -60); ctx.bezierCurveTo(105, 40, 80, 90, 0, 90); ctx.bezierCurveTo(-80, 90, -105, 40, -110, -60); ctx.fill();
  ctx.fillStyle = '#4a2512'; ctx.beginPath(); ctx.ellipse(0, -60, 110, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5530'; ctx.beginPath(); ctx.ellipse(0, -60, 70, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = .35 + .25 * Math.sin(t * 2 + i); ctx.beginPath(); const bx = -45 + i * 45;
    for (let k = 0; k <= 20; k++) { const yy = -90 - k * 9, xx = bx + Math.sin(k * .45 - t * 3 + i) * 14; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke();
  }
  ctx.restore();
}
function sparkle(x, y, r, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore(); }
function icoMirror(cx, cy, s, t, th) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  glowBall(0, 0, 260, th.accent, .3);
  const g = ctx.createLinearGradient(-120, -160, 120, 160); g.addColorStop(0, '#ffe7b0'); g.addColorStop(.5, '#c9953f'); g.addColorStop(1, '#ffdf9a');
  ctx.fillStyle = '#c9953f'; ctx.fillRect(-10, 120, 20, 70); ctx.beginPath(); ctx.ellipse(0, 195, 70, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 120, 160, 0, 0, Math.PI * 2); ctx.fill();
  const gg = ctx.createLinearGradient(-100, -140, 100, 140); gg.addColorStop(0, '#ffe6f2'); gg.addColorStop(1, '#d58bb0');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, 100, 140, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 100, 140, 0, 0, Math.PI * 2); ctx.clip();
  const sx = ((t * 120) % 500) - 250; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(sx - 60, -160); ctx.lineTo(sx, -160); ctx.lineTo(sx - 120, 160); ctx.lineTo(sx - 180, 160); ctx.fill(); ctx.restore();
  // lipstick
  ctx.save(); ctx.translate(150, 120); ctx.rotate(.18);
  ctx.fillStyle = '#d4a24a'; rr(-26, -10, 52, 80, 8); ctx.fill(); ctx.fillStyle = '#e8c37a'; rr(-20, -40, 40, 34, 5); ctx.fill();
  ctx.fillStyle = '#c2185b'; ctx.beginPath(); ctx.moveTo(-16, -40); ctx.lineTo(16, -40); ctx.lineTo(16, -80); ctx.lineTo(-16, -62); ctx.fill(); ctx.restore();
  for (let i = 0; i < 5; i++) sparkle(Math.cos(i * 1.3) * 170, Math.sin(i * 2.1) * 190, 14 + 8 * Math.sin(t * 3 + i), .5 + .5 * Math.sin(t * 3 + i));
  ctx.restore();
}
function icoPhone(cx, cy, s, t, th) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  glowBall(0, 0, 280, th.accent, .32);
  ctx.strokeStyle = hexA(th.accent, .35); ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * .2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); ctx.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); ctx.stroke(); ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(Math.cos(a) * 250, Math.sin(a) * 250, 6, 0, Math.PI * 2); ctx.fill(); }
  const sx = .75 + .25 * Math.cos(t * .9); ctx.scale(sx, 1); ctx.rotate(-.08);
  ctx.fillStyle = '#1c1f27'; rr(-95, -190, 190, 380, 34); ctx.fill(); ctx.strokeStyle = '#5a6070'; ctx.lineWidth = 4; ctx.stroke();
  const g = ctx.createLinearGradient(-80, -170, 80, 170); g.addColorStop(0, '#0d4fa8'); g.addColorStop(.6, th.accent); g.addColorStop(1, '#9ad7ff');
  ctx.fillStyle = g; rr(-82, -176, 164, 352, 26); ctx.fill();
  ctx.fillStyle = '#000'; rr(-28, -168, 56, 14, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(-82, -40); ctx.lineTo(82, -120); ctx.lineTo(82, -60); ctx.lineTo(-82, 20); ctx.fill();
  ctx.restore();
}
function icoShirt(cx, cy, s, t, th) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  glowBall(0, 0, 260, th.accent, .3);
  ctx.rotate(Math.sin(t * 1.4) * .05);
  ctx.strokeStyle = '#d8c59a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -205, 22, Math.PI, Math.PI * 2.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -185); ctx.lineTo(-150, -110); ctx.lineTo(150, -110); ctx.closePath(); ctx.stroke();
  const g = ctx.createLinearGradient(-150, -130, 150, 150); g.addColorStop(0, '#f6e3bf'); g.addColorStop(1, '#c9a46a');
  shirtPath(0, 15, 1.6); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -75); ctx.lineTo(0, 120); ctx.stroke();
  // tag
  ctx.fillStyle = '#fff'; rr(70, 30, 70, 90, 8); ctx.fill(); txt('M', 105, 75, { font: 'Montserrat', weight: 900, size: 40, dir: 'ltr', color: '#5a4128', shadow: false });
  const cols = ['#e87a8c', '#7aa7e8', '#8ce8a5', '#2c2c2c'];
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-120 + i * 80, 230, 22, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.stroke(); });
  ctx.restore();
}

function chip(label, x, y, a, th) {
  if (a <= 0) return; const p = E.back(clamp(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 2); ctx.translate(x, y); ctx.scale(p, p);
  ctx.font = '700 40px Cairo'; ctx.direction = 'rtl'; const w = ctx.measureText(label).width + 110;
  ctx.fillStyle = 'rgba(10,10,14,.55)'; rr(-w / 2, -38, w, 76, 38); ctx.fill(); ctx.strokeStyle = hexA(th.accent, .8); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(w / 2 - 38, 0, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w / 2 - 47, 0); ctx.lineTo(w / 2 - 40, 8); ctx.lineTo(w / 2 - 28, -8); ctx.stroke();
  txt(label, -22, 2, { size: 40, weight: 700, shadow: false, color: '#fff' });
  ctx.restore();
}

// ---------- scenes ----------
const THEMES = {
  restaurant: { bg: ['#1a0a05', '#5e2410'], accent: '#ff8a3d', light: '#ffd7a8' },
  beauty: { bg: ['#1c0814', '#6e2550'], accent: '#ff8fc4', light: '#ffe0ef' },
  phones: { bg: ['#040b1e', '#0c3470'], accent: '#3db2ff', light: '#cfeaff' },
  clothing: { bg: ['#140f09', '#4f3922'], accent: '#e8c07a', light: '#fff1d6' },
};
const NICHES = [
  { key: 'restaurant', t0: 25, n: '01', title: 'المطاعم والمقاهي', tag: 'كل طلب... في بلاصتو.', ico: icoCup, chips: ['الطاولات', 'الطلبات', 'الكاشير', 'المطبخ'], ct: [3.6, 4.2, 4.8, 5.4], side: 1 },
  { key: 'beauty', t0: 33, n: '02', title: 'مراكز التجميل', tag: 'خدمة منظمة... ونتائج أوضح.', ico: icoMirror, chips: ['الخدمات', 'المبيعات', 'المدفوعات'], ct: [3.3, 4.0, 4.7], side: -1 },
  { key: 'phones', t0: 41, n: '03', title: 'محلات الهواتف والإلكترونيات', tag: 'كل منتج... وكل عملية بيع.', ico: icoPhone, chips: ['المنتجات', 'المبيعات', 'المخزون'], ct: [3.3, 4.0, 4.7], side: 1 },
  { key: 'clothing', t0: 49, n: '04', title: 'محلات الملابس', tag: 'تسيير ذكي... لتجارة ناجحة.', ico: icoShirt, chips: ['المنتجات', 'المقاسات', 'الألوان', 'المخزون'], ct: [3.3, 3.9, 4.5, 5.1], side: -1 },
];

function sceneIntro(t) {
  const s = lerp(1.0, 1.13, E.inOut(prog(t, 0, 8.2)));
  drawAnnaba(t, 0, { s, y: lerp(0, -40, prog(t, 0, 8)) });
  dust(t, 5, '#ffe2b0', 50, .5);
  const tg = ctx.createLinearGradient(0, 0, 0, 700); tg.addColorStop(0, 'rgba(0,0,0,.55)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 700);
  atext('ANNABA · ALGERIA', t, 1.0, 7.8, W / 2, 250, { font: 'Montserrat', weight: 500, size: 30, dir: 'ltr', ls: 14, color: '#ffe6c4' });
  atext('عنابة...', t, 2.0, 7.8, W / 2, 360, { size: 120, weight: 900, glow: 40, glowColor: 'rgba(255,190,120,.6)' });
  atext('مدينة الطموح والنجاح.', t, 3.0, 7.8, W / 2, 490, { size: 64, weight: 700, color: '#ffe9cc' });
}

const SHEETS = (() => {
  const r = rng(21), arr = [];
  for (let i = 0; i < 16; i++) {
    const c = document.createElement('canvas'); const w = 260 + r() * 120 | 0, h = 340 + r() * 120 | 0; c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = r() < .5 ? '#ece6d6' : '#f4f0e6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,120,200,.25)'; g.lineWidth = 1; for (let y = 40; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,60,60,.35)'; g.beginPath(); g.moveTo(36, 0); g.lineTo(36, h); g.stroke();
    g.strokeStyle = '#1d2a55'; g.lineWidth = 2.2;
    for (let y = 36; y < h - 20; y += 26) { let x = 46; while (x < w - 40) { const len = 20 + r() * 60; g.beginPath(); for (let k = 0; k <= len; k += 3) { const yy = y - 6 + Math.sin(k * .6 + r() * 2) * 4; k ? g.lineTo(x + k, yy) : g.moveTo(x + k, yy); } g.stroke(); x += len + 10; } }
    g.font = '700 26px Cairo'; g.fillStyle = '#1d2a55'; for (let k = 0; k < 3; k++) g.fillText(String(1000 + (r() * 9000 | 0)), w - 110, 70 + k * 90 + r() * 30);
    g.strokeStyle = '#d32f2f'; g.lineWidth = 4; for (let k = 0; k < 2; k++) { const yy = 60 + r() * (h - 120); g.beginPath(); g.moveTo(40, yy); g.lineTo(w - 30, yy - 10); g.stroke(); }
    g.beginPath(); g.ellipse(w - 70, h - 60, 55, 26, -.1, 0, Math.PI * 2); g.stroke();
    arr.push({ c, x: r() * W, y: r() * H, rot: (r() - .5) * 1.2, vr: (r() - .5) * .15, vy: 15 + r() * 30, vx: (r() - .5) * 20, z: .7 + r() * .6 });
  }
  return arr;
})();

function sceneProblem(t) {
  const lt = t - 8;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0f1116'); g.addColorStop(1, '#1d1a18'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const shake = lerp(0, 9, prog(lt, 0, 9.5));
  ctx.save(); ctx.translate(Math.sin(t * 37) * shake, Math.cos(t * 29) * shake);
  const blowout = E.in(prog(lt, 9.2, 10));
  SHEETS.forEach((s, i) => {
    let x = s.x + s.vx * lt, y = s.y + s.vy * lt;
    const dx = x - W / 2, dy = y - H / 2; x += dx * blowout * 2.5; y += dy * blowout * 2.5;
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.rot + s.vr * lt + blowout * (i % 2 ? 1 : -1)); ctx.scale(s.z * (1 + blowout), s.z * (1 + blowout));
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.drawImage(s.c, -s.c.width / 2, -s.c.height / 2); ctx.restore();
  });
  // calculator
  ctx.save(); ctx.translate(W / 2 + 200, 1250); ctx.rotate(-.12); ctx.scale(1 + blowout, 1 + blowout);
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#2a2c31'; rr(-140, -200, 280, 400, 26); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#9fb59a'; rr(-110, -170, 220, 80, 10); ctx.fill();
  const err = lt > 3 && (Math.floor(lt * 6) % 3 === 0);
  txt(err ? 'Error' : String(Math.floor(48000 + Math.sin(lt * 5) * 47000)), 95, -130, { font: 'Montserrat', weight: 800, size: 46, dir: 'ltr', align: 'right', color: '#1a2418', shadow: false });
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 4 === 3 ? '#d9822b' : '#45484f'; rr(-110 + (i % 4) * 57, -70 + (i / 4 | 0) * 62, 48, 50, 10); ctx.fill(); }
  ctx.restore();
  // clock
  const ca = env(lt, 2.8, 6.4, .3, .3);
  if (ca) { ctx.save(); ctx.globalAlpha = ca; ctx.translate(250, 1180); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 95, Math.sin(a) * 95); ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108); ctx.stroke(); }
    ctx.lineCap = 'round'; ctx.rotate(lt * 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -90); ctx.stroke(); ctx.rotate(-lt * 9 + lt * .9); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -55); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  // desaturating cold wash + red pulse
  ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(60,70,90,.55)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const pulse = Math.pow(Math.max(0, Math.sin(lt * Math.PI * 2)), 8) * prog(lt, 0, 6) * .35;
  const rg = ctx.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .7); rg.addColorStop(0, 'rgba(180,0,0,0)'); rg.addColorStop(1, `rgba(180,10,10,${.15 + pulse})`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  const band = ctx.createLinearGradient(0, 380, 0, 900); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 430, W, 330);
  // headlines with RGB split
  const words = [['كثرة الحسابات...', 0.5, 3.4], ['ضياع الوقت...', 3.4, 6.4], ['صعوبة التسيير...', 6.4, 9.4]];
  words.forEach(([w, a, b]) => {
    const al = env(lt, a, b, .15, .2); if (!al) return; const j = (lt - a) < .25 ? 14 : 3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    txt(w, W / 2 - j, 590, { size: 104, weight: 900, color: '#ff2a2a', alpha: al * .7, shadow: false });
    txt(w, W / 2 + j, 590, { size: 104, weight: 900, color: '#00d0ff', alpha: al * .5, shadow: false });
    ctx.restore();
    txt(w, W / 2, 590, { size: 104, weight: 900, color: '#fff', alpha: al });
  });
  atext('مطعم · مركز تجميل · محل هواتف · محل ملابس', t, 8.6, 17.4, W / 2, 790, { size: 34, weight: 700, color: '#c9ccd6' });
}

function sceneReveal(t) {
  const lt = t - 18;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const dim = lt > 3.5 && lt < 4 ? .35 : 1;
  const preDrop = lt < 4;
  if (preDrop) {
    const lightA = E.inOut(prog(lt, .6, 2.4)) * dim;
    const sp = ctx.createRadialGradient(W / 2, 700, 0, W / 2, 900, 900); sp.addColorStop(0, `rgba(255,220,170,${.22 * lightA})`); sp.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = lightA; const s = lerp(.86, 1, E.out(prog(lt, .6, 4)));
    ctx.translate(W / 2, 960); ctx.scale(s, s); ctx.translate(-W / 2, -960);
    // sweeping rim light
    terminal(W / 2, 900, 760, t, { accent: '#d9a85a', light: '#fff' }, (x, y, w, h, tt) => SCREENS.boot(x, y, w, h, tt), clamp((lt - 2.1) / .4) * dim);
    const sx = lerp(-300, 1400, prog(lt, .8, 2.8));
    ctx.globalCompositeOperation = 'lighter'; const sg = ctx.createLinearGradient(sx - 140, 0, sx + 140, 0); sg.addColorStop(0, 'rgba(255,230,190,0)'); sg.addColorStop(.5, 'rgba(255,230,190,.25)'); sg.addColorStop(1, 'rgba(255,230,190,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 500, W, 900);
    ctx.restore();
    dust(t, 9, '#f3d79a', 40, .5 * lightA);
  } else {
    const d = lt - 4;
    burst(t, W / 2, 620, '#f3c983', .18 * (1 - prog(d, 0, 3)) + .06, 22, t * .15);
    glowBall(W / 2, 620, 700, '#d9a85a', .35);
    // particle burst
    const r = rng(77); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, v = 200 + r() * 900, dd = E.out(prog(d, 0, 2.5)) * v; ctx.fillStyle = hexA('#ffd89a', (1 - prog(d, 0, 3)) * r()); ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * dd, 620 + Math.sin(a) * dd, 1.5 + r() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    const ls = lerp(1.25, 1, E.expo(prog(d, 0, .8)));
    ctx.save(); ctx.translate(W / 2, 620); ctx.scale(ls, ls); wordmark(0, 0, 122, t, 1); ctx.restore();
    atext('كل تجارتك... تحت السيطرة.', t, 22.5, 25, W / 2, 790, { size: 60, weight: 700, color: '#fff' });
    const ty = lerp(1500, 1180, E.out(prog(d, .2, 1.4)));
    terminal(W / 2, ty, 620, t, { accent: '#d9a85a', light: '#fff' }, (x, y, w, h, tt) => SCREENS.boot(x, y, w, h, 21.4), 1);
  }
}

function sceneNiche(t, N, idx) {
  const lt = t - N.t0, th = THEMES[N.key];
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  bokeh(t, 30 + idx, th.accent, 22, .14);
  rays(t, N.side > 0 ? -100 : W + 100, -200, th.light, .07);
  if (N.side < 0) { /* rays already mirrored by origin */ }
  const punch = 1 + .07 * Math.exp(-lt * 6);
  const drift = lerp(1, 1.04, lt / 8);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(punch * drift, punch * drift); ctx.translate(-W / 2, -H / 2);
  atext(N.n + ' / 04', t, N.t0 + .15, N.t0 + 7.8, W / 2, 215, { font: 'Montserrat', weight: 500, size: 30, dir: 'ltr', ls: 10, color: th.light });
  atext(N.title, t, N.t0 + .3, N.t0 + 7.8, W / 2, 330, { size: N.title.length > 20 ? 72 : 92, weight: 900, glow: 30, glowColor: hexA(th.accent, .5), maxW: 1000 });
  atext(N.tag, t, N.t0 + 1.0, N.t0 + 7.8, W / 2, 450, { size: 52, weight: 700, color: th.light });
  const ty = lerp(1150, 860, E.out(prog(lt, .2, 1.4)));
  ctx.save(); ctx.globalAlpha = clamp(lt / .5);
  terminal(W / 2 - N.side * 50, ty, 700, lt, th, (x, y, w, h, tt) => SCREENS[N.key](x, y, w, h, tt, th), 1); ctx.restore();
  const ia = E.back(prog(lt, .7, 1.5));
  if (ia > 0) N.ico(W / 2 + N.side * 300, ty + 300 + Math.sin(t * 1.5) * 10, .78 * ia, t, th);
  const n = N.chips.length;
  N.chips.forEach((c, i) => {
    const cols = n === 4 ? 2 : 3; const row = n === 4 ? (i / 2 | 0) : 0; const col = n === 4 ? i % 2 : i;
    const cxp = n === 4 ? (col ? W / 2 - 230 : W / 2 + 230) : W / 2 + (1 - col) * 330;
    chip(c, cxp, 1390 + row * 100, prog(lt, N.ct[i], N.ct[i] + .4), th);
  });
  ctx.restore();
  dust(t, 40 + idx, th.light, 40, .5);
}

function sceneMontage(t) {
  const lt = t - 57, k = Math.floor(lt / .5) % 4, sub = (lt % .5) / .5;
  const N = NICHES[k], th = THEMES[N.key];
  const g = ctx.createRadialGradient(W / 2, 900, 50, W / 2, 900, 1300); g.addColorStop(0, th.bg[1]); g.addColorStop(1, th.bg[0]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  burst(t, W / 2, 1000, th.accent, .12, 16, t * .3);
  N.ico(W / 2, 1050, lerp(1.25, 1.1, E.out(sub)), t, th);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 300, W, 360);
  const lines = [['نظام واحد.', 57.15, 59], ['أربع نشاطات.', 59, 61], ['إمكانيات متعددة.', 61, 63]];
  lines.forEach(([s, a, b]) => { const al = env(t, a, b, .1, .1); if (al) txt(s, W / 2, 480, { size: 118, weight: 900, alpha: al, scale: lerp(1.15, 1, E.out(prog(t, a, a + .3))), glow: 30, glowColor: 'rgba(255,255,255,.35)' }); });
  // beat flash
  ctx.fillStyle = `rgba(255,255,255,${.25 * Math.exp(-sub * 10)})`; ctx.fillRect(0, 0, W, H);
}

function miniIcons(cx, cy, a, t) {
  const list = [icoCup, icoMirror, icoPhone, icoShirt], keys = ['restaurant', 'beauty', 'phones', 'clothing'];
  list.forEach((f, i) => { const p = E.back(clamp(a * 1.3 - i * .1)); if (p <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a * 2 - i * .2); f(cx + (i - 1.5) * 210, cy, .3 * p, t, THEMES[keys[i]]); ctx.restore(); });
}

function sceneFinale(t) {
  const lt = t - 63;
  if (lt < 5.2) {
    drawAnnaba(lt + 1, 1, { s: lerp(1.16, 1.0, E.out(prog(lt, 0, 5.2))), y: 0 });
    dust(t, 61, '#ffcf8a', 40, .5);
    const tg = ctx.createLinearGradient(0, 0, 0, 760); tg.addColorStop(0, 'rgba(0,0,0,.6)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 760);
    atext('من عنابة...', t, 63.3, 68.2, W / 2, 330, { size: 100, weight: 900, glow: 30, glowColor: 'rgba(255,170,110,.6)' });
    atext('لكل الجزائر!', t, 64.2, 68.2, W / 2, 460, { size: 100, weight: 900, color: '#ffd9a8', glow: 30, glowColor: 'rgba(255,170,110,.6)' });
  }
  const bk = prog(lt, 4.4, 5.6);
  if (bk > 0) {
    ctx.fillStyle = `rgba(5,5,8,${bk})`; ctx.fillRect(0, 0, W, H);
    const a = prog(lt, 5.2, 6.2);
    if (a > 0) {
      ctx.save(); ctx.globalAlpha = a;
      glowBall(W / 2, 560, 650, '#d9a85a', .22);
      dust(t, 88, '#f3d79a', 70, .6);
      ctx.restore();
      const ls = lerp(1.15, 1, E.expo(prog(lt, 6, 7)));
      ctx.save(); ctx.translate(W / 2, 560); ctx.scale(ls, ls); wordmark(0, 0, 124, t, prog(lt, 6, 6.5)); ctx.restore();
      ctx.save(); ctx.globalAlpha = prog(lt, 6.4, 7); ctx.strokeStyle = '#d9a85a'; ctx.lineWidth = 2; const lw = 320 * E.out(prog(lt, 6.4, 7.4)); ctx.beginPath(); ctx.moveTo(W / 2 - lw, 660); ctx.lineTo(W / 2 + lw, 660); ctx.stroke(); ctx.restore();
      atext('نظام واحد... لكل تجارة.', t, 69.6, 76, W / 2, 750, { size: 62, weight: 700 });
      atext('من عنابة، لكل الجزائر.', t, 70.2, 76, W / 2, 840, { size: 46, weight: 400, color: '#e8d2a8' });
      miniIcons(W / 2, 1050, prog(lt, 7.2, 8.2), t);
      const ca = prog(lt, 8.6, 9.4);
      if (ca > 0) {
        ctx.save(); ctx.globalAlpha = ca; ctx.fillStyle = '#d9a85a'; rr(W / 2 - 330, 1225, 660, 96, 48); ctx.fill(); ctx.restore();
        txt('تواصل معنا اليوم', W / 2, 1273, { size: 50, weight: 900, color: '#1a1206', alpha: ca, shadow: false });
        txt('📞  0X XX XX XX XX', W / 2, 1385, { font: 'Montserrat', weight: 800, size: 40, dir: 'ltr', alpha: ca, color: '#fff' });
        txt('bistrodz.com   ·   Facebook   ·   Instagram   ·   TikTok', W / 2, 1450, { font: 'Montserrat', weight: 500, size: 26, dir: 'ltr', alpha: ca, color: '#bfb3a0' });
      }
    }
  }
}

// ---------- subtitles (Darija VO) ----------
const SUBS = [
  [0.6, 4.0, 'في عنابة... كل يوم تبدأ حكاية جديدة.'],
  [4.0, 7.9, 'تجار، أصحاب مشاريع، ناس تخدم وتتعب باش تكبر تجارتها وتحقق أحلامها.'],
  [8.3, 11.8, 'بصح تسيير التجارة ماشي ديما ساهل...'],
  [11.8, 17.8, 'حسابات، مخزون، مبيعات، فواتير، وأخطاء تقدر تضيعلك الوقت والمال.'],
  [18.3, 21.4, 'واش لوكان نقولولك بلي كاين حل يجمعلك كلش في نظام واحد؟'],
  [22.1, 24.8, 'نقدمو لكم... BISTRO POS!'],
  [25.4, 28.4, 'عندك مطعم ولا قهوة؟'],
  [28.4, 32.8, 'نظّم الطاولات، الطلبات، الكاشير والمطبخ... وخلي خدمتك تمشي بطريقة منظمة وسهلة.'],
  [33.4, 36.2, 'عندك مركز تجميل ولا صالون؟'],
  [36.2, 40.8, 'تابع الخدمات، المبيعات، والمدفوعات... ونظّم خدمتك بكل سهولة.'],
  [41.4, 44.2, 'تخدم في الهواتف والإلكترونيات؟'],
  [44.2, 48.8, 'تابع منتجاتك، مبيعاتك، ومخزونك... وما تخليش حتى تفصيل يفوتك.'],
  [49.4, 52.0, 'وعندك محل ملابس؟'],
  [52.0, 56.8, 'نظّم منتجاتك، المقاسات، الألوان والمخزون... وسهّل تسيير تجارتك.'],
  [57.2, 60.0, 'مهما كان نوع تجارتك، صغيرة ولا كبيرة...'],
  [60.0, 62.9, 'BISTRO POS يعاونك تسير مشروعك بطريقة أكثر احترافية.'],
  [63.3, 65.6, 'من عنابة... لكل الجزائر!'],
  [65.6, 68.0, 'ما تبقاش تخدم بالطريقة القديمة.'],
  [68.0, 71.0, 'طوّر تجارتك، نظّم خدمتك، وخليك ديما سابق بخطوة.'],
  [71.0, 74.8, 'BISTRO POS... تجارتك تستاهل الأفضل!'],
];
function subtitles(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b); if (!s) return;
  const a = env(t, s[0], s[1], .15, .15);
  const y = t > 69 ? 1680 : 1650;
  ctx.save(); ctx.globalAlpha = a;
  const bg = ctx.createLinearGradient(0, 1480, 0, H); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(.4, 'rgba(0,0,0,.55)'); bg.addColorStop(1, 'rgba(0,0,0,.7)');
  ctx.fillStyle = bg; ctx.fillRect(0, 1480, W, H - 1480); ctx.restore();
  txt(s[2], W / 2, y, { size: 50, weight: 700, alpha: a, maxW: 920, lh: 1.45 });
}

// ---------- master ----------
function render(t) {
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < 8) sceneIntro(t);
  else if (t < 18) sceneProblem(t);
  else if (t < 25) sceneReveal(t);
  else if (t < 57) { const i = Math.min(3, Math.floor((t - 25) / 8)); sceneNiche(t, NICHES[i], i); }
  else if (t < 63) sceneMontage(t);
  else sceneFinale(t);
  // cut flashes on beats
  [8, 25, 33, 41, 49, 57, 63].forEach(c => { if (t >= c && t < c + .35) { ctx.fillStyle = `rgba(255,255,255,${.55 * (1 - (t - c) / .35)})`; ctx.fillRect(0, 0, W, H); } });
  if (t >= 22 && t < 22.5) { ctx.fillStyle = `rgba(255,245,225,${1 - (t - 22) / .5})`; ctx.fillRect(0, 0, W, H); }
  // whip-in darkness before cuts
  [25, 33, 41, 49].forEach(c => { if (t > c - .2 && t < c) { ctx.fillStyle = `rgba(0,0,0,${(t - (c - .2)) / .2 * .5})`; ctx.fillRect(0, 0, W, H); } });
  subtitles(t);
  // post
  ctx.drawImage(vign, 0, 0);
  ctx.save(); ctx.globalAlpha = .07; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(grain[Math.floor(t * 30) % 4], 0, 0, W, H); ctx.restore();
  const fin = clamp(t / .8), fout = clamp((DUR - t) / .6);
  const f = Math.min(fin, fout); if (f < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - f})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

window.ready = (async () => {
  await Promise.all(['400', '700', '900'].map(w => document.fonts.load(`${w} 40px Cairo`, 'عنابة abc')));
  await Promise.all(['500', '800', '900'].map(w => document.fonts.load(`${w} 40px Montserrat`, 'BISTRO')));
  await document.fonts.ready;
  return true;
})();
window.render = render;
window.frameJPEG = t => { render(t); return cv.toDataURL('image/jpeg', 0.93); };
