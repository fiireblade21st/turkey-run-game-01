// input.js — keyboard and mouse for TURKEY RUN. Keys are read as
// held state plus one-shot "pressed" edges the game loop consumes, so a
// jump fires the exact frame the key goes down. Clicks are reported in
// canvas pixels so the canvas-drawn buttons can be hit with the mouse.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.anyKey = false;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      this.anyKey = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'KeyS', 'KeyW'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.clicks.push({ x, y });
      this.anyKey = true;
    });
  }

  jumpHeld() {
    return this.held.has('Space') || this.held.has('ArrowUp') || this.held.has('KeyW');
  }

  duckHeld() {
    return this.held.has('ArrowDown') || this.held.has('KeyS');
  }

  // True once per key press; the game loop calls this every frame.
  jumpPressed() {
    const hit = this.pressed.has('Space') || this.pressed.has('ArrowUp') || this.pressed.has('KeyW');
    if (hit) this.pressed.delete('Space'), this.pressed.delete('ArrowUp'), this.pressed.delete('KeyW');
    return hit;
  }

  actionPressed() {
    const hit = this.pressed.has('Enter') || this.pressed.has('Space');
    if (hit) this.pressed.delete('Enter'), this.pressed.delete('Space');
    return hit;
  }

  restartPressed() {
    const hit = this.pressed.has('KeyR');
    if (hit) this.pressed.delete('KeyR');
    return hit;
  }

  mutePressed() {
    const hit = this.pressed.has('KeyM');
    if (hit) this.pressed.delete('KeyM');
    return hit;
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  // Called at the end of every frame so a press never leaks into the next one.
  endFrame() {
    this.pressed.clear();
  }
}

export function insideButton(point, button) {
  return (
    point.x >= button.x &&
    point.x <= button.x + button.w &&
    point.y >= button.y &&
    point.y <= button.y + button.h
  );
}
