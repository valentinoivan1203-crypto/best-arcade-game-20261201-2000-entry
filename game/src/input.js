// NOVA DASH — input: arrows/WASD to fly, Space or click to pulse, P to pause,
// Enter/Space to confirm. Actions are edge-triggered: takeActions() returns what
// was pressed since the last call, then clears it.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PULSE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, inside: false };

  function keyDirection(code) {
    return code === 'ArrowLeft' || code === 'KeyA' ? 'left'
      : code === 'ArrowRight' || code === 'KeyD' ? 'right'
      : code === 'ArrowUp' || code === 'KeyW' ? 'up'
      : code === 'ArrowDown' || code === 'KeyS' ? 'down'
      : null;
  }

  function onKeyDown(event) {
    if (keyDirection(event.code) !== null) event.preventDefault();
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'Space') actions |= ACTION_PULSE;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerDown(event) {
    actions |= ACTION_PULSE;
    actions |= ACTION_CONFIRM;
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, inside: true };
  }

  function onPointerLeave() {
    mouse.inside = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);

  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    return { x, y };
  }

  function takeActions() {
    const out = actions;
    actions = 0;
    return out;
  }

  return { direction, takeActions, mouse: () => mouse };
}
