// input.js — keyboard and mouse, kept in one place: the game asks this
// module what the player is doing, never the DOM directly.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    // Edge-triggered actions, consumed by the game loop once each.
    pressed: new Set(),
    clicked: false,
  };

  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function onKeyDown(e) {
    const name = keyMap[e.code];
    if (name) {
      input[name] = true;
      // Taps count too: sail trimming reads the edge, steering the hold.
      if (!e.repeat) input.pressed.add(e.code);
      e.preventDefault();
      return;
    }
    if (['Space', 'Enter', 'KeyP', 'KeyM', 'KeyR', 'KeyQ', 'KeyE'].includes(e.code)) {
      if (!e.repeat) input.pressed.add(e.code);
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    const name = keyMap[e.code];
    if (name) input[name] = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(e) {
    onMouseMove(e);
    input.mouseDown = true;
    input.clicked = true;
  }

  function onMouseUp() {
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Call once per frame: was this key pressed since the last frame?
  input.consume = (code) => {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };

  // Call once per frame: was the canvas clicked since the last frame?
  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = false;
    return c;
  };

  input.detach = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  };

  return input;
}
