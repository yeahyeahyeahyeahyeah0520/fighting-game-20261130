// input.js: keyboard state for two players on one keyboard, plus mouse clicks.
// One job only: turn raw DOM events into a clean per-frame view of what each
// player is holding and what they just pressed. No game logic lives here.

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this._onKeyUp = (e) => this.held.delete(e.code);
    this._onMouseMove = (e) => {
      const rect = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
      if (rect) {
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
        this.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
      }
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
    };
    this._onBlur = () => {
      this.held.clear();
      this.pressed.clear();
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  // Call once per frame, after the game has read the inputs.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  down(code) {
    return this.held.has(code);
  }

  justPressed(code) {
    return this.pressed.has(code);
  }

  // A player's current intent this frame: -1/0/1 walk, jump, block, attacks.
  readPlayer(map) {
    const left = this.down(map.left) ? -1 : 0;
    const right = this.down(map.right) ? 1 : 0;
    return {
      move: left + right,
      jump: this.justPressed(map.jump),
      block: this.down(map.block),
      punch: this.justPressed(map.punch),
      kick: this.justPressed(map.kick),
      special: this.justPressed(map.special),
    };
  }
}
