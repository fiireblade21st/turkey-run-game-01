// main.js — TURKEY RUN's game loop and state machine. Title, run, caught
// and escaped states; the HUD numbers; the farmer's catch; the oven and
// knife hits; the hide-and-search beat; and the deterministic ?shot=
// states for screenshots. Wires input, audio, turkey, farmer, world and
// render together and nothing else.

import { BUTTONS, COPY, ESCAPE_DISTANCE, FARMER, GROUND_Y, POINTS, START_LIVES, STAGES, TUNE } from './config.js';
import { Input, insideButton } from './input.js';
import { SoundBank } from './audio.js';
import { createTurkey, drawTurkey, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { addFloater, burstFeathers, createWorld, drawWorld, stageIndexFor, throwKnife, updateWorld } from './world.js';
import { drawScene } from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();

function freshGame(seed) {
  return {
    state: 'title',
    time: 0,
    now: 0,
    distance: 0,
    score: 0,
    lives: START_LIVES,
    best: 0,
    corn: 0,
    feathers: 0,
    speed: 0,
    stageIndex: 0,
    shake: 0,
    muted: false,
    slowUntil: 0,
    turkey: createTurkey(),
    farmer: createFarmer(),
    world: createWorld(seed),
    rngSeed: seed,
    shotMode: null,
  };
}

let game = freshGame((Date.now() % 100000) | 0);
let lastTimestamp = 0;

function runSpeed() {
  if (game.turkey.hidden) return 0;
  const base = Math.min(TUNE.topSpeed, TUNE.baseSpeed + game.distance * TUNE.speedPerMetre);
  const slowed = game.now < game.slowUntil ? 0.45 : 1;
  return base * slowed;
}

function startRun() {
  const best = game.best;
  const muted = game.muted;
  const seed = (Date.now() % 100000) | 0;
  game = freshGame(seed);
  game.best = best;
  game.muted = muted;
  game.state = 'play';
  sounds.ensure();
  sounds.gobble();
  sounds.startMusic();
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.best = Math.max(game.best, game.distance);
  game.speed = 0;
  sounds.stopMusic();
  if (escaped) {
    sounds.escapeFanfare();
    burstFeathers(game.world, game.turkey.x, game.turkey.feetY - 60, 26);
  } else {
    sounds.caughtTune();
  }
}

function loseLife(reason) {
  game.lives -= 1;
  game.turkey.invulnerableUntil = game.now + TUNE.invulnerableSeconds;
  game.slowUntil = game.now + TUNE.hitSlowSeconds;
  game.farmer.gap = Math.max(20, game.farmer.gap - FARMER.hitLunge);
  game.shake = 1;
  sounds.thud();
  burstFeathers(game.world, game.turkey.x, game.turkey.feetY - 50, 8);
  addFloater(game.world, game.turkey.x, game.turkey.feetY - 130, reason, '#ff8a7a');
  if (game.lives <= 0) endRun(false);
}

function handleWorldEvents(events) {
  for (const event of events) {
    if (event.type === 'hit') {
      const label = event.obstacle.kind === 'oven' ? 'OUCH! THE OVEN!' : event.obstacle.kind === 'thrown' ? 'KNIFE!' : 'OUCH!';
      loseLife(label);
    } else if (event.type === 'corn') {
      game.score += POINTS.corn;
      game.corn += 1;
      game.farmer.gap = Math.min(FARMER.maxGap, game.farmer.gap + FARMER.cornPushback);
      sounds.cluck();
      addFloater(game.world, event.pickup.x, event.pickup.y - 30, `+${POINTS.corn}`, '#ffe9b8');
    } else if (event.type === 'feather') {
      game.score += POINTS.feather;
      game.feathers += 1;
      sounds.featherChime();
      addFloater(game.world, event.pickup.x, event.pickup.y - 30, `+${POINTS.feather}`, '#fff3d6');
    } else if (event.type === 'hide') {
      game.turkey.hidden = true;
      game.turkey.hideBale = event.bale;
      sounds.hideRustle();
    }
  }
}

function updatePlay(dt) {
  game.speed = runSpeed();
  game.distance += (game.speed * dt) * TUNE.metresPerPixel;
  game.score += game.speed * dt * TUNE.metresPerPixel * POINTS.metre;

  const nextStage = stageIndexFor(game.distance);
  if (nextStage !== game.stageIndex) {
    game.stageIndex = nextStage;
    game.score += POINTS.stageBonus;
    addFloater(game.world, 640, 220, `${STAGES[nextStage].name}  +${POINTS.stageBonus}`, '#ffb62e');
    sounds.gobble();
  }

  const turkeyEvent = updateTurkey(game.turkey, dt, input, game.now, false);
  if (turkeyEvent === 'jump') sounds.jump();
  if (turkeyEvent === 'land') {
    sounds.land();
    game.turkey.squash = 0.14;
  }

  const farmerEvent = updateFarmer(game.farmer, dt, game, game.now);
  if (farmerEvent === 'throw') {
    game.farmer.knifeInHand = false;
    throwKnife(game.world, game.turkey.x - game.farmer.gap + 40, GROUND_Y - 70, 'thrown');
    sounds.knifeWhizz();
    if (game.stageIndex === 2 && Math.random() < 0.5) {
      throwKnife(game.world, game.turkey.x, 0, 'fall');
    }
  } else if (farmerEvent === 'searching') {
    sounds.spotted();
  } else if (farmerEvent === 'gaveUp') {
    game.turkey.hidden = false;
    game.turkey.hideBale = null;
    sounds.gobble();
    addFloater(game.world, game.turkey.x + 120, game.turkey.feetY - 150, 'PHEW!', '#7ddb6a');
  } else if (farmerEvent === 'caught') {
    loseLife('CAUGHT!');
    if (game.state === 'play') game.farmer.gap = FARMER.hideResetGap;
  }

  const events = updateWorld(game.world, dt, game, game.now);
  handleWorldEvents(events);

  if (game.state === 'play' && game.distance >= ESCAPE_DISTANCE) {
    endRun(true);
  }
  game.shake = Math.max(0, game.shake - dt * 2.2);
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    sounds.ensure();
    if (insideButton(click, BUTTONS.mute)) {
      game.muted = sounds.setMuted(!game.muted);
      sounds.click();
      continue;
    }
    if (game.state === 'title' && insideButton(click, BUTTONS.start)) {
      sounds.click();
      startRun();
    } else if ((game.state === 'caught' || game.state === 'escaped') && insideButton(click, BUTTONS.restart)) {
      sounds.click();
      startRun();
    } else if (game.state === 'play') {
      // Clicking the scene jumps, like tapping on a phone.
      input.pressed.add('Space');
    }
  }
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 0.016);
  lastTimestamp = timestamp;
  game.now += dt;
  game.time += dt;

  if (input.mutePressed()) {
    game.muted = sounds.setMuted(!game.muted);
  }
  handleClicks();

  if (game.shotMode) {
    // Screenshot mode: a fixed state, rendered every frame, never updated.
    drawScene(ctx, game, game.shotMode.seed * 0.7 + 1.3);
    input.endFrame();
    return;
  }

  if (game.state === 'title') {
    if (input.actionPressed()) {
      sounds.ensure();
      startRun();
    }
    // The farmyard idles behind the title: a slow drift, no danger, and
    // the distance barely creeps so the stage never changes up here.
    game.distance += 0.4 * dt;
    game.world.obstacles.forEach((ob) => (ob.x -= 12 * dt));
  } else if (game.state === 'play') {
    updatePlay(dt);
  } else if (input.restartPressed() || input.actionPressed()) {
    sounds.ensure();
    startRun();
  }

  drawScene(ctx, game, game.now);
  input.endFrame();
}

// Deterministic screenshot states (?shot=title|play|chase|end&seed=1).
const shot = shotFromUrl();
if (shot) {
  game.shotMode = shot;
  applyShot(game, shot.shot, shot.seed);
}

// A handle for playtesting and for the hosted page: never used by the game.
window.__turkeyRun = {
  game: () => game,
  start: startRun,
  state: () => game.state,
  copy: COPY,
};

requestAnimationFrame(frame);
