// Starlight Salvage — screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh world for a fixed time, steered by
// an autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD, SHIP } from './config.js';
import { EVENT_OVER, STEP } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 300;

/** Steer the ship: dodge the nearest falling rock, chase cores, line up shots. */
function autopilot(state, skill) {
  const ship = state.ship;
  let nearestRock = null;
  let nearestRockDist = Infinity;
  for (const m of state.meteors) {
    if (!m.active || m.y > ship.y) continue;
    const d = ship.y - m.y;
    if (d < nearestRockDist) {
      nearestRockDist = d;
      nearestRock = m;
    }
  }
  let nearestCore = null;
  let nearestCoreDist = Infinity;
  for (const c of state.cores) {
    if (!c.active) continue;
    const d = Math.hypot(c.x - ship.x, c.y - ship.y);
    if (d < nearestCoreDist) {
      nearestCoreDist = d;
      nearestCore = c;
    }
  }
  // The end scene's pilot is reckless: it flies straight at the nearest rock.
  if (skill === 'end' && nearestRock) {
    const dx = nearestRock.x - ship.x;
    return { ax: dx > 8 ? 1 : dx < -8 ? -1 : 0, ay: 0, fire: true, mouseX: null, mouseY: null, mouseActive: false };
  }
  let ax = 0;
  if (nearestRock && nearestRockDist < 170 && Math.abs(nearestRock.x - ship.x) < 70) {
    // Danger close overhead: get out from under it.
    ax = nearestRock.x >= ship.x ? -1 : 1;
  } else if (nearestCore) {
    const dx = nearestCore.x - ship.x;
    ax = dx > 10 ? 1 : dx < -10 ? -1 : 0;
  } else if (nearestRock) {
    // Line up under the nearest rock to shoot it.
    const dx = nearestRock.x - ship.x;
    ax = dx > 10 ? 1 : dx < -10 ? -1 : 0;
  }
  // Drift back toward the lower third when nothing needs doing.
  const ay = ship.y < FIELD.height - 110 ? 1 : 0;
  return { ax, ay, fire: true, mouseX: null, mouseY: null, mouseActive: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset(7);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { ax: 0, ay: 0, fire: false, mouseX: null, mouseY: null, mouseActive: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startGame();
  const skill = name === 'end' ? 'end' : 'play';
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, skill), true);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.best };
}
