import { INK, Surface, WHITE, hex, mix, random, sprite, type Color } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, CW = 19, CH = 25, X0 = 21, Y0 = 9;
const stone = hex("#2e3a45"), stoneDark = hex("#1d2630"), stoneLight = hex("#43525e"), back = hex("#6b3f86"), backLight = hex("#9a63b8"), backDark = hex("#432659"), paper = hex("#f2e6c5"), paperDark = hex("#cbb98c"), gold = hex("#f0b83c"), flame = hex("#ff9b3d");
const signs = [
  sprite(["...oo...", "..oyyo..", ".oyyyyo.", ".oyyyyo.", "oyyrryyo", "oyrrrryo", ".orrrro.", "..oooo.."], { o: "#a82a1e", r: "#f05a2a", y: "#ffc93c" }),
  sprite([".oooooo.", "oaaaabbo", "oaaabbbo", ".oaabbo.", ".oaabbo.", "..oabo..", "..oabo..", "...oo..."], { o: "#14505e", a: "#a5f0ea", b: "#3cb7c4" }),
  sprite([".oooooo.", "owwwwwwo", "owkwwkwo", "owkwwkwo", "owwwwwwo", ".owkkwo.", ".owwwwo.", "..oooo.."], { o: "#3a3f4a", w: "#e8e6da", k: "#2a2d36" }),
  sprite(["......oo", ".....oso", "....oso.", "g..oso..", "ggoso...", ".ggo....", "bbgg....", "bb.gg..."], { o: "#4e6170", s: "#dbe9ee", g: "#c08a2c", b: "#6b4226" }),
  sprite(["..oooo..", ".o....o.", ".o....o.", "oooooooo", "oggggggo", "oggkkggo", "ogggkggo", "oooooooo"], { o: "#6f4a16", g: "#f0b83c", k: "#4a2f0d" }),
  sprite(["oo...oo.", "orro.orro", "orrrorrro", "orrrrrrro", ".orrrrro.", "..orrro..", "...oro...", "....o...."], { o: "#7c1030", r: "#e83f5f" }),
];
type Card = { sign: number; turn: number; goal: number; done: number };

class Memory implements Actor {
  private t = 0; private cards: Card[] = []; private open: number[] = []; private hold = 0; private next = 1.2; private won = 0; private deal = 0; private hearts = 3;
  private hall = new Surface(W, H); private known = new Map<number, number>(); private motes: { x: number; y: number; vx: number; vy: number; life: number; color: Color }[] = [];
  constructor() {
    const s = this.hall, roll = random(9); s.clear(stone);
    for (let y = 0; y < H; y += 10) for (let x = ((y / 10) & 1) * -9; x < W; x += 18) { s.rect(x, y, 17, 9, mix(stone, roll() > 0.5 ? stoneLight : stoneDark, roll() * 0.45)); s.rect(x, y, 17, 1, stoneLight); s.rect(x, y + 9, 18, 1, stoneDark); s.rect(x + 17, y, 1, 10, stoneDark); }
    this.shuffle();
  }
  private shuffle() {
    const list = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]; for (let i = 11; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
    this.cards = list.map((sign) => ({ sign, turn: 0, goal: 0, done: 0 })); this.open = []; this.known.clear(); this.won = 0; this.deal = 0; this.hearts = 3;
  }
  private place(i: number) { return [X0 + (i % 6) * (CW + 1), Y0 + 3 + ((i / 6) | 0) * (CH + 6)] as const; }
  private flip(i: number) {
    const card = this.cards[i]; if (!card || card.done || this.open.includes(i) || this.open.length > 1) return;
    card.goal = 1; this.open.push(i); this.known.set(i, card.sign); beep(420 + card.sign * 90, 0.07);
    if (this.open.length === 2) this.hold = 0.85;
  }
  press(x: number, y: number) { this.next = 3; const i = this.cards.findIndex((_, k) => { const [cx, cy] = this.place(k); return x >= cx && x < cx + CW && y >= cy && y < cy + CH; }); if (i >= 0) this.flip(i); else this.choose(); }
  /** Plays like someone who remembers most of what they saw. */
  private choose() {
    const free = this.cards.map((_, i) => i).filter((i) => !this.cards[i].done && !this.open.includes(i)); if (!free.length) return;
    if (this.open.length === 1) { const mate = free.find((i) => this.known.get(i) === this.cards[this.open[0]].sign); return this.flip(mate !== undefined && Math.random() < 0.9 ? mate : free[(Math.random() * free.length) | 0]); }
    const pair = free.find((i) => free.some((j) => j !== i && this.known.has(i) && this.known.get(i) === this.known.get(j)));
    const fresh = free.filter((i) => !this.known.has(i)); this.flip(pair ?? fresh[(Math.random() * fresh.length) | 0] ?? free[0]);
  }
  step(dt: number) {
    this.t += dt; this.deal += dt * 2.4;
    for (const card of this.cards) { card.turn += Math.sign(card.goal - card.turn) * Math.min(dt * 5, Math.abs(card.goal - card.turn)); if (card.done) card.done = Math.min(1, card.done + dt * 1.6); }
    if (this.hold > 0 && (this.hold -= dt) <= 0) {
      const [a, b] = this.open;
      if (this.cards[a].sign === this.cards[b].sign) {
        for (const i of [a, b]) { this.cards[i].done = 0.01; const [x, y] = this.place(i); for (let k = 0; k < 16; k++) this.motes.push({ x: x + CW / 2, y: y + CH / 2, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 50, life: 0.5 + Math.random() * 0.5, color: k & 1 ? gold : WHITE }); }
        this.won += 1; beep(660, 0.09); beep(990, 0.18);
      } else { this.cards[a].goal = this.cards[b].goal = 0; if (Math.random() < 0.3 && this.hearts > 1) this.hearts--; beep(120, 0.12); }
      this.open = []; if (this.won === 6) this.next = 2.6;
    }
    if ((this.next -= dt) < 0) { if (this.won === 6) { this.shuffle(); this.next = 1.6; } else { if (this.hold <= 0) this.choose(); this.next = 0.75; } }
    for (const m of this.motes) { m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 90 * dt; m.life -= dt; } this.motes = this.motes.filter((m) => m.life > 0);
  }
  draw(s: Surface) {
    s.px.set(this.hall.px);
    for (const [i, x] of [7, 152].entries()) { const f = Math.sin(this.t * 13 + i * 2) * 1.2; s.light(x, 34, 52 + f * 2, flame, 0.42); s.rect(x - 1, 42, 3, 14, hex("#5b3a22")); s.disc(x, 38 + f * 0.3, 3.4, flame); s.disc(x + f * 0.4, 36 - f, 2, gold); s.set(x, 33 - f, gold); }
    this.cards.forEach((card, i) => {
      const [x, yy] = this.place(i), drop = Math.max(0, Math.min(1, this.deal - i * 0.12)); if (!drop || card.done >= 1) return;
      const y = Math.round(yy - (1 - drop) ** 2 * 90 - card.done * 10), front = card.turn > 0.5, half = Math.max(0.5, Math.abs(Math.cos(card.turn * Math.PI)) * (CW / 2)), cx = x + CW / 2;
      s.rect(cx - half, y + 2, half * 2, CH, INK); s.rect(cx - half, y, half * 2, CH, front ? paperDark : backDark); if (half < 3) return;
      s.rect(cx - half + 1, y + 1, half * 2 - 2, CH - 2, front ? paper : back);
      if (half < CW / 2 - 1.5) return;
      if (front) s.sprite(signs[card.sign], x + 2, y + 5, 2); else { s.frame(x + 3, y + 3, CW - 6, CH - 6, backLight); s.disc(cx - 0.5, y + 12, 3.2, backLight); s.disc(cx - 0.5, y + 12, 1.3, gold); }
    });
    for (const m of this.motes) s.rect(m.x, m.y, 2, 2, m.color);
    s.rect(0, 76, W, 24, stoneDark); s.rect(0, 76, W, 1, stoneLight);
    for (let i = 0; i < 3; i++) { s.rect(9 + i * 13, 84, 4, 4, i < this.hearts ? hex("#e83f5f") : stone); s.rect(14 + i * 13, 84, 4, 4, i < this.hearts ? hex("#e83f5f") : stone); s.rect(9 + i * 13, 86, 9, 3, i < this.hearts ? hex("#e83f5f") : stone); s.rect(11 + i * 13, 89, 5, 2, i < this.hearts ? hex("#b3243f") : stone); s.rect(13 + i * 13, 91, 1, 1, i < this.hearts ? hex("#b3243f") : stone); }
    s.text("PAIRS", 88, 84, paperDark); s.text(`${this.won}/6`, 126, 84, gold);
  }
}
export const memory: SceneModule = { cells: [W, H], warm: 1.2, label: "Cards on a dungeon wall turn over and find their pairs.", hint: "Press a card to turn it.", create: () => new Memory() };
