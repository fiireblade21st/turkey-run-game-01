// world.js — the farm the turkey runs through: three stages (farmyard,
// barn, kitchen), the obstacles (fences, ovens with swinging doors,
// carving knives, hay bales to hide behind) and the pickups (corn and
// feathers). Obstacles spawn ahead of the turkey by distance and scroll
// left at the run speed; collisions are plain box overlaps.

import { ESCAPE_DISTANCE, GROUND_Y, PALETTE, POINTS, STAGES } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  return {
    rng: makeRng(seed),
    obstacles: [],
    pickups: [],
    knives: [],
    particles: [],
    floaters: [],
    nextSpawnAt: 2120,
    spawnGap: 520,
    ovenDoor: 0,
  };
}

export function stageIndexFor(distance) {
  if (distance < STAGES[0].until) return 0;
  if (distance < STAGES[1].until) return 1;
  return 2;
}

function spawnPattern(world, distance, stageIndex) {
  const rng = world.rng;
  const roll = rng.next();
  const x = 1320;
  if (stageIndex === 0) {
    if (roll < 0.42) {
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
    } else if (roll < 0.68) {
      world.obstacles.push({ kind: 'hay', x, w: 96, h: 72, passed: false, sway: rng.range(0, 6) });
    } else if (roll < 0.86) {
      // A double fence is a double-jump test: never in the first 150 m,
      // so the player learns the single jump first.
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
      if (distance >= 150) {
        world.obstacles.push({ kind: 'fence', x: x + 140, w: 46, h: 56, passed: false });
      }
    } else {
      world.obstacles.push({ kind: 'hay', x, w: 96, h: 72, passed: false, sway: 0 });
      world.pickups.push({ kind: 'corn', x: x + 150, y: GROUND_Y - 26, bob: rng.range(0, 6) });
    }
  } else if (stageIndex === 1) {
    if (roll < 0.34) {
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
      world.obstacles.push({ kind: 'hay', x: x + 190, w: 96, h: 72, passed: false, sway: 0 });
    } else if (roll < 0.62) {
      world.obstacles.push({ kind: 'oven', x, w: 112, h: 118, passed: false, door: rng.range(0, 2), doorOpen: false });
    } else if (roll < 0.84) {
      world.obstacles.push({ kind: 'hay', x, w: 96, h: 72, passed: false, sway: 0 });
      world.pickups.push({ kind: 'feather', x: x + 170, y: GROUND_Y - 170, bob: rng.range(0, 6) });
    } else {
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
      world.obstacles.push({ kind: 'fence', x: x + 150, w: 46, h: 56, passed: false });
      world.obstacles.push({ kind: 'fence', x: x + 300, w: 46, h: 56, passed: false });
    }
  } else {
    if (roll < 0.36) {
      world.obstacles.push({ kind: 'oven', x, w: 112, h: 118, passed: false, door: rng.range(0, 2), doorOpen: false });
    } else if (roll < 0.58) {
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
      world.obstacles.push({ kind: 'oven', x: x + 230, w: 112, h: 118, passed: false, door: rng.range(0, 2), doorOpen: false });
    } else if (roll < 0.78) {
      world.obstacles.push({ kind: 'hay', x, w: 96, h: 72, passed: false, sway: 0 });
      world.pickups.push({ kind: 'corn', x: x + 160, y: GROUND_Y - 26, bob: rng.range(0, 6) });
    } else {
      world.obstacles.push({ kind: 'fence', x, w: 46, h: 56, passed: false });
      world.pickups.push({ kind: 'feather', x: x + 130, y: GROUND_Y - 180, bob: rng.range(0, 6) });
    }
  }
  // Corn trails keep the run rewarding between obstacles.
  if (rng.chance(0.55)) {
    const n = rng.int(2, 3);
    for (let i = 0; i < n; i++) {
      world.pickups.push({ kind: 'corn', x: x + 240 + i * 70, y: GROUND_Y - 26, bob: rng.range(0, 6) });
    }
  }
}

// The farmer throws a carving knife at the turkey: it flies flat at
// chest height, so DUCK under it. A falling knife in the kitchen lands
// ahead and sticks in the floor as a jumpable spike.
export function throwKnife(world, fromX, fromY, kind) {
  if (kind === 'fall') {
    world.knives.push({ kind: 'fall', x: fromX + 260, y: -30, vy: 0, spin: 0, stuck: false });
  } else {
    // A thrown knife flies flat at chest height, forward from the
    // farmer's hand toward the turkey: standing turkeys get hit,
    // ducking turkeys slip under it. No arc, no guessing.
    world.knives.push({ kind: 'thrown', x: fromX, y: fromY, vx: 700, vy: 0, spin: 0, stuck: false });
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function obstacleBox(ob) {
  return { x: ob.x, y: GROUND_Y - ob.h, w: ob.w, h: ob.h };
}

// Moves the world one frame. Returns events for the main loop:
// 'hit' (with the obstacle), 'corn', 'feather', 'hide' (a hay bale is
// in ducking range), 'stage' (stage changed).
export function updateWorld(world, dt, game, now) {
  const events = [];
  const speed = game.speed;
  const turkey = game.turkey;

  // Spawn by distance so the pattern is the same at any frame rate.
  if (game.distance * 55 + 1320 > world.nextSpawnAt) {
    spawnPattern(world, game.distance, game.stageIndex);
    world.nextSpawnAt = game.distance * 55 + 1320 + world.spawnGap;
    world.spawnGap = Math.max(340, 520 - game.stageIndex * 55 - game.distance * 0.03);
  }

  const dx = speed * dt;
  for (const ob of world.obstacles) {
    ob.x -= dx;
    if (ob.kind === 'oven') {
      ob.door += dt;
      ob.doorOpen = Math.sin(ob.door * 1.6) > 0.25;
      if (ob.doorOpen && world.rng.chance(dt * 22)) {
        world.particles.push({
          x: ob.x - 8,
          y: GROUND_Y - 40,
          vx: -60 - world.rng.range(0, 80),
          vy: -90 - world.rng.range(0, 90),
          life: 0.5,
          kind: 'flame',
        });
      }
    }
  }
  for (const p of world.pickups) p.x -= dx;
  for (const k of world.knives) {
    if (k.kind === 'thrown') {
      k.x += k.vx * dt;
      k.spin += dt * 14;
    } else {
      k.vy += 1900 * dt;
      k.y += k.vy * dt;
      if (k.y > GROUND_Y - 34 && !k.stuck) {
        k.stuck = true;
        k.y = GROUND_Y - 34;
        world.obstacles.push({ kind: 'knife', x: k.x - 10, w: 22, h: 40, passed: false });
      }
    }
  }
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) f.life -= dt;
  world.floaters = world.floaters.filter((f) => f.life > 0);

  // The forest gate at the end of the kitchen.
  if (game.distance >= ESCAPE_DISTANCE - 40 && !world.gateSpawned) {
    world.gateSpawned = true;
  }

  // Collisions with the turkey.
  const tb = turkey.hidden ? null : { x: turkey.x - 26, y: turkey.feetY - (turkey.ducking ? 54 : 96), w: 56, h: turkey.ducking ? 54 : 96 };
  if (tb && now >= turkey.invulnerableUntil) {
    for (const ob of world.obstacles) {
      if (ob.passed) continue;
      // Hay bales are shelter, not danger: the turkey hides behind them.
      if (ob.kind === 'hay') continue;
      const box = obstacleBox(ob);
      // The oven's open door throws heat a little way in front of it.
      if (ob.kind === 'oven' && ob.doorOpen) box.x -= 34, box.w += 34;
      if (boxesOverlap(tb, box)) {
        events.push({ type: 'hit', obstacle: ob });
        ob.passed = true;
        break;
      }
      if (ob.x + ob.w < turkey.x - 30) ob.passed = true;
    }
    for (const k of world.knives) {
      if (k.kind !== 'thrown' || k.x < -60) continue;
      const kb = { x: k.x - 22, y: k.y - 6, w: 44, h: 12 };
      if (boxesOverlap(tb, kb)) {
        events.push({ type: 'hit', obstacle: k });
        k.x = -9999;
        break;
      }
    }
    for (const p of world.pickups) {
      if (p.taken) continue;
      const pb = { x: p.x - 20, y: p.y - 20, w: 40, h: 40 };
      if (boxesOverlap(tb, pb)) {
        p.taken = true;
        events.push({ type: p.kind === 'corn' ? 'corn' : 'feather', pickup: p });
      }
    }
  }

  // Hiding: ducking next to a hay bale slips the turkey behind it.
  if (turkey.ducking && !turkey.hidden) {
    for (const ob of world.obstacles) {
      if (ob.kind !== 'hay') continue;
      if (Math.abs(ob.x + ob.w / 2 - turkey.x) < 85) {
        events.push({ type: 'hide', bale: ob });
        break;
      }
    }
  }

  world.obstacles = world.obstacles.filter((ob) => ob.x > -220);
  world.pickups = world.pickups.filter((p) => !p.taken && p.x > -80);
  world.knives = world.knives.filter((k) => k.x > -120 && k.x < 1450 && k.y < 780);
  return events;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffe9b8', life: 1.1 });
}

export function burstFeathers(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x,
      y,
      vx: world.rng.range(-160, 60),
      vy: world.rng.range(-260, -40),
      life: world.rng.range(0.6, 1.2),
      kind: 'feather',
    });
  }
}

// ------------------------------------------------------------ drawing

export function drawWorld(ctx, game, now) {
  const world = game.world;
  const stage = STAGES[game.stageIndex];

  for (const ob of world.obstacles) {
    if (ob.kind === 'fence') drawFence(ctx, ob);
    else if (ob.kind === 'hay') drawHay(ctx, ob, now);
    else if (ob.kind === 'oven') drawOven(ctx, ob, now);
    else if (ob.kind === 'knife') drawStuckKnife(ctx, ob);
  }
  for (const p of world.pickups) {
    if (p.kind === 'corn') drawCorn(ctx, p, now);
    else drawFeatherPickup(ctx, p, now);
  }
  for (const k of world.knives) {
    if (k.kind === 'thrown') drawThrownKnife(ctx, k);
    else if (!k.stuck) drawFallingKnife(ctx, k);
  }
  for (const pt of world.particles) {
    if (pt.kind === 'flame') {
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 100 * pt.life)}, 20, ${Math.min(1, pt.life * 2)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7 * pt.life + 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255, 243, 214, ${Math.min(1, pt.life)})`;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 8, 4, pt.life * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The forest gate: two pines and a golden arch at the end of the run.
  // It scrolls in from the right edge as the turkey nears 1,800 m.
  if (game.distance >= ESCAPE_DISTANCE - 260) {
    const gx = 1000 + (ESCAPE_DISTANCE - game.distance) * 1.54;
    drawGate(ctx, gx, now);
  }
}

function drawFence(ctx, ob) {
  const y = GROUND_Y - ob.h;
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(ob.x, y, 8, ob.h);
  ctx.fillRect(ob.x + ob.w - 8, y, 8, ob.h);
  ctx.fillStyle = '#a9702f';
  ctx.fillRect(ob.x - 4, y + 8, ob.w + 8, 10);
  ctx.fillRect(ob.x - 4, y + 30, ob.w + 8, 10);
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(ob.x, y, 8, 5);
  ctx.fillRect(ob.x + ob.w - 8, y, 8, 5);
}

function drawHay(ctx, ob, now) {
  const y = GROUND_Y - ob.h;
  const sway = Math.sin(now * 1.4 + ob.sway) * 1.5;
  ctx.fillStyle = PALETTE.hayDark;
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, y + ob.h / 2, ob.w / 2 + 4, ob.h / 2 + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, y + ob.h / 2 - 3, ob.w / 2, ob.h / 2 - 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8832e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(ob.x + 12 + i * 16, y + 12);
    ctx.quadraticCurveTo(ob.x + 16 + i * 16 + sway, y + ob.h / 2, ob.x + 10 + i * 16, y + ob.h - 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIDE', ob.x + ob.w / 2, y - 8);
}

function drawOven(ctx, ob, now) {
  const y = GROUND_Y - ob.h;
  ctx.fillStyle = '#2e2e38';
  ctx.fillRect(ob.x - 6, y - 8, ob.w + 12, ob.h + 8);
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(ob.x, y, ob.w, ob.h);
  ctx.fillStyle = '#5a5a68';
  ctx.fillRect(ob.x, y, ob.w, 16);
  // Knobs.
  ctx.fillStyle = '#e8c95a';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(ob.x + 22 + i * 26, y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The door: swings open on a timer, glowing hot inside.
  const open = ob.doorOpen ? 1 : 0;
  ctx.fillStyle = open ? '#ff9a2a' : '#1c1c22';
  ctx.fillRect(ob.x + 10, y + 26, ob.w - 20, 58);
  if (open) {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(ob.x + 24, y + 80);
    ctx.quadraticCurveTo(ob.x + 32, y + 46, ob.x + 42, y + 80);
    ctx.quadraticCurveTo(ob.x + 54, y + 50, ob.x + 66, y + 80);
    ctx.quadraticCurveTo(ob.x + 80, y + 48, ob.x + 94, y + 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d2e';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', ob.x + ob.w / 2, y - 12);
  }
  ctx.strokeStyle = '#c9c9d6';
  ctx.lineWidth = 3;
  ctx.strokeRect(ob.x + 10, y + 26, ob.w - 20, 58);
  // A turkey-shaped roast warning on the door.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, y + 98, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5f3c1a';
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2 + 20, y + 94, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawStuckKnife(ctx, ob) {
  const y = GROUND_Y - ob.h;
  ctx.save();
  ctx.translate(ob.x + 11, y + ob.h);
  ctx.rotate(0.12);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -ob.h);
  ctx.lineTo(7, -ob.h + 14);
  ctx.lineTo(4, 0);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-7, -ob.h + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, -ob.h - 12, 10, 12);
  ctx.restore();
}

function drawThrownKnife(ctx, k) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.spin);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(30, 0);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-12, -4, 12, 8);
  ctx.restore();
}

function drawFallingKnife(ctx, k) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(0.2);
  ctx.fillStyle = 'rgba(255, 220, 120, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(4, -26);
  ctx.lineTo(0, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(4, -12);
  ctx.lineTo(7, 12);
  ctx.lineTo(-7, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 12, 10, 10);
  ctx.restore();
  // Telegraph: a glint on the ground where it will land.
  ctx.fillStyle = 'rgba(255, 220, 120, 0.5)';
  ctx.beginPath();
  ctx.ellipse(k.x, GROUND_Y + 4, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCorn(ctx, p, now) {
  const bob = Math.sin(now * 3 + p.bob) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.fillStyle = '#3f7a2e';
  ctx.beginPath();
  ctx.ellipse(-8, 6, 6, 14, 0.5, 0, Math.PI * 2);
  ctx.ellipse(8, 6, 6, 14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, -4, 11, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93a';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(i * 6 - 1, -18, 2, 28);
  }
  ctx.restore();
}

function drawFeatherPickup(ctx, p, now) {
  const bob = Math.sin(now * 2.4 + p.bob) * 8;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(Math.sin(now * 1.8 + p.bob) * 0.3);
  ctx.fillStyle = PALETTE.feather;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9b96a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 18);
  ctx.stroke();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.arc(0, 20, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(40, 20, 5, 0.85)';
  ctx.strokeText('+25', p.x, p.y + bob + 38);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('+25', p.x, p.y + bob + 38);
}

function drawGate(ctx, x, now) {
  const sway = Math.sin(now * 1.2) * 2;
  // Pines.
  for (const px of [x - 70, x + 130]) {
    ctx.fillStyle = '#2e5a2e';
    ctx.beginPath();
    ctx.moveTo(px, GROUND_Y - 210);
    ctx.lineTo(px - 42, GROUND_Y - 110);
    ctx.lineTo(px + 42, GROUND_Y - 110);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, GROUND_Y - 170);
    ctx.lineTo(px - 32, GROUND_Y - 80);
    ctx.lineTo(px + 32, GROUND_Y - 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5f3c1a';
    ctx.fillRect(px - 6, GROUND_Y - 82, 12, 82);
  }
  // Golden arch.
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(x + 30, GROUND_Y - 60, 62, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', x + 30, GROUND_Y - 118 + sway);
  ctx.fillText('FREEDOM', x + 30, GROUND_Y - 94 + sway);
}
