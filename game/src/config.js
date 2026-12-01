// Ember Isle — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;

// One full day (dawn to dawn) lasts this long in real seconds.
export const DAY_LENGTH = 150;

// timeOfDay runs 0..1: 0.00 dawn, 0.25 noon, 0.50 dusk, 0.75 midnight.
export const DAY_START = 0.06;

export const PLAYER = {
  radius: 16,
  speed: 205,
  gatherRange: 74,
  attackRange: 62,
  attackArc: 1.15,
  attackCooldown: 0.42,
  gatherTime: 0.85,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 100 / 165,
  starveDamage: 2.2,
  regenNearFire: 2.4,
  regenWellFed: 1.1,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  nightSpeed: 158,
  hp: 3,
  bite: 11,
  biteCooldown: 1.1,
  spawnInterval: 9,
  maxPack: 5,
  meatDrop: 1,
  fireKeepOut: 150,
};

export const RESOURCE = {
  tree: { hp: 3, yield: { wood: 3 }, respawn: 45, size: 30 },
  rock: { hp: 3, yield: { stone: 2 }, respawn: 60, size: 26 },
  bush: { hp: 2, yield: { berry: 3 }, respawn: 40, size: 24 },
  grass: { hp: 1, yield: { fiber: 2 }, respawn: 25, size: 20 },
};

export const BUILD = {
  campfire: { name: 'Campfire', cost: { wood: 5, stone: 3 }, light: 190, desc: 'Light + cook + wolves keep away' },
  wall: { name: 'Palisade', cost: { wood: 4 }, desc: 'Blocks wolves' },
  shelter: { name: 'Lean-to', cost: { wood: 8, fiber: 4 }, desc: 'Rest here to heal (E)' },
};

export const CRAFT = {
  torch: { name: 'Torch', cost: { wood: 2, fiber: 1 }, light: 120 },
};

export const FOOD = {
  berry: { hunger: 22, health: 2 },
  cooked: { hunger: 46, health: 6 },
  raw: { hunger: 8, health: -2 },
};

export const ITEMS = ['wood', 'stone', 'berry', 'fiber', 'raw', 'cooked', 'torch'];
export const ITEM_LABEL = {
  wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber',
  raw: 'Raw Meat', cooked: 'Cooked Meat', torch: 'Torch',
};
export const ITEM_COLOR = {
  wood: '#b07a3e', stone: '#9aa3ad', berry: '#e0487e', fiber: '#8fc25a',
  raw: '#d97b6c', cooked: '#e8a13c', torch: '#f2c94c',
};

export const PALETTE = {
  grassA: '#5d8a3c', grassB: '#527d35', grassC: '#679946',
  sand: '#d9c184', water: '#2e6f8e', waterDeep: '#245a75',
  treeTrunk: '#6b4a2b', treeLeaf: '#2f6b2a', treeLeaf2: '#3f7f33',
  rock: '#8d949c', rockDark: '#6e757d',
  bushLeaf: '#3a7d3f', berry: '#e0487e',
  playerSkin: '#e8b98a', playerShirt: '#c65a3c', playerPants: '#3d4a6b', playerScarf: '#f2a93b',
  wolf: '#7d8290', wolfDark: '#5b606d', wolfEye: '#ff5a4e',
  fireCore: '#ffd94d', fireMid: '#ff8a2a', fireEdge: '#e8481e',
  wall: '#8a6a42', shelter: '#a9804e', shelterRoof: '#7d5a33',
  panel: 'rgba(16, 22, 30, 0.82)', panelEdge: '#3a4a5c',
  text: '#f4f1e6', muted: '#b9c2c9',
  hp: '#e5484d', hpBack: '#3a1d1d', hunger: '#f2a93b', hungerBack: '#3a2c14',
  danger: '#ff5a4e', gold: '#f2c94c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'ember-isle.best-days';
