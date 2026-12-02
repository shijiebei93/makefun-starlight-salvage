// Starlight Salvage — render. One job: draw the world on the canvas, HUD,
// title and game-over screens included. It never changes the world.
import { BULLET, COLORS, FIELD, SHIP } from './config.js';
import { mulberry32 } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const stars = (() => {
  const rng = mulberry32(99);
  const list = [];
  for (let i = 0; i < 120; i += 1) {
    list.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.7,
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.8,
    });
  }
  return list;
})();

function drawShip(ctx, x, y, tilt, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Engine flame.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(0, 12 + 10 + Math.random() * 6);
  ctx.lineTo(6, 12);
  ctx.closePath();
  ctx.fill();
  // Hull: a slim salvage dart.
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  // Side pods.
  ctx.fillStyle = COLORS.shipTrim;
  ctx.fillRect(-14, 2, 4, 9);
  ctx.fillRect(10, 2, 4, 9);
  // Cockpit.
  ctx.fillStyle = '#bde6ff';
  ctx.beginPath();
  ctx.arc(0, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMeteor(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.fillStyle = COLORS.meteor;
  ctx.beginPath();
  for (let i = 0; i < m.verts.length; i += 1) {
    const angle = (i / m.verts.length) * Math.PI * 2;
    const r = m.radius * m.verts[i];
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.meteorDark;
  ctx.beginPath();
  ctx.arc(-m.radius * 0.3, -m.radius * 0.2, m.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(m.radius * 0.35, m.radius * 0.3, m.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCore(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.sin(c.pulse) * 0.3);
  ctx.shadowColor = COLORS.coreGlow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.core;
  const r = c.radius * (1 + Math.sin(c.pulse) * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 12);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.banner;
  ctx.fillText('SCORE', FIELD.width / 2, 46);

  // Lives, top-left corner, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SHIPS', 16, 16);
  for (let i = 0; i < state.lives; i += 1) {
    drawShip(ctx, 34 + i * 26, 48, 0, 0.62);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 16, 16);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(state.wave), FIELD.width - 16, 32);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.core;
  ctx.fillText(`CORES ${state.coresCollected}`, FIELD.width - 16, 62);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4, 8, 24, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.banner;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/** Draw one frame. `screen` is one of SCREEN_TITLE / SCREEN_PLAY / SCREEN_OVER. */
export function draw(ctx, world, screen) {
  const s = world.state;
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * s.shake * 26, (Math.random() - 0.5) * s.shake * 26);
  }

  // Space.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, COLORS.spaceDeep);
  bg.addColorStop(1, COLORS.space);
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  // Nebula wash.
  ctx.fillStyle = 'rgba(46, 78, 160, 0.20)';
  ctx.beginPath();
  ctx.arc(180, 150, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 52, 130, 0.16)';
  ctx.beginPath();
  ctx.arc(800, 470, 170, 0, Math.PI * 2);
  ctx.fill();
  // Stars.
  for (const star of stars) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(s.time * star.speed + star.phase);
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Cores, meteors, bullets, particles.
  for (const c of s.cores) drawCore(ctx, c);
  for (const m of s.meteors) drawMeteor(ctx, m);
  ctx.strokeStyle = COLORS.bullet;
  ctx.lineWidth = BULLET.radius;
  ctx.lineCap = 'round';
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 8;
  for (const b of s.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + BULLET.length);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ship (blinks while invulnerable).
  const blink = s.invuln > 0 && Math.floor(s.time * 12) % 2 === 0;
  if (screen !== SCREEN_TITLE && !blink) {
    drawShip(ctx, s.ship.x, s.ship.y, s.ship.tilt);
  }

  // Floating score texts.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const t of s.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(4, 8, 24, 0.9)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHud(ctx, s);

  // Wave banner.
  if (s.banner && s.bannerT > 0 && screen === SCREEN_PLAY) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.bannerT));
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(s.banner.text, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.fillStyle = COLORS.hud;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(s.banner.sub, FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.globalAlpha = 1;
  }

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('STARLIGHT', FIELD.width / 2, 168);
    ctx.fillText('SALVAGE', FIELD.width / 2, 232);
    ctx.fillStyle = COLORS.core;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('A salvage run through the meteor field', FIELD.width / 2, 292);
    ctx.fillStyle = COLORS.hud;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Arrows / WASD or mouse to fly  •  Space or click to shoot', FIELD.width / 2, 350);
    ctx.fillText('Blast meteors for points — low shots pay a danger bonus.', FIELD.width / 2, 380);
    ctx.fillText('Catch glowing cores for +50. Every 5th core earns an extra ship.', FIELD.width / 2, 410);
    ctx.fillStyle = COLORS.ship;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 478);
    if (s.best > 0) {
      ctx.fillStyle = COLORS.hud;
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`BEST  ${s.best}`, FIELD.width / 2, 522);
    }
  }

  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, FIELD.width / 2 - 260, 170, 520, 280);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('GAME OVER', FIELD.width / 2, 205);
    ctx.fillStyle = COLORS.hud;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE   ${s.score}`, FIELD.width / 2, 290);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`BEST   ${s.best}      WAVE   ${s.wave}`, FIELD.width / 2, 330);
    ctx.fillStyle = COLORS.ship;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 395);
  }
  ctx.restore();
}
