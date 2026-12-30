import { useEffect, useRef, useState } from "react";
import { Surface } from "./surface";
import { enter, getSettings, useSettings } from "./stage";

/** One living picture. `w` and `h` are its size in cells. */
export type Actor = {
  step(dt: number): void;
  draw(to: Surface): void;
  /** A press at a cell (a keyboard press lands in the middle). */
  press?(x: number, y: number): void;
  point?(x: number, y: number, inside: boolean): void;
};
export type SceneModule = { cells: [number, number]; narrow?: [number, number]; warm?: number; label: string; hint?: string; create(w: number, h: number): Actor };

export function PixelView({ scene, className = "" }: { scene: SceneModule; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const actor = useRef<Actor | null>(null);
  const redraw = useRef(() => {});
  const { still, sky } = useSettings();
  const [size, setSize] = useState<{ cells: [number, number]; k: number } | null>(null);

  // On an ordinary screen a cell is a whole number of pixels, so no row comes out thicker than
  // the next. On a dense one the difference cannot be seen, and the picture fills its frame.
  useEffect(() => {
    const element = holder.current!;
    const fit = () => {
      const room = element.clientWidth, dpr = window.devicePixelRatio || 1;
      const cells = scene.narrow && room < scene.cells[0] * 1.6 ? scene.narrow : scene.cells;
      const k = dpr >= 2 ? room / cells[0] : Math.max(1, Math.floor((room * dpr) / cells[0] + 0.02)) / dpr;
      setSize((now) => (now && now.k === k && now.cells === cells ? now : { cells, k }));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(element);
    return () => watch.disconnect();
  }, [scene]);

  const cells = size?.cells;
  useEffect(() => {
    if (!cells) return;
    const context = canvas.current!.getContext("2d")!;
    const surface = new Surface(cells[0], cells[1]);
    let live: Actor | null = null, leave = () => {};
    const draw = () => { if (live) { live.draw(surface); context.putImageData(surface.image, 0, 0); } };
    const start = () => {
      if (live) return;
      live = actor.current = scene.create(cells[0], cells[1]);
      for (let t = 0; t < (scene.warm ?? 0); t += 1 / 30) live.step(1 / 30);
      draw();
    };
    redraw.current = draw;
    const watch = new IntersectionObserver(([entry]) => {
      leave(); leave = () => {};
      if (entry.isIntersecting) { start(); draw(); leave = enter({ step: (dt) => live!.step(dt), draw }); }
    }, { rootMargin: "80px" });
    watch.observe(canvas.current!);
    return () => { watch.disconnect(); leave(); actor.current = null; };
  }, [scene, cells]);
  useEffect(() => { redraw.current(); }, [sky, still]);

  const cell = (event: { clientX: number; clientY: number }) => {
    const box = canvas.current!.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * (cells?.[0] ?? 1), ((event.clientY - box.top) / box.height) * (cells?.[1] ?? 1)] as const;
  };
  const press = (x: number, y: number) => {
    const live = actor.current;
    if (!live?.press) return;
    live.press(x, y);
    // With motion held still a press still shows its result: run it to rest, then paint once.
    if (getSettings().still) for (let i = 0; i < 45; i++) live.step(1 / 30);
    redraw.current();
  };
  const picture = (
    <canvas ref={canvas} width={cells?.[0] ?? scene.cells[0]} height={cells?.[1] ?? scene.cells[1]} aria-hidden="true"
      style={size ? { width: size.cells[0] * size.k, height: size.cells[1] * size.k } : { width: "100%", aspectRatio: `${scene.cells[0]} / ${scene.cells[1]}` }} />
  );
  return (
    <div ref={holder} className={`pixel-view ${className}`}>
      {scene.hint ? (
        <button type="button" aria-label={`${scene.label} ${scene.hint}`}
          onClick={(event) => (event.detail === 0 ? press((cells?.[0] ?? 0) / 2, (cells?.[1] ?? 0) / 2) : press(...cell(event)))}
          onPointerMove={(event) => actor.current?.point?.(...cell(event), true)}
          onPointerLeave={() => actor.current?.point?.(0, 0, false)}>{picture}</button>
      ) : <div role="img" aria-label={scene.label}>{picture}</div>}
    </div>
  );
}
