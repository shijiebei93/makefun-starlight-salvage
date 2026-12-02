// Starlight Salvage — world. One job: the rules. It owns the ship, bullets,
// meteors, cores, waves, score and lives, and steps them forward; it draws nothing.
import { BULLET, COLORS, CORE, DANGER_BONUS, DANGER_LINE, FIELD, MAX_LIVES, METEOR, SHIP, START_LIVES, waveSpec } from './config.js';

export const EVENT_OVER = 1;
export const EVENT_WAVE = 2;
export const STEP = 1 / 60;

/** Small deterministic PRNG so a seeded run always plays the same way. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMeteor(rng, wave, kind) {
  const spec = METEOR[kind];
  const speed = spec.speedMin + rng() * (spec.speedMax - spec.speedMin) + waveSpec(wave).speedBonus;
  const verts = [];
  const points = 9;
  for (let i = 0; i < points; i += 1) {
    verts.push(0.72 + rng() * 0.38); // jagged rock outline, radius factor per vertex
  }
  return {
    kind,
    x: spec.radius + rng() * (FIELD.width - spec.radius * 2),
    y: -spec.radius - rng() * 80,
    vx: (rng() - 0.5) * 46,
    vy: speed,
    radius: spec.radius,
    score: spec.score,
    rot: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 1.6,
    verts,
    active: true,
  };
}

function pickKind(rng, wave) {
  const roll = rng();
  if (roll < waveSpec(wave).largeChance) return 'large';
  if (roll < 0.55) return 'medium';
  return 'small';
}

export function createWorld(seed = 20261202) {
  const world = {
    rng: mulberry32(seed),
    state: null,
  };
  world.reset = (nextSeed) => {
    if (nextSeed !== undefined) world.rng = mulberry32(nextSeed);
    world.state = {
      status: 'title',
      score: 0,
      best: 0,
      lives: START_LIVES,
      wave: 1,
      waveKills: 0,
      waveTarget: waveSpec(1).killsToClear,
      coresCollected: 0,
      ship: { x: FIELD.width / 2, y: FIELD.height - 90, tilt: 0 },
      bullets: [],
      meteors: [],
      cores: [],
      particles: [],
      texts: [],
      spawnTimer: 0.6,
      fireTimer: 0,
      invuln: 0,
      banner: null,
      bannerT: 0,
      time: 0,
      shake: 0,
      seed: nextSeed ?? seed,
    };
    // A few meteors already drifting behind the title screen.
    for (let i = 0; i < 5; i += 1) {
      const m = makeMeteor(world.rng, 1, pickKind(world.rng, 1));
      m.y = world.rng() * FIELD.height * 0.6;
      world.state.meteors.push(m);
    }
  };
  world.reset(seed);

  world.startGame = () => {
    const best = world.state.best;
    world.reset(world.state.seed);
    world.state.best = best;
    world.state.status = 'play';
    world.state.banner = { text: 'WAVE 1', sub: 'Salvage the cores. Dodge the rocks.' };
    world.state.bannerT = 2.2;
  };

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = world.rng() * Math.PI * 2;
      const v = speed * (0.3 + world.rng() * 0.7);
      world.state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + world.rng() * 0.4,
        maxLife: 0.9,
        size: 2 + world.rng() * 3,
        color,
      });
    }
  }

  function addText(x, y, text, color) {
    world.state.texts.push({ x, y, text, color, life: 1.1 });
  }

  function destroyMeteor(meteor, byBullet) {
    const s = world.state;
    meteor.active = false;
    burst(meteor.x, meteor.y, COLORS.meteor, meteor.kind === 'large' ? 16 : 9, 190);
    if (!byBullet) return;
    let points = meteor.score;
    if (meteor.y > FIELD.height * DANGER_LINE) {
      points += Math.round(meteor.score * DANGER_BONUS);
      addText(meteor.x, meteor.y, `DANGER +${points}`, COLORS.danger);
    } else {
      addText(meteor.x, meteor.y, `+${points}`, COLORS.hud);
    }
    s.score += points;
    s.waveKills += 1;
    if (meteor.kind === 'large') {
      // A big rock breaks into two small ones flying apart.
      for (const dir of [-1, 1]) {
        const small = makeMeteor(world.rng, s.wave, 'small');
        small.x = meteor.x + dir * 18;
        small.y = meteor.y;
        small.vx = dir * (70 + world.rng() * 60);
        small.vy = meteor.vy * 0.8;
        s.meteors.push(small);
      }
    }
    if (world.rng() < CORE.dropChance) {
      s.cores.push({ x: meteor.x, y: meteor.y, vy: CORE.fallSpeed, radius: CORE.radius, active: true, pulse: world.rng() * Math.PI * 2 });
    }
    if (s.waveKills >= s.waveTarget) {
      s.wave += 1;
      s.waveKills = 0;
      s.waveTarget = waveSpec(s.wave).killsToClear;
      s.banner = { text: `WAVE ${s.wave}`, sub: 'Faster. Denser. Richer.' };
      s.bannerT = 2.2;
      s.spawnTimer = 0.8;
    }
  }

  function hitShip(meteor) {
    const s = world.state;
    meteor.active = false;
    burst(s.ship.x, s.ship.y, COLORS.shipTrim, 22, 260);
    burst(meteor.x, meteor.y, COLORS.meteor, 12, 200);
    s.lives -= 1;
    s.shake = 0.35;
    if (s.lives <= 0) {
      s.status = 'over';
      s.best = Math.max(s.best, s.score);
      return EVENT_OVER;
    }
    s.invuln = SHIP.invulnSeconds;
    return 0;
  }

  /**
   * Advance the world one fixed step. `control` is { ax, ay, fire, mouseX,
   * mouseY, mouseActive } from input.js; `autoFire` lets the screenshot
   * autopilot hold the trigger. Returns an EVENT_* bitmask.
   */
  world.step = (dt, control, autoFire = false) => {
    const s = world.state;
    let events = 0;
    s.time += dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
    if (s.bannerT > 0) s.bannerT -= dt;
    for (const p of s.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    s.particles = s.particles.filter((p) => p.life > 0);
    for (const t of s.texts) {
      t.y -= 34 * dt;
      t.life -= dt;
    }
    s.texts = s.texts.filter((t) => t.life > 0);

    if (s.status === 'title') {
      // Ambient drift behind the title screen; meteors never hurt anyone here.
      for (const m of s.meteors) {
        m.y += m.vy * 0.5 * dt;
        m.rot += m.rotSpeed * dt;
        if (m.y - m.radius > FIELD.height) {
          Object.assign(m, makeMeteor(world.rng, 1, pickKind(world.rng, 1)));
        }
      }
      return events;
    }
    if (s.status === 'over') {
      for (const m of s.meteors) {
        m.y += m.vy * 0.4 * dt;
        m.rot += m.rotSpeed * dt;
      }
      return events;
    }

    // --- ship ---
    const ship = s.ship;
    if (s.invuln > 0) s.invuln -= dt;
    let targetX = ship.x;
    let targetY = ship.y;
    if (control.ax !== 0 || control.ay !== 0) {
      targetX = ship.x + control.ax * SHIP.speed * dt;
      targetY = ship.y + control.ay * SHIP.speed * dt;
    } else if (control.mouseActive && control.mouseX !== null && control.mouseY !== null) {
      const dx = control.mouseX - ship.x;
      const dy = control.mouseY - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const stepLen = Math.min(dist, SHIP.speed * dt);
        targetX = ship.x + (dx / dist) * stepLen;
        targetY = ship.y + (dy / dist) * stepLen;
      }
    }
    ship.tilt = Math.max(-0.35, Math.min(0.35, (targetX - ship.x) * 0.02));
    ship.x = Math.max(SHIP.radius, Math.min(FIELD.width - SHIP.radius, targetX));
    ship.y = Math.max(FIELD.height * 0.35, Math.min(FIELD.height - SHIP.radius - 8, targetY));

    // --- firing ---
    s.fireTimer -= dt;
    if ((control.fire || autoFire) && s.fireTimer <= 0) {
      s.fireTimer = SHIP.fireCooldown;
      s.bullets.push({ x: ship.x, y: ship.y - SHIP.radius - 6, vy: -BULLET.speed, radius: BULLET.radius, active: true });
      burst(ship.x, ship.y - SHIP.radius - 4, COLORS.bullet, 2, 60);
    }

    // --- spawns ---
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0 && s.bannerT <= 0) {
      s.spawnTimer = waveSpec(s.wave).spawnInterval * (0.7 + world.rng() * 0.6);
      s.meteors.push(makeMeteor(world.rng, s.wave, pickKind(world.rng, s.wave)));
    }

    // --- bullets ---
    for (const b of s.bullets) {
      b.y += b.vy * dt;
      if (b.y < -20) b.active = false;
    }
    // --- meteors ---
    for (const m of s.meteors) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += m.rotSpeed * dt;
      if (m.x < -m.radius * 2 || m.x > FIELD.width + m.radius * 2) m.vx = -m.vx;
      if (m.y - m.radius > FIELD.height + 40) m.active = false;
    }
    // --- cores ---
    for (const c of s.cores) {
      c.y += c.vy * dt;
      c.pulse += dt * 5;
      if (c.y - c.radius > FIELD.height) c.active = false;
    }

    // --- bullet vs meteor ---
    for (const b of s.bullets) {
      if (!b.active) continue;
      for (const m of s.meteors) {
        if (!m.active) continue;
        const dx = b.x - m.x;
        const dy = b.y - m.y;
        const reach = m.radius + b.radius;
        if (dx * dx + dy * dy < reach * reach) {
          b.active = false;
          destroyMeteor(m, true);
          break;
        }
      }
    }
    s.bullets = s.bullets.filter((b) => b.active);
    s.meteors = s.meteors.filter((m) => m.active);

    // --- meteor vs ship ---
    if (s.invuln <= 0) {
      for (const m of s.meteors) {
        if (!m.active) continue;
        const dx = m.x - ship.x;
        const dy = m.y - ship.y;
        const reach = m.radius + SHIP.radius * 0.8;
        if (dx * dx + dy * dy < reach * reach) {
          events |= hitShip(m);
          break;
        }
      }
    }
    s.meteors = s.meteors.filter((m) => m.active);

    // --- core vs ship ---
    for (const c of s.cores) {
      if (!c.active) continue;
      const dx = c.x - ship.x;
      const dy = c.y - ship.y;
      const reach = c.radius + SHIP.radius;
      if (dx * dx + dy * dy < reach * reach) {
        c.active = false;
        s.score += CORE.score;
        s.coresCollected += 1;
        burst(c.x, c.y, COLORS.core, 10, 140);
        if (s.coresCollected % 5 === 0 && s.lives < MAX_LIVES) {
          s.lives += 1;
          addText(ship.x, ship.y - 30, 'EXTRA SHIP!', COLORS.core);
        } else {
          addText(c.x, c.y, `+${CORE.score} CORE`, COLORS.core);
        }
      }
    }
    s.cores = s.cores.filter((c) => c.active);
    return events;
  };

  return world;
}
