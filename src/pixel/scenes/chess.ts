// Morphy against the Duke and the Count, Paris, 1858: seventeen moves, played over and over.
import { INK, Surface, hex, mix, sprite, type Sprite } from "../surface";
import { beep } from "../stage";
import type { Actor, SceneModule } from "../PixelView";

const W = 160, H = 100, Q = 11, X0 = 6, Y0 = 6;
const paper = hex("#ecdfbf"), paperLine = hex("#cdbb8f"), light = hex("#ead7a4"), dark = hex("#a9713f"), frame = hex("#5a3520"), from = hex("#7fb46a"), text = hex("#3b2a1c"), red = hex("#b5372c");
const shapes: Record<string, string[]> = {
  p: [".........", ".........", "...ooo...", "..obbbo..", "..obbbo..", "...obo...", "..obbbo..", ".obbbbbo.", ".ooooooo."],
  r: [".oo.o.oo.", ".oboboBo.", ".obbbbbo.", "..obbbo..", "..obbbo..", "..obbbo..", ".obbbbbo.", ".obbbbbo.", ".ooooooo."],
  n: ["...oo....", "..obbo...", ".obobbo..", "obbbbbbo.", "obbobbbo.", ".oo.obbo.", "...obbbo.", "..obbbbo.", "..oooooo."],
  b: ["....o....", "...obo...", "..obobo..", "..obbbo..", "..obbbo..", "...obo...", "..obbbo..", ".obbbbbo.", ".ooooooo."],
  q: ["o...o...o", "oo.obo.oo", "obobbbobo", "obbbbbbbo", ".obbbbbo.", ".obbbbbo.", "..obbbo..", ".obbbbbo.", ".ooooooo."],
  k: ["....o....", "...ooo...", "....o....", ".oo.o.oo.", "obbobobbo", "obbbbbbbo", ".obbbbbo.", ".obbbbbo.", ".ooooooo."],
};
const dress = (body: string, edge: string) => Object.fromEntries(Object.entries(shapes).map(([key, rows]) => [key, sprite(rows, { b: body, B: body, o: edge })])) as Record<string, Sprite>;
const white = dress("#fff8e4", "#6d4b2c"), black = dress("#3a2c2b", "#120c0d");
const MOVES = "e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8".split(" ");
const NAMES = "E4 E5 NF3 D6 D4 BG4 DXE5 BXF3 QXF3 DXE5 BC4 NF6 QB3 QE7 NC3 C6 BG5 B5 NXB5 CXB5 BXB5 ND7 0-0-0 RD8 RXD7 RXD7 RD1 QE6 BXD7 NXD7 QB8 NXB8 RD8#".split(" ");
const square = (name: string) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;

class Chess implements Actor {
  private board: string[] = []; private n = 0; private wait = 0.9; private move: { from: number; to: number; piece: string; t: number } | null = null; private t = 0; private fallen: string[] = [];
  constructor() { this.reset(); }
  private reset() { this.board = [..."rnbqkbnrpppppppp" + " ".repeat(32) + "PPPPPPPPRNBQKBNR"]; this.n = 0; this.move = null; this.fallen = []; }
  private play() {
    this.settle(); if (this.n >= MOVES.length) return this.reset();
    const name = MOVES[this.n++], a = square(name.slice(0, 2)), b = square(name.slice(2)), piece = this.board[a];
    this.board[a] = " "; this.move = { from: a, to: b, piece, t: 0 };
    if (name === "e1c1") { this.board[56] = " "; this.board[59] = "R"; }
  }
  private settle() { if (!this.move) return; const { to, piece } = this.move; if (this.board[to] !== " ") this.fallen.push(this.board[to]); this.board[to] = piece; this.move = null; beep(this.n >= MOVES.length ? 660 : 210, 0.06, "triangle", 0.1, 120); }
  press() { this.play(); this.wait = 3; }
  step(dt: number) { this.t += dt; if (this.move && (this.move.t += dt * 2.6) >= 1) this.settle(); if ((this.wait -= dt) < 0) { this.play(); this.wait = this.n >= MOVES.length ? 4 : 1.15; } }
  draw(s: Surface) {
    s.clear(paper); for (let y = 14; y < H; y += 9) s.rect(100, y, 56, 1, paperLine); s.rect(97, 0, 1, H, mix(red, paper, 0.4));
    s.rect(X0 - 3, Y0 - 2, Q * 8 + 6, Q * 8 + 6, INK); s.rect(X0 - 4, Y0 - 4, Q * 8 + 8, Q * 8 + 8, frame); s.frame(X0 - 4, Y0 - 4, Q * 8 + 8, Q * 8 + 8, mix(frame, INK, 0.5));
    const last = this.n ? MOVES[this.n - 1] : "", mate = this.n >= MOVES.length && !this.move;
    for (let i = 0; i < 64; i++) { const x = i % 8, y = i >> 3, lit = last && (i === square(last.slice(0, 2)) || i === square(last.slice(2))); let color = (x + y) & 1 ? dark : light; if (lit) color = mix(color, from, 0.5); if (mate && this.board[i] === "k") color = mix(color, red, Math.sin(this.t * 6) * 0.3 + 0.5); s.rect(X0 + x * Q, Y0 + y * Q, Q, Q, color); }
    const put = (piece: string, x: number, y: number) => s.sprite((piece === piece.toUpperCase() ? white : black)[piece.toLowerCase()], x, y);
    this.board.forEach((piece, i) => { if (piece !== " ") put(piece, X0 + (i % 8) * Q + 1, Y0 + (i >> 3) * Q + 1); });
    if (this.move) { const { from: a, to: b, piece, t } = this.move, k = t * t * (3 - 2 * t), x = (a % 8) + ((b % 8) - (a % 8)) * k, y = (a >> 3) + ((b >> 3) - (a >> 3)) * k; put(piece, X0 + x * Q + 1, Y0 + y * Q + 1 - Math.sin(t * Math.PI) * 4); }
    s.text("1858", 102, 5, red);
    const first = Math.max(0, Math.ceil(this.n / 2) - 6);
    for (let row = first; row < first + 6; row++) { const y = 16 + (row - first) * 9; if (row * 2 < this.n) s.text(NAMES[row * 2], 101, y, text); if (row * 2 + 1 < this.n && NAMES[row * 2].length < 5) s.text(NAMES[row * 2 + 1], 131, y, mix(text, paper, 0.35)); }
    this.fallen.slice(-10).forEach((piece, i) => put(piece, 101 + (i % 5) * 11, 74 + ((i / 5) | 0) * 11));
  }
}
export const chess: SceneModule = { cells: [W, H], warm: 6, label: "Morphy's Opera Game plays itself on a chess board.", hint: "Press for the next move.", create: () => new Chess() };
