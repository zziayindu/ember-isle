// Ember Isle — boot, the fixed-step loop, screens and controls.
// ?shot=start|day|night|camp&seed=N renders one staged screenshot scene;
// without it the game plays normally.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { World, EVENT_DAY, EVENT_GAMEOVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { draw } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const world = new World(seed);
world.bestDays = readBest();
const input = new Input(canvas);
const sfx = new Sfx();
// Debug handle for play-testing (read-only inspection from the console).
window.__ember = { world, get screen() { return screen; } };

let screen = SCREEN_TITLE;
let accumulator = 0;
let last = performance.now();
let paused = false;

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    if (world.day > world.bestDays) {
      world.bestDays = world.day;
      localStorage.setItem(BEST_KEY, String(world.day));
    }
  } catch {
    // Best score is a nicety, never a failure.
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  world.reset();
  world.bestDays = readBest();
  screen = SCREEN_PLAY;
  sfx.ensure();
  announce('Ember Isle: day 1. Gather wood, stone and berries before nightfall.');
}

function endGame() {
  screen = SCREEN_OVER;
  saveBest();
  sfx.over();
  announce(`Game over. You survived ${world.day} day${world.day === 1 ? '' : 's'} on Ember Isle. Press R to try again.`);
}

function nearestResourceLabel() {
  const r = world.nearestResource(74);
  return r ? r.kind : null;
}

function handleKeys() {
  const p = world.player;
  if (input.pressed('m')) {
    const muted = sfx.toggleMute();
    world.say(muted ? 'Sound off (M to turn back on).' : 'Sound on.');
    return;
  }
  if (screen === SCREEN_TITLE) {
    if (input.pressed('enter') || input.clicked) startGame();
    return;
  }
  if (screen === SCREEN_OVER) {
    if (input.pressed('r') || input.clicked) startGame();
    return;
  }
  // Playing.
  if (input.pressed('p')) {
    paused = !paused;
    world.say(paused ? 'Paused (P to resume).' : 'Back to it — the island waits for no one.');
    return;
  }
  if (paused) return;
  if (input.pressed('b')) {
    world.buildMode = !world.buildMode;
    return;
  }
  if (world.buildMode) {
    if (input.pressed('1') && world.build('campfire')) sfx.build();
    if (input.pressed('2') && world.build('wall')) sfx.build();
    if (input.pressed('3') && world.build('shelter')) sfx.build();
    return;
  }
  if (input.pressed(' ')) {
    const near = nearestResourceLabel();
    if (near) {
      if (world.startGather()) sfx.chop();
    } else {
      world.attack();
      sfx.bite();
    }
    return;
  }
  if (input.pressed('e')) {
    if (world.nearestBuilding('shelter', 90) && (world.isNight() || world.isDusk())) {
      if (world.rest()) sfx.dawn();
      return;
    }
    const food = (world.inventory.cooked || 0) > 0 ? 'cooked' : (world.inventory.berry || 0) > 0 ? 'berry' : null;
    if (food) {
      if (world.eat(food)) sfx.eat();
    } else {
      world.say('Nothing to eat — pick berries from a bush, or cook meat at a fire.');
    }
    return;
  }
  if (input.pressed('c')) {
    if (world.cook()) sfx.cook();
    return;
  }
  if (input.pressed('t')) {
    if (world.craftTorch()) sfx.build();
    return;
  }
  if (input.clicked) {
    // Click toward a resource gathers it; click toward a wolf swings at it.
    const mx = input.mouse.x; const my = input.mouse.y;
    const dx = mx - p.x; const dy = my - p.y;
    p.face = dx >= 0 ? 1 : -1;
    const near = nearestResourceLabel();
    const wolf = world.nearestWolf(90);
    if (near && Math.hypot(dx, dy) < 160) {
      if (world.startGather()) sfx.chop();
    } else if (wolf) {
      world.attack();
      sfx.bite();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleKeys();
  if (screen === SCREEN_PLAY && !paused && !shotName) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, input);
      if (events & EVENT_DAY) sfx.dawn();
      if (events & EVENT_GAMEOVER) { endGame(); break; }
    }
  }
  if (screen === SCREEN_PLAY && shotName) {
    // Staged scenes hold still: the frame is the scene itself.
    world.time += dt;
  } else if (screen === SCREEN_TITLE) {
    world.time += dt;
    // The title island drifts slowly so it feels alive.
    world.timeOfDay = 0.08 + Math.sin(world.time * 0.02) * 0.01;
  }
  draw(ctx, world, screen);
  input.endFrame();
  requestAnimationFrame(frame);
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

window.addEventListener('resize', resize);
resize();

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, stop the clock.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  draw(ctx, world, screen);
  document.title = `Ember Isle — ${shotName}`;
  window.__shotReady = true;
} else {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  announce('Ember Isle. Press Enter to begin.');
  requestAnimationFrame(frame);
}
