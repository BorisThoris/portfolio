// Bob, a man made of eleven points and the sticks between them, and a red ball.
import { INK, Surface, hex, random, sprite, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, GROUND = 84;
const skyTop = hex("#56b2dd"), skyLow = hex("#d5efe4"), grass = hex("#5fae4c"), grassDark = hex("#3f8a3f"), grassLight = hex("#86cb5c"), fence = hex("#f3ead2"), fenceDark = hex("#c9b994"), house = hex("#e79a6c"), roof = hex("#a3453a"), glass = hex("#9adbe6");
const skin = hex("#f1bf93"), skinDark = hex("#c98a60"), shirt = hex("#f6d24a"), shirtDark = hex("#cf9f26"), jeans = hex("#35629c"), jeansDark = hex("#23457a"), hair = hex("#54301f"), shoe = hex("#2a2320");
const red = hex("#e23b34"), redDark = hex("#9e1f26"), redLight = hex("#ff7a63");
const TREE = sprite(["...ggg...", ".ggggggg.", "gglgggggg", "glggggggd", "ggggggddd", ".gggdddd.", "...tt....", "...tt....", "...tt...."], { g: "#4a9a46", l: "#86cb5c", d: "#2f7038", t: "#7a4f2e" });
// head, neck, hip, elbows, hands, knees, feet: standing, from the middle of the feet.
const STAND = [[0, -39], [0, -32], [0, -17], [-6, -26], [-7, -19], [6, -26], [7, -19], [-3, -8], [-4, 0], [3, -8], [4, 0]];
const BONES: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10], [0, 2]];
const LENGTH = BONES.map(([a, b]) => Math.hypot(STAND[a][0] - STAND[b][0], STAND[a][1] - STAND[b][1]));
type Point = { x: number; y: number; ox: number; oy: number };

class Bobball implements Actor {
  private t = 0; private x = 108; private down = 0; private rise = 1; private next = 1.4; private score = 0; private pop: { x: number; y: number; n: number; life: number } | null = null;
  private man: Point[] = []; private ball: { x: number; y: number; vx: number; vy: number; hit: boolean } | null = null; private aim = { x: 40, y: 50 };
  private yard = new Surface(W, H);
  constructor() {
    this.man = STAND.map(([x, y]) => ({ x: this.x + x, y: GROUND + y, ox: this.x + x, oy: GROUND + y }));
    const s = this.yard, roll = random(4);
    s.gradient(0, 0, W, 66, [skyTop, skyLow], 5);
    s.rect(14, 30, 46, 36, house); for (let y = 0; y < 14; y++) s.rect(10 + y * 1.2, 30 - y, 54 - y * 2.4, 1, roof); s.rect(22, 40, 10, 10, glass); s.rect(42, 40, 10, 10, glass); s.rect(26, 40, 1, 10, fence); s.rect(46, 40, 1, 10, fence); s.rect(33, 52, 8, 14, roof);
    s.sprite(TREE, 118, 34, 4);
    for (let x = 0; x < W; x += 7) { s.rect(x, 55, 5, 13, fence); s.rect(x + 1, 54, 3, 1, fence); s.rect(x + 4, 55, 1, 13, fenceDark); } s.rect(0, 59, W, 2, fenceDark);
    s.gradient(0, 67, W, H - 67, [grassLight, grass, grassDark], 3);
    for (let i = 0; i < 90; i++) s.set(roll() * W, 68 + roll() * 32, roll() > 0.5 ? grassLight : grassDark);
  }
  point(x: number, y: number) { this.aim = { x, y }; }
  press(x: number, y: number) { this.throwAt(x, y); this.next = 5; }
  private throwAt(x: number, y: number) {
    const from = { x: 8, y: 92 }, time = 0.42; beep(300, 0.12, "sine", 0.06, 620);
    this.ball = { ...from, vx: (x - from.x) / time, vy: (y - from.y) / time - 0.5 * 150 * time, hit: false };
  }
  step(dt: number) {
    this.t += dt;
    if ((this.next -= dt) < 0) { const target = this.man[Math.random() < 0.45 ? 0 : 2]; this.throwAt(target.x, target.y); this.next = 4.6; }
    const { ball, man } = this;
    if (ball) {
      ball.vy += 150 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y > 92 && ball.vy > 0) { ball.y = 92; ball.vy *= -0.6; ball.vx *= 0.8; }
      if (ball.x > W + 20 || Math.abs(ball.vx) < 4) this.ball = null;
      else if (!ball.hit) for (const [i, p] of man.entries()) if (Math.hypot(p.x - ball.x, p.y - ball.y) < (i === 0 ? 10 : 8)) {
        ball.hit = true; const n = i === 0 ? 30 : 10; this.score += n; this.pop = { x: p.x, y: p.y - 10, n, life: 1.1 };
        if (!this.down) for (const q of man) { q.ox = q.x; q.oy = q.y; }
        for (const q of man) { const near = Math.max(0.12, 1 - Math.hypot(q.x - p.x, q.y - p.y) / 30); q.ox -= ball.vx * 0.017 * near; q.oy -= (ball.vy * 0.01 - 1.6) * near; }
        this.down = 2.6; this.rise = 0; ball.vx *= -0.35; ball.vy = -40; beep(n === 30 ? 190 : 130, 0.18, "square", 0.08, 60);
        break;
      }
    }
    if (this.pop && (this.pop.life -= dt) < 0) this.pop = null;
    if (this.down > 0) {
      for (const p of man) { const vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985; p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + 210 * dt * dt; }
      for (let k = 0; k < 8; k++) {
        BONES.forEach(([a, b], i) => { const p = man[a], q = man[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, off = ((d - LENGTH[i]) / d) * 0.5; p.x += dx * off; p.y += dy * off; q.x -= dx * off; q.y -= dy * off; });
        man.forEach((p, i) => { const floor = GROUND - (i === 0 ? 5 : 1); if (p.y > floor) { p.y = floor; p.ox = p.x - (p.x - p.ox) * 0.6; } if (p.x > W - 5) p.x = W - 5; if (p.x < 40) p.x = 40; });
      }
      if ((this.down -= dt) <= 0) { this.down = 0; this.x = Math.max(80, Math.min(140, man[2].x)); }
    } else {
      this.rise = Math.min(1, this.rise + dt * 1.3);
      const pull = 0.06 + this.rise * 0.3, sway = Math.sin(this.t * 2) * 0.8, alarm = this.ball && !this.ball.hit ? 1 : 0;
      man.forEach((p, i) => { const [sx, sy] = STAND[i]; const arm = i === 4 || i === 6 ? alarm * 19 : i === 3 || i === 5 ? alarm * 5 : 0; p.x += (this.x + sx + (i < 7 ? sway : 0) - p.x) * pull; p.y += (GROUND + sy - arm - p.y) * pull; });
    }
  }
  draw(s: Surface) {
    s.px.set(this.yard.px);
    const m = this.man, limb = (a: number, b: number, color: Color, thick: number) => s.line(m[a].x, m[a].y, m[b].x, m[b].y, color, thick);
    for (let x = -14; x < 15; x++) if (Math.abs(x) < 11 || x & 1) s.set(m[2].x + x, GROUND + 2, grassDark);
    limb(1, 5, shirtDark, 4); limb(5, 6, skinDark, 3); limb(2, 9, jeansDark, 5); limb(9, 10, jeansDark, 4); s.rect(m[10].x - 2, m[10].y - 1, 6, 3, shoe);
    limb(2, 7, jeans, 5); limb(7, 8, jeans, 4); s.rect(m[8].x - 2, m[8].y - 1, 6, 3, shoe);
    limb(1, 2, shirtDark, 11); limb(1, 2, shirt, 9); limb(1, 3, shirt, 4); limb(3, 4, skin, 3);
    const { x, y } = m[0]; s.disc(x, y, 7, INK); s.disc(x, y, 6, skin); s.disc(x, y - 3.4, 4.6, hair); s.rect(x - 5, y - 2, 10, 2, skin);
    if (this.down) { for (const side of [-3, 2]) { s.set(x + side - 1, y, INK); s.set(x + side + 1, y, INK); s.set(x + side, y + 1, INK); s.set(x + side - 1, y + 2, INK); s.set(x + side + 1, y + 2, INK); } s.rect(x - 1, y + 4, 3, 1, INK); }
    else { const look = this.ball ? -1 : Math.sign(this.aim.x - x); s.rect(x - 3 + look, y, 2, 2, INK); s.rect(x + 2 + look, y, 2, 2, INK); if (this.ball && !this.ball.hit) s.rect(x - 1, y + 3, 3, 3, INK); else s.rect(x - 1, y + 4, 3, 1, INK); }
    if (this.ball) { s.disc(this.ball.x, 95, 4, grassDark); s.ball(this.ball.x, this.ball.y, 5.5, red, redDark, redLight); } else s.ball(9, 91, 5.5, red, redDark, redLight);
    if (this.pop) s.text(`+${this.pop.n}`, Math.round(this.pop.x - 8), Math.round(this.pop.y - (1.1 - this.pop.life) * 14), this.pop.n === 30 ? red : fence, 1, INK);
    s.rect(3, 3, 6 * String(this.score).length + 5, 11, INK); s.text(String(this.score), 6, 5, shirt);
  }
}
export const bobball: SceneModule = { cells: [W, H], warm: 1.6, label: "Bob stands in his yard while someone throws a ball at him.", hint: "Press to throw at him.", create: () => new Bobball() };
