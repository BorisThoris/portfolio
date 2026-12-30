import { useEffect, useRef, useState } from "react";
import { home } from "../content/home";
import { Roof } from "../pixel/scenes/roof";
import { enter, getSettings, useSettings } from "../pixel/stage";
import { steam } from "./figures";
import { EMAIL, Out } from "./Shell";

export function Hero() {
  const holder = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), roof = useRef<Roof | null>(null), paint = useRef(() => {});
  const { still, sky } = useSettings();
  const [size, setSize] = useState<{ w: number; h: number; cell: number } | null>(null);
  const played = useRef(false);

  useEffect(() => {
    const element = holder.current!;
    const fit = () => {
      const width = element.clientWidth, height = element.clientHeight, cell = width < 700 ? 2 : width < 1800 ? 3 : 4;
      setSize((now) => { const next = { w: Math.ceil(width / cell), h: Math.ceil(height / cell), cell }; return now && now.w === next.w && now.h === next.h ? now : next; });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!size) return;
    const context = canvas.current!.getContext("2d")!;
    const scene = (roof.current = new Roof(size.w, size.h, !played.current && !getSettings().still && window.scrollY < 200));
    const draw = (paint.current = () => { scene.draw(); context.putImageData(scene.image, 0, 0); });
    draw();
    let leave = () => {};
    const watch = new IntersectionObserver(([entry]) => {
      leave(); leave = () => {};
      if (entry.isIntersecting) { leave = enter({ step: (dt) => { played.current = true; scene.step(dt); }, draw }); }
    });
    watch.observe(canvas.current!);
    return () => { watch.disconnect(); leave(); };
  }, [size]);
  useEffect(() => { if (still) roof.current?.rest(); paint.current(); }, [still, sky, size]);

  const cell = (event: { clientX: number; clientY: number }) => { const box = canvas.current!.getBoundingClientRect(); return [(event.clientX - box.left) / (size?.cell ?? 1), (event.clientY - box.top) / (size?.cell ?? 1)] as const; };
  const voicedrift = steam[0];
  return (
    <section ref={holder} id="roof" className="roof" aria-labelledby="name"
      onPointerMove={(event) => roof.current?.point(...cell(event), event.pointerType === "mouse")}
      onPointerLeave={() => roof.current?.point(0, 0, false)}
      onPointerDown={(event) => { if (!(event.target as Element).closest("a, button") && !still) roof.current?.press(...cell(event)); }}>
      <canvas ref={canvas} width={size?.w} height={size?.h} style={size ? { width: size.w * size.cell, height: size.h * size.cell } : undefined} aria-hidden="true" />
      <h1 id="name" className="hidden">Boris Bostandzhiev</h1>
      <div className="roof__card">
        <p className="roof__line">{home.headline[0]} <span>{home.headline[1]}</span></p>
        <p>Full-stack engineer in Sofia. {home.introduction}</p>
        <div className="actions">
          <a className="button button--main" href="#projects">See the projects</a>
          <a className="button" href={EMAIL}>Email me</a>
          {voicedrift ? <Out className="button" href={voicedrift.url}>VoiceDrift on Steam</Out> : null}
        </div>
      </div>
    </section>
  );
}
