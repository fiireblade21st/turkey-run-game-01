// shots.js — deterministic states for screenshots. A ?shot= URL renders
// one fixed, good-looking moment with a seeded world, so repeated loads
// look identical: the title screen, a mid-run chase with the farmer
// close behind, an oven and a knife in frame, and the escaped end screen.

import { ESCAPE_DISTANCE, GROUND_Y, POINTS, STAGES } from './config.js';
import { createWorld } from './world.js';

export const SHOT_NAMES = ['title', 'play', 'chase', 'end'];

export function applyShot(game, shot, seed) {
  game.rngSeed = seed;
  game.world = createWorld(seed);
  game.world.obstacles = [];
  game.world.pickups = [];
  game.world.knives = [];
  game.world.particles = [];
  game.world.floaters = [];
  game.shake = 0;

  if (shot === 'title') {
    game.state = 'title';
    game.score = 0;
    game.distance = 0;
    game.lives = 3;
    game.best = 0;
    game.stageIndex = 0;
    game.speed = 0;
    game.turkey.feetY = GROUND_Y;
    game.turkey.onGround = true;
    game.turkey.hidden = false;
    game.farmer.gap = 190;
    game.farmer.mode = 'chase';
    // A quiet farmyard behind the title: a fence, a hay bale, corn.
    game.world.obstacles.push({ kind: 'fence', x: 860, w: 46, h: 56, passed: true });
    game.world.obstacles.push({ kind: 'hay', x: 1020, w: 96, h: 72, passed: true, sway: 0 });
    game.world.pickups.push({ kind: 'corn', x: 760, y: GROUND_Y - 26, bob: 0 });
    game.world.pickups.push({ kind: 'corn', x: 700, y: GROUND_Y - 26, bob: 2 });
    return;
  }

  if (shot === 'play' || shot === 'chase') {
    game.state = 'play';
    game.score = 1250;
    game.distance = shot === 'chase' ? 1420 : 950;
    game.stageIndex = shot === 'chase' ? 2 : 1;
    game.lives = 2;
    game.best = 1500;
    game.speed = shot === 'chase' ? 560 : 480;
    game.corn = 34;
    game.feathers = 3;
    game.turkey.feetY = shot === 'chase' ? GROUND_Y - 120 : GROUND_Y;
    game.turkey.onGround = shot !== 'chase';
    game.turkey.vy = shot === 'chase' ? -220 : 0;
    game.turkey.ducking = false;
    game.turkey.hidden = false;
    game.turkey.runPhase = 1.2;
    game.farmer.gap = shot === 'chase' ? 62 : 108;
    game.farmer.mode = 'chase';
    game.farmer.runPhase = 0.7;
    game.farmer.knifeInHand = shot === 'chase';
    // The money shot: an open oven ahead, a thrown knife mid-air, corn
    // to grab, and a hay bale to hide behind.
    game.world.obstacles.push({ kind: 'oven', x: 760, w: 112, h: 118, passed: false, door: 1.1, doorOpen: true });
    game.world.obstacles.push({ kind: 'hay', x: 1080, w: 96, h: 72, passed: false, sway: 0 });
    if (shot === 'chase') {
      game.world.obstacles.push({ kind: 'fence', x: 560, w: 46, h: 56, passed: false });
    }
    game.world.knives.push({ kind: 'thrown', x: 520, y: GROUND_Y - 70, vx: 700, vy: 0, spin: 0.6, stuck: false });
    game.world.pickups.push({ kind: 'corn', x: 640, y: GROUND_Y - 26, bob: 0 });
    game.world.pickups.push({ kind: 'corn', x: 700, y: GROUND_Y - 26, bob: 2 });
    game.world.pickups.push({ kind: 'feather', x: 980, y: GROUND_Y - 170, bob: 1 });
    game.world.particles.push({ x: 752, y: GROUND_Y - 40, vx: -60, vy: -120, life: 0.5, kind: 'flame' });
    game.world.floaters.push({ x: 640, y: GROUND_Y - 90, text: '+10', color: '#ffe9b8', life: 0.9 });
    return;
  }

  if (shot === 'end') {
    game.state = 'escaped';
    game.score = 2140;
    game.distance = ESCAPE_DISTANCE;
    game.best = ESCAPE_DISTANCE;
    game.stageIndex = 2;
    game.lives = 2;
    game.corn = 61;
    game.feathers = 5;
    game.speed = 0;
    game.turkey.feetY = GROUND_Y;
    game.turkey.onGround = true;
    game.turkey.hidden = false;
    game.farmer.gap = 420;
    game.farmer.mode = 'chase';
    game.world.obstacles.push({ kind: 'hay', x: 400, w: 96, h: 72, passed: true, sway: 0 });
    game.world.pickups.push({ kind: 'corn', x: 760, y: GROUND_Y - 26, bob: 0 });
    return;
  }

  // Unknown ?shot=: fall back to the title.
  applyShot(game, 'title', seed);
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !SHOT_NAMES.includes(shot)) return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export { POINTS, STAGES };
