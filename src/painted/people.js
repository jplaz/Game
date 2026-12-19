// The people of the realm, painted.
//
// Every figure in the game already has a build, an outfit, a hairstyle and
// fifteen colours (art/actors.js). This paints the same description as a
// figure in the watercolor hand - cloak, mail, a braid, a hood - at a tile and
// a half tall, in four facings and four steps of a walk.

import { ACTOR_PALETTES } from '../art/actors.js';
import { seeded, hash, shade, mix, blob, slab, poly, ellipse, rect, curve, wash, glaze, shadow, line, canvas } from './paint.js';
import { PX } from './tiles.js';
import { PAL } from './palette.js';

const P = PX;

const BUILDS = {
  man: { h: 1.3, shoulder: 0.2, waist: 0.15, head: 0.165, leg: 0.42 },
  woman: { h: 1.24, shoulder: 0.17, waist: 0.13, head: 0.155, leg: 0.4 },
  child: { h: 0.94, shoulder: 0.14, waist: 0.12, head: 0.15, leg: 0.3 },
  heavy: { h: 1.3, shoulder: 0.25, waist: 0.21, head: 0.17, leg: 0.4 },
};

const OUTFITS = {
  tunic: { hem: 0.44 }, leathers: { hem: 0.44, studs: true }, cloak: { hem: 0.44, cape: true },
  robe: { hem: 0.04, long: true }, gown: { hem: 0.02, long: true, flare: 0.08 },
  rags: { hem: 0.36, ragged: true }, mail: { hem: 0.34, rings: true }, plate: { hem: 0.36, plated: true },
};

function normalise(who) {
  const preset = typeof who === 'string' ? (ACTOR_PALETTES[who] ?? ACTOR_PALETTES.smallfolk) : who;
  return {
    build: preset.build ?? 'man',
    outfit: preset.outfit ?? 'tunic',
    hair: preset.hair ?? 'short',
    weapon: preset.weapon ?? 'none',
    shield: preset.shield ?? 'none',
    palette: preset.palette ?? preset,
  };
}

function keyOf(n) {
  const p = n.palette;
  return [n.build, n.outfit, n.hair, n.weapon, n.shield, p.hair, p.skin, p.cloak, p.cloakDark, p.trim, p.legs, p.boots].join('|');
}

const W = 1.1;
const HT = 1.7;
const FOOT_X = 0.55;
const FOOT_Y = 1.6;

/* Steps: 0 standing, 1 left foot forward, 2 standing, 3 right foot forward. */
const SWING = [0, 1, 0, -1];

function paintFigure(n, dir, step) {
  const c = canvas(W * P, HT * P);
  const ctx = c.getContext('2d');
  const b = BUILDS[n.build] ?? BUILDS.man;
  const o = OUTFITS[n.outfit] ?? OUTFITS.tunic;
  const p = n.palette;
  const r = seeded(hash(p.cloak?.length ?? 1, step, 3));
  const fx = FOOT_X * P;
  const fy = FOOT_Y * P;
  const s = SWING[step % 4];
  const bob = s !== 0 ? -1.2 : 0;
  const side = dir === 'left' || dir === 'right';
  const flip = dir === 'left' ? -1 : 1;
  const back = dir === 'up';

  const U = (v) => v * P;
  const top = fy - U(b.h) + bob;
  const headY = top + U(b.head);
  const shoulderY = headY + U(b.head) + U(0.04);
  const waistY = fy - U(b.leg) + bob;
  const hemY = fy - U(o.hem) + bob;

  shadow(ctx, fx + 2, fy - 1, U(0.3), U(0.09), 0.4);

  const cloakTone = p.cloak ?? '#5c6472';
  const cloakDark = p.cloakDark ?? shade(cloakTone, -0.3);
  const legTone = p.legs ?? '#3d3a44';
  const bootTone = p.boots ?? '#2a2730';
  const skin = p.skin ?? '#e8b88c';
  const skinDark = p.skinDark ?? shade(skin, -0.2);
  const hair = p.hair ?? '#5a3a20';
  const trim = p.trim ?? '#c8cad2';
  const ring = o.rings ? '#8a909c' : null;

  const opts = (box, light = 0.35) => ({ alpha: 1, edge: 0.55, grainAmt: 0.18, soft: 0, light, box });

  // The cape hangs behind everything when you see the back of a man, and
  // behind the body otherwise.
  const cape = () => {
    if (!o.cape) return;
    const w = U(b.shoulder) + 3;
    const sway = s * 1.5;
    const path = new Path2D();
    if (side) {
      const bx = fx - flip * U(0.06);
      path.moveTo(bx - flip * 2, shoulderY);
      path.quadraticCurveTo(bx - flip * U(0.2) - sway * flip, waistY, bx - flip * U(0.16) - sway * flip, fy - U(0.1) + bob);
      path.lineTo(bx + flip * U(0.05), fy - U(0.12) + bob);
      path.lineTo(bx + flip * U(0.06), shoulderY);
    } else {
      path.moveTo(fx - w, shoulderY + 1);
      path.quadraticCurveTo(fx - w - 3 + sway, waistY, fx - w - 2 + sway, fy - U(0.1) + bob);
      path.quadraticCurveTo(fx, fy - U(0.06) + bob, fx + w + 2 + sway, fy - U(0.1) + bob);
      path.quadraticCurveTo(fx + w + 3 + sway, waistY, fx + w, shoulderY + 1);
    }
    path.closePath();
    wash(ctx, path, back ? cloakTone : cloakDark, opts([fx - w - 4, shoulderY, w * 2 + 8, fy - shoulderY], 0.3));
    if (back) {
      for (const k of [-0.4, 0, 0.4]) line(ctx, curve(fx + k * w, shoulderY + 4, fx + k * w * 1.15 + sway, fy - U(0.14) + bob, 1), shade(cloakTone, -0.3), 1.2, 0.5);
    }
  };

  const legs = () => {
    if (o.long) return;
    const gap = U(0.07);
    for (const [i, sign] of [[0, -1], [1, 1]]) {
      const forward = i === 0 ? s : -s;
      let x0 = fx + sign * gap * 0.6;
      let x1 = x0;
      let footLift = 0;
      if (side) {
        x0 = fx + (i === 0 ? -1 : 1) * 1.5;
        x1 = fx + flip * forward * U(0.12);
      } else {
        footLift = forward > 0 ? U(0.04) : 0;
      }
      const leg = new Path2D();
      leg.moveTo(x0 - 3.2, waistY - 2);
      leg.lineTo(x1 - 2.8, fy - U(0.1) - footLift);
      leg.lineTo(x1 + 2.8, fy - U(0.1) - footLift);
      leg.lineTo(x0 + 3.2, waistY - 2);
      leg.closePath();
      wash(ctx, leg, i === 0 ? legTone : shade(legTone, -0.15), opts([x0 - 4, waistY, 8, fy - waistY], 0.2));
      const boot = rect(x1 - 3.6 + (side ? flip * 1 : 0), fy - U(0.13) - footLift, 7.2 + (side ? 2 : 0), U(0.13), 2);
      wash(ctx, boot, bootTone, opts([x1 - 4, fy - U(0.14), 9, U(0.14)], 0.25));
    }
  };

  const body = () => {
    const sw = U(b.shoulder);
    const ww = U(b.waist);
    const flare = U(o.flare ?? 0);
    const hemW = o.long ? ww + U(0.05) + flare : ww + 1;
    const torso = new Path2D();
    const narrow = side ? 0.62 : 1;
    torso.moveTo(fx - sw * narrow, shoulderY + 2);
    torso.quadraticCurveTo(fx - sw * narrow - 1, shoulderY - 2, fx, shoulderY - 2);
    torso.quadraticCurveTo(fx + sw * narrow + 1, shoulderY - 2, fx + sw * narrow, shoulderY + 2);
    torso.lineTo(fx + ww * narrow, waistY - 3);
    torso.lineTo(fx + hemW * narrow, hemY);
    if (o.ragged) {
      for (let i = 4; i >= 0; i--) torso.lineTo(fx - hemW * narrow + (i / 4) * hemW * 2 * narrow, hemY + (i % 2 ? 3 : -1));
    }
    torso.lineTo(fx - hemW * narrow, hemY);
    torso.lineTo(fx - ww * narrow, waistY - 3);
    torso.closePath();
    const coat = o.plated ? mix(cloakTone, '#9aa0aa', 0.15) : o.ragged ? mix(cloakTone, '#7a6a58', 0.35) : cloakTone;
    wash(ctx, torso, coat, opts([fx - sw - 2, shoulderY - 2, sw * 2 + 4, hemY - shoulderY + 3], 0.45));
    if (ring) {
      ctx.save();
      ctx.clip(torso);
      for (let yy = shoulderY; yy < hemY; yy += 2.6) {
        for (let xx = fx - sw; xx < fx + sw; xx += 2.6) {
          ctx.fillStyle = (Math.round(xx + yy) % 2) ? '#a4aab4' : '#6a707a';
          ctx.fillRect(xx, yy, 1.3, 1.3);
        }
      }
      ctx.restore();
      // A surcoat over the mail, in the coat's own colour.
      const tabard = rect(fx - ww * narrow * 0.7, shoulderY + 4, ww * narrow * 1.4, hemY - shoulderY - 4, 2);
      wash(ctx, tabard, back ? shade(cloakTone, -0.1) : cloakTone, opts([fx - ww, shoulderY, ww * 2, hemY - shoulderY], 0.4));
    }
    if (o.plated) {
      for (const k of [0.25, 0.5, 0.75]) line(ctx, curve(fx - sw * narrow * 0.9, shoulderY + (waistY - shoulderY) * k, fx + sw * narrow * 0.9, shoulderY + (waistY - shoulderY) * k, 1.5), '#e4e8ee', 1, 0.5);
      if (!back) {
        const plate = rect(fx - ww * narrow * 0.55, shoulderY + 3, ww * narrow * 1.1, waistY - shoulderY - 2, 3);
        wash(ctx, plate, '#b8bec8', opts([fx - ww, shoulderY, ww * 2, waistY - shoulderY], 0.6));
      }
      for (const sgn of side ? [flip] : [-1, 1]) {
        const pauldron = ellipse(fx + sgn * sw * narrow * 0.85, shoulderY + 2, U(0.085), U(0.06));
        wash(ctx, pauldron, '#b8bec8', opts([fx - sw - 6, shoulderY - 4, sw * 2 + 12, 12], 0.6));
      }
    }
    // A belt, and on a fighting man, studs or a trim.
    if (!o.long || n.outfit === 'robe') {
      wash(ctx, rect(fx - ww * narrow - 0.5, waistY - 4, ww * narrow * 2 + 1, 3.2), n.outfit === 'robe' ? trim : PAL.woodDark, { alpha: 1, edge: 0.3, grainAmt: 0, soft: 0 });
      if (!back && !side) wash(ctx, rect(fx - 2, waistY - 4.4, 4, 4, 1), PAL.gold, { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
    }
    if (o.studs) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = trim;
        ctx.fillRect(fx - sw * 0.6 * narrow + (i % 3) * sw * 0.55 * narrow, shoulderY + 4 + Math.floor(i / 3) * 6, 1.6, 1.6);
      }
    }
    // A fur or a collar at the throat, where the trim shows.
    if (o.cape || n.outfit === 'cloak') {
      const collar = blob(r, fx, shoulderY + 1, sw * narrow + 2, U(0.055), 0.25, 10);
      wash(ctx, collar, mix(trim, cloakDark, 0.35), { alpha: 1, edge: 0.4, grainAmt: 0.35, soft: 0.5 });
    }
  };

  const arms = (front) => {
    const sw = U(b.shoulder);
    const armTone = o.plated ? '#a8aeb8' : ring ? '#8a909c' : shade(cloakTone, -0.08);
    const handY = waistY + U(0.02);
    const sides = side ? [flip * (front ? 1 : -1)] : [-1, 1];
    for (const sgn of sides) {
      const swing = (side ? -s * sgn * flip : s * sgn) * U(0.07);
      const x0 = fx + sgn * (side ? sw * 0.2 : sw);
      const x1 = x0 + (side ? swing * flip : sgn * 1.5);
      const y1 = handY - (side ? 0 : Math.abs(swing) * 0.3);
      const arm = new Path2D();
      arm.moveTo(x0 - 2.8, shoulderY + 2);
      arm.lineTo(x1 - 2.4 + (side ? swing : 0), y1);
      arm.lineTo(x1 + 2.4 + (side ? swing : 0), y1);
      arm.lineTo(x0 + 2.8, shoulderY + 2);
      arm.closePath();
      wash(ctx, arm, side && !front ? shade(armTone, -0.2) : armTone, opts([x0 - 4, shoulderY, 8, y1 - shoulderY], 0.3));
      const hand = ellipse(x1 + (side ? swing : 0), y1 + 1.5, 2.6, 2.6);
      wash(ctx, hand, skin, { alpha: 1, edge: 0.45, grainAmt: 0, soft: 0 });
      if (front && n.weapon !== 'none' && (side || sgn === 1)) weapon(ctx, x1 + (side ? swing : 0), y1 + 1.5, n.weapon, side ? flip : 1);
    }
  };

  const shieldOnArm = (front) => {
    if (!n.shield || n.shield === 'none') return;
    if (back && front) return;
    if (side && !front) return;
    const x = side ? fx + flip * U(0.13) : back ? fx : fx - U(b.shoulder) - 2;
    const y = shoulderY + U(0.18);
    const face = side ? ellipse(x, y, U(0.06), U(0.15)) : ellipse(x, y, U(0.13), U(0.14));
    wash(ctx, face, PAL.wood, opts([x - 10, y - 10, 20, 20], 0.5));
    line(ctx, face, PAL.iron, 2, 0.95);
    if (!side) wash(ctx, ellipse(x, y, 2.6, 2.6), PAL.ironLight, { alpha: 1, edge: 0.4, grainAmt: 0, soft: 0 });
  };

  const head = () => {
    const hr = U(b.head);
    const hx = fx + (side ? flip * 1 : 0);
    const face = ellipse(hx, headY, hr * (side ? 0.92 : 0.95), hr);
    wash(ctx, face, back ? shade(skin, -0.1) : skin, opts([hx - hr, headY - hr, hr * 2, hr * 2], 0.4));
    if (!back) {
      // Eyes, and a little warmth in the cheek.
      if (side) {
        ctx.fillStyle = '#1e1612';
        ctx.fillRect(hx + flip * hr * 0.42 - 0.9, headY - 0.5, 1.9, 2.1);
        glaze(ctx, ellipse(hx + flip * hr * 0.2, headY + hr * 0.4, 2.4, 1.6), skinDark, 0.5);
      } else {
        ctx.fillStyle = '#1e1612';
        for (const dx of [-0.36, 0.36]) ctx.fillRect(hx + dx * hr - 0.9, headY - 0.4, 1.9, 2.2);
        glaze(ctx, ellipse(hx, headY + hr * 0.52, hr * 0.5, 1.4), skinDark, 0.45);
      }
    }
    const style = n.hair;
    if (style === 'helm') {
      const helm = new Path2D();
      helm.moveTo(hx - hr - 1, headY + hr * 0.3);
      helm.quadraticCurveTo(hx - hr - 1, headY - hr - 2, hx, headY - hr - 2);
      helm.quadraticCurveTo(hx + hr + 1, headY - hr - 2, hx + hr + 1, headY + hr * 0.3);
      helm.lineTo(hx + hr + 1, headY - hr * 0.1);
      helm.lineTo(hx - hr - 1, headY - hr * 0.1);
      helm.closePath();
      wash(ctx, helm, '#8f96a2', opts([hx - hr, headY - hr - 2, hr * 2, hr * 2], 0.7));
      if (!back && !side) line(ctx, curve(hx, headY - hr * 0.1, hx, headY + hr * 0.5), '#6a707a', 2, 1);
      return;
    }
    if (style === 'hood') {
      const hood = new Path2D();
      hood.moveTo(hx - hr - 2.5, headY + hr + 2);
      hood.quadraticCurveTo(hx - hr - 3, headY - hr - 4, hx + (side ? -flip * 2 : 0), headY - hr - 3);
      hood.quadraticCurveTo(hx + hr + 3, headY - hr - 4, hx + hr + 2.5, headY + hr + 2);
      if (!back) {
        hood.lineTo(hx + hr * 0.75, headY + hr * 0.8);
        hood.quadraticCurveTo(hx + hr * 0.8, headY - hr * 0.55, hx, headY - hr * 0.6);
        hood.quadraticCurveTo(hx - hr * 0.8, headY - hr * 0.55, hx - hr * 0.75, headY + hr * 0.8);
      }
      hood.closePath();
      wash(ctx, hood, cloakTone, opts([hx - hr - 3, headY - hr - 4, hr * 2 + 6, hr * 2 + 6], 0.4));
      return;
    }
    if (style === 'bald') {
      glaze(ctx, ellipse(hx - hr * 0.3, headY - hr * 0.5, hr * 0.35, hr * 0.2), '#ffffff', 0.25);
      return;
    }
    const capDepth = style === 'crop' ? 0.25 : 0.55;
    const cap = new Path2D();
    if (back) {
      cap.ellipse(hx, headY - 0.5, hr + 0.8, hr + 0.8, 0, 0, Math.PI * 2);
    } else {
      cap.moveTo(hx - hr - 0.8, headY - hr * (1 - capDepth * 1.4) + 1);
      cap.quadraticCurveTo(hx - hr - 1, headY - hr - 1.8, hx, headY - hr - 1.8);
      cap.quadraticCurveTo(hx + hr + 1, headY - hr - 1.8, hx + hr + 0.8, headY - hr * (1 - capDepth * 1.4) + 1);
      cap.quadraticCurveTo(hx + (side ? -flip * hr * 0.4 : 0), headY - hr * (1 - capDepth), hx - hr - 0.8, headY - hr * (1 - capDepth * 1.4) + 1);
      cap.closePath();
    }
    if (style === 'long' || style === 'braid') {
      const fall = new Path2D();
      const len = style === 'long' ? hr * 2.4 : hr * 1.6;
      fall.moveTo(hx - hr - 1, headY - hr * 0.2);
      fall.quadraticCurveTo(hx - hr - 2.5, headY + len * 0.6, hx - hr * 0.6, headY + len);
      fall.lineTo(hx + hr * 0.6, headY + len);
      fall.quadraticCurveTo(hx + hr + 2.5, headY + len * 0.6, hx + hr + 1, headY - hr * 0.2);
      fall.closePath();
      if (back || side) wash(ctx, fall, hair, opts([hx - hr - 3, headY - hr, hr * 2 + 6, len + hr], 0.35));
      else {
        for (const sgn of [-1, 1]) {
          const lock = rect(hx + sgn * (hr + 0.5) - 2.6, headY - hr * 0.3, 5.2, len * 0.9, 2.5);
          wash(ctx, lock, hair, opts([hx - hr - 3, headY - hr, hr * 2 + 6, len], 0.35));
        }
      }
      if (style === 'braid' && (back || side)) {
        for (let i = 0; i < 4; i++) wash(ctx, ellipse(hx - (side ? flip * 2 : 0), headY + len + i * 3.4, 2.4, 2), shade(hair, -0.1), { alpha: 1, edge: 0.5, grainAmt: 0, soft: 0 });
      }
    }
    wash(ctx, cap, hair, opts([hx - hr, headY - hr - 2, hr * 2, hr * 2], 0.5));
    if (p.hairLight) glaze(ctx, ellipse(hx - hr * 0.3, headY - hr * 0.75, hr * 0.45, hr * 0.18), p.hairLight, 0.7);
    if (style === 'bun') wash(ctx, ellipse(hx, headY - hr - 2, hr * 0.45, hr * 0.38), hair, opts([hx - hr, headY - hr * 2, hr * 2, hr], 0.4));
  };

  // Back to front, which depends on which way they face.
  if (back) {
    legs();
    arms(true);
    body();
    shieldOnArm(false);
    head();
    cape();
  } else {
    cape();
    if (side) arms(false);
    legs();
    body();
    shieldOnArm(false);
    head();
    arms(true);
    shieldOnArm(true);
  }
  return c;
}

function weapon(ctx, x, y, kind, dir) {
  const steel = '#c8ccd8';
  if (kind === 'none') return;
  if (kind === 'axe') {
    line(ctx, curve(x, y + 2, x + dir * 2, y - 16), PAL.woodDark, 2.2, 1);
    wash(ctx, poly([[x + dir * 1, y - 16], [x + dir * 8, y - 18], [x + dir * 8, y - 9], [x + dir * 2, y - 11]]), steel, { alpha: 1, edge: 0.6, grainAmt: 0, soft: 0 });
    return;
  }
  if (kind === 'spear') {
    line(ctx, curve(x, y + 6, x + dir * 1, y - 30), PAL.woodDark, 2, 1);
    wash(ctx, poly([[x + dir * 1 - 2, y - 30], [x + dir * 1, y - 37], [x + dir * 1 + 2, y - 30]]), steel, { alpha: 1, edge: 0.6, grainAmt: 0, soft: 0 });
    return;
  }
  // A sword or a dagger, held point down.
  const len = kind === 'dagger' ? 9 : 17;
  line(ctx, curve(x, y + 1, x + dir * 1, y + len), steel, 2.4, 1);
  line(ctx, curve(x - 3.5, y + 1, x + 3.5, y + 1), PAL.gold, 1.8, 1);
}

const cache = new Map();

/** The painted figure for a person, facing `dir`, at `step` of the walk. */
export function personSprite(who, dir, step) {
  const n = normalise(who);
  const key = `${keyOf(n)}|${dir}|${step % 4}`;
  let c = cache.get(key);
  if (!c) {
    c = paintFigure(n, dir, step % 4);
    cache.set(key, c);
    if (cache.size > 900) cache.delete(cache.keys().next().value);
  }
  return c;
}

/** Draws a person with their feet at (x, y) in screen pixels, `scale` screen pixels per painted pixel. */
export function drawPerson(ctx, who, dir, step, x, y, scale) {
  const c = personSprite(who, dir, step);
  ctx.drawImage(c, x - FOOT_X * P * scale, y - FOOT_Y * P * scale, c.width * scale, c.height * scale);
}

export { slab, blob };
