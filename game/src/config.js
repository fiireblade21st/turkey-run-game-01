// config.js — every tunable number for TURKEY RUN in one place.
// The turkey runs right, from the farmyard, through the barn, into the
// farmhouse kitchen, and out to the forest gate. Distance is in metres.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;
export const TURKEY_X = 320;
export const ESCAPE_DISTANCE = 1800;
export const START_LIVES = 3;

// Physics and pacing for the turkey.
export const TUNE = {
  gravity: 2200,
  jumpSpeed: 880,
  doubleJumpSpeed: 780,
  baseSpeed: 300,
  topSpeed: 600,
  speedPerMetre: 0.16,
  metresPerPixel: 1 / 55,
  invulnerableSeconds: 1.6,
  hitSlowSeconds: 0.55,
};

// The farmer's chase. Gap is measured in pixels behind the turkey.
export const FARMER = {
  cruiseGap: 175,
  maxGap: 265,
  minGap: 0,
  catchGap: 14,
  driftPerSecond: 20,
  hitLunge: 60,
  cornPushback: 12,
  hideResetGap: 215,
  searchSeconds: 1.5,
  cornerGap: 118,
  throwEveryYard: 4.2,
  throwEveryBarn: 3.4,
  throwEveryKitchen: 2.6,
};

// The three stages of the escape, in order.
export const STAGES = [
  { name: 'FARMYARD', until: 600, skyTop: '#f7a94b', skyBottom: '#fbe3a1', ground: '#a9702f', grass: '#7d9b3a' },
  { name: 'BARN', until: 1200, skyTop: '#8a5a30', skyBottom: '#c98d4e', ground: '#6e4a22', grass: '#8a6a35' },
  { name: 'KITCHEN', until: 1800, skyTop: '#e8b04b', skyBottom: '#f6d9a0', ground: '#9c6b3f', grass: '#b98a4a' },
];

// Autumn palette shared by every drawing routine.
export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5f3c1a',
  turkeyGold: '#e8a13a',
  turkeyRed: '#c0392b',
  turkeyCream: '#f6e3c0',
  farmerShirt: '#b3402f',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#f0c297',
  farmerHat: '#e8c95a',
  ovenBody: '#4a4a55',
  ovenHot: '#ff7a1a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#6b4423',
  hay: '#e8c95a',
  hayDark: '#c9a13a',
  corn: '#ffd94a',
  feather: '#fff3d6',
  hudPanel: 'rgba(40, 20, 5, 0.72)',
  hudText: '#ffe9b8',
  danger: '#ff4d2e',
  safe: '#7ddb6a',
};

// Points for everything the turkey can collect or survive.
export const POINTS = {
  corn: 10,
  feather: 25,
  stageBonus: 150,
  metre: 1,
};

// The buttons drawn on the canvas menus (x, y, w, h in canvas pixels).
export const BUTTONS = {
  start: { x: 490, y: 545, w: 300, h: 72 },
  restart: { x: 490, y: 555, w: 300, h: 72 },
  mute: { x: 1140, y: 14, w: 126, h: 40 },
};

// Fixed copy for the screens, so the words are the same in play and in shots.
export const COPY = {
  title: 'TURKEY RUN',
  subtitle: 'Escape Thanksgiving!',
  tagline: 'The farmer wants you for dinner. Run, jump, duck and hide — reach the forest gate.',
  controls: 'SPACE / UP / CLICK — jump (twice for a double jump)    DOWN / S — duck & hide behind hay',
  controls2: 'M — sound on/off      R — restart',
  caughtTitle: 'CAUGHT!',
  caughtLine: 'The farmer got his Thanksgiving dinner…',
  escapedTitle: 'ESCAPED!',
  escapedLine: 'You made it to the forest. Happy Thanksgiving — somewhere else!',
  startLabel: 'START RUN',
  restartLabel: 'RUN AGAIN',
  spotted: "HE'S RIGHT BEHIND YOU!",
  hideHint: 'HOLD DOWN TO HIDE!',
};
