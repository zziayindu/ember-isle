// Ember Isle — keyboard and mouse state, read fresh every frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._pressed = new Set();
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this._pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.mouse.down = true;
      this.mouse.clicked = true;
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  get left() { return this.keys.has('a') || this.keys.has('arrowleft'); }
  get right() { return this.keys.has('d') || this.keys.has('arrowright'); }
  get up() { return this.keys.has('w') || this.keys.has('arrowup'); }
  get down() { return this.keys.has('s') || this.keys.has('arrowdown'); }

  /** True once, on the frame the key went down. */
  pressed(key) {
    return this._pressed.has(key.toLowerCase());
  }

  /** True once, on the frame the mouse was clicked. */
  get clicked() {
    return this.mouse.clicked;
  }

  /** Call at the end of each frame: one-shot flags clear. */
  endFrame() {
    this._pressed.clear();
    this.mouse.clicked = false;
  }
}
