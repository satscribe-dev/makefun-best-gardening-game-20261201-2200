// Mouse + keyboard input. Mouse position is reported in logical 1280x720
// coords (canvas is CSS-scaled, so we rescale client coords). Clicks are
// edge-triggered: `clicked` is true for exactly one frame.
export class Input {
  constructor(canvas) {
    this.mouse = { x: 0, y: 0, down: false };
    this.clicked = false;
    this.clickX = 0; this.clickY = 0;
    this.keys = {};
    this.pressed = {};
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 720;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      const r = canvas.getBoundingClientRect();
      this.clickX = ((e.clientX - r.left) / r.width) * 1280;
      this.clickY = ((e.clientY - r.top) / r.height) * 720;
      this.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    window.addEventListener('keydown', (e) => {
      if (!this.keys[e.key]) this.pressed[e.key] = true;
      this.keys[e.key] = true;
      if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key] = false; });
  }
  endFrame() {
    this.clicked = false;
    this.pressed = {};
  }
  hit(x, y, w, h) {
    return this.clicked && this.clickX >= x && this.clickX <= x + w && this.clickY >= y && this.clickY <= y + h;
  }
  hover(x, y, w, h) {
    return this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
  }
}
