// Starlight Salvage — input. One job: turn keyboard and mouse into a small
// state object the world reads each step, and nothing else.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    clicked: false, // set on a fresh press, cleared by the game each step
    pressedSpace: false,
  };

  const toLocal = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.key === ' ') input.pressedSpace = true;
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLocal(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLocal(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

/** -1, 0 or 1 on each axis from the keys held down. */
export function moveAxes(input) {
  const left = input.keys.has('ArrowLeft') || input.keys.has('a');
  const right = input.keys.has('ArrowRight') || input.keys.has('d');
  const up = input.keys.has('ArrowUp') || input.keys.has('w');
  const down = input.keys.has('ArrowDown') || input.keys.has('s');
  return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
}

export function firing(input) {
  return input.keys.has(' ') || input.pressedSpace || input.mouseDown;
}
