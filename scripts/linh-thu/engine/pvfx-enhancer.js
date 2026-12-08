/**
 * Anime / Spine-Style PVFX Compositor & Enhancer (v3 - 60fps Zero-ShadowBlur Optimized)
 * - Loại bỏ hoàn toàn ctx.shadowBlur (nguyên nhân gây lag/đứng Canvas 2D)
 * - Cache sẵn offscreen radial glow canvas theo màu (0ms vẽ backdrop/aura)
 * - Tự động chuẩn hóa kích thước chiêu + cân bằng màu & phong cách U Ám / Nguyên Tố
 */
import { normalizeTypeName } from '../data/type-chart.js';

const ELEMENT_PALETTES = {
  'NGUYÊN SƠ': { primary: '#cbd5e1', core: '#f8fafc', dark: '#1e293b', glow: '#64748b', kind: 'spark', isDark: false },
  'MỘC':       { primary: '#22c55e', core: '#bbf7d0', dark: '#052e16', glow: '#15803d', kind: 'leaf', isDark: false },
  'HỎA':       { primary: '#f97316', core: '#fed7aa', dark: '#431407', glow: '#dc2626', kind: 'flame', isDark: false },
  'THỦY':      { primary: '#38bdf8', core: '#bae6fd', dark: '#082f49', glow: '#0284c7', kind: 'drop', isDark: false },
  'PHONG DỰC': { primary: '#2dd4bf', core: '#ccfbf1', dark: '#042f2e', glow: '#0f766e', kind: 'wind', isDark: false },
  'ĐỊA':       { primary: '#d97706', core: '#fde68a', dark: '#271406', glow: '#92400e', kind: 'shard', isDark: false },
  'NHAM':      { primary: '#94a3b8', core: '#e2e8f0', dark: '#1e1b18', glow: '#475569', kind: 'shard', isDark: false },
  'ĐỘC':       { primary: '#a855f7', core: '#4ade80', dark: '#170726', glow: '#6b21a8', kind: 'miasma', isDark: true },
  'LÔI':       { primary: '#facc15', core: '#fef08a', dark: '#2e2002', glow: '#ca8a04', kind: 'bolt', isDark: false },
  'BĂNG':      { primary: '#38bdf8', core: '#e0f2fe', dark: '#082f49', glow: '#0369a1', kind: 'crystal', isDark: false },
  'VÕ ĐẠO':    { primary: '#3b82f6', core: '#bfdbfe', dark: '#0f172a', glow: '#1d4ed8', kind: 'spark', isDark: false },
  'U LINH':    { primary: '#9333ea', core: '#e9d5ff', dark: '#090312', glow: '#4c1d95', kind: 'void', isDark: true }
};

const DARK_KEYWORDS = /shadow|void|dark|curse|ghost|phantom|nightmare|abyss|doom|soul|eclipse|venom|toxic|plague|black|death|bleed|necrotic|reaper|demon|hell|smoke|ash|hắc|ám|bóng tối|ma|quỷ|nguyền|độc|tử|âm|địa ngục|tận thế/i;
const BLOOD_KEYWORDS = /blood|crimson|bleed|hell|demon|infernal|vampire|huyết|ma sát/i;

function getPalette(move) {
  const norm = normalizeTypeName(move?.type || 'NGUYÊN SƠ');
  const base = ELEMENT_PALETTES[norm] || ELEMENT_PALETTES['NGUYÊN SƠ'];
  const sig = `${move?.id || ''} ${move?.pvfx || ''} ${move?.name || ''}`;

  if (BLOOD_KEYWORDS.test(sig)) {
    return { primary: '#dc2626', core: '#fca5a5', dark: '#140305', glow: '#7f1d1d', kind: 'void', isDark: true };
  }
  if (DARK_KEYWORDS.test(sig) && !base.isDark) {
    return { primary: base.primary, core: base.glow, dark: '#09060f', glow: '#1e1b2e', kind: 'void', isDark: true };
  }
  return base;
}

// Cache offscreen radial glow (128x128) để tránh createRadialGradient mỗi frame
const glowCache = new Map();
function getCachedGlow(color, alphaCenter = 0.85) {
  const key = `${color}_${alphaCenter}`;
  let c = glowCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext('2d');
  const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(0.5, color + '66');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.globalAlpha = alphaCenter;
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  glowCache.set(key, c);
  return c;
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

function drawAnimeStar(ctx, x, y, r, spikes, coreCol, glowCol, alpha, isDark) {
  if (r <= 1 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = isDark ? 'source-over' : 'lighter';
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.22;
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = isDark ? '#0b0414' : coreCol;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = glowCol;
  ctx.stroke();
  ctx.restore();
}

function drawGroundFissure(ctx, x, y, radius, pal, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.40);
  ctx.globalAlpha = alpha;
  const pool = getCachedGlow('#09050e', 0.85);
  ctx.drawImage(pool, -radius, -radius, radius * 2, radius * 2);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a + 0.14) * radius * 0.52, Math.sin(a + 0.14) * radius * 0.52);
    ctx.lineTo(Math.cos(a - 0.06) * radius * 0.92, Math.sin(a - 0.06) * radius * 0.92);
    ctx.strokeStyle = '#09050e';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMagicCircle(ctx, x, y, radius, angle, pal, alpha) {
  if (alpha <= 0.01 || radius <= 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.38);

  if (pal.isDark) {
    ctx.globalAlpha = alpha * 0.78;
    const bg = getCachedGlow('#090312', 0.95);
    ctx.drawImage(bg, -radius * 1.1, -radius * 1.1, radius * 2.2, radius * 2.2);
  } else {
    ctx.globalCompositeOperation = 'lighter';
  }

  // Outer soft halo ring (replaces shadowBlur at 50x speed)
  ctx.globalAlpha = alpha * 0.25;
  ctx.strokeStyle = pal.primary;
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();

  // Crisp main & inner rings
  ctx.globalAlpha = alpha * (pal.isDark ? 0.9 : 0.7);
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = pal.isDark ? pal.glow : pal.core;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, radius * 0.76, 0, Math.PI * 2); ctx.stroke();

  ctx.rotate(angle);
  ctx.strokeStyle = pal.primary;
  ctx.lineWidth = 1.7;
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = tri * (Math.PI / 3) + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * radius * 0.75;
      const py = Math.sin(a) * radius * 0.75;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPreLayers(ctx, move, pal, prog, cx, cy, tx, ty, ax, ay) {
  const action = move.bodyAction || 'dash_attack';
  const dir = tx >= cx ? 1 : -1;

  if (prog < 0.25) {
    const cp = prog / 0.25;
    const ca = Math.sin(cp * Math.PI) * 0.62;
    drawMagicCircle(ctx, cx, cy + 50, 34 + cp * 20, prog * 7, pal, ca * 0.75);
  }

  if (action === 'projectile_shoot' && prog < 0.35) {
    const pt = easeOutCubic(prog / 0.31);
    const sx = cx + dir * 26;
    const sy = cy - 6;
    const bx = sx + (tx - sx) * pt;
    const by = sy + (ty - sy) * pt;
    const tailX = sx + (tx - sx) * Math.max(0, pt - 0.36);
    const tailY = sy + (ty - sy) * Math.max(0, pt - 0.36);

    ctx.save();
    ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';
    ctx.lineCap = 'round';
    // Soft outer trail (zero shadowBlur)
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = pal.isDark ? pal.dark : pal.primary;
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(bx, by); ctx.stroke();

    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(bx, by); ctx.stroke();

    ctx.strokeStyle = pal.isDark ? '#07030d' : pal.core;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(bx, by); ctx.stroke();

    ctx.fillStyle = pal.isDark ? '#07030d' : pal.core;
    ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, Math.PI * 2); ctx.fill();
    if (pal.isDark) {
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  } else if ((action === 'slash_attack' || action === 'dash_attack') && prog > 0.06 && prog < 0.45) {
    const sp = (prog - 0.06) / 0.39;
    const sa = Math.sin(sp * Math.PI) * (pal.isDark ? 0.88 : 0.72);
    ctx.save();
    ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';
    ctx.globalAlpha = sa;
    ctx.translate(tx, ty);
    ctx.rotate(dir * -0.55);
    ctx.beginPath();
    ctx.moveTo(-82 * (0.5 + sp * 0.6), 4);
    ctx.quadraticCurveTo(0, -34 * (1 - sp * 0.3), 82 * (0.5 + sp * 0.6), -4);
    ctx.quadraticCurveTo(0, -10, -82 * (0.5 + sp * 0.6), 4);
    ctx.closePath();
    ctx.fillStyle = pal.isDark ? '#090312' : pal.primary;
    ctx.fill();
    if (pal.isDark) {
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.ellipse(0, -11, 40 * (0.6 + sp * 0.4), 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (action === 'ultimate_burst') {
    const magicAlpha = prog < 0.15 ? prog / 0.15 : (prog > 0.78 ? (1 - prog) / 0.22 : 1);
    drawMagicCircle(ctx, tx, ty + 52, 82 + Math.sin(prog * Math.PI) * 16, prog * 5, pal, magicAlpha * 0.85);
    if (prog > 0.08 && prog < 0.52) {
      const bp = (prog - 0.08) / 0.44;
      const ba = Math.sin(bp * Math.PI) * (pal.isDark ? 0.55 : 0.32);
      const w = 68 * Math.sin(bp * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';
      ctx.globalAlpha = ba * 0.5;
      ctx.fillStyle = pal.isDark ? '#090312' : pal.glow;
      ctx.fillRect(tx - w, Math.max(0, ty - 250), w * 2, 305);
      ctx.globalAlpha = ba;
      ctx.fillStyle = pal.primary;
      ctx.fillRect(tx - w * 0.45, Math.max(0, ty - 250), w * 0.9, 305);
      ctx.restore();
    }
  } else if (action === 'cast_roar' && prog < 0.45) {
    const rp = prog / 0.45;
    const ra = (1 - rp) * 0.65;
    ctx.save();
    ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';
    ctx.globalAlpha = ra;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 3.5;
    const rx = cx + (tx - cx) * rp * 0.7;
    const ry = cy + (ty - cy) * rp * 0.7;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 20 + rp * 34, 34 + rp * 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (pal.kind === 'shard' && prog > 0.14 && prog < 0.88) {
    const fa = Math.sin(((prog - 0.14) / 0.74) * Math.PI) * 0.85;
    drawGroundFissure(ctx, tx, ty + 52, 76, pal, fa);
  }

  // Contrast backdrop (cached offscreen canvas -> ~0.01ms)
  if (prog > 0.08 && prog < 0.90) {
    const ba = Math.sin(((prog - 0.08) / 0.82) * Math.PI) * (pal.isDark ? 0.68 : 0.36);
    const bg = getCachedGlow(pal.dark, 0.9);
    ctx.save();
    ctx.globalAlpha = ba;
    ctx.drawImage(bg, ax - 94, ay - 94, 188, 188);
    ctx.restore();
  }
}

function drawPostLayers(ctx, move, pal, prog, ax, ay, tx, ty) {
  // 1. Shockwave rings (zero shadowBlur)
  if (prog >= 0.10 && prog <= 0.56) {
    const sp = (prog - 0.10) / 0.46;
    const e = easeOutCubic(sp);
    const alpha = (1 - sp) * 0.68;
    ctx.save();
    ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';

    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = pal.isDark ? '#090312' : pal.primary;
    ctx.lineWidth = Math.max(1.5, 6 * (1 - sp));
    ctx.beginPath();
    ctx.arc(ax, ay, 20 + e * 80, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = Math.max(1, 2.2 * (1 - sp));
    ctx.beginPath();
    ctx.arc(ax, ay, 18 + e * 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.5;
    ctx.lineWidth = Math.max(1, 2.6 * (1 - sp));
    ctx.beginPath();
    ctx.ellipse(tx, ty + 52, 24 + e * 82, 9 + e * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Crisp Impact Starburst Flash
  if (prog >= 0.13 && prog <= 0.31) {
    const fp = (prog - 0.13) / 0.18;
    const fa = Math.sin(fp * Math.PI);
    drawAnimeStar(ctx, ax, ay, 28 * fa, 8, pal.core, pal.primary, fa * 0.50, pal.isDark);
  }

  // 3. Elemental / Dark Anime Particles (no shadowBlur, no nested save/restore when unnecessary)
  if (prog >= 0.10 && prog <= 0.94) {
    const pp = (prog - 0.10) / 0.84;
    const seed = hashStr(move.id || 'pvfx');
    const isUlt = move.bodyAction === 'ultimate_burst' || (move.power || 0) >= 85;
    const count = isUlt ? 14 : 10;

    ctx.save();
    ctx.globalCompositeOperation = pal.isDark ? 'source-over' : 'lighter';

    for (let i = 0; i < count; i++) {
      const h = (seed + i * 2654435761) >>> 0;
      const baseAngle = ((h % 360) / 180) * Math.PI;
      const speed = 50 + ((h >> 8) % 72);
      const delay = ((h >> 16) % 20) / 100;
      const localP = Math.max(0, Math.min(1, (pp - delay) / (1 - delay)));
      if (localP <= 0 || localP >= 1) continue;

      const dist = easeOutCubic(localP) * speed;
      const swirl = (pal.kind === 'wind' || pal.kind === 'leaf' || pal.kind === 'void') ? localP * 1.5 : 0;
      const a = baseAngle + swirl;
      const px = ax + Math.cos(a) * dist;
      const py = ay + Math.sin(a) * dist * 0.84 - ((pal.kind === 'flame' || pal.kind === 'miasma') ? localP * 26 : 0);
      const alpha = (1 - localP) * 0.85;
      const sz = (3.4 + ((h >> 4) % 4)) * (1 - localP * 0.42);

      ctx.globalAlpha = alpha;
      if (pal.kind === 'void' || pal.kind === 'miasma') {
        ctx.fillStyle = '#090312';
        ctx.strokeStyle = i % 2 === 0 ? pal.primary : pal.core;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, sz * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pal.kind === 'bolt') {
        const midX = ax + Math.cos(a + 0.18) * dist * 0.55;
        const midY = ay + Math.sin(a + 0.18) * dist * 0.55;
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(a) * dist * 0.25, ay + Math.sin(a) * dist * 0.25);
        ctx.lineTo(midX, midY);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.fillStyle = (pal.kind === 'shard' && i % 2 === 0) ? '#1c1917' : pal.primary;
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 1.85, sz * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

/**
 * Render PVFX Sprite Sheet siêu nhẹ 60fps (Zero shadowBlur + Cached Glow + Auto Size)
 */
export function drawEnhancedPvfx(ctx, move, entry, img, t, cx, cy, tx, ty) {
  const startT = (move && typeof move.pvfxStart === 'number') ? move.pvfxStart : 0.04;
  const endT = (move && typeof move.pvfxEnd === 'number') ? move.pvfxEnd : 0.98;
  const spanT = Math.max(0.05, endT - startT);
  if (t < startT || t > endT) return;
  const isCustom = !!(move && move.pvfx && move.pvfx.startsWith('custom/'));
  const pal = getPalette(move);
  const prog = Math.max(0, Math.min(0.999, (t - startT) / spanT));
  const frameIdx = Math.floor(prog * entry.frames.length);
  const f = entry.frames[frameIdx];

  const fadeIn = isCustom ? 1 : (prog < 0.14 ? prog / 0.14 : 1);
  const fadeOut = isCustom ? 1 : (prog > 0.82 ? (1 - prog) / 0.18 : 1);
  const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
  const easeScale = isCustom ? 1 : (0.82 + 0.18 * (1 - Math.pow(1 - fadeIn, 2)));

  const rawMax = Math.max(f.w || 64, f.h || 64);
  const isUlt = move.bodyAction === 'ultimate_burst' || (move.power || 0) >= 100;
  const minTargetPx = isCustom ? 320 : (isUlt ? 225 : ((move.power || 0) >= 75 ? 190 : 165));
  const maxTargetPx = isCustom ? 440 : 305;
  let scale = (move.pvfxScale || 2.8) * (isCustom ? 1.0 : 1.04);
  if (rawMax * scale < minTargetPx) {
    scale = minTargetPx / rawMax;
  } else if (rawMax * scale > maxTargetPx) {
    scale = maxTargetPx / rawMax;
  }
  scale *= easeScale;

  const anchor = move.pvfxAnchor || 'center';
  let ax = tx, ay = ty;
  if (anchor === 'caster') {
    ax = cx; ay = cy + 52;
  } else if (anchor === 'ground') {
    ax = tx; ay = ty + 52;
  } else if (anchor === 'mid') {
    ax = cx + (tx - cx) * 0.85;
    ay = cy + (ty - cy) * 0.85 + 6;
  }
  const dir = tx >= cx ? 1 : -1;

  // Layer 1: Pre-impact aura, cached backdrop & trails (bỏ qua với custom sprite sheet để giữ nguyên bản gốc)
  if (!isCustom) drawPreLayers(ctx, move, pal, prog, cx, cy, tx, ty, ax, ay);

  // Layer 2: Fast Hardware-Bilinear PVFX Sprite (zero shadowBlur!)
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.translate(ax, ay);
  ctx.scale(dir, 1);

  ctx.globalAlpha = alpha;
  ctx.drawImage(
    img,
    f.x, f.y, f.w, f.h,
    -entry.px * scale, -entry.py * scale,
    f.w * scale, f.h * scale
  );

  if (!isCustom && !pal.isDark) {
    const bloomScale = scale * 1.03;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.22;
    ctx.drawImage(
      img,
      f.x, f.y, f.w, f.h,
      -entry.px * bloomScale, -entry.py * bloomScale,
      f.w * bloomScale, f.h * bloomScale
    );
  }
  ctx.restore();

  // Layer 3: Shockwave rings, crisp flash & particles
  if (!isCustom) drawPostLayers(ctx, move, pal, prog, ax, ay, tx, ty);
}

/**
 * Hiệu ứng lãnh sát thương tại mục tiêu — phân biệt rõ Đòn Thường vs Đòn Chí Mạng (CRIT!)
 * (0 shadowBlur để giữ 60fps mượt)
 */
export function drawHitImpactFx(ctx, hitFx, W = 960, H = 470) {
  if (!hitFx || hitFx.timer <= 0) return;
  const dur = hitFx.duration || (hitFx.isCrit ? 0.72 : 0.45);
  const prog = Math.max(0, Math.min(1, 1 - hitFx.timer / dur));
  const e = easeOutCubic(prog);
  const { x, y, isCrit, eff = 1 } = hitFx;

  ctx.save();
  if (isCrit) {
    // 1. Màn hình lóe sáng + viền đỏ-vàng cực ngắn (0..0.24)
    if (prog < 0.24) {
      const fp = prog / 0.24;
      const fa = Math.sin(fp * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fa * 0.18;
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = fa * 0.14;
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 2. Anime Critical Speedlines hội tụ vào tâm (0..0.38)
    if (prog < 0.38) {
      const sp = prog / 0.38;
      const sa = (1 - sp) * 0.75;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = sa;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.12;
        const rIn = 46 + sp * 28;
        const rOut = 135 + (i % 3) * 28;
        ctx.strokeStyle = i % 2 === 0 ? '#fde047' : '#fb7185';
        ctx.lineWidth = i % 2 === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * rIn, y + Math.sin(a) * rIn);
        ctx.lineTo(x + Math.cos(a) * rOut, y + Math.sin(a) * rOut);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Dual Shockwave Rings (Đỏ - Vàng)
    const ringAlpha = (1 - prog) * 0.88;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = ringAlpha;
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = Math.max(1.5, 7 * (1 - prog));
    ctx.beginPath();
    ctx.arc(x, y, 22 + e * 88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1, 3.5 * (1 - prog));
    ctx.beginPath();
    ctx.arc(x, y, 14 + e * 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Cross Critical Slash (X) + Starburst lõi trắng ở 0..0.45
    if (prog < 0.45) {
      const cp = prog / 0.45;
      const ca = Math.sin(cp * Math.PI);
      const len = 78 * (0.65 + cp * 0.55);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ca;
      for (let s = -1; s <= 1; s += 2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s * 0.72);
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(0, 0, len, 6.5 * (1 - cp * 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.72, 2.6 * (1 - cp * 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawAnimeStar(ctx, x, y, 42 * ca, 10, '#ffffff', '#fde047', ca * 0.9, false);
      ctx.restore();
    }

    // 5. 14 tia lửa chí mạng văng tỏa
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.25;
      const dist = e * (65 + (i % 3) * 24);
      const px = x + Math.cos(a) * dist;
      const py = y + Math.sin(a) * dist * 0.85;
      ctx.globalAlpha = (1 - prog) * 0.92;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb7185';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9 * (1 - prog * 0.5), 3 * (1 - prog * 0.5), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else {
    // ĐÒN THƯỜNG (gọn nhẹ, khác biệt rõ với Chí Mạng)
    const ringCol = eff >= 1.5 ? '#fde047' : (eff < 1 ? '#94a3b8' : '#f8fafc');
    const accentCol = eff >= 1.5 ? '#f59e0b' : (eff < 1 ? '#64748b' : '#fb923c');
    const alpha = (1 - prog) * 0.72;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = Math.max(1.2, 4 * (1 - prog));
    ctx.beginPath();
    ctx.arc(x, y, 16 + e * 44, 0, Math.PI * 2);
    ctx.stroke();

    // 6 tia va chạm nhỏ
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const r1 = 14 + e * 24;
      const r2 = 24 + e * 38;
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
