export const home = {
  role: "Full-stack engineer · Sofia",
  headline: ["I build software.", "Some of it gets weird."],
  introduction:
    "Risk and product software at Man Group by day. After hours: a voice changer that is out on Steam, browser games, a music studio, and crash damage for racing games from the 2000s.",
  problemsIntro:
    "Ten problems from the commit history, each one diagnosed and measured: what was wrong, what fixed it, and how I know it works.",
  workIntro:
    "The projects I keep coming back to. Most are live, so you can try them.",
  experienceIntro:
    "Investment technology, hospitality, low-code tools and telecoms. Open a role for what I did there.",
  contactTitle: "Want to talk?",
  contactDescription:
    "If you’re hiring, building something interesting, or just want to compare notes, send me an email.",
};

// The dated log of recent releases at the top of the work column: proof that the
// work is current. Newest first, five entries, real release dates only.
export const shipped = [
  { date: "2026-12-28", title: "VoiceDrift on Steam: a live voice changer and soundboard", kind: "Desktop app", slug: "voicedrift" },
  { date: "2026-11-21", title: "BBeats on itch.io: the desktop studio, with a free browser demo", kind: "Music studio", slug: "bbeats" },
  { date: "2026-11-10", title: "Bostan opens its own checkout", kind: "Storefront", slug: "bostan" },
  { date: "2026-11-07", title: "Dynamic Damage for NFS Most Wanted, Carbon and ProStreet", kind: "Game mod", slug: "dynamic-damage" },
  { date: "2026-11-06", title: "Last Levee", kind: "Browser game", slug: "last-levee" },
  { date: "2026-11-02", title: "LA Frontend for GTA San Andreas", kind: "Game mod", slug: "gta-sa-mod" },
];

// Editorial selection, independent of the generated repo rankings: the résumé and the
// no-JavaScript page lead with these.
export const featuredSlugs = ["voicedrift", "bobball", "memory-dungeon", "bbeats", "skillball", "vyb-chess"];
