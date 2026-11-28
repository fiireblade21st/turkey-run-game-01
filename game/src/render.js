// render.js — everything the player sees: the scrolling autumn
// backgrounds for the three stages, the HUD (score, distance, lives,
// farmer meter), the floating score popups, and the title / caught /
// escaped screens with their canvas buttons. All art is drawn in code.

import { BUTTONS, COPY, ESCAPE_DISTANCE, GROUND_Y, PALETTE, STAGES, VIEW_H, VIEW_W } from './config.js';
import { drawWorld } from './world.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';

export function drawScene(ctx, game, now) {
  drawBackground(ctx, game, now);
  drawGround(ctx, game);
  drawWorld(ctx, game, now);
  drawTurkey(ctx, game.turkey, now, game.time);
  drawFarmer(ctx, game, now);
  drawFloaters(ctx, game);
  drawHud(ctx, game, now);
  if (game.state === 'title') drawTitle(ctx, game, now);
  else if (game.state === 'caught') drawCaught(ctx, game, now);
  else if (game.state === 'escaped') drawEscaped(ctx, game, now);
  if (game.shake > 0) drawShakeVignette(ctx, game);
}

function drawBackground(ctx, game, now) {
  const stage = STAGES[game.stageIndex];
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Low autumn sun.
  const sunX = 1080;
  const sunY = 120;
  ctx.fillStyle = 'rgba(255, 236, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 140, 0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 76, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, two parallax layers.
  ctx.fillStyle = 'rgba(255, 248, 232, 0.85)';
  for (let i = 0; i < 5; i++) {
    const speed = 12 + i * 5;
    const cx = ((i * 340 - game.distance * speed * 0.4) % 1500 + 1500) % 1500 - 110;
    const cy = 60 + (i % 3) * 46;
    cloud(ctx, cx, cy, 1 + (i % 2) * 0.4);
  }

  if (game.stageIndex === 0) drawFarmyard(ctx, game, now);
  else if (game.stageIndex === 1) drawBarn(ctx, game, now);
  else drawKitchen(ctx, game, now);
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 56 * s, y, 24 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawFarmyard(ctx, game, now) {
  // Fence posts and trees scrolling at the back.
  const offset = (game.distance * 55 * 0.5) % 220;
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  for (let x = -offset; x < VIEW_W + 220; x += 220) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 60);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  ctx.fillStyle = '#a9702f';
  ctx.fillRect(0, GROUND_Y - 52, VIEW_W, 6);
  ctx.fillRect(0, GROUND_Y - 30, VIEW_W, 6);

  const treeOff = (game.distance * 55 * 0.3) % 420;
  for (let x = -treeOff; x < VIEW_W + 420; x += 420) {
    drawAutumnTree(ctx, x + 90, GROUND_Y, now);
  }
  // The farmhouse roofline in the far distance.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.moveTo(900, GROUND_Y - 150);
  ctx.lineTo(1020, GROUND_Y - 210);
  ctx.lineTo(1140, GROUND_Y - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(920, GROUND_Y - 150, 200, 150);
}

function drawAutumnTree(ctx, x, baseY, now) {
  const sway = Math.sin(now * 0.9 + x) * 3;
  ctx.fillStyle = '#5f3c1a';
  ctx.fillRect(x - 7 + sway, baseY - 120, 14, 120);
  const colors = ['#d35400', '#e8a13a', '#c0392b'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.arc(x + sway + (i - 1) * 34, baseY - 150 + i * 12, 42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarn(ctx, game, now) {
  // Barn interior: wooden plank walls, a high window, hanging lanterns.
  ctx.fillStyle = '#5f3c1a';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.fillStyle = '#6e4a22';
  for (let y = 0; y < GROUND_Y; y += 46) ctx.fillRect(0, y, VIEW_W, 4);
  ctx.fillStyle = '#fbe3a1';
  ctx.fillRect(140, 90, 180, 130);
  ctx.strokeStyle = '#5f3c1a';
  ctx.lineWidth = 8;
  ctx.strokeRect(140, 90, 180, 130);
  ctx.beginPath();
  ctx.moveTo(230, 90);
  ctx.lineTo(230, 220);
  ctx.moveTo(140, 155);
  ctx.lineTo(320, 155);
  ctx.stroke();
  // Lanterns swaying.
  for (const lx of [560, 900, 1180]) {
    const sway = Math.sin(now * 1.1 + lx) * 6;
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, 64);
    ctx.stroke();
    ctx.fillStyle = '#ffb62e';
    ctx.beginPath();
    ctx.ellipse(lx + sway, 82, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 200, 80, 0.25)';
    ctx.beginPath();
    ctx.arc(lx + sway, 82, 42, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bales stacked at the back.
  ctx.fillStyle = '#c9a13a';
  for (const [bx, by] of [[60, 520], [150, 520], [105, 450], [1120, 520]]) {
    ctx.beginPath();
    ctx.ellipse(bx, by, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchen(ctx, game, now) {
  // Farmhouse kitchen: tiled wall, a window with evening light, shelves.
  ctx.fillStyle = '#e8cfa8';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.strokeStyle = 'rgba(160, 120, 70, 0.4)';
  ctx.lineWidth = 2;
  for (let y = 0; y < GROUND_Y; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  // Window.
  ctx.fillStyle = '#f7a94b';
  ctx.fillRect(120, 80, 220, 170);
  ctx.strokeStyle = '#5f3c1a';
  ctx.lineWidth = 8;
  ctx.strokeRect(120, 80, 220, 170);
  ctx.beginPath();
  ctx.moveTo(230, 80);
  ctx.lineTo(230, 250);
  ctx.moveTo(120, 165);
  ctx.lineTo(340, 165);
  ctx.stroke();
  // Shelf with jars and a pie.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(760, 150, 420, 12);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#b3402f', '#3a5a8c', '#7d9b3a', '#d35400'][i];
    ctx.beginPath();
    ctx.arc(800 + i * 92, 128, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.ellipse(1120, 132, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // A calendar on the wall: THANKSGIVING circled in red.
  ctx.fillStyle = '#fff8e8';
  ctx.fillRect(480, 90, 150, 120);
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 3;
  ctx.strokeRect(480, 90, 150, 120);
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOVEMBER', 555, 116);
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('26', 555, 152);
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(555, 142, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('THANKSGIVING', 555, 192);
}

function drawGround(ctx, game) {
  const stage = STAGES[game.stageIndex];
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 12);
  // Scrolling ground texture: stones and leaves.
  const offset = (game.distance * 55) % 90;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let x = -offset; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.ellipse(x + 30, GROUND_Y + 42, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8a13a';
  for (let x = -offset; x < VIEW_W; x += 130) {
    ctx.save();
    ctx.translate(x + 70, GROUND_Y + 70);
    ctx.rotate(0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Progress tick: the forest gate waits at the right edge of the run.
  const progress = Math.min(1, game.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(40, 20, 5, 0.55)';
  ctx.fillRect(40, VIEW_H - 26, VIEW_W - 80, 8);
  ctx.fillStyle = '#e8a13a';
  ctx.fillRect(40, VIEW_H - 26, (VIEW_W - 80) * progress, 8);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMYARD', 40, VIEW_H - 34);
  ctx.textAlign = 'center';
  ctx.fillText('BARN', VIEW_W / 2, VIEW_H - 34);
  ctx.textAlign = 'right';
  ctx.fillText('FOREST GATE', VIEW_W - 40, VIEW_H - 34);
}

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  for (const f of game.world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = 'bold 22px Georgia, serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(40, 20, 5, 0.85)';
    const fy = f.y - (1.1 - f.life) * 40;
    ctx.strokeText(f.text, f.x, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, fy);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, now) {
  const stage = STAGES[game.stageIndex];
  // Panel.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 16, 14, 430, 92, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`SCORE  ${game.score}`, 32, 46);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${Math.floor(game.distance)} m  •  ${stage.name}`, 32, 76);
  ctx.fillText(`BEST ${Math.floor(game.best)} m`, 32, 98);

  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 490 + i * 44, 52, i < game.lives);
  }

  // Farmer meter: how close the chase is.
  const closeness = 1 - Math.min(1, game.farmer.gap / 265);
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 640, 14, 300, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('FARMER', 656, 36);
  ctx.fillStyle = closeness > 0.66 ? PALETTE.danger : closeness > 0.33 ? '#ffb62e' : PALETTE.safe;
  ctx.fillRect(656, 44, 268 * closeness, 10);
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(656, 44, 268, 10);

  // Mute button.
  const mute = BUTTONS.mute;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.muted ? 'MUTE ×' : 'SOUND ♪', mute.x + mute.w / 2, mute.y + 26);
  ctx.textAlign = 'left';

  // Spotted warning when the farmer is breathing down the turkey's neck.
  if (game.state === 'play' && game.farmer.gap < 95 && game.farmer.mode !== 'search') {
    const pulse = 0.6 + Math.sin(now * 8) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 34px Georgia, serif';
    const label = COPY.spotted;
    const labelW = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(40, 20, 5, 0.78)';
    roundRect(ctx, VIEW_W / 2 - labelW / 2 - 18, 216, labelW + 36, 48, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.danger;
    ctx.textAlign = 'center';
    ctx.fillText(label, VIEW_W / 2, 250);
    ctx.globalAlpha = 1;
  }
  if (game.state === 'play' && game.turkey.ducking && !game.turkey.hidden) {
    const nearHay = game.world.obstacles.some(
      (ob) => ob.kind === 'hay' && Math.abs(ob.x + ob.w / 2 - game.turkey.x) < 120,
    );
    if (nearHay) {
      ctx.fillStyle = '#ffe9b8';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(COPY.hideHint, VIEW_W / 2, 190);
    }
  }
  if (game.state === 'play' && game.turkey.hidden) {
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('…shhh. He is looking for you…', VIEW_W / 2, 150);
  }
}

function drawHeart(ctx, x, y, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = full ? '#ff4d6a' : 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -4, -8, -14, 0, -6);
  ctx.bezierCurveTo(8, -14, 16, -4, 0, 10);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, button, label, now) {
  const pulse = 1 + Math.sin(now * 3) * 0.02;
  ctx.save();
  ctx.translate(button.x + button.w / 2, button.y + button.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -button.w / 2, -button.h / 2, button.w, button.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 3;
  roundRect(ctx, -button.w / 2 + 3, -button.h / 2 + 3, button.w - 6, button.h - 6, 11);
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 2);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(20, 8, 2, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, game, now) {
  dimScreen(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.shadowColor = '#c0392b';
  ctx.shadowBlur = 24;
  ctx.fillText(COPY.title, VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffb62e';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(COPY.subtitle, VIEW_W / 2, 268);
  ctx.fillStyle = '#fff8e8';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(COPY.tagline, VIEW_W / 2, 330);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(COPY.controls, VIEW_W / 2, 400);
  ctx.fillText(COPY.controls2, VIEW_W / 2, 432);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('Corn +10   •   Feather +25   •   Duck under thrown knives   •   Jump the oven', VIEW_W / 2, 480);
  drawButton(ctx, BUTTONS.start, COPY.startLabel, now);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
  ctx.fillText('or press SPACE', VIEW_W / 2, 648);
}

function endPanel(ctx, title, titleColor, line, game, now) {
  dimScreen(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 18;
  ctx.fillText(title, VIEW_W / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8e8';
  ctx.font = '24px Georgia, serif';
  ctx.fillText(line, VIEW_W / 2, 280);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`SCORE  ${game.score}`, VIEW_W / 2, 360);
  ctx.font = '26px Georgia, serif';
  ctx.fillText(`Distance  ${Math.floor(game.distance)} m   •   Best  ${Math.floor(game.best)} m`, VIEW_W / 2, 408);
  ctx.fillText(`Corn ${game.corn}   •   Feathers ${game.feathers}   •   Stage reached: ${STAGES[game.stageIndex].name}`, VIEW_W / 2, 452);
  drawButton(ctx, BUTTONS.restart, COPY.restartLabel, now);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
  ctx.fillText('or press R', VIEW_W / 2, 652);
}

function drawCaught(ctx, game, now) {
  endPanel(ctx, COPY.caughtTitle, PALETTE.danger, COPY.caughtLine, game, now);
}

function drawEscaped(ctx, game, now) {
  endPanel(ctx, COPY.escapedTitle, PALETTE.safe, COPY.escapedLine, game, now);
}

function drawShakeVignette(ctx, game) {
  const a = Math.min(0.5, game.shake * 0.5);
  const grad = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32,
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75,
  );
  grad.addColorStop(0, 'rgba(255, 40, 20, 0)');
  grad.addColorStop(1, `rgba(255, 40, 20, ${a})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
