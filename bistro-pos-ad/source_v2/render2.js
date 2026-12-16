// v2: real footage + real Annaba photos underneath, cinematic CG overlays on top. Timeline driven by the real voice-over.
const S = window.TL.sec, DUR2 = S.end;
const SUBS2 = window.TL.subs;
const VO = window.TL.vo; // [key, start, end]
const voStart = k => VO.find(v => v[0] === k)[1];

// ---------- image loading ----------
const photoCache = {};
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img ' + src)); im.src = src; }); }
async function photo(k) { if (!window.PHOTOS[k]) return null; if (!photoCache[k]) photoCache[k] = loadImg(window.PHOTOS[k].src); return photoCache[k]; }
function shotAt(t) { return window.SHOTS.find(s => t >= s.t0 && t < s.t1); }
async function shotFrame(s, t) {
  const idx = Math.min(s.n, Math.max(1, Math.floor((t - s.t0) * 30) + 1));
  return loadImg(`shots/${s.name}/${String(idx).padStart(5, '0')}.jpg`);
}

// ---------- drawing helpers ----------
function drawCover(im, scale = 1, ox = 0, oy = 0) {
  const s = Math.max(W / im.width, H / im.height) * scale;
  const w = im.width * s, h = im.height * s;
  ctx.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h);
}
function grade(kind, a = 1) {
  ctx.save();
  if (kind === 'warm') { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,150,70,${.35 * a})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(40,10,0,${.08 * a})`; ctx.fillRect(0, 0, W, H); }
  if (kind === 'cool') { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${.75 * a})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(40,80,160,${.45 * a})`; ctx.fillRect(0, 0, W, H); }
  if (kind === 'dusk') { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,90,120,${.4 * a})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(120,90,170,${.35 * a})`; ctx.fillRect(0, 0, W, H); }
  if (kind === 'teal') { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(0,120,140,${.18 * a})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function topShade(h = 760, a = .7) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); }
function lightLeak(t, col, a) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const x = W * (.2 + .6 * (.5 + .5 * Math.sin(t * .35))), y = H * .25; const g = ctx.createRadialGradient(x, y, 0, x, y, 900); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// glass UI panel showing the POS screen mock (placeholder for real BISTRO POS screenshots)
function glassPanel(cx, cy, w, t, th, key, a) {
  if (a <= 0) return; const h = w * .64; const p = E.out(clamp(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 1.5);
  ctx.translate(cx, cy + (1 - p) * 120); ctx.scale(lerp(.9, 1, p), lerp(.9, 1, p));
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
  ctx.fillStyle = 'rgba(12,13,17,.85)'; rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 28); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = hexA(th.accent, .7); ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); rr(-w / 2, -h / 2, w, h, 16); ctx.clip(); SCREENS[key](-w / 2, -h / 2, w, h, t, th);
  const gl = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gl.addColorStop(0, 'rgba(255,255,255,.12)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  ctx.restore();
}

// ---------- scenes ----------
const INTRO_PHOTOS = ['p00', 'p01', 'p02', 'p03'];
async function sIntro(t) {
  const avail = INTRO_PHOTOS.filter(k => window.PHOTOS[k]);
  const T1 = S.problem;
  if (avail.length) {
    const seg = T1 / avail.length, i = Math.min(avail.length - 1, Math.floor(t / seg)), lt = t - i * seg;
    const kb = (k, l, alpha) => photo(k).then(im => { ctx.save(); ctx.globalAlpha = alpha; const dir = (avail.indexOf(k) % 2) ? -1 : 1; drawCover(im, lerp(1.08, 1.2, l / (seg + .8)), dir * lerp(-30, 30, l / seg), lerp(20, -20, l / seg)); ctx.restore(); });
    await kb(avail[i], lt, 1);
    if (i + 1 < avail.length && lt > seg - .7) await kb(avail[i + 1], lt - seg, (lt - (seg - .7)) / .7);
    grade('warm', 1); lightLeak(t, '#ffb070', .35);
  } else {
    await sFootage(t, 'warm', .1); lightLeak(t, '#ffb070', .25);
  }
  dust(t, 5, '#ffe2b0', 40, .45);
  topShade(760, .65);
  atext('ANNABA · ALGERIA', t, .8, T1 - .3, W / 2, 250, { font: 'Montserrat', weight: 500, size: 30, dir: 'ltr', ls: 14, color: '#ffe6c4' });
  atext('عنابة...', t, 1.5, T1 - .3, W / 2, 365, { size: 124, weight: 900, glow: 40, glowColor: 'rgba(255,190,120,.6)' });
  atext('مدينة الطموح والنجاح.', t, 2.6, T1 - .3, W / 2, 500, { size: 66, weight: 700, color: '#ffe9cc' });
}

async function sFootage(t, gradeKind, push = .05) {
  const s = shotAt(t); if (!s) return;
  const im = await shotFrame(s, t);
  drawCover(im, 1 + push * prog(t, s.t0, s.t1));
  if (gradeKind) grade(gradeKind, 1);
}

async function sProblem(t) {
  const T0 = S.problem, T1 = S.reveal, lt = t - T0, L = T1 - T0;
  const shake = lerp(0, 7, prog(lt, 0, L));
  ctx.save(); ctx.translate(Math.sin(t * 37) * shake, Math.cos(t * 29) * shake);
  await sFootage(t, 'cool', .08);
  ctx.restore();
  const pulse = Math.pow(Math.max(0, Math.sin(lt * Math.PI * 2)), 8) * prog(lt, 0, L) * .35;
  const rg = ctx.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .7); rg.addColorStop(0, 'rgba(180,0,0,0)'); rg.addColorStop(1, `rgba(170,10,10,${.12 + pulse})`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fillRect(0, 430, W, 330);
  const k = L / 3;
  [['كثرة الحسابات...', .4, k], ['ضياع الوقت...', k, 2 * k], ['صعوبة التسيير...', 2 * k, L - .15]].forEach(([w, a, b]) => {
    const al = env(lt, a, b, .12, .18); if (!al) return; const j = (lt - a) < .25 ? 14 : 3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    txt(w, W / 2 - j, 590, { size: 104, weight: 900, color: '#ff2a2a', alpha: al * .7, shadow: false });
    txt(w, W / 2 + j, 590, { size: 104, weight: 900, color: '#00d0ff', alpha: al * .5, shadow: false });
    ctx.restore();
    txt(w, W / 2, 590, { size: 104, weight: 900, color: '#fff', alpha: al });
  });
  atext('مطعم · مركز تجميل · محل هواتف · محل ملابس', t, T0 + .5, T1 - .2, W / 2, 790, { size: 34, weight: 700, color: '#d5d8e2' });
  // fast blackout into the reveal
  const bo = prog(lt, L - .3, L); if (bo > 0) { ctx.fillStyle = `rgba(0,0,0,${bo})`; ctx.fillRect(0, 0, W, H); }
}

function sReveal2(t) {
  const T0 = S.reveal, D = S.drop, lt = t - T0, L = D - T0;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < D) {
    const dim = lt > L - .55 ? .3 : 1;
    const lightA = E.inOut(prog(lt, .4, 2.4)) * dim;
    const sp = ctx.createRadialGradient(W / 2, 700, 0, W / 2, 900, 900); sp.addColorStop(0, `rgba(255,220,170,${.22 * lightA})`); sp.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = lightA; const s = lerp(.86, 1, E.out(prog(lt, .4, L)));
    ctx.translate(W / 2, 960); ctx.scale(s, s); ctx.translate(-W / 2, -960);
    const bootT0 = L - 2.4;
    terminal(W / 2, 900, 760, t, { accent: '#d9a85a', light: '#fff' }, (x, y, w, h, tt) => {
      const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#12131a'); g.addColorStop(1, '#050507'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      glowBall(x + w / 2, y + h / 2, w * .5, '#d9a85a', .25); wordmark(x + w / 2, y + h * .44, h * .13, tt, 1);
      const p = clamp((lt - bootT0 - .3) / 1.6); ctx.fillStyle = '#22242c'; rr(x + w * .3, y + h * .66, w * .4, 8, 4); ctx.fill(); ctx.fillStyle = '#f3d79a'; rr(x + w * .3, y + h * .66, w * .4 * p, 8, 4); ctx.fill();
    }, clamp((lt - bootT0) / .4) * dim);
    const sx = lerp(-300, 1400, prog(lt, .6, 2.8));
    ctx.globalCompositeOperation = 'lighter'; const sg = ctx.createLinearGradient(sx - 140, 0, sx + 140, 0); sg.addColorStop(0, 'rgba(255,230,190,0)'); sg.addColorStop(.5, 'rgba(255,230,190,.25)'); sg.addColorStop(1, 'rgba(255,230,190,0)');
    ctx.globalAlpha = lightA * .7; ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    dust(t, 9, '#f3d79a', 40, .5 * lightA);
  } else {
    const d = t - D;
    burst(t, W / 2, 620, '#f3c983', .18 * (1 - prog(d, 0, 3)) + .06, 22, t * .15);
    glowBall(W / 2, 620, 700, '#d9a85a', .35);
    const r = rng(77); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, v = 200 + r() * 900, dd = E.out(prog(d, 0, 2.5)) * v; ctx.fillStyle = hexA('#ffd89a', (1 - prog(d, 0, 3)) * r()); ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * dd, 620 + Math.sin(a) * dd, 1.5 + r() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    const ls = lerp(1.25, 1, E.expo(prog(d, 0, .8)));
    ctx.save(); ctx.translate(W / 2, 620); ctx.scale(ls, ls); wordmark(0, 0, 122, t, 1); ctx.restore();
    atext('كل تجارتك... تحت السيطرة.', t, D + .5, S.restaurant + .2, W / 2, 790, { size: 60, weight: 700, color: '#fff' });
    const ty = lerp(1500, 1180, E.out(prog(d, .2, 1.4)));
    terminal(W / 2, ty, 620, t, { accent: '#d9a85a', light: '#fff' }, (x, y, w, h, tt) => {
      const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#12131a'); g.addColorStop(1, '#050507'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      glowBall(x + w / 2, y + h / 2, w * .5, '#d9a85a', .25); wordmark(x + w / 2, y + h * .44, h * .13, tt, 1);
    }, 1);
  }
}

const N2 = {
  restaurant: { n: '01', title: 'المطاعم والمقاهي', tag: 'كل طلب... في بلاصتو.', chips: ['الطاولات', 'الطلبات', 'الكاشير', 'المطبخ'], vb: 'v08', g: 'warm' },
  beauty: { n: '02', title: 'مراكز التجميل', tag: 'خدمة منظمة... ونتائج أوضح.', chips: ['الخدمات', 'المبيعات', 'المدفوعات'], vb: 'v10', g: 'warm' },
  phones: { n: '03', title: 'محلات الهواتف والإلكترونيات', tag: 'كل منتج... وكل عملية بيع.', chips: ['المنتجات', 'المبيعات', 'المخزون'], vb: 'v12', g: 'teal' },
  clothing: { n: '04', title: 'محلات الملابس', tag: 'تسيير ذكي... لتجارة ناجحة.', chips: ['المنتجات', 'المقاسات', 'الألوان', 'المخزون'], vb: 'v14', g: 'warm' },
};
const ORDER = ['restaurant', 'beauty', 'phones', 'clothing'];
async function sNiche(t, key) {
  const N = N2[key], th = THEMES[key], T0 = S[key], T1 = S[ORDER[ORDER.indexOf(key) + 1]] || S.montage, lt = t - T0;
  await sFootage(t, N.g, .05);
  // brand-colour wash + shades for legibility
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = hexA(th.accent, .22); ctx.fillRect(0, 0, W, H); ctx.restore();
  topShade(640, .72);
  const bg = ctx.createLinearGradient(0, 1100, 0, H); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = bg; ctx.fillRect(0, 1100, W, H - 1100);
  const punch = 1 + .06 * Math.exp(-lt * 6);
  ctx.save(); ctx.translate(W / 2, 400); ctx.scale(punch, punch); ctx.translate(-W / 2, -400);
  atext(N.n + ' / 04', t, T0 + .15, T1 - .15, W / 2, 205, { font: 'Montserrat', weight: 500, size: 30, dir: 'ltr', ls: 10, color: th.light });
  atext(N.title, t, T0 + .3, T1 - .15, W / 2, 320, { size: N.title.length > 20 ? 64 : 96, weight: 900, glow: 30, glowColor: hexA(th.accent, .55), maxW: 1060 });
  atext(N.tag, t, T0 + .9, T1 - .15, W / 2, 445, { size: 54, weight: 700, color: th.light });
  ctx.restore();
  // POS glass panel while the feature line is spoken
  const vb = voStart(N.vb);
  const pa = Math.min(prog(t, vb - .6, vb + .2), 1 - prog(t, T1 - .5, T1 - .1));
  glassPanel(W / 2, 1000, 640, t - (vb - .6), th, key, pa);
  const n = N.chips.length;
  N.chips.forEach((c, i) => {
    const row = n === 4 ? (i / 2 | 0) : 0, col = n === 4 ? i % 2 : i;
    const cxp = n === 4 ? (col ? W / 2 - 230 : W / 2 + 230) : W / 2 + (1 - col) * 330;
    const ct = vb + .3 + i * .7;
    chip(c, cxp, 1390 + row * 100, Math.min(prog(t, ct, ct + .4), 1 - prog(t, T1 - .35, T1 - .05)), th);
  });
  dust(t, 40, th.light, 30, .4);
}

async function sMontage2(t) {
  const T0 = S.montage, T1 = S.finale, lt = t - T0, L = T1 - T0;
  await sFootage(t, 'warm', .12);
  const s = shotAt(t); const sub = s ? (t - s.t0) : 1;
  ctx.fillStyle = `rgba(255,255,255,${.35 * Math.exp(-sub * 9)})`; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(0, 330, W, 330);
  const k = L / 3;
  [['نظام واحد.', 0, k], ['أربع نشاطات.', k, 2 * k], ['إمكانيات متعددة.', 2 * k, L]].forEach(([w, a, b]) => {
    const al = env(lt, a + .05, b - .05, .1, .1); if (al) txt(w, W / 2, 495, { size: 118, weight: 900, alpha: al, scale: lerp(1.15, 1, E.out(prog(lt, a, a + .3))), glow: 30, glowColor: 'rgba(255,255,255,.35)' });
  });
}

async function sFinale2(t) {
  const T0 = S.finale, L0 = S.logo, lt = t - T0;
  const fk = window.PHOTOS.p03 ? 'p03' : (window.PHOTOS.p00 ? 'p00' : null);
  if (t < L0 + .2) {
    if (fk) { const im = await photo(fk); drawCover(im, lerp(1.25, 1.06, E.out(prog(t, T0, L0))), 0, 0); grade('dusk', 1); lightLeak(t, '#ff9a6a', .3); }
    else { await sFootage(t, null, .12); grade('warm', .6); lightLeak(t, '#ff9a6a', .25); }
    dust(t, 61, '#ffcf8a', 40, .5); topShade(760, .65);
    atext('من عنابة...', t, T0 + .3, L0 - .2, W / 2, 330, { size: 104, weight: 900, glow: 30, glowColor: 'rgba(255,170,110,.6)' });
    atext('لكل الجزائر!', t, T0 + 1.1, L0 - .2, W / 2, 465, { size: 104, weight: 900, color: '#ffd9a8', glow: 30, glowColor: 'rgba(255,170,110,.6)' });
  }
  const bk = prog(t, L0 - 1, L0 + .1);
  if (bk > 0) {
    ctx.fillStyle = `rgba(5,5,8,${bk})`; ctx.fillRect(0, 0, W, H);
    const l = t - L0;
    const a = prog(l, -.2, .6);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; glowBall(W / 2, 560, 650, '#d9a85a', .22); dust(t, 88, '#f3d79a', 70, .6); ctx.restore(); }
    const ls = lerp(1.15, 1, E.expo(prog(l, 0, 1)));
    ctx.save(); ctx.translate(W / 2, 560); ctx.scale(ls, ls); wordmark(0, 0, 124, t, prog(l, 0, .5)); ctx.restore();
    ctx.save(); ctx.globalAlpha = prog(l, .4, 1); ctx.strokeStyle = '#d9a85a'; ctx.lineWidth = 2; const lw = 320 * E.out(prog(l, .4, 1.4)); ctx.beginPath(); ctx.moveTo(W / 2 - lw, 660); ctx.lineTo(W / 2 + lw, 660); ctx.stroke(); ctx.restore();
    atext('نظام واحد... لكل تجارة.', t, L0 + .7, DUR2 + 2, W / 2, 750, { size: 62, weight: 700 });
    atext('من عنابة، لكل الجزائر.', t, L0 + 1.2, DUR2 + 2, W / 2, 840, { size: 46, weight: 400, color: '#e8d2a8' });
    miniIcons(W / 2, 1050, prog(l, 1.6, 2.6), t);
    const ca = prog(l, 2.6, 3.3);
    if (ca > 0) {
      ctx.save(); ctx.globalAlpha = ca; ctx.fillStyle = '#d9a85a'; rr(W / 2 - 330, 1225, 660, 96, 48); ctx.fill(); ctx.restore();
      txt('تواصل معنا اليوم', W / 2, 1273, { size: 50, weight: 900, color: '#1a1206', alpha: ca, shadow: false });
      txt('📞  0X XX XX XX XX', W / 2, 1385, { font: 'Montserrat', weight: 800, size: 40, dir: 'ltr', alpha: ca, color: '#fff' });
      txt('bistrodz.com   ·   Facebook   ·   Instagram   ·   TikTok', W / 2, 1450, { font: 'Montserrat', weight: 500, size: 26, dir: 'ltr', alpha: ca, color: '#bfb3a0' });
    }
  }
}

function subtitles2(t) {
  const s = SUBS2.find(([a, b]) => t >= a - .1 && t < b + .25); if (!s) return;
  const a = env(t, s[0] - .1, s[1] + .25, .12, .15);
  ctx.save(); ctx.globalAlpha = a;
  const bg = ctx.createLinearGradient(0, 1500, 0, H); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(.4, 'rgba(0,0,0,.5)'); bg.addColorStop(1, 'rgba(0,0,0,.7)');
  ctx.fillStyle = bg; ctx.fillRect(0, 1500, W, H - 1500); ctx.restore();
  txt(s[2], W / 2, 1665, { size: 48, weight: 700, alpha: a, maxW: 920, lh: 1.45 });
}

async function render2(t) {
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < S.problem) await sIntro(t);
  else if (t < S.reveal) await sProblem(t);
  else if (t < S.restaurant) sReveal2(t);
  else if (t < S.montage) { const k = ORDER.filter(k => t >= S[k]).pop(); await sNiche(t, k); }
  else if (t < S.finale) await sMontage2(t);
  else await sFinale2(t);
  [S.problem, S.restaurant, S.beauty, S.phones, S.clothing, S.montage, S.finale].forEach(c => { if (t >= c && t < c + .3) { ctx.fillStyle = `rgba(255,255,255,${.5 * (1 - (t - c) / .3)})`; ctx.fillRect(0, 0, W, H); } });
  if (t >= S.drop && t < S.drop + .5) { ctx.fillStyle = `rgba(255,245,225,${1 - (t - S.drop) / .5})`; ctx.fillRect(0, 0, W, H); }
  [S.beauty, S.phones, S.clothing, S.montage].forEach(c => { if (t > c - .18 && t < c) { ctx.fillStyle = `rgba(0,0,0,${(t - (c - .18)) / .18 * .55})`; ctx.fillRect(0, 0, W, H); } });
  subtitles2(t);
  ctx.drawImage(vign, 0, 0);
  ctx.save(); ctx.globalAlpha = .06; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(grain[Math.floor(t * 30) % 4], 0, 0, W, H); ctx.restore();
  const f = Math.min(clamp(t / .7), clamp((DUR2 - t) / .6)); if (f < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - f})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
window.DUR2 = DUR2;
window.frameJPEG = async t => { await render2(t); return cv.toDataURL('image/jpeg', 0.92); };
