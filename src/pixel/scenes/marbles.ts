import { INK, Surface, WHITE, dither, hex, mix, random, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, CX = 88, CY = 50, R = 42;
const dirt = hex("#c79a63"), dirtDark = hex("#a87c49"), dirtLight = hex("#ddb981"), chalk = hex("#fbf1da"), shade = hex("#7d5a35");
const sets = [["#3cb7e0", "#1c6590", "#b9f0ff"], ["#ef5f4c", "#94262c", "#ffc0a8"], ["#62c462", "#2a7440", "#cbf5b4"], ["#a77be8", "#5b3a9c", "#e3cdff"], ["#ffc93c", "#b2701c", "#fff2b8"]].map((set) => set.map(hex));
type Marble = { x: number; y: number; vx: number; vy: number; r: number; kind: number; turn: number; out: number };
class Marbles implements Actor {
  private yard = new Surface(W, H); private list: Marble[] = []; private won: number[] = []; private next = 1; private t = 0; private aim: { x: number; y: number } | null = null; private rest = 0;
  constructor() { const s = this.yard, roll = random(6); s.clear(dirt); for (let i = 0; i < 900; i++) { const x = roll() * W, y = roll() * H; s.rect(x, y, roll() > 0.8 ? 2 : 1, 1, roll() > 0.5 ? dirtLight : dirtDark); } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.abs(Math.hypot(x - CX, y - CY) - R + Math.sin(Math.atan2(y - CY, x - CX) * 9) * 0.6); if (d < 1.2 && dither(x * 3, y * 7) < 0.86) s.set(x, y, chalk); } this.rack(); }
  private rack() { this.list = [{ x: 14, y: 50, vx: 0, vy: 0, r: 6.5, kind: 4, turn: 0, out: 0 }]; for (let i = 0; i < 13; i++) { const ring = i === 0 ? 0 : i < 5 ? 11 : 21, a = i < 5 ? (i * Math.PI) / 2 : ((i - 5) * Math.PI) / 4 + 0.4; this.list.push({ x: CX + Math.cos(a) * ring, y: CY + Math.sin(a) * ring, vx: 0, vy: 0, r: 4.3, kind: i % 4, turn: i, out: 0 }); } this.won = []; }
  point(x: number, y: number, inside: boolean) { this.aim = inside ? { x, y } : null; }
  press(x: number, y: number) { this.flick(x, y); this.next = 3.2; }
  private flick(x: number, y: number) { const [me] = this.list; if (Math.hypot(me.vx, me.vy) > 12 || this.rest > 0) { me.x = 14; me.y = 50; } const d = Math.hypot(x - me.x, y - me.y) || 1; me.vx = ((x - me.x) / d) * 235; me.vy = ((y - me.y) / d) * 235; beep(700, 0.05, "triangle", 0.1); }
  step(dt: number) {
    this.t += dt; const { list } = this; if ((this.next -= dt) < 0) { const inside = list.slice(1).filter((m) => !m.out); if (inside.length < 3) { this.rack(); this.next = 1.2; } else { const m = inside[(Math.random() * inside.length) | 0]; list[0].x = 14; list[0].y = 24 + Math.random() * 52; this.flick(m.x, m.y + (Math.random() - 0.5) * 5); this.next = 2.9; } }
    for (let pass = 0; pass < 2; pass++) { const h = dt / 2; for (const m of list) { m.x += m.vx * h; m.y += m.vy * h; m.turn += Math.hypot(m.vx, m.vy) * h * 0.12; const drag = Math.exp(-1.05 * h); m.vx *= drag; m.vy *= drag; if (Math.hypot(m.vx, m.vy) < 3) m.vx = m.vy = 0; if (m.x < m.r) { m.x = m.r; m.vx = Math.abs(m.vx) * 0.5; } if (m.x > W - m.r) { m.x = W - m.r; m.vx = -Math.abs(m.vx) * 0.5; } if (m.y < m.r) { m.y = m.r; m.vy = Math.abs(m.vy) * 0.5; } if (m.y > H - m.r) { m.y = H - m.r; m.vy = -Math.abs(m.vy) * 0.5; } }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.out > 0.3 || b.out > 0.3) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d; if (over <= 0) continue; const nx = dx / d, ny = dy / d, ma = a.r ** 2, mb = b.r ** 2, k = over / (ma + mb); a.x -= nx * mb * k; a.y -= ny * mb * k; b.x += nx * ma * k; b.y += ny * ma * k; const hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (hit > 0) { const p = (1.9 * hit) / (ma + mb); a.vx -= p * mb * nx; a.vy -= p * mb * ny; b.vx += p * ma * nx; b.vy += p * ma * ny; if (hit > 18) beep(1200 + Math.random() * 900, 0.03, "sine", Math.min(0.09, hit * 0.0007)); } } }
    list.forEach((m, i) => { if (i && !m.out && Math.hypot(m.x - CX, m.y - CY) > R + 2) { m.out = 0.001; this.won.push(m.kind); beep(880, 0.12, "square", 0.03); } if (m.out) m.out += dt; });
    this.list = list.filter((m, i) => !i || m.out < 0.9);
  }
  draw(s: Surface) {
    s.px.set(this.yard.px); const [me] = this.list; if (this.aim && Math.hypot(me.vx, me.vy) < 12) for (let i = 2; i < 12; i++) s.rect(me.x + (this.aim.x - me.x) * (i / 12), me.y + (this.aim.y - me.y) * (i / 12), 1, 1, INK);
    for (const m of this.list) for (let y = -m.r; y <= m.r; y++) for (let x = -m.r - 1; x <= m.r + 2; x++) if (((x - 1) / 1.25) ** 2 + y * y < m.r * m.r * 0.8) s.set(m.x + x + 3, m.y + y + 3, shade);
    this.list.forEach((m) => { if (m.out > 0.4 && Math.floor(m.out * 14) & 1) return; const [base, dark, light] = sets[m.kind] as Color[]; s.disc(m.x, m.y, m.r + 0.9, INK); s.ball(m.x, m.y, m.r, base, dark, light); const c = Math.cos(m.turn), k = Math.sin(m.turn); for (let q = -m.r * 0.6; q <= m.r * 0.6; q += 0.7) s.set(m.x + q * c - k * Math.sin(q) * 1.2, m.y + q * k + c * Math.sin(q) * 1.2, light); s.rect(m.x - m.r * 0.5, m.y - m.r * 0.55, m.r > 5 ? 2 : 1, 1, WHITE); });
    s.rect(3, H - 14, 10 + Math.max(1, this.won.length) * 7, 11, INK); if (!this.won.length) s.rect(7, H - 9, 6, 1, mix(chalk, INK, 0.5)); this.won.forEach((kind, i) => s.ball(9 + i * 7, H - 9, 3, sets[kind][0], sets[kind][1], sets[kind][2]));
  }
}
export const marbles: SceneModule = { cells: [W, H], warm: 1.5, label: "Marbles are knocked out of a chalk ring.", hint: "Press where the big marble should go.", create: () => new Marbles() };
