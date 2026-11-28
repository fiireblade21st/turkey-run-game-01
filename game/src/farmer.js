// farmer.js — the chasing farmer. He runs behind the turkey and his gap
// is the game's real health bar: obstacles and slow feet let him close
// in, corn pushes him back. He has three moods: CHASE (run him down),
// SEARCH (the turkey vanished behind hay — he stops, scratches his head
// and looks around), and CORNER (in the kitchen he throws carving knives
// and sprints). All art is drawn in code.

import { FARMER, GROUND_Y, PALETTE } from './config.js';

export function createFarmer() {
  return {
    gap: FARMER.cruiseGap,
    mode: 'chase',
    modeTimer: 0,
    throwTimer: 3.0,
    runPhase: 0,
    armSwing: 0,
    knifeInHand: false,
    searchLook: 1,
  };
}

// Returns events the main loop should act on: 'throw' when a knife leaves
// his hand, 'caught' when his gap closes to nothing.
export function updateFarmer(farmer, dt, game, now) {
  const turkey = game.turkey;
  farmer.runPhase += dt * (game.speed / 28);
  farmer.armSwing += dt * 9;

  if (farmer.mode === 'search') {
    farmer.modeTimer -= dt;
    farmer.searchLook = Math.sin(now * 2.2) > 0 ? 1 : -1;
    if (farmer.modeTimer <= 0) {
      farmer.mode = 'chase';
      farmer.gap = FARMER.hideResetGap;
      return 'gaveUp';
    }
    return null;
  }

  const stageIndex = game.stageIndex;
  const targetGap = stageIndex >= 2 ? FARMER.cornerGap : FARMER.cruiseGap;

  if (turkey.hidden) {
    // The turkey ducked behind hay: sprint to the bale, then search it.
    const bale = turkey.hideBale;
    const baleGap = bale ? turkey.x - bale.x + 70 : 40;
    farmer.gap += (baleGap - farmer.gap) * Math.min(1, dt * 6);
    if (Math.abs(farmer.gap - baleGap) < 12) {
      farmer.mode = 'search';
      farmer.modeTimer = FARMER.searchSeconds;
      return 'searching';
    }
    return null;
  }

  // Drift back toward the cruising gap; a clean run slowly opens it.
  const drift = targetGap - farmer.gap;
  farmer.gap += Math.sign(drift) * Math.min(Math.abs(drift), FARMER.driftPerSecond * dt);

  if (farmer.gap <= FARMER.catchGap) return 'caught';

  // Corner behaviour: in the kitchen he throws knives more often.
  // Telegraph: he raises the knife for the last stretch before he
  // throws, so the turkey has time to duck.
  if (farmer.throwTimer < 0.6 && game.distance > 120) farmer.knifeInHand = true;
  farmer.throwTimer -= dt;
  if (farmer.throwTimer <= 0 && game.distance > 120) {
    farmer.throwTimer =
      stageIndex === 0 ? FARMER.throwEveryYard : stageIndex === 1 ? FARMER.throwEveryBarn : FARMER.throwEveryKitchen;
    farmer.knifeInHand = true;
    return 'throw';
  }
  return null;
}

export function farmerX(game) {
  return game.turkey.x - game.farmer.gap;
}

export function drawFarmer(ctx, game, now) {
  const farmer = game.farmer;
  const x = farmerX(game);
  if (x < -160) return; // Off the left edge: still chasing, just unseen.
  const feetY = GROUND_Y;
  const run = Math.sin(farmer.runPhase);
  const close = farmer.gap < 95;
  const searching = farmer.mode === 'search';

  ctx.save();
  ctx.translate(x, feetY);

  // Shadow.
  ctx.fillStyle = 'rgba(40, 20, 5, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const legA = run * 16;
  const legB = -run * 16;

  // Legs: blue overalls, brown boots, pumping hard.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-8 + legA, -4);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 + legB, -4);
  ctx.stroke();
  ctx.fillStyle = '#4a2f16';
  ctx.beginPath();
  ctx.ellipse(-8 + legA, -4, 11, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + legB, -4, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso: red plaid shirt under overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -78, 30, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -92);
  ctx.lineTo(24, -66);
  ctx.moveTo(-24, -66);
  ctx.lineTo(24, -92);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-20, -96, 40, 34);
  ctx.fillStyle = '#e8c95a';
  ctx.fillRect(-20, -96, 40, 4);
  ctx.fillRect(-3, -96, 6, 34);

  // Arms pumping; one holds a carving knife when he is about to throw.
  const swing = Math.sin(farmer.armSwing) * 12;
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-22, -88);
  ctx.lineTo(-34, -62 + swing);
  ctx.moveTo(22, -88);
  ctx.lineTo(34, -62 - swing);
  ctx.stroke();
  if (farmer.knifeInHand) {
    ctx.save();
    ctx.translate(34, -62 - swing);
    ctx.rotate(-0.7);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-10, -4, 11, 8);
    ctx.restore();
  }

  // Head: pink, furious, moustached.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(4, -122, 17, 0, Math.PI * 2);
  ctx.fill();
  // Angry brows.
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -130);
  ctx.lineTo(12, -126);
  ctx.moveTo(20, -126);
  ctx.lineTo(12, -130);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(8, -124, 2, 0, Math.PI * 2);
  ctx.arc(16, -124, 2, 0, Math.PI * 2);
  ctx.fill();
  // Moustache.
  ctx.fillStyle = '#7a5a30';
  ctx.beginPath();
  ctx.ellipse(12, -112, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shouting mouth.
  ctx.fillStyle = '#5a1a10';
  ctx.beginPath();
  ctx.ellipse(12, -106, 5, close ? 6 : 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(4, -134, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -140, 14, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3402f';
  ctx.fillRect(-10, -142, 28, 4);

  ctx.restore();

  // Feedback bubbles: "!" when he is close, "?" while he searches.
  if (searching) {
    drawBubble(ctx, x + 30, feetY - 178, '?', '#ffe9b8');
  } else if (close) {
    drawBubble(ctx, x + 30, feetY - 178, '!', PALETTE.danger);
  }
}

function drawBubble(ctx, x, y, mark, color) {
  ctx.fillStyle = '#fff8e8';
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 16);
  ctx.lineTo(x - 2, y + 30);
  ctx.lineTo(x + 4, y + 15);
  ctx.closePath();
  ctx.fillStyle = '#fff8e8';
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mark, x, y + 1);
}
