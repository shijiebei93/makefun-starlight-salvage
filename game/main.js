// Starlight Salvage — main. One job: own the canvas, the frame loop and the
// screen state, and hand input to the world. ?shot=start|play|end stages a
// screenshot scene instead of starting a live game; ?seed= sets its seed.
import { FIELD } from './config.js';
import { createInput, firing, moveAxes } from './input.js';
import { createWorld, STEP } from './world.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '', 10);

const world = createWorld(Number.isFinite(seed) ? seed : 20261202);
const input = createInput(canvas);
let screen = SCREEN_TITLE;
let accumulator = 0;
let lastTime = performance.now();
let lastAnnounced = '';

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * dpr);
  canvas.height = Math.round(FIELD.height * scale * dpr);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform((canvas.width / FIELD.width), 0, 0, (canvas.height / FIELD.height), 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce() {
  const s = world.state;
  const text = screen === SCREEN_TITLE
    ? 'Starlight Salvage. Press Space or click to start.'
    : screen === SCREEN_OVER
      ? `Game over. Final score ${s.score}. Press R or click to play again.`
      : `Score ${s.score}. ${s.lives} ships left. Wave ${s.wave}.`;
  if (text !== lastAnnounced) {
    statusLine.textContent = text;
    lastAnnounced = text;
  }
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const axes = moveAxes(input);
    const control = {
      ax: axes.x,
      ay: axes.y,
      fire: firing(input),
      mouseX: input.mouseX,
      mouseY: input.mouseY,
      mouseActive: input.mouseX !== null,
    };
    if (world.state.status === 'title' && (input.pressedSpace || input.clicked)) {
      world.startGame();
      screen = SCREEN_PLAY;
    } else if (world.state.status === 'over' && (input.keys.has('r') || input.clicked)) {
      world.startGame();
      screen = SCREEN_PLAY;
    }
    const events = world.step(STEP, control);
    if (world.state.status === 'over') screen = SCREEN_OVER;
    void events;
    input.pressedSpace = false;
    input.clicked = false;
  }
  draw(ctx, world, screen);
  announce();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage the scene once and draw it; no live loop needed,
  // but keep one frame on the books so the canvas is painted.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  draw(ctx, world, screen);
  announce();
} else {
  requestAnimationFrame(frame);
}
