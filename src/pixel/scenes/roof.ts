// The top of the page: Sofia from the roof, at the visitor's own hour. Vitosha behind, the
// cathedral's domes, a tram now and then, and the name as rooftop letters whose pixels arrive
// from outside the window, have weight, and step aside for the pointer.
import { Surface, dither, glyphDot, hex, mix, random, sprite, type Color } from "../surface";
import { beep, darkness, hour } from "../stage";

const c = {
  dayTop: hex("#3f8fc4"), dayLow: hex("#bfe3e6"), duskTop: hex("#22315e"), duskMid: hex("#c65b57"), duskLow: hex("#ffc27a"),
  nightTop: hex("#07131f"), nightLow: hex("#1d3f52"), star: hex("#dbe9df"), sun: hex("#fff0b8"), moon: hex("#f4eccf"), crater: hex("#d2c8a4"),
  farDay: hex("#6d9fae"), farNight: hex("#122e3d"), nearDay: hex("#3f7770"), nearNight: hex("#0d2230"), snowDay: hex("#f1f8f4"), snowNight: hex("#5b7f8c"),
  cityDay: hex("#b98f78"), cityDay2: hex("#d5b593"), cityNight: hex("#0b1b27"), cityNight2: hex("#10242f"), lamp: hex("#ffd166"), lampDim: hex("#c98a3a"),
  gold: hex("#e8b23a"), goldDark: hex("#9a6a1d"), stone: hex("#d9d2bd"), roof: hex("#7c3328"), roofDark: hex("#5a231d"), roofLight: hex("#a34a38"),
  slab: hex("#3b4a50"), slabLight: hex("#5d7076"), slabDark: hex("#222e33"), steel: hex("#6f8087"), steelDark: hex("#36444a"), ink: hex("#0b1418"),
  faceTop: hex("#fff3c9"), face: hex("#ffc93c"), faceLow: hex("#e8902c"), side: hex("#8a3420"), off: hex("#c7b894"),
  tram: hex("#e5482f"), tramDark: hex("#a22c1e"), tramCream: hex("#f6e7c1"), glass: hex("#a9e0e4"), cat: hex("#141c22"), catEye: hex("#d7f56b"),
};
const CAT = sprite(["o...o......", "ooooo......", "oeoeo.....o", "ooooo.....o", ".ooooooo..o", ".oooooooooo", ".oooooooo..", ".oo.oo.oo.."], { o: "#141c22", e: "#d7f56b" });

const WORDS = ["BORIS", "BOSTANDZHIEV"];

export class Roof {
  private readonly to: Surface;
  private readonly sky: Surface;
  private painted = -1;
  private t = 0;
  // The letters: where each pixel lives, where it is, how fast it goes and when it sets off.
  private count = 0;
  private home!: Float32Array; private at!: Float32Array; private speed!: Float32Array; private wait!: Float32Array; private tone!: Uint8Array;
  private calm = false; private landed = false;
  private pointer: { x: number; y: number } | null = null;
  private tram = -90; private tramWait = 3; private blink = 0; private sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private readonly scale: number; private readonly left: number; private readonly top: number; readonly bottom: number;
  private readonly floor: number;

  constructor(readonly w: number, readonly h: number, intro: boolean) {
    this.to = new Surface(w, h);
    this.sky = new Surface(w, h);
    this.floor = h - 16;
    const margin = Math.max(6, Math.round(w * 0.045));
    this.scale = Math.max(1, Math.min(6, Math.floor((w - margin * 2) / (12 * 6)), Math.floor((h * 0.33) / 17)));
    this.left = margin;
    this.top = Math.round(w < 300 ? Math.max(26, h * 0.14) : Math.max(14, h * 0.075));
    this.bottom = this.top + 17 * this.scale;
    this.build(intro);
  }
  get image() { return this.to.image; }

  private build(intro: boolean) {
    const s = this.scale, cells: [number, number, number][] = [];
    WORDS.forEach((word, row) => [...word].forEach((letter, i) => {
      for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (glyphDot(letter, gx, gy))
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const level = (gy * s + y) / (7 * s);
          const lit = y === 0 && !glyphDot(letter, gx, gy - 1);
          cells.push([this.left + (i * 6 + gx) * s + x, this.top + (row * 10 + gy) * s + y, lit ? 0 : level > 0.62 + (dither(x, y) - 0.5) * 0.3 ? 2 : 1]);
        }
    }));
    const n = (this.count = cells.length), roll = random(12);
    this.home = new Float32Array(n * 2); this.at = new Float32Array(n * 2); this.speed = new Float32Array(n * 2); this.wait = new Float32Array(n); this.tone = new Uint8Array(n);
    cells.forEach(([x, y, tone], i) => {
      this.home[i * 2] = x; this.home[i * 2 + 1] = y; this.tone[i] = tone;
      const angle = roll() * Math.PI * 2, far = Math.max(this.w, this.h) * (0.7 + roll() * 0.5);
      this.at[i * 2] = intro ? this.w / 2 + Math.cos(angle) * far : x;
      this.at[i * 2 + 1] = intro ? this.h / 2 + Math.sin(angle) * far : y;
      this.wait[i] = intro ? 0.1 + ((x - this.left) / this.w) * 0.9 + roll() * 0.45 : 0;
    });
    this.calm = this.landed = !intro;
  }

  point(x: number, y: number, inside: boolean) {
    this.pointer = inside ? { x, y } : null;
    if (inside && x > this.left - 20 && y > this.top - 20 && y < this.bottom + 20) this.calm = false;
  }
  press(x: number, y: number) {
    this.calm = false;
    beep(110, 0.25, "triangle", 0.12, 40);
    for (let i = 0; i < this.count; i++) {
      const dx = this.at[i * 2] - x, dy = this.at[i * 2 + 1] - y, d = Math.hypot(dx, dy) + 1, push = (900 * this.scale) / (d + 14);
      if (d < 90) { this.speed[i * 2] += (dx / d) * push * 3; this.speed[i * 2 + 1] += (dy / d) * push * 3 - 40; }
    }
  }

  /** Every letter home at once, for a page that should not move. */
  rest() { this.at.set(this.home); this.speed.fill(0); this.wait.fill(0); this.calm = this.landed = true; }

  step(dt: number) {
    this.t += dt;
    if (!this.calm) this.moveLetters(dt);
    this.tramWait -= dt;
    if (this.tramWait < 0) { this.tram += dt * 46; if (this.tram > this.w + 20) { this.tram = -90; this.tramWait = 9; } }
    this.blink = (this.blink + dt) % 5.3;
    if (this.tramWait < 0 && Math.sin(this.t * 9) > 0.93) this.sparks.push({ x: this.tram + 30, y: this.floor - 33, vx: -10 - Math.random() * 20, vy: 6, life: 0.5 });
    for (const spark of this.sparks) { spark.x += spark.vx * dt; spark.y += spark.vy * dt; spark.vy += 60 * dt; spark.life -= dt; }
    this.sparks = this.sparks.filter((spark) => spark.life > 0);
  }
  private moveLetters(dt: number) {
    const { home, at, speed, wait, pointer } = this, reach = 11 + this.scale * 2;
    let busy = false, arrived = 0;
    for (let i = 0; i < this.count; i++) {
      if ((wait[i] -= dt) > 0) { busy = true; continue; }
      const x = i * 2, y = x + 1;
      let ax = (home[x] - at[x]) * 90, ay = (home[y] - at[y]) * 90;
      if (pointer) {
        const dx = at[x] - pointer.x, dy = at[y] - pointer.y, d = Math.hypot(dx, dy);
        if (d < reach) { const push = (1 - d / reach) * 2600; ax += (dx / (d + 0.1)) * push; ay += (dy / (d + 0.1)) * push; busy = true; }
      }
      const drag = Math.exp(-11 * dt);
      speed[x] = (speed[x] + ax * dt) * drag; speed[y] = (speed[y] + ay * dt) * drag;
      at[x] += speed[x] * dt; at[y] += speed[y] * dt;
      if (Math.abs(home[x] - at[x]) + Math.abs(home[y] - at[y]) + Math.abs(speed[x]) * 0.02 > 0.6) busy = true; else arrived++;
    }
    if (!busy) { this.at.set(home); speed.fill(0); this.calm = true; }
    if (!this.landed && arrived > this.count * 0.9) { this.landed = true; beep(70, 0.3, "triangle", 0.16, 34); }
  }

  /** Everything that stands still, painted again only when the light has changed. */
  private paintSky(now: number) {
    const s = this.sky, { w, h, floor } = this, dark = darkness(now), roll = random(7);
    const dusk = Math.max(0, 1 - Math.abs(now - 18.9) / 1.6, 1 - Math.abs(now - 6.6) / 1.2);
    const blend = (day: Color, night: Color) => mix(day, night, dark);
    s.gradient(0, 0, w, floor, [mix(blend(c.dayTop, c.nightTop), c.duskTop, dusk), mix(blend(mix(c.dayTop, c.dayLow, 0.5), mix(c.nightTop, c.nightLow, 0.45)), c.duskMid, dusk * 0.8), mix(blend(c.dayLow, c.nightLow), c.duskLow, dusk)], 5);
    if (dark > 0.35) for (let i = 0; i < w * 0.6; i++) { const x = roll() * w, y = roll() * floor * 0.62; if (roll() < dark) s.set(x, y, mix(s.get(x, y), c.star, 0.35 + roll() * 0.65)); }
    const narrow = w < 300, bodyX = Math.round(w * 0.86), bodyY = Math.round(h * (narrow ? 0.09 : 0.2)), size = narrow ? 13 : Math.max(6, Math.round(h * 0.055));
    if (dark > 0.6) {
      s.light(bodyX, bodyY, size * 4, c.moon, 0.16); s.disc(bodyX, bodyY, size, c.moon);
      s.disc(bodyX - size * 0.35, bodyY - size * 0.2, size * 0.22, c.crater); s.disc(bodyX + size * 0.3, bodyY + size * 0.35, size * 0.3, c.crater); s.disc(bodyX + size * 0.2, bodyY - size * 0.5, size * 0.13, c.crater);
    } else { const low = dusk > 0.3 ? h * 0.3 : 0; s.light(bodyX, bodyY + low, size * 5, c.sun, 0.45); s.disc(bodyX, bodyY + low, size, mix(c.sun, c.duskLow, dusk * 0.6)); }
    if (dark < 0.8) for (let i = 0; i < 4; i++) this.cloud(s, roll() * w, h * (0.07 + roll() * 0.26), 14 + roll() * 20, mix(hex("#ffffff"), c.duskMid, dusk * 0.5), 1 - dark);

    // Vitosha: a broad, flat-topped mountain with a little snow, and a darker ridge before it.
    const peak = floor - h * 0.44, far = blend(c.farDay, c.farNight), near = blend(c.nearDay, c.nearNight), snow = blend(c.snowDay, c.snowNight);
    for (let x = 0; x < w; x++) {
      const u = x / w, body = Math.exp(-(((u - 0.68) / 0.27) ** 4)), rough = Math.sin(x * 0.11) * 2 + Math.sin(x * 0.047 + 2) * 3.5 + Math.sin(x * 0.31) * 0.9;
      const top = Math.round(floor - (floor - peak) * (body * 0.78 + 0.16 * Math.exp(-(((u - 0.62) / 0.07) ** 2))) - rough - h * 0.05);
      for (let y = top; y < floor; y++) {
        const deep = y - top, white = deep < 7 + Math.sin(x * 0.4) * 3 + Math.sin(x * 0.17) * 3 && top < peak + h * 0.2;
        s.set(x, y, white && dither(x, y) > deep / 13 ? snow : mix(far, near, Math.floor((deep / (h * 0.4)) * 5 + dither(x, y) * 0.8) / 6));
      }
      const ridge = Math.round(floor - h * 0.13 - Math.sin(x * 0.021 + 1) * h * 0.04 - Math.sin(x * 0.09) * 2 - Math.sin(x * 0.7) * 0.8);
      for (let y = ridge; y < floor; y++) s.set(x, y, near);
    }
    const mast = Math.round(w * 0.53), mastY = Math.round(floor - h * 0.2);
    s.rect(mast, mastY - 18, 1, 20, blend(c.slab, c.steel)); s.rect(mast - 1, mastY - 6, 3, 8, blend(c.slab, c.steelDark));

    // The city, with its windows lit when it is dark enough.
    for (const layer of [0, 1]) for (let x = -4; x < w;) {
      const bw = 9 + ((roll() * 15) | 0), bh = (layer ? 9 : 19) + ((roll() * h * 0.09) | 0), y = floor - bh;
      const wall = blend(layer ? c.cityDay2 : c.cityDay, layer ? c.cityNight2 : c.cityNight);
      s.rect(x, y, bw, bh, wall); s.rect(x, y, bw, 1, blend(c.roofLight, c.steelDark));
      if (roll() > 0.6) s.rect(x + 2, y - 3, 2, 3, wall);
      for (let wy = y + 3; wy < floor - 2; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) { const on = roll(); s.rect(wx, wy, 1, 2, dark > 0.4 && on < 0.34 ? (on < 0.12 ? c.lampDim : c.lamp) : mix(wall, c.ink, 0.3)); }
      x += bw + (roll() > 0.75 ? 2 : 0);
    }
    this.cathedral(s, Math.round(w * 0.79), floor, blend(c.stone, mix(c.stone, c.nightTop, 0.6)), mix(c.gold, c.goldDark, dark * 0.35), mix(c.goldDark, c.nightTop, dark * 0.3), dark);
  }
  private cloud(s: Surface, x: number, y: number, size: number, color: Color, strength: number) {
    for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * size * 0.42, r = size * (i === 1 ? 0.36 : 0.26); for (let yy = -r; yy <= 0; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy < r * r && dither(cx + xx, y + yy) < strength) s.set(cx + xx, y + yy, color); }
  }
  /** Alexander Nevsky: stacked green-gold domes round one big one. */
  private cathedral(s: Surface, x: number, floor: number, stone: Color, gold: Color, goldDark: Color, dark: number) {
    const dome = (cx: number, base: number, r: number) => {
      for (let y = -r; y <= 0; y++) { const half = Math.sqrt(1 - (y / r) ** 2) * r; for (let xx = -half; xx <= half; xx++) s.set(cx + xx, base + y, xx < -half * 0.2 ? gold : xx > half * 0.55 ? goldDark : mix(gold, goldDark, 0.35)); }
      s.rect(cx, base - r - 4, 1, 4, gold); s.rect(cx - 1, base - r - 3, 3, 1, gold);
    };
    const window = dark > 0.4 ? c.lamp : mix(stone, c.ink, 0.45);
    s.rect(x - 26, floor - 20, 54, 20, stone); s.rect(x - 14, floor - 32, 28, 12, stone); s.rect(x + 28, floor - 40, 12, 40, stone);
    for (let i = 0; i < 6; i++) { s.rect(x - 22 + i * 8, floor - 14, 3, 7, window); s.rect(x - 22 + i * 8, floor - 15, 2, 1, window); }
    for (let i = 0; i < 4; i++) s.rect(x - 11 + i * 7, floor - 28, 2, 5, window);
    s.rect(x + 32, floor - 36, 4, 8, window);
    dome(x, floor - 32, 13); dome(x - 20, floor - 20, 7); dome(x + 20, floor - 20, 7); dome(x + 34, floor - 40, 7);
  }

  draw() {
    const { to: s, w, floor } = this, now = hour();
    if (Math.abs(now - this.painted) > 0.08) { this.paintSky(now); this.painted = now; }
    s.px.set(this.sky.px);
    const dark = darkness(now);
    if (dark > 0.4) for (let i = 0; i < 9; i++) if (Math.sin(this.t * (0.7 + i * 0.13) + i * 2) > 0.8) s.set((i * 97 + 31) % w, (i * 41 + 9) % (floor * 0.4), c.star);

    this.drawTram(s, Math.round(this.tram), floor - 1, dark);
    for (const spark of this.sparks) s.set(spark.x, spark.y, c.faceTop);

    // Our own roof: a parapet, the lift house, and the frame the letters stand on.
    s.rect(0, floor, w, 16, mix(c.roof, c.roofDark, dark * 0.55)); s.rect(0, floor, w, 2, c.slabLight); s.rect(0, floor + 2, w, 1, c.slabDark);
    for (let y = floor + 3; y < this.h; y += 4) for (let x = ((y >> 2) & 1) * 5; x < w; x += 10) { s.rect(x, y, 1, 3, mix(c.roofDark, c.ink, 0.35)); s.rect(x, y + 3, 10, 1, mix(c.roofDark, c.ink, 0.35)); }
    this.scaffold(s, dark);
    if (dark > 0.4 && this.landed) s.light(this.left + 36 * this.scale, this.top + 9 * this.scale, 52 * this.scale, c.face, 0.06);
    this.drawLetters(s, dark);
    const catX = this.left + 5 * 6 * this.scale + 6, catY = this.top + 7 * this.scale - 8;
    if (this.scale > 1) { s.rect(catX - 4, catY + 8, 24, 1, c.steel); s.sprite(CAT, catX, catY); if (this.blink > 5.1) s.rect(catX + 1, catY + 2, 3, 1, c.cat); if (Math.sin(this.t * 1.7) > 0) s.set(catX + 11, catY + 1, c.cat); }
  }
  private scaffold(s: Surface, dark: number) {
    const x0 = this.left - 2, x1 = Math.min(this.w - 3, this.left + 71 * this.scale + 2), line = mix(c.steel, c.steelDark, dark * 0.6), low = this.floor;
    for (const rail of [this.top + 7 * this.scale + 1, this.bottom + 1]) { const end = rail < this.bottom ? this.left + 29 * this.scale + 2 : x1; s.rect(x0, rail, end - x0, 2, line); s.rect(x0, rail + 2, end - x0, 1, c.steelDark); }
    const gap = 12 * this.scale;
    for (let x = x0; x <= x1; x += gap) {
      s.rect(x, this.bottom + 3, 2, low - this.bottom - 3, line);
      for (let y = this.bottom + 4; y < low - 3 && x + gap <= x1 + 4; y += gap) s.line(x + 1, y, Math.min(x1, x + gap), Math.min(low, y + gap), mix(line, c.steelDark, 0.5));
    }
  }
  private drawLetters(s: Surface, dark: number) {
    const depth = Math.max(1, Math.round(this.scale * 0.7)), side = mix(c.side, c.ink, 0.15 + dark * 0.2), { at } = this;
    const tones = [c.faceTop, c.face, c.faceLow];
    if (this.landed) for (let d = depth; d > 0; d--) for (let i = 0; i < this.count; i++) s.set(Math.round(at[i * 2]) + d, Math.round(at[i * 2 + 1]) + d, side);
    // One tube has a loose contact.
    const flicker = dark > 0.4 && Math.sin(this.t * 31) > 0.2 && this.t % 7 > 6.4;
    const from = this.left + 6 * 6 * this.scale, to = from + 5 * this.scale, row = this.top + 10 * this.scale;
    for (let i = 0; i < this.count; i++) {
      const out = flicker && this.home[i * 2] >= from && this.home[i * 2] < to && this.home[i * 2 + 1] >= row;
      s.set(Math.round(at[i * 2]), Math.round(at[i * 2 + 1]), out ? c.off : tones[this.tone[i]]);
    }
  }
  private drawTram(s: Surface, x: number, base: number, dark: number) {
    s.rect(0, base - 33, this.w, 1, mix(c.steelDark, c.ink, 0.3));
    if (x < -84) return;
    const glass = dark > 0.4 ? c.lamp : c.glass;
    for (const [part, width] of [[x, 40], [x + 43, 36]] as const) {
      s.rect(part, base - 22, width, 19, c.tram); s.rect(part, base - 22, width, 2, c.tramCream); s.rect(part, base - 9, width, 2, c.tramCream); s.rect(part, base - 5, width, 2, c.tramDark);
      for (let i = 3; i < width - 5; i += 8) { s.rect(part + i, base - 18, 6, 7, glass); s.rect(part + i, base - 12, 6, 1, mix(glass, c.ink, 0.25)); }
      s.rect(part + 5, base - 3, 7, 3, c.ink); s.rect(part + width - 12, base - 3, 7, 3, c.ink);
    }
    s.rect(x + 40, base - 20, 3, 15, c.ink); s.line(x + 24, base - 23, x + 30, base - 32, c.steelDark); s.line(x + 24, base - 23, x + 18, base - 28, c.steelDark); s.line(x + 18, base - 28, x + 30, base - 32, c.steelDark);
    if (dark > 0.4) { s.rect(x + 78, base - 8, 2, 2, c.faceTop); s.light(x + 88, base - 6, 13, c.lamp, 0.4); }
  }
}
