// Ember Isle — every pixel: the island, the survivor, the wolves, the night
// and the HUD. All drawing lives here; the simulation lives in world.js.
import { BUILD, DAY_LENGTH, FIELD, FONT, ITEM_COLOR, ITEM_LABEL, ITEMS, PALETTE, PLAYER, RESOURCE, WOLF } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { clamp, dist } from './random.js';

const INV_Y = FIELD.height - 66;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back, label, valueText) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.005) {
    roundRect(ctx, x + 2, y + 2, Math.max(8, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 10, y + h / 2 + 0.5);
}

function drawGround(ctx, world) {
  // Deep water, then sand beach, then grass.
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(14, 14, FIELD.width - 28, FIELD.height - 28);
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(34, 34, FIELD.width - 68, FIELD.height - 68);
  ctx.fillStyle = PALETTE.grassA;
  ctx.fillRect(52, 52, FIELD.width - 104, FIELD.height - 104);
  // Grass patches for texture.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 90; i += 1) {
    const x = 60 + (i * 137.5) % (FIELD.width - 120);
    const y = 60 + (i * 89.3) % (FIELD.height - 120);
    ctx.fillStyle = i % 3 === 0 ? PALETTE.grassB : PALETTE.grassC;
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + (i % 5) * 7, 16 + (i % 4) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Decor: pebbles, flowers, tufts.
  for (const d of world.decor) {
    if (d.kind === 'pebble') {
      ctx.fillStyle = '#7d838a';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = ['#f2a0c0', '#f2d06b', '#c9a0f2'][d.tint];
      ctx.beginPath(); ctx.arc(d.x, d.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f7f33';
      ctx.fillRect(d.x - 0.5, d.y, 1.5, 6);
    } else {
      ctx.strokeStyle = '#4a7a30';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x - 4, d.y); ctx.lineTo(d.x - 5, d.y - 8);
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 9);
      ctx.moveTo(d.x + 4, d.y); ctx.lineTo(d.x + 5, d.y - 8);
      ctx.stroke();
    }
  }
}

function drawResource(ctx, r, time) {
  const def = RESOURCE[r.kind];
  if (r.respawn > 0) {
    // A stump / sprout marks where it will grow back.
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 8, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8fc25a';
    ctx.beginPath(); ctx.arc(r.x, r.y, 4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const sway = Math.sin(time * 1.2 + r.sway) * 0.05;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(sway);
  if (r.kind === 'tree') {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(-5, -6, 10, 22);
    ctx.fillStyle = PALETTE.treeLeaf;
    ctx.beginPath(); ctx.arc(0, -22, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.treeLeaf2;
    ctx.beginPath(); ctx.arc(-10, -14, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -15, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5da244';
    ctx.beginPath(); ctx.arc(-4, -30, 8, 0, Math.PI * 2); ctx.fill();
  } else if (r.kind === 'rock') {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(-12, -16); ctx.lineTo(6, -20); ctx.lineTo(20, 2); ctx.lineTo(14, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-9, -11); ctx.lineTo(4, -14); ctx.lineTo(14, 0); ctx.lineTo(10, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b9bec4';
    ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(4, -14); ctx.lineTo(2, -4); ctx.lineTo(-7, -2); ctx.closePath(); ctx.fill();
  } else if (r.kind === 'bush') {
    ctx.fillStyle = PALETTE.bushLeaf;
    ctx.beginPath(); ctx.arc(-8, -4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -12, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (const [bx, by] of [[-12, -8], [4, -14], [12, -2], [-2, -4]]) {
      ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#7fae4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-14, -12, -8, -18);
    ctx.moveTo(-3, 8); ctx.quadraticCurveTo(-4, -14, 0, -22);
    ctx.moveTo(6, 8); ctx.quadraticCurveTo(7, -12, 12, -16);
    ctx.stroke();
  }
  ctx.restore();
  // Remaining hits as small pips above a damaged resource.
  if (r.hp < def.hp) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x - 16, r.y - def.size - 18, 32, 6);
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(r.x - 15, r.y - def.size - 17, 30 * (r.hp / def.hp), 4);
  }
}

function drawBuilding(ctx, b, time) {
  if (b.kind === 'campfire') {
    const flick = Math.sin(time * 9 + b.flicker) * 0.12 + Math.sin(time * 23 + b.flicker * 2) * 0.08;
    ctx.fillStyle = 'rgba(242, 150, 40, 0.25)';
    ctx.beginPath(); ctx.arc(b.x, b.y, 34 + flick * 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e757d';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 15, b.y + Math.sin(a) * 10, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6b4a2b';
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(0.6); ctx.fillRect(-14, -3, 28, 6);
    ctx.rotate(-1.2); ctx.fillRect(-14, -3, 28, 6);
    ctx.restore();
    const h = 26 + flick * 14;
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath(); ctx.moveTo(b.x - 11, b.y); ctx.quadraticCurveTo(b.x - 8, b.y - h, b.x, b.y - h - 8); ctx.quadraticCurveTo(b.x + 8, b.y - h, b.x + 11, b.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath(); ctx.moveTo(b.x - 7, b.y); ctx.quadraticCurveTo(b.x - 5, b.y - h * 0.7, b.x, b.y - h * 0.8); ctx.quadraticCurveTo(b.x + 5, b.y - h * 0.7, b.x + 7, b.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 4, 4.5, 7 + flick * 4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#5d4326';
    ctx.fillRect(b.x - 26, b.y - 8, 52, 16);
    ctx.fillStyle = PALETTE.wall;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.arc(b.x + i * 11, b.y - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(b.x + i * 11 - 3.5, b.y - 8, 7, 18);
    }
    ctx.fillStyle = '#a9804e';
    ctx.fillRect(b.x - 26, b.y - 10, 52, 4);
  } else {
    // Lean-to shelter.
    ctx.fillStyle = PALETTE.shelter;
    ctx.fillRect(b.x - 30, b.y - 6, 60, 14);
    ctx.fillStyle = PALETTE.shelterRoof;
    ctx.beginPath(); ctx.moveTo(b.x - 34, b.y - 6); ctx.lineTo(b.x - 6, b.y - 34); ctx.lineTo(b.x + 34, b.y - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d4326';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(b.x - 30, b.y - 8); ctx.lineTo(b.x - 4, b.y - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 30, b.y - 8); ctx.lineTo(b.x + 4, b.y - 30); ctx.stroke();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(b.x - 12, b.y - 12, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWolf(ctx, w, time) {
  const bob = Math.sin(time * 10 + w.phase) * 2;
  const hurt = w.hurtTimer > 0;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  if (hurt) ctx.globalAlpha = 0.6;
  const dir = w.x < FIELD.width / 2 ? 1 : -1;
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-18 * dir, -2); ctx.quadraticCurveTo(-28 * dir, -8, -26 * dir, 2); ctx.stroke();
  // Head.
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath(); ctx.arc(16 * dir, -6, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.beginPath(); ctx.moveTo(10 * dir, -14); ctx.lineTo(13 * dir, -22); ctx.lineTo(17 * dir, -14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18 * dir, -14); ctx.lineTo(21 * dir, -22); ctx.lineTo(25 * dir, -14); ctx.closePath(); ctx.fill();
  // Snout.
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.beginPath(); ctx.ellipse(24 * dir, -4, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // Eye: a bright red glint, so the wolf reads as a threat even at 300px.
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath(); ctx.arc(17 * dir, -8, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 90, 78, 0.35)';
  ctx.beginPath(); ctx.arc(17 * dir, -8, 6, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 4;
  const legSwing = Math.sin(time * 12 + w.phase) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, 6); ctx.lineTo(-10 + legSwing, 14);
  ctx.moveTo(10, 6); ctx.lineTo(10 - legSwing, 14);
  ctx.stroke();
  ctx.restore();
  // HP pips.
  if (w.hp < WOLF.hp) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(w.x - 14, w.y - 34, 28, 5);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(w.x - 13, w.y - 33, 26 * (w.hp / WOLF.hp), 3);
  }
}

function drawPlayer(ctx, world, px, py) {
  const p = world.player;
  const x = px === undefined ? p.x : px;
  const y = py === undefined ? p.y : py;
  const bob = p.moving ? Math.sin(world.time * 12) * 2 : Math.sin(world.time * 2) * 0.8;
  ctx.save();
  ctx.translate(x, y + bob * 0.3);
  if (p.hurtTimer > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = PALETTE.playerPants;
  const legSwing = p.moving ? Math.sin(world.time * 12) * 5 : 0;
  ctx.fillRect(-9, 2 + Math.max(0, legSwing), 7, 12);
  ctx.fillRect(2, 2 + Math.max(0, -legSwing), 7, 12);
  // Body.
  ctx.fillStyle = PALETTE.playerShirt;
  roundRect(ctx, -13, -12, 26, 18, 7);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = PALETTE.playerScarf;
  ctx.fillRect(-13, -12, 26, 5);
  ctx.fillRect(p.face >= 0 ? 10 : -16, -9, 6, 10);
  // Head.
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath(); ctx.arc(0, -20, 11, 0, Math.PI * 2); ctx.fill();
  // Hair.
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(0, -22, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11, -22, 22, 3);
  // Eyes.
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-4 + p.face * 1.5, -19, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4 + p.face * 1.5, -19, 1.6, 0, Math.PI * 2); ctx.fill();
  // Spear in hand.
  ctx.save();
  ctx.translate(p.face * 14, -4);
  ctx.rotate(p.face >= 0 ? -0.5 : 0.5);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#c9ced4';
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(-4, -18); ctx.lineTo(4, -18); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Torch glow in hand.
  if (p.torch) {
    ctx.fillStyle = 'rgba(242, 201, 76, 0.35)';
    ctx.beginPath(); ctx.arc(-p.face * 16, -8, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath(); ctx.arc(-p.face * 16, -8, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 44, p.face >= 0 ? -1.2 : Math.PI - 1.2, p.face >= 0 ? 0.6 : Math.PI + 0.6);
    ctx.stroke();
  }
  ctx.restore();
  // Gather progress ring.
  if (p.gatherTimer > 0 && p.gatherTarget) {
    const frac = 1 - p.gatherTimer / PLAYER.gatherTime;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(p.gatherTarget.x, p.gatherTarget.y - 6, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.gatherTarget.x, p.gatherTarget.y - 6, 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  }
  // Player name tag.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x - 26, y - 52, 52, 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('@india', x, y - 44);
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, world, darkness) {
  // Darkness overlay with holes cut at every light source.
  const off = drawNight._off || (drawNight._off = document.createElement('canvas'));
  off.width = FIELD.width; off.height = FIELD.height;
  const o = off.getContext('2d');
  o.clearRect(0, 0, FIELD.width, FIELD.height);
  o.fillStyle = `rgba(8, 12, 34, ${0.82 * darkness})`;
  o.fillRect(0, 0, FIELD.width, FIELD.height);
  o.globalCompositeOperation = 'destination-out';
  for (const l of world.lights()) {
    const flick = 1 + Math.sin(world.time * 9 + l.flicker) * 0.06;
    const g = o.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r * flick);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.beginPath(); o.arc(l.x, l.y, l.r * flick, 0, Math.PI * 2); o.fill();
  }
  // A small halo of sight always follows the survivor.
  const p = world.player;
  const g = o.createRadialGradient(p.x, p.y, 8, p.x, p.y, 90);
  g.addColorStop(0, 'rgba(0,0,0,0.75)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  o.fillStyle = g;
  o.beginPath(); o.arc(p.x, p.y, 90, 0, Math.PI * 2); o.fill();
  o.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
  // Warm tint over lit areas.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of world.lights()) {
    const g2 = ctx.createRadialGradient(l.x, l.y, 6, l.x, l.y, l.r * 0.55);
    g2.addColorStop(0, 'rgba(255, 170, 60, 0.20)');
    g2.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(l.x, l.y, l.r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawDayDial(ctx, world) {
  const cx = FIELD.width / 2; const cy = 34;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cx - 190, 10, 380, 48, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Sun/moon arc.
  ctx.strokeStyle = '#7c8a99';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, 44, 17, Math.PI, 0); ctx.stroke();
  const t = world.timeOfDay;
  const ang = Math.PI - t * Math.PI;
  const sx = cx + Math.cos(ang) * 17;
  const sy = 44 - Math.sin(ang) * 17;
  if (world.daylight() > 0.45) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 11, sy + Math.sin(a) * 11);
      ctx.lineTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#e8ecf2';
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9d2dc';
    ctx.beginPath(); ctx.arc(sx + 2, sy - 1, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${world.day}`, cx - 105, 35);
  const phase = world.isNight() ? 'NIGHT' : world.isDusk() ? 'DUSK' : world.timeOfDay < 0.12 ? 'DAWN' : 'DAY';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = world.isNight() ? '#9db8e8' : world.isDusk() ? '#f2a93b' : PALETTE.muted;
  ctx.fillText(phase, cx + 118, 35);
}

function drawHud(ctx, world) {
  const p = world.player;
  // Top-left vitals panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 10, 300, 86, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Vitals icons are drawn shapes, never emoji: headless Chrome may lack an emoji font.
  drawHeartIcon(ctx, 24, 32, 9, '#ff6b6b');
  drawDrumstickIcon(ctx, 24, 68);
  bar(ctx, 46, 18, 252, 26, p.health / PLAYER.maxHealth, PALETTE.hp, PALETTE.hpBack, 'HEALTH', `${Math.ceil(p.health)}`);
  bar(ctx, 46, 54, 252, 26, p.hunger / PLAYER.maxHunger, PALETTE.hunger, PALETTE.hungerBack, 'HUNGER', `${Math.ceil(p.hunger)}`);
  drawDayDial(ctx, world);
  // Top-right score panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width - 222, 10, 210, 86, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${world.score()}`, FIELD.width - 206, 32);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Gathered ${world.gathered}   Built ${world.built}`, FIELD.width - 206, 58);
  ctx.fillText(`Slain ${world.kills}   Best: ${world.bestDays} day${world.bestDays === 1 ? '' : 's'}`, FIELD.width - 206, 80);
  // Night threat banner.
  if (world.isNight() && world.wolves.length > 0) {
    ctx.fillStyle = 'rgba(120, 16, 16, 0.85)';
    roundRect(ctx, FIELD.width / 2 - 170, 66, 340, 30, 10);
    ctx.fill();
    drawWarningIcon(ctx, FIELD.width / 2 - 152, 81, 9);
    ctx.fillStyle = '#ffd2d2';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${world.wolves.length} WOLF${world.wolves.length > 1 ? 'VES' : ''} HUNTING — STAY NEAR FIRE`, FIELD.width / 2 + 8, 82);
  }
  drawInventory(ctx, world);
  drawToasts(ctx, world);
  // Hint line / message.
  const hint = world.messageTimer > 0 ? world.message : hintFor(world);
  ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
  const w = ctx.measureText(hint).width + 28;
  roundRect(ctx, FIELD.width / 2 - w / 2, FIELD.height - 100, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = world.messageTimer > 0 ? '#ffd94d' : PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(hint, FIELD.width / 2, FIELD.height - 87);
}

function hintFor(world) {
  const p = world.player;
  if (world.buildMode) return 'Build mode: 1 Campfire · 2 Palisade · 3 Lean-to · B close';
  const near = world.nearestResource(PLAYER.gatherRange);
  if (p.gatherTimer > 0) return 'Gathering…';
  if (near) return `SPACE gather ${near.kind} · E eat · C cook at fire · B build`;
  if (world.nearestBuilding('campfire', 130) && (world.inventory.raw || 0) > 0) return 'C cook raw meat at the campfire';
  if (world.nearestBuilding('shelter', 90) && (world.isNight() || world.isDusk())) return 'E rest at the lean-to until dawn';
  return 'WASD move · SPACE gather / attack · E eat · B build · M mute';
}

function drawInventory(ctx, world) {
  const slot = 56; const gap = 8;
  const total = ITEMS.length * (slot + gap) - gap;
  const x0 = (FIELD.width - total) / 2;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x0 - 12, INV_Y - 8, total + 24, slot + 16, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ITEMS.forEach((item, i) => {
    const x = x0 + i * (slot + gap);
    const y = INV_Y;
    const count = world.inventory[item] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x, y, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? '#5a6a7c' : '#333d47';
    ctx.stroke();
    drawItemIcon(ctx, item, x + slot / 2, y + 22);
    ctx.fillStyle = count > 0 ? PALETTE.text : '#6a7480';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), x + slot / 2, y + 44);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `10px ${FONT}`;
    ctx.fillText(ITEM_LABEL[item], x + slot / 2, y + slot + 4);
  });
  // Torch indicator.
  if (world.player.torch) {
    drawFlameIcon(ctx, FIELD.width - 108, INV_Y - 18, 7);
    ctx.fillStyle = 'rgba(242, 201, 76, 0.9)';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('TORCH LIT', FIELD.width - 16, INV_Y - 18);
  }
}

/** Small drawn icons (no emoji font needed). */
function drawHeartIcon(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.7);
  ctx.bezierCurveTo(x - s * 1.2, y - s * 0.2, x - s * 0.6, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.2, y - s * 0.2, x, y + s * 0.7);
  ctx.fill();
}

function drawDrumstickIcon(ctx, x, y) {
  ctx.fillStyle = '#d97b6c';
  ctx.beginPath(); ctx.ellipse(x, y, 9, 6, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2e8d8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 7, y - 4); ctx.lineTo(x + 13, y - 9); ctx.stroke();
  ctx.fillStyle = '#f2e8d8';
  ctx.beginPath(); ctx.arc(x + 14, y - 10, 2.6, 0, Math.PI * 2); ctx.fill();
}

function drawWarningIcon(ctx, x, y, s) {
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y + s * 0.8); ctx.lineTo(x - s, y + s * 0.8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a1010';
  ctx.font = `bold ${Math.round(s)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + s * 0.15);
}

function drawFlameIcon(ctx, x, y, s) {
  ctx.fillStyle = PALETTE.fireEdge;
  ctx.beginPath(); ctx.moveTo(x - s * 0.7, y + s * 0.5); ctx.quadraticCurveTo(x - s * 0.6, y - s, x, y - s * 1.3); ctx.quadraticCurveTo(x + s * 0.6, y - s, x + s * 0.7, y + s * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.2, s * 0.35, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawItemIcon(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(-8, -6, 16, 12);
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath(); ctx.arc(8, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b380';
    ctx.beginPath(); ctx.arc(8, 0, 3, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(-6, -7); ctx.lineTo(4, -8); ctx.lineTo(9, 2); ctx.lineTo(5, 7); ctx.closePath(); ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = PALETTE.berry;
    ctx.beginPath(); ctx.arc(-4, 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'fiber') {
    ctx.strokeStyle = '#8fc25a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-9, -6, -5, -9);
    ctx.moveTo(0, 8); ctx.quadraticCurveTo(0, -8, 2, -10);
    ctx.moveTo(8, 8); ctx.quadraticCurveTo(9, -6, 5, -9);
    ctx.stroke();
  } else if (item === 'raw') {
    ctx.fillStyle = '#d97b6c';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e8d8';
    ctx.beginPath(); ctx.arc(8, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'cooked') {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(0, 1, 9, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 4.5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e8d8';
    ctx.beginPath(); ctx.arc(8, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(-2, -2, 4, 12);
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath(); ctx.ellipse(0, -7, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawToasts(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  world.toasts.forEach((t, i) => {
    const alpha = clamp(t.life, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.font = `bold 15px ${FONT}`;
    const w = ctx.measureText(t.text).width + 20;
    ctx.fillStyle = 'rgba(10, 14, 20, 0.75)';
    roundRect(ctx, 12, 106 + i * 30, w, 24, 8);
    ctx.fill();
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, 22, 118 + i * 30);
  });
  ctx.globalAlpha = 1;
}

function drawBuildMenu(ctx, world) {
  const entries = Object.entries(BUILD);
  const w = 460; const h = 44 + entries.length * 46;
  const x = FIELD.width / 2 - w / 2; const y = 150;
  ctx.fillStyle = 'rgba(12, 17, 24, 0.92)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BUILD  —  what will you make?', FIELD.width / 2, y + 26);
  entries.forEach(([kind, def], i) => {
    const rowY = y + 44 + i * 46;
    const afford = world.has(def.cost);
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, x + 12, rowY, w - 24, 38, 8);
    ctx.fill();
    ctx.fillStyle = afford ? PALETTE.text : '#7a828c';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}  ${def.name}`, x + 26, rowY + 19);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = afford ? PALETTE.muted : '#5a626c';
    ctx.fillText(def.desc, x + 150, rowY + 19);
    const cost = Object.entries(def.cost).map(([k, v]) => `${v} ${ITEM_LABEL[k]}`).join(' + ');
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? PALETTE.gold : '#7a5a3a';
    ctx.fillText(cost, x + w - 26, rowY + 19);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press 1 / 2 / 3 to build at your feet · B to close', FIELD.width / 2, y + h - 12);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8, 12, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // The survivor, lit and crisp in front of the dimmed island, so the cover
  // shows the character at a glance.
  const glow = ctx.createRadialGradient(250, 545, 10, 250, 545, 110);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.35)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(250, 545, 110, 0, Math.PI * 2); ctx.fill();
  drawPlayer(ctx, world, 250, 545);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('EMBER ISLE', FIELD.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Survive the long night. Gather by day. Build by dusk.', FIELD.width / 2, 232);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Chop wood · Mine stone · Pick berries · Build a campfire · Keep the wolves at bay', FIELD.width / 2, 264);
  // Controls card.
  ctx.fillStyle = 'rgba(12, 17, 24, 0.85)';
  roundRect(ctx, FIELD.width / 2 - 250, 300, 500, 150, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  const lines = [
    ['WASD / Arrows', 'Move'],
    ['SPACE', 'Gather / swing spear'],
    ['E', 'Eat berry or cooked meat'],
    ['C', 'Cook raw meat at a campfire'],
    ['B  then  1 / 2 / 3', 'Build campfire / palisade / lean-to'],
    ['T', 'Craft a torch (2 wood + 1 fiber)'],
  ];
  ctx.font = `16px ${FONT}`;
  lines.forEach(([key, desc], i) => {
    const y = 326 + i * 21;
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'right';
    ctx.fillText(key, FIELD.width / 2 - 20, y);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(desc, FIELD.width / 2 - 8, y);
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  const pulse = 0.7 + Math.sin(world.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('▶  Press ENTER or click to begin', FIELD.width / 2, 500);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Best run: ${world.bestDays} day${world.bestDays === 1 ? '' : 's'} survived`, FIELD.width / 2, 534);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 8, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('THE ISLE CLAIMS YOU', FIELD.width / 2, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`You survived ${world.day} day${world.day === 1 ? '' : 's'} on Ember Isle`, FIELD.width / 2, 290);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Score ${world.score()}  ·  Gathered ${world.gathered}  ·  Built ${world.built}  ·  Wolves slain ${world.kills}`, FIELD.width / 2, 326);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('Press R to try again', FIELD.width / 2, 380);
}

/** Draw one frame. `screen` is title / play / over. */
export function draw(ctx, world, screen) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  // Sky tint by daylight.
  const day = world.daylight();
  ctx.fillStyle = `rgba(70, 110, 160, ${0.16 * (1 - day)})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawGround(ctx, world);
  // Sort drawables by y so nearer things overlap farther ones.
  const drawables = [];
  for (const r of world.resources) drawables.push({ y: r.y, fn: () => drawResource(ctx, r, world.time) });
  for (const b of world.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(ctx, b, world.time) });
  for (const w of world.wolves) drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, world.time) });
  drawables.push({ y: world.player.y, fn: () => drawPlayer(ctx, world) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawParticles(ctx, world);
  // Night falls over everything, with light holes.
  const darkness = clamp(1 - day, 0, 1);
  if (darkness > 0.08) drawNight(ctx, world, darkness);
  // Vignette.
  const vg = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45, FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    if (world.buildMode) drawBuildMenu(ctx, world);
  } else if (screen === SCREEN_TITLE) {
    drawHud(ctx, world);
    drawTitle(ctx, world);
  } else {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
