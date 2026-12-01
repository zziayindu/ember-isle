// Ember Isle — the world: island generation, day/night, gathering, building,
// wolves, hunger and health. Pure simulation: no drawing, no input here.
import { BUILD, CRAFT, DAY_LENGTH, DAY_START, FIELD, FOOD, ITEMS, PLAYER, RESOURCE, WOLF } from './config.js';
import { clamp, dist, makeRng, pick, randInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GAMEOVER = 1 << 0;
export const EVENT_DAY = 1 << 1;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const BEACH = 46;
const WATER = 22;

/** Fresh player state. */
function freshPlayer() {
  return {
    x: FIELD.width / 2, y: FIELD.height / 2 + 60, radius: PLAYER.radius,
    vx: 0, vy: 0, face: 1, moving: false,
    health: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
    attackTimer: 0, gatherTimer: 0, gatherTarget: null,
    hurtTimer: 0, torch: false, swing: 0,
  };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const rng = makeRng(this.seed);
    this.rng = rng;
    this.time = 0;
    this.timeOfDay = DAY_START;
    this.day = 1;
    this.player = freshPlayer();
    this.inventory = {};
    for (const item of ITEMS) this.inventory[item] = 0;
    this.resources = [];
    this.buildings = [];
    this.wolves = [];
    this.particles = [];
    this.floaters = [];
    this.toasts = [];
    this.kills = 0;
    this.gathered = 0;
    this.built = 0;
    this.cooked = 0;
    this.spawnTimer = WOLF.spawnInterval;
    this.gameOver = false;
    this.cookedReady = 0;
    this.sleeping = false;
    this.buildMode = null;
    this.message = '';
    this.messageTimer = 0;
    this.nightWarned = false;
    this.generate(rng);
  }

  generate(rng) {
    const placed = [];
    const clearOf = (x, y, r) => {
      for (const p of placed) if (dist(x, y, p.x, p.y) < r + p.r) return false;
      return true;
    };
    const scatter = (kind, count, margin) => {
      let tries = 0;
      while (count > 0 && tries < count * 40) {
        tries += 1;
        const x = margin + rng() * (FIELD.width - margin * 2);
        const y = margin + rng() * (FIELD.height - margin * 2);
        const def = RESOURCE[kind];
        if (dist(x, y, FIELD.width / 2, FIELD.height / 2 + 60) < 110) continue;
        if (!clearOf(x, y, def.size + 14)) continue;
        this.resources.push({ kind, x, y, hp: def.hp, maxHp: def.hp, size: def.size, respawn: 0, sway: rng() * Math.PI * 2 });
        placed.push({ x, y, r: def.size });
        count -= 1;
      }
    };
    scatter('tree', 14, 70);
    scatter('rock', 8, 70);
    scatter('bush', 9, 70);
    scatter('grass', 12, 70);
    // Decorative pebbles and flowers carry no rules, only looks.
    this.decor = [];
    for (let i = 0; i < 40; i += 1) {
      this.decor.push({
        x: 50 + rng() * (FIELD.width - 100), y: 50 + rng() * (FIELD.height - 100),
        kind: pick(rng, ['pebble', 'flower', 'flower', 'tuft']),
        tint: randInt(rng, 0, 2),
      });
    }
  }

  /** 0..1 daylight: 1 at noon, 0 at midnight. Piecewise-linear over the day. */
  daylight() {
    const points = [
      [0.0, 0.55], [0.1, 0.85], [0.4, 1.0],
      [0.55, 0.4], [0.75, 0.0], [0.9, 0.2], [1.0, 0.55],
    ];
    const t = this.timeOfDay;
    for (let i = 0; i < points.length - 1; i += 1) {
      const [t0, v0] = points[i];
      const [t1, v1] = points[i + 1];
      if (t >= t0 && t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
    return 0.55;
  }

  isNight() {
    return this.daylight() < 0.45;
  }

  isDusk() {
    const t = this.timeOfDay;
    return t > 0.44 && t < 0.56;
  }

  addItem(item, n) {
    this.inventory[item] = (this.inventory[item] || 0) + n;
  }

  has(cost) {
    for (const k of Object.keys(cost)) if ((this.inventory[k] || 0) < cost[k]) return false;
    return true;
  }

  spend(cost) {
    if (!this.has(cost)) return false;
    for (const k of Object.keys(cost)) this.inventory[k] -= cost[k];
    return true;
  }

  toast(text, color) {
    this.toasts.push({ text, color: color || '#f4f1e6', life: 2.6 });
    if (this.toasts.length > 5) this.toasts.shift();
  }

  say(text) {
    this.message = text;
    this.messageTimer = 3.2;
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#f4f1e6', life: 1.1 });
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const sp = 30 + this.rng() * 70;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.5 + this.rng() * 0.4, color });
    }
  }

  nearestResource(maxDist) {
    let best = null; let bestD = maxDist;
    for (const r of this.resources) {
      if (r.respawn > 0) continue;
      const d = dist(this.player.x, this.player.y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  nearestWolf(maxDist) {
    let best = null; let bestD = maxDist;
    for (const w of this.wolves) {
      const d = dist(this.player.x, this.player.y, w.x, w.y);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  nearestBuilding(kind, maxDist) {
    let best = null; let bestD = maxDist;
    for (const b of this.buildings) {
      if (kind && b.kind !== kind) continue;
      const d = dist(this.player.x, this.player.y, b.x, b.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  /** Try to gather the resource under the player's hands. Returns true when it started. */
  startGather() {
    const p = this.player;
    if (p.gatherTimer > 0 || p.attackTimer > 0) return false;
    const r = this.nearestResource(PLAYER.gatherRange);
    if (!r) return false;
    p.gatherTarget = r;
    p.gatherTimer = PLAYER.gatherTime;
    return true;
  }

  /** Swing the spear: hits the nearest wolf in front of the player. */
  attack() {
    const p = this.player;
    if (p.attackTimer > 0 || p.gatherTimer > 0) return false;
    p.attackTimer = PLAYER.attackCooldown;
    p.swing = 0.28;
    const w = this.nearestWolf(PLAYER.attackRange + WOLF.radius);
    if (!w) return true;
    const dx = w.x - p.x; const dy = w.y - p.y;
    const ang = Math.atan2(dy, dx);
    const facing = p.face >= 0 ? 0 : Math.PI;
    let diff = Math.abs(ang - facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.attackArc) return true;
    w.hp -= 1;
    w.hurtTimer = 0.3;
    this.burst(w.x, w.y, '#ff5a4e', 8);
    this.floater(w.x, w.y - 20, '-1', '#ff8a7a');
    if (w.hp <= 0) {
      w.dead = true;
      this.kills += 1;
      this.addItem('raw', WOLF.meatDrop);
      this.toast(`Wolf down! +${WOLF.meatDrop} Raw Meat`, '#ff9a8a');
      this.burst(w.x, w.y, '#8a8f9a', 16);
    }
    return true;
  }

  eat(item) {
    const p = this.player;
    if ((this.inventory[item] || 0) <= 0) { this.say(`No ${item} to eat.`); return false; }
    const food = FOOD[item];
    if (!food) return false;
    this.inventory[item] -= 1;
    p.hunger = clamp(p.hunger + food.hunger, 0, PLAYER.maxHunger);
    p.health = clamp(p.health + food.health, 0, PLAYER.maxHealth);
    this.floater(p.x, p.y - 34, `+${food.hunger} food`, '#f2a93b');
    this.burst(p.x, p.y - 10, '#f2a93b', 6);
    return true;
  }

  cook() {
    const fire = this.nearestBuilding('campfire', 130);
    if (!fire) { this.say('Cook at a campfire — build one first (B).'); return false; }
    if ((this.inventory.raw || 0) <= 0) { this.say('No raw meat to cook. Hunt a wolf at night!'); return false; }
    this.inventory.raw -= 1;
    this.addItem('cooked', 1);
    this.cooked += 1;
    this.floater(fire.x, fire.y - 30, 'Cooked!', '#f2c94c');
    this.burst(fire.x, fire.y - 8, '#ff8a2a', 10);
    this.toast('Cooked Meat ready — press E to eat', '#f2c94c');
    return true;
  }

  craftTorch() {
    if (this.player.torch) { this.say('You already carry a torch.'); return false; }
    if (!this.spend(CRAFT.torch.cost)) { this.say('Torch needs 2 Wood + 1 Fiber.'); return false; }
    this.player.torch = true;
    this.addItem('torch', 1);
    this.toast('Torch crafted — night is less dark', '#f2c94c');
    return true;
  }

  /** Build the selected structure at the player's feet (offset in facing direction). */
  build(kind) {
    const def = BUILD[kind];
    if (!def) return false;
    if (!this.spend(def.cost)) {
      const need = Object.entries(def.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
      this.say(`${def.name} needs ${need}.`);
      return false;
    }
    const p = this.player;
    const bx = clamp(p.x + p.face * 56, 70, FIELD.width - 70);
    const by = clamp(p.y + 26, 70, FIELD.height - 70);
    this.buildings.push({ kind, x: bx, y: by, lit: kind === 'campfire', flicker: this.rng() * 10 });
    this.built += 1;
    this.burst(bx, by, '#f2c94c', 12);
    this.toast(`${def.name} built!`, '#8fc25a');
    return true;
  }

  /** Rest at the lean-to: sleep until dawn, restore health. */
  rest() {
    const shelter = this.nearestBuilding('shelter', 90);
    if (!shelter) return false;
    if (this.isNight() || this.isDusk()) {
      this.sleeping = true;
      this.player.health = clamp(this.player.health + 45, 0, PLAYER.maxHealth);
      this.player.hunger = clamp(this.player.hunger - 18, 0, PLAYER.maxHunger);
      this.timeOfDay = 0.02;
      this.day += 1;
      this.wolves = [];
      this.sleeping = false;
      this.toast(`You slept through the night — Day ${this.day}`, '#8fc25a');
      return true;
    }
    this.say('Rest works after dusk, when the dark comes.');
    return false;
  }

  spawnWolf() {
    const edge = Math.floor(this.rng() * 4);
    let x; let y;
    if (edge === 0) { x = 40 + this.rng() * (FIELD.width - 80); y = 40; }
    else if (edge === 1) { x = 40 + this.rng() * (FIELD.width - 80); y = FIELD.height - 40; }
    else if (edge === 2) { x = 40; y = 40 + this.rng() * (FIELD.height - 80); }
    else { x = FIELD.width - 40; y = 40 + this.rng() * (FIELD.height - 80); }
    this.wolves.push({ x, y, hp: WOLF.hp, biteTimer: 0, hurtTimer: 0, dead: false, phase: this.rng() * Math.PI * 2 });
    this.toast('Howls in the dark — wolves!', '#ff5a4e');
  }

  step(dt, input) {
    if (this.gameOver) return EVENT_NONE;
    let events = EVENT_NONE;
    const p = this.player;
    this.time += dt;
    this.timeOfDay += dt / DAY_LENGTH;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.day += 1;
      events |= EVENT_DAY;
      this.toast(`Day ${this.day} — the island wakes`, '#f4f1e6');
    }

    // Nightfall warning once per night.
    if (this.isDusk() && !this.nightWarned) {
      this.nightWarned = true;
      this.say('Night is coming — wolves hunt after dark. Stay near fire!');
    }
    if (!this.isDusk() && this.daylight() > 0.7) this.nightWarned = false;

    // Movement.
    let mx = 0; let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.sqrt(mx * mx + my * my);
      mx /= len; my /= len;
      p.face = mx !== 0 ? Math.sign(mx) : p.face;
      p.moving = true;
      const nx = clamp(p.x + mx * PLAYER.speed * dt, 30 + WATER, FIELD.width - 30 - WATER);
      const ny = clamp(p.y + my * PLAYER.speed * dt, 30 + WATER, FIELD.height - 30 - WATER);
      if (!this.hitsBuilding(nx, p.y)) p.x = nx;
      if (!this.hitsBuilding(p.x, ny)) p.y = ny;
    } else {
      p.moving = false;
    }

    // Gathering progress.
    if (p.gatherTimer > 0) {
      p.gatherTimer -= dt;
      if (p.gatherTimer <= 0) {
        const r = p.gatherTarget;
        p.gatherTarget = null;
        if (r && r.respawn <= 0) {
          r.hp -= 1;
          const def = RESOURCE[r.kind];
          for (const [item, n] of Object.entries(def.yield)) {
            this.addItem(item, n);
            this.floater(r.x, r.y - 30, `+${n} ${item}`, '#f4f1e6');
          }
          this.gathered += 1;
          this.burst(r.x, r.y, '#c9d6a0', 8);
          if (r.hp <= 0) {
            r.respawn = def.respawn;
            r.hp = def.hp;
            this.toast(`${labelFor(r.kind)} cleared — it will grow back`, '#b9c2c9');
          }
        }
      }
    }
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.swing > 0) p.swing -= dt;
    if (p.hurtTimer > 0) p.hurtTimer -= dt;

    // Hunger drains; starving hurts.
    p.hunger = clamp(p.hunger - PLAYER.hungerDrain * dt, 0, PLAYER.maxHunger);
    if (p.hunger <= 0) {
      p.health -= PLAYER.starveDamage * dt;
      if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) {
        this.floater(p.x, p.y - 34, 'Starving!', '#ff5a4e');
      }
    } else if (p.hunger > 60 && this.nearestBuilding('campfire', 170)) {
      p.health = clamp(p.health + PLAYER.regenNearFire * dt, 0, PLAYER.maxHealth);
    } else if (p.hunger > 60) {
      p.health = clamp(p.health + PLAYER.regenWellFed * dt, 0, PLAYER.maxHealth);
    }

    // Resource regrowth.
    for (const r of this.resources) {
      if (r.respawn > 0) r.respawn -= dt;
    }

    // Wolves: spawn at night, hunt the player, fear the fire.
    if (this.isNight()) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = WOLF.spawnInterval;
        if (this.wolves.length < WOLF.maxPack) this.spawnWolf();
      }
    }
    for (const w of this.wolves) {
      if (w.dead) continue;
      if (w.hurtTimer > 0) w.hurtTimer -= dt;
      if (w.biteTimer > 0) w.biteTimer -= dt;
      const d = dist(w.x, w.y, p.x, p.y);
      const fire = this.nearestBuilding('campfire', WOLF.fireKeepOut + 40);
      const fireDist = fire ? dist(w.x, w.y, fire.x, fire.y) : Infinity;
      const speed = this.isNight() ? WOLF.nightSpeed : WOLF.speed;
      let tx = p.x - w.x; let ty = p.y - w.y;
      // Wolves will not step inside a lit campfire's glow.
      if (fire && fireDist < WOLF.fireKeepOut && d > 60) {
        tx = w.x - fire.x; ty = w.y - fire.y;
      }
      const len = Math.sqrt(tx * tx + ty * ty) || 1;
      const stepX = (tx / len) * speed * dt;
      const stepY = (ty / len) * speed * dt;
      if (!this.hitsBuilding(w.x + stepX, w.y)) w.x += stepX;
      if (!this.hitsBuilding(w.x, w.y + stepY)) w.y += stepY;
      if (d < p.radius + WOLF.radius + 2 && w.biteTimer <= 0) {
        w.biteTimer = WOLF.biteCooldown;
        p.health -= WOLF.bite;
        p.hurtTimer = 0.5;
        this.floater(p.x, p.y - 34, `-${WOLF.bite} HP`, '#ff5a4e');
        this.burst(p.x, p.y, '#ff5a4e', 10);
        this.say('A wolf bit you! Fight back (Space) or run to the fire!');
      }
    }
    this.wolves = this.wolves.filter((w) => !w.dead);

    // Particles and floaters decay.
    for (const pt of this.particles) {
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 60 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) { f.life -= dt; f.y -= 26 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (this.messageTimer > 0) this.messageTimer -= dt;

    if (p.health <= 0) {
      p.health = 0;
      this.gameOver = true;
      events |= EVENT_GAMEOVER;
    }
    return events;
  }

  /** Circle-vs-building collision for walls and shelters (campfires are walk-through). */
  hitsBuilding(x, y) {
    for (const b of this.buildings) {
      if (b.kind === 'campfire') continue;
      const r = b.kind === 'wall' ? 26 : 34;
      if (dist(x, y, b.x, b.y) < r + this.player.radius - 6) return true;
    }
    return false;
  }

  /** Light sources for the night renderer: campfires + torch. */
  lights() {
    const out = [];
    for (const b of this.buildings) {
      if (b.kind === 'campfire') out.push({ x: b.x, y: b.y, r: BUILD.campfire.light, flicker: b.flicker });
    }
    if (this.player.torch) out.push({ x: this.player.x, y: this.player.y, r: CRAFT.torch.light, flicker: 3 });
    return out;
  }

  score() {
    return this.day * 100 + this.gathered * 5 + this.built * 25 + this.kills * 15 + this.cooked * 10;
  }
}

function labelFor(kind) {
  return { tree: 'Tree', rock: 'Rock', bush: 'Berry bush', grass: 'Tall grass' }[kind] || kind;
}
