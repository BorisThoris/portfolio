import stores from "../project-stores.json";
import { getProjectTraction } from "../projectTraction";

export type Listing = {
  key: string; id: string; title: string; url: string; price: string | null; fullPrice: string | null; discount: number;
  figures: Record<string, number | null | undefined>; checked: string; project?: string; released?: string; demo?: boolean; latest?: { title: string; date: string } | null;
};
export const steam = stores.steam as unknown as Listing[];
export const itch = stores.itch as unknown as Listing[];
export const countedOn = stores.asOf as string;
export const DEMO = "https://store.steampowered.com/app/5675980/VoiceDrift_Demo/";

export type Figure = { value: string; label: string; url?: string };
export function steamFigures(listing: Listing): Figure[] {
  const { reviews, positive, workshopItems, workshopSubscriptions } = listing.figures;
  const list: Figure[] = [];
  if (reviews) list.push({ value: `${Math.round(((positive ?? 0) / reviews) * 100)}%`, label: `positive from ${reviews} ${reviews === 1 ? "review" : "reviews"}` });
  if (workshopSubscriptions) list.push({ value: String(workshopSubscriptions), label: "Steam Workshop subscriptions" });
  if (workshopItems) list.push({ value: String(workshopItems), label: "voice and look packs in the Workshop" });
  return list;
}
/** The live figures a project can show, the strongest first. */
export function projectFigures(slug: string): Figure[] {
  return [...steam.filter((listing) => listing.project === slug).flatMap(steamFigures), ...(getProjectTraction(slug)?.stats ?? [])];
}
export const storeLinks = (slug: string) => [...steam.map((x) => ({ ...x, shop: "Steam" })), ...itch.map((x) => ({ ...x, shop: "itch.io" }))].filter((x) => x.project === slug);
