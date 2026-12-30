// A project's real screenshot in a frame, with the painted version of it behind a button.
import { useState } from "react";
import type { Project } from "../projects";
import { PixelView } from "../pixel/PixelView";
import { rooms } from "../pixel/scenes";
import { Icon } from "./Icon";
import { PixelImage } from "./PixelImage";

export function Picture({ project, eager }: { project: Project; eager?: boolean }) {
  const [painted, setPainted] = useState(false), scene = rooms[project.slug];
  return (
    <div className="picture">
      {painted ? <PixelView scene={scene} /> : <PixelImage src={`/rooms/${project.slug}.webp`} alt={`Screenshot of ${project.title}`} eager={eager} />}
      <button type="button" className="button button--small picture__switch" aria-pressed={painted} aria-label={`Pixel version of ${project.title}`} title={painted ? "Back to the screenshot" : "Pixel version"} onClick={() => setPainted(!painted)}><Icon name={painted ? "photo" : "pixels"} /></button>
    </div>
  );
}
