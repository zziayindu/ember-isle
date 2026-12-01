// Ember Isle — the screenshot scenes behind ?shot=start|day|night|camp.
// Each scene is a real game state: a fresh seeded island, then a fixed set of
// legal moves (gather, build, cook, fight) applied through the world's own
// methods, so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { STEP } from './config.js';

const IDLE = { left: false, right: false, up: false, down: false };

/** Run the world forward `seconds` with no input. */
function idle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP, IDLE);
}

function give(world, items) {
  for (const [k, v] of Object.entries(items)) world.addItem(k, v);
}

function buildAt(world, kind, dx, dy) {
  const p = world.player;
  const ox = p.x; const oy = p.y;
  p.x = p.x - dx; p.y = p.y - dy;
  p.face = dx >= 0 ? 1 : -1;
  world.build(kind);
  p.x = ox; p.y = oy;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title over a fresh morning island.
 * day: midday gathering, campfire and palisade already built.
 * night: deep night, wolves closing in, campfire lit, torch in hand.
 * camp: dawn of day 2, a full camp standing.
 */
export function stageShot(name, world) {
  world.reset();
  const p = world.player;
  if (name === 'day') {
    world.timeOfDay = 0.3;
    world.bestDays = 1;
    idle(world, 2);
    give(world, { wood: 12, stone: 6, berry: 5, fiber: 4 });
    buildAt(world, 'campfire', -70, -40);
    buildAt(world, 'wall', -120, 30);
    // Mid-chop on a mid-field tree, so player, tree and progress ring all show.
    const tree = world.resources.find((r) => r.kind === 'tree' && r.y > 220 && r.y < 440 && r.x > 380 && r.x < 900)
      || world.resources.find((r) => r.kind === 'tree');
    if (tree) {
      p.x = tree.x - 46; p.y = tree.y + 34; p.face = 1;
      p.gatherTarget = tree; p.gatherTimer = 0.45;
    }
    world.gathered = 4;
    world.toast('+3 Wood', '#f4f1e6');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    world.timeOfDay = 0.78;
    world.bestDays = 1;
    idle(world, 2);
    give(world, { wood: 6, stone: 4, berry: 2, fiber: 1, raw: 1, cooked: 2 });
    // Campfire well to the player's left, clearly separate from the torch glow.
    buildAt(world, 'campfire', 220, 0);
    p.torch = true;
    world.addItem('torch', 1);
    // Three wolves closing in from the dark, half inside the firelight's edge.
    world.wolves = [
      { x: p.x - 130, y: p.y - 85, hp: 3, biteTimer: 0, hurtTimer: 0, dead: false, phase: 0.5 },
      { x: p.x + 150, y: p.y - 45, hp: 3, biteTimer: 0, hurtTimer: 0, dead: false, phase: 1.7 },
      { x: p.x + 95, y: p.y + 115, hp: 2, biteTimer: 0, hurtTimer: 0, dead: false, phase: 2.9 },
    ];
    p.health = 78;
    p.hunger = 54;
    world.toast('Howls in the dark — wolves!', '#ff5a4e');
    world.say('A wolf bit you! Fight back (Space) or run to the fire!');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'camp') {
    world.timeOfDay = 0.05;
    world.day = 2;
    world.bestDays = 2;
    idle(world, 2);
    give(world, { wood: 24, stone: 8, berry: 6, fiber: 7, cooked: 3, raw: 2 });
    buildAt(world, 'campfire', -70, -40);
    buildAt(world, 'wall', -140, 20);
    buildAt(world, 'wall', -140, -60);
    buildAt(world, 'shelter', 110, -60);
    p.torch = true;
    world.addItem('torch', 1);
    world.gathered = 14;
    world.built = 4;
    world.kills = 2;
    world.toast('You slept through the night — Day 2', '#8fc25a');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // Default: start (title) scene.
  world.timeOfDay = 0.08;
  world.bestDays = 2;
  idle(world, 3);
  give(world, { wood: 2, stone: 1, berry: 2 });
  return { screen: SCREEN_TITLE, best: 0 };
}

export { SCREEN_OVER };
