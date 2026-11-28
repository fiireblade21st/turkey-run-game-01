// turkey.js — the player: a plump brown turkey who runs, jumps
// (twice in the air), ducks, and hides behind hay bales. The turkey's
// screen x never moves; the world scrolls past instead. All art is drawn
// in code with canvas shapes.

import { GROUND_Y, PALETTE, TURKEY_X, TUNE } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY_X,
    feetY: GROUND_Y,
    vy: 0,
    onGround: true,
    jumpsUsed: 0,
    ducking: false,
    hidden: false,
    hideBale: null,
    invulnerableUntil: 0,
    runPhase: 0,
    squash: 0,
    flap: 0,
  };
}

// The turkey's collision box. Ducking halves the height; hiding removes it.
export function turkeyBox(turkey) {
  if (turkey.hidden) return null;
  const height = turkey.ducking ? 54 : 96;
  return {
    x: turkey.x - 26,
    y: turkey.feetY - height,
    w: 56,
    h: height,
  };
}

export function updateTurkey(turkey, dt, input, now, frozen) {
  if (frozen) return;
  turkey.ducking = input.duckHeld() && turkey.onGround && !turkey.hidden;

  if (input.jumpPressed()) {
    if (turkey.hidden) {
      // Hop out of the hay bale and run on.
      turkey.hidden = false;
      turkey.hideBale = null;
    } else if (turkey.onGround || turkey.jumpsUsed < 2) {
      const first = turkey.onGround;
      turkey.vy = first ? -TUNE.jumpSpeed : -TUNE.doubleJumpSpeed;
      turkey.onGround = false;
      turkey.jumpsUsed = first ? 1 : 2;
      turkey.flap = 1;
      turkey.squash = -0.18;
      return 'jump';
    }
  }

  turkey.vy += TUNE.gravity * dt;
  turkey.feetY += turkey.vy * dt;
  if (turkey.feetY >= GROUND_Y) {
    const hardLanding = !turkey.onGround && turkey.vy > 500;
    turkey.feetY = GROUND_Y;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.jumpsUsed = 0;
    if (hardLanding) return 'land';
  }
  if (turkey.onGround) turkey.runPhase += dt * 13;
  turkey.flap = Math.max(0, turkey.flap - dt * 3);
  turkey.squash += (0 - turkey.squash) * Math.min(1, dt * 8);
  return null;
}

export function drawTurkey(ctx, turkey, now, time) {
  if (turkey.hidden) return;
  const blink = turkey.invulnerableUntil > now && Math.floor(now * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const x = turkey.x;
  const feetY = turkey.feetY;
  const run = Math.sin(turkey.runPhase);
  const air = !turkey.onGround;
  const duck = turkey.ducking;
  const stretch = 1 + turkey.squash;
  const squashX = 1 - turkey.squash * 0.6;

  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(squashX, stretch);

  // Shadow on the ground.
  ctx.fillStyle = 'rgba(40, 20, 5, 0.25)';
  const shadowW = air ? 34 : 52;
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y - feetY + 6, shadowW, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyY = duck ? -26 : -46;
  const bodyR = duck ? 30 : 34;

  // Tail feathers fanning behind.
  const tailColors = ['#c0392b', '#e8a13a', '#8a5a2b', '#d35400', '#a93226'];
  for (let i = 0; i < 5; i++) {
    const angle = -0.9 + i * 0.42;
    ctx.save();
    ctx.translate(-26, bodyY - 6);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyCream;
    ctx.beginPath();
    ctx.ellipse(-28, 0, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: pumping when running, tucked when airborne, folded when ducking.
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (duck) {
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + 18);
    ctx.lineTo(-14, -2);
    ctx.moveTo(8, bodyY + 18);
    ctx.lineTo(14, -2);
    ctx.stroke();
  } else if (air) {
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + 20);
    ctx.lineTo(-12, 2);
    ctx.moveTo(8, bodyY + 20);
    ctx.lineTo(16, -2);
    ctx.stroke();
  } else {
    const a = run * 14;
    const b = -run * 14;
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + 20);
    ctx.lineTo(-8 + a, -2);
    ctx.moveTo(8, bodyY + 20);
    ctx.lineTo(8 + b, -2);
    ctx.stroke();
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath();
    ctx.ellipse(-8 + a, -2, 9, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(8 + b, -2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyR + 6, bodyR - 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, bodyY + 8, bodyR - 4, bodyR - 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping on a jump.
  const wingLift = turkey.flap * -18 + (air ? -6 : run * 2);
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, bodyY + wingLift * 0.4, 22, 12, -0.4 + turkey.flap * -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head, lower when ducking.
  const headY = duck ? bodyY - 18 : bodyY - 44;
  const headX = 24;
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(14, bodyY - 8);
  ctx.quadraticCurveTo(26, bodyY - 24, headX, headY + 8);
  ctx.stroke();

  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 3);
  ctx.lineTo(headX + 26, headY + 3);
  ctx.lineTo(headX + 9, headY + 8);
  ctx.closePath();
  ctx.fill();
  // Wattle and snood.
  ctx.fillStyle = PALETTE.turkeyRed;
  ctx.beginPath();
  ctx.ellipse(headX + 12, headY + 11, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 16, headY - 11, 3, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye, wide with panic.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 4, headY - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(headX + 6, headY - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}
