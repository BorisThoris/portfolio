// A first-person dungeon, one ray a column, walls and floor painted cell by cell.
import { INK, Surface, dither, hex, mix, random, sprite, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100;
const MAP = ["##########", "#....#...#", "#.##.#.#.#", "#.#......#", "#.#.##.###", "#...##...#", "###....#.#", "#...##.#.#", "#.#......#", "##########"];
const PATH = [[1, 1], [4, 1], [4, 3], [6, 3], [6, 1], [8, 1], [8, 3], [6, 3], [6, 5], [8, 5], [8, 8], [6, 8], [6, 6], [3, 6], [3, 5], [1, 5], [1, 1]];
const GEMS: [number, number, number][] = [[3, 1, 0], [7, 1, 1], [8, 4, 2], [7, 8, 0], [4, 6, 1], [1, 3, 2], [3, 8, 0]];
const gem = (l: string, m: string, d: string) => sprite(["...oooo...", "..ollmmo..", ".olllmmmo.", "olllmmmmdo", "ommmmmmddo", ".ommmmddo.", "..ommddo..", "...omdo...", "....oo...."], { o: "#0b1418", l, m, d });
const gems = [gem("#c5fff2", "#3fd6b4", "#1a8a7c"), gem("#ffd6e4", "#ff5d8a", "#a3244f"), gem("#fff3c0", "#ffc93c", "#b9741d")], glow = [hex("#3fd6b4"), hex("#ff5d8a"), hex("#ffc93c")];
const near = [hex("#c08457"), hex("#a86d45"), hex("#7e4c33")], fog = hex("#140f1c"), floorA = hex("#5b4a52"), floorB = hex("#4a3b46"), torch = hex("#ffb04d");
const T = 16, tile = new Uint32Array(T * T);
{ const roll = random(21); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const row = y >> 2, joint = (y & 3) === 3 || ((x + (row & 1) * 4) & 7) === 7; tile[y * T + x] = joint ? hex("#3b2430") : (y & 3) === 0 ? mix(near[0], near[1], roll() * 0.6) : mix(near[1], near[2], roll() * 0.7); } }
const solid = (x: number, y: number) => MAP[y | 0]?.[x | 0] !== ".";

class Dungeon implements Actor {
  private x = 1.5; private y = 1.5; private a = 0; private leg = 1; private t = 0; private look = 0; private want = 0; private taken = new Map<number, number>(); private bag = 0; private flash = 0; private run = 0; private flashColor: Color = torch;
  private depth = new Float32Array(W);
  point(x: number, _y: number, inside: boolean) { this.want = inside ? (x / W - 0.5) * 1.5 : 0; }
  press() { this.run = 1.6; beep(140, 0.06, "triangle", 0.1); }
  step(dt: number) {
    this.t += dt; this.run = Math.max(0, this.run - dt); this.flash = Math.max(0, this.flash - dt * 2.4);
    const [gx, gy] = PATH[this.leg], dx = gx + 0.5 - this.x, dy = gy + 0.5 - this.y, d = Math.hypot(dx, dy);
    if (d < 0.08) this.leg = (this.leg + 1) % PATH.length; else {
      const aim = Math.atan2(dy, dx), turn = Math.atan2(Math.sin(aim - this.a), Math.cos(aim - this.a)); this.a += turn * Math.min(1, dt * 4.2);
      const speed = (this.run ? 3 : 1.35) * Math.max(0, Math.cos(turn)) ** 2; this.x += (dx / d) * Math.min(d, speed * dt); this.y += (dy / d) * Math.min(d, speed * dt);
    }
    this.look += (this.want - this.look) * Math.min(1, dt * 5);
    GEMS.forEach(([x, y, kind], i) => { const back = this.taken.get(i); if (back !== undefined) { if (this.t > back) this.taken.delete(i); } else if (Math.hypot(x + 0.5 - this.x, y + 0.5 - this.y) < 0.4) { this.taken.set(i, this.t + 14); this.bag++; this.flash = 1; this.flashColor = glow[kind]; beep(880, 0.08); beep(1320, 0.2); } });
  }
  draw(s: Surface) {
    const angle = this.a + this.look, bob = Math.sin(this.t * (this.run ? 13 : 7)) * 1.6, mid = 47 + bob, flicker = 0.93 + Math.sin(this.t * 17) * 0.04 + Math.sin(this.t * 7.3) * 0.05;
    const dirX = Math.cos(angle), dirY = Math.sin(angle), planeX = -dirY * 0.72, planeY = dirX * 0.72;
    for (let y = 0; y < H; y++) {
      const below = y > mid, far = (H * 0.5) / Math.abs(y - mid + 0.01), shade = Math.min(1, far / (5 * flicker));
      let fx = this.x + (dirX - planeX) * far, fy = this.y + (dirY - planeY) * far; const sx = (planeX * 2 * far) / W, sy = (planeY * 2 * far) / W;
      for (let x = 0; x < W; x++, fx += sx, fy += sy) { const check = ((Math.floor(fx * 2) + Math.floor(fy * 2)) & 1) === 0, step = Math.floor(shade * 6 + dither(x, y)) / 6; s.px[y * W + x] = mix(below ? (check ? floorA : floorB) : mix(floorB, INK, 0.5), fog, step); }
    }
    for (let x = 0; x < W; x++) {
      const cam = (2 * x) / W - 1, rx = dirX + planeX * cam, ry = dirY + planeY * cam; let mx = this.x | 0, my = this.y | 0; const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry), stepX = rx < 0 ? -1 : 1, stepY = ry < 0 ? -1 : 1;
      let sideX = (rx < 0 ? this.x - mx : mx + 1 - this.x) * ddx, sideY = (ry < 0 ? this.y - my : my + 1 - this.y) * ddy, side = 0;
      for (let i = 0; i < 24; i++) { if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; } else { sideY += ddy; my += stepY; side = 1; } if (solid(mx, my)) break; }
      const d = Math.max(0.12, side ? sideY - ddy : sideX - ddx), tall = H / d, hit = side ? this.x + d * rx : this.y + d * ry, u = (((hit - Math.floor(hit)) * T) | 0) & 15; this.depth[x] = d;
      const lamp = !side && (mx * 3 + my * 5) % 4 === 0, fogged = Math.min(1, d / (5.4 * flicker)) + (side ? 0.14 : 0), top = Math.floor(mid - tall / 2);
      for (let y = Math.max(0, top); y < Math.min(H, mid + tall / 2); y++) { const v = (((y - top) / tall) * T) | 0; let color = tile[(v & 15) * T + u]; let dim = fogged; if (lamp) { const dl = Math.hypot(u - 7.5, v - 6); if (dl < 7) dim -= (1 - dl / 7) * 0.5; if (u > 5 && u < 10 && v > 6 && v < 10) color = u > 6 && u < 9 ? hex("#6b4226") : color; if (Math.hypot(u - 7.5, v - 5) < 2.2) { color = v < 4 ? hex("#fff0b8") : torch; dim = 0; } } s.px[y * W + x] = mix(color, fog, Math.max(0, Math.min(1, Math.floor(dim * 7 + dither(x, y) * 0.9) / 7))); }
    }
    const inv = 1 / (planeX * dirY - dirX * planeY);
    GEMS.map(([x, y, kind], i) => { const dx = x + 0.5 - this.x, dy = y + 0.5 - this.y; return { i, kind, side: inv * (dirY * dx - dirX * dy), away: inv * (-planeY * dx + planeX * dy) }; }).filter((g) => g.away > 0.25 && !this.taken.has(g.i)).sort((a, b) => b.away - a.away).forEach(({ i, kind, side, away }) => {
      const size = (H / away) * 0.3, cx = (W / 2) * (1 + side / away), cy = mid + (H / away) * 0.13 + Math.sin(this.t * 2.6 + i) * size * 0.12, art = gems[kind], x0 = Math.round(cx - size / 2), y0 = Math.round(cy - size / 2);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const sx = x0 + x; if (sx < 0 || sx >= W || this.depth[sx] < away) continue; const color = art.px[(((y / size) * art.h) | 0) * art.w + (((x / size) * art.w) | 0)]; if (color) s.set(sx, y0 + y, mix(color, fog, Math.min(0.7, away / 9))); }
      if (this.depth[Math.max(0, Math.min(W - 1, cx | 0))] > away && away < 4) s.light(cx, cy, size * 0.95, glow[kind], 0.16);
    });
    if (this.flash) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dither(x, y) < this.flash * 0.45) s.px[y * W + x] = mix(s.px[y * W + x], this.flashColor, 0.55);
    s.rect(0, 89, W, 11, INK); s.sprite(gems[0], 4, 90); s.text(String(this.bag), 18, 91, hex("#c5fff2"));
    for (let my = 0; my < 10; my++) for (let mx = 0; mx < 10; mx++) if (solid(mx, my)) s.set(147 + mx, 89 + my, floorA); s.set(147 + this.x, 89 + this.y, torch);
  }
}
export const dungeon: SceneModule = { cells: [W, H], warm: 0.3, label: "Someone walks a torch-lit dungeon in first person and picks up gems.", hint: "Point to look around, press to run.", create: () => new Dungeon() };
