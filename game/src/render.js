// render.js: everything the eye sees, drawn on one canvas.
// One job only: paint the stage, the fighters, the HUD and the effects.
// It never changes game state; it reads it.

import { VIEW_W, VIEW_H, GROUND_Y, STAGE, MAX_HEALTH, MAX_METER } from './config.js';
import { STATE } from './fighter.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);
  // Low sun with a slow breathing glow.
  const glow = 90 + Math.sin(t * 0.02) * 8;
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, glow + 90);
  sun.addColorStop(0, 'rgba(255, 209, 102, 0.95)');
  sun.addColorStop(0.45, 'rgba(255, 154, 92, 0.55)');
  sun.addColorStop(1, 'rgba(255, 154, 92, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(420, 250, 440, 340);
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();
  // Mountain ridges.
  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(180, 420); ctx.lineTo(360, 540); ctx.lineTo(540, 430);
  ctx.lineTo(760, 555); ctx.lineTo(960, 440); ctx.lineTo(1140, 545); ctx.lineTo(1280, 470);
  ctx.lineTo(1280, GROUND_Y); ctx.lineTo(0, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(220, 500); ctx.lineTo(470, 585); ctx.lineTo(720, 505);
  ctx.lineTo(980, 590); ctx.lineTo(1280, 520);
  ctx.lineTo(1280, GROUND_Y); ctx.lineTo(0, GROUND_Y);
  ctx.closePath(); ctx.fill();
  // Dojo floor.
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = STAGE.floorDark;
  for (let x = 0; x < VIEW_W; x += 160) ctx.fillRect(x, GROUND_Y + 54, 4, VIEW_H - GROUND_Y - 54);
  ctx.fillStyle = STAGE.floorLine;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
  ctx.fillRect(0, GROUND_Y + 54, VIEW_W, 2);
  // Paper lanterns on poles at the stage edges, clear of the HUD and the fighters.
  for (const lx of [48, 1232]) {
    const sway = Math.sin(t * 0.03 + lx) * 3;
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(lx - 4, 470, 8, GROUND_Y - 470);
    ctx.fillRect(lx - 26, 466, 52, 6);
    ctx.strokeStyle = '#2a1608';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 472); ctx.lineTo(lx + sway, 496); ctx.stroke();
    ctx.fillStyle = STAGE.lantern;
    roundRect(ctx, lx + sway - 22, 496, 44, 58, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 140, 0.85)';
    ctx.fillRect(lx + sway - 22, 514, 44, 6);
    ctx.fillRect(lx + sway - 22, 536, 44, 6);
  }
}

function drawFighter(ctx, f, t) {
  const def = f.def;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const hitFlash = f.state === STATE.HIT && (f.stateTime % 4 < 2);
  const crouch = f.state === STATE.CROUCH || f.state === STATE.BLOCK;
  const bodyH = crouch ? 96 : 132;
  const hipY = y - 58;
  const shoulderY = y - bodyH + 18;

  ctx.save();
  ctx.translate(x, y);
  // Ground shadow stays flat even when the fighter is down.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === STATE.DOWN) ctx.rotate(dir * 1.35);

  const skin = hitFlash ? '#ffffff' : def.skin;
  const dark = def.dark;
  const light = def.light;
  const trim = def.trim;
  const bob = f.state === STATE.IDLE ? Math.sin(t * 0.06 + f.id) * 2 : 0;
  const walkSwing = f.state === STATE.WALK ? Math.sin(f.walkCycle * 2) * 10 : 0;

  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY - y);
  ctx.lineTo(-12 + walkSwing, -6);
  ctx.moveTo(0, hipY - y);
  ctx.lineTo(12 - walkSwing, -6);
  ctx.stroke();
  // Torso.
  ctx.fillStyle = skin;
  roundRect(ctx, -24, shoulderY - y + bob, 48, hipY - shoulderY + 6, 12);
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = trim;
  ctx.fillRect(-24, hipY - y - 8 + bob, 48, 8);
  // Head with a topknot.
  const headY = shoulderY - y - 26 + bob;
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, headY, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(0, headY - 6, 19, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-4, headY - 34, 8, 14);
  // Headband tails fluttering.
  ctx.strokeStyle = trim;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, headY - 8);
  ctx.quadraticCurveTo(-34 - dir * 6, headY + 2 + Math.sin(t * 0.15) * 4, -44 - dir * 8, headY + 10);
  ctx.stroke();
  // Eyes look toward the foe.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(dir * 7, headY - 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Arms and the striking limb, posed by state.
  const armY = shoulderY - y + 14 + bob;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 11;
  if (f.state === STATE.PUNCH) {
    const ext = Math.min(1, f.stateTime / 4) * 62;
    ctx.beginPath();
    ctx.moveTo(dir * 10, armY);
    ctx.lineTo(dir * (16 + ext), armY - 4);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(dir * (22 + ext), armY - 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-dir * 10, armY + 6);
    ctx.lineTo(-dir * 22, armY + 18);
    ctx.stroke();
  } else if (f.state === STATE.KICK) {
    const ext = Math.min(1, f.stateTime / 6) * 78;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(dir * 6, hipY - y + 6);
    ctx.lineTo(dir * (14 + ext), hipY - y - 26);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(dir * (20 + ext), hipY - y - 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skin;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(dir * 12, armY);
    ctx.lineTo(dir * 24, armY + 14);
    ctx.stroke();
  } else if (f.state === STATE.SPECIAL) {
    const charge = Math.min(1, f.stateTime / 10);
    ctx.beginPath();
    ctx.moveTo(dir * 10, armY);
    ctx.lineTo(dir * 34, armY - 6);
    ctx.stroke();
    const g = ctx.createRadialGradient(dir * 40, armY - 8, 2, dir * 40, armY - 8, 26 * charge + 6);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, def.glow);
    g.addColorStop(1, 'rgba(255, 122, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(dir * 40, armY - 8, 26 * charge + 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === STATE.BLOCK) {
    ctx.beginPath();
    ctx.moveTo(dir * 10, armY);
    ctx.lineTo(dir * 26, armY - 16);
    ctx.moveTo(-dir * 10, armY);
    ctx.lineTo(dir * 4, armY - 20);
    ctx.stroke();
  } else {
    const swing = f.state === STATE.WALK ? Math.sin(f.walkCycle * 2) * 8 : Math.sin(t * 0.06 + f.id) * 3;
    ctx.beginPath();
    ctx.moveTo(dir * 10, armY);
    ctx.lineTo(dir * 22, armY + 14 + swing);
    ctx.moveTo(-dir * 10, armY);
    ctx.lineTo(-dir * 20, armY + 16 - swing);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size + 14);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.4, p.color);
  g.addColorStop(1, 'rgba(255, 122, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 22);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac > 0.3 ? color : '#ff3b30';
  if (flip) ctx.fillRect(x + w - fw, y, fw, 22);
  else ctx.fillRect(x, y, fw, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x, y, w, 5);
}

function meterBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#12203a';
  ctx.fillRect(x, y, w, 8);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, 8);
  else ctx.fillRect(x, y, fw, 8);
}

export function drawHud(ctx, game) {
  const { p1, p2 } = game;
  ctx.textBaseline = 'alphabetic';
  // Names and health.
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1240, 44);
  healthBar(ctx, 40, 54, 480, p1.health / MAX_HEALTH, '#ffcf3f', false);
  healthBar(ctx, 760, 54, 480, p2.health / MAX_HEALTH, '#ffcf3f', true);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 96, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 96, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, 600, 40, 80, 56, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 82);
  // Meters.
  meterBar(ctx, 40, 108, 240, p1.meter / MAX_METER, p1.def.glow, false);
  meterBar(ctx, 1000, 108, 240, p2.meter / MAX_METER, p2.def.glow, true);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for special', 40, 134);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for special', 1240, 134);
  // Round label.
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round}`, 640, 118);
}

function drawCenterText(ctx, main, sub, color) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 250, VIEW_W, 150);
  ctx.fillStyle = color;
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.fillText(main, VIEW_W / 2, 340);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 384);
  }
}

export function render(ctx, game, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const shake = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawStage(ctx, t);
  for (const p of game.projectiles) drawProjectile(ctx, p);
  drawFighter(ctx, game.p2, t);
  drawFighter(ctx, game.p1, t);
  drawParticles(ctx, game.particles);
  ctx.restore();
  drawHud(ctx, game);

  if (game.phase === 'title') {
    ctx.fillStyle = 'rgba(20, 8, 40, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.fillText('EMBER & TIDE', VIEW_W / 2, 200);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('Duel at Sunset Dojo', VIEW_W / 2, 248);
    ctx.font = '22px Arial, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('A two-player fighting game — two fighters, one screen, no network.', VIEW_W / 2, 300);
    // Versus card.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, 340, 330, 600, 110, 14);
    ctx.fill();
    ctx.fillStyle = '#ff7a3c';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('EMBER', 380, 382);
    ctx.fillStyle = '#3fb7ff';
    ctx.textAlign = 'right';
    ctx.fillText('TIDE', 900, 382);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', 640, 386);
    ctx.font = '18px Arial, sans-serif';
    ctx.fillStyle = '#d8d8d8';
    ctx.fillText('the Flame Dancer', 380, 414);
    ctx.fillText('the Still Water', 900, 414);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H fireball', VIEW_W / 2, 500);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / ice shard', VIEW_W / 2, 532);
    ctx.fillStyle = game.blink ? '#ffd166' : '#ffffff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('Press ENTER or click to fight — best of 3 rounds, 60 seconds each', VIEW_W / 2, 592);
    ctx.font = '16px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('First to 2 round wins takes the dojo. M mutes the sound.', VIEW_W / 2, 626);
  } else if (game.phase === 'intro') {
    drawCenterText(ctx, `ROUND ${game.round}`, 'First to 2 round wins', '#ffd166');
  } else if (game.phase === 'fight') {
    if (game.banner) drawCenterText(ctx, game.banner, '', '#ffd166');
  } else if (game.phase === 'roundEnd') {
    const w = game.roundWinner;
    drawCenterText(ctx, 'K.O.!', w ? `${w.name} takes round ${game.round}` : 'Time up — a draw', '#ff5a4e');
  } else if (game.phase === 'matchEnd') {
    const w = game.matchWinner;
    drawCenterText(ctx, `${w.name} WINS!`, `${w.title} takes the dojo — press R for a rematch`, w.def.glow);
  }
}
