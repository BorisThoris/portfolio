import type { SceneModule } from "../PixelView";
import { bbeats } from "./bbeats";
import { bobball } from "./bobball";
import { chess } from "./chess";
import { damage } from "./damage";
import { dungeon } from "./dungeon";
import { levee } from "./levee";
import { marbles } from "./marbles";
import { memory } from "./memory";
import { showroom } from "./showroom";
import { skillball } from "./skillball";
import { voicedrift } from "./voicedrift";

/** Projects that have a room of their own, in the order the lift passes them. */
export const rooms: Record<string, SceneModule> = {
  voicedrift, bobball, "threejs-gem-dungeon-editor": dungeon, bbeats, "dynamic-damage": damage, "memory-dungeon": memory,
  "last-levee": levee, skillball, "vyb-chess": chess, ringer3d: marbles, bostan: showroom,
};
