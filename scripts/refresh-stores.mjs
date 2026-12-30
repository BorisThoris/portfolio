// Counts what Steam and itch.io show the public about each release, into src/project-stores.json.
//
//   node scripts/refresh-stores.mjs            dry run: print what was read
//   node scripts/refresh-stores.mjs --write    write the file
//
// Apps and pages are discovered (Steam by developer name, itch.io from the profile page), so a
// new release shows up by itself; src/stores.config.json only says which project it belongs to.
// Everything here is public. Sales, wishlists and refunds are behind the partner login and stay
// there. With ITCH_API_KEY set, itch.io views and downloads are added as well.
//
// A listing that cannot be read keeps its last figures and their date. The run fails (exit 1)
// when a whole store could not be read, after writing what the other one answered.
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const file = new URL('../src/project-stores.json', import.meta.url);
const configFile = new URL('../src/stores.config.json', import.meta.url);
const agent = 'portfolio-store-refresh/1.0 (+https://boris-portfolio-git.pages.dev/)';
const HISTORY_DAYS = 400;

async function get(url, init = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, headers: { 'user-agent': agent, 'accept-language': 'en', ...(init.headers ?? {}) }, signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`${url.split('?')[0]} answered ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}
const json = async (url, init) => JSON.parse(await get(url, init));

const entities = { amp: '&', quot: '"', lt: '<', gt: '>', '#039': "'", '#39': "'" };
export const decode = (text) => text.replace(/&(#?\w+);/g, (match, name) => entities[name] ?? match).trim();
export const steamIds = (body) => [...new Set((body.items ?? []).map((item) => item.logo?.match(/\/apps\/(\d+)\//)?.[1]).filter(Boolean))];
export const itchPages = (html) => [...new Set([...html.matchAll(/class="title game_link"[^>]*href="([^"]+)"/g)].map((match) => match[1]))];
export function itchRating(html) {
  const value = html.match(/"ratingValue":\s*"?([\d.]+)/)?.[1];
  const count = html.match(/"ratingCount":\s*"?(\d+)/)?.[1];
  return value && count ? { rating: Number(value), ratings: Number(count) } : { rating: null, ratings: 0 };
}

async function workshop(appid) {
  const html = await get(`https://steamcommunity.com/workshop/browse/?appid=${appid}&numperpage=30`);
  const ids = [...new Set([...html.matchAll(/filedetails\/\?id=(\d+)/g)].map((match) => match[1]))];
  if (!ids.length) return { items: 0, subscriptions: 0 };
  const form = new URLSearchParams({ itemcount: String(ids.length) });
  ids.forEach((id, index) => form.set(`publishedfileids[${index}]`, id));
  const body = await json('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/', { method: 'POST', body: form });
  const items = body.response.publishedfiledetails.filter((item) => item.result === 1 && String(item.consumer_app_id) === appid);
  return { items: items.length, subscriptions: items.reduce((sum, item) => sum + (item.lifetime_subscriptions ?? item.subscriptions ?? 0), 0) };
}

async function steamApp(appid) {
  const data = (await json(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&l=en`))[appid]?.data;
  if (!data) throw new Error(`Steam: no store page for ${appid}`);
  if (data.type === 'demo') return null;
  const reviews = (await json(`https://store.steampowered.com/ajaxappreviews/${appid}?json=1&language=all&purchase_type=all`)).query_summary;
  const curators = (await get(`https://store.steampowered.com/app/${appid}/?l=english&cc=us`, { headers: { cookie: 'birthtime=0; mature_content=1' } })).match(/([\d,]+) Curators? ha(?:s|ve) reviewed/)?.[1];
  const news = (await json(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appid}&count=100&maxlength=1`)).appnews?.newsitems ?? [];
  const posts = news.filter((item) => item.feedname === 'steam_community_announcements');
  const shop = data.categories?.some((category) => category.id === 30) ? await workshop(appid) : null;
  return {
    id: appid, title: data.name, url: `https://store.steampowered.com/app/${appid}/`,
    price: data.is_free ? 'Free' : data.price_overview?.final_formatted ?? null,
    fullPrice: data.price_overview?.discount_percent ? data.price_overview.initial_formatted : null,
    discount: data.price_overview?.discount_percent ?? 0,
    released: data.release_date?.coming_soon ? null : data.release_date?.date ?? null,
    demo: Boolean(data.demos?.length),
    figures: {
      reviews: reviews.total_reviews, positive: reviews.total_positive,
      curators: curators ? Number(curators.replace(/,/g, '')) : 0,
      updates: posts.length,
      ...(shop ? { workshopItems: shop.items, workshopSubscriptions: shop.subscriptions } : {}),
    },
    latest: posts[0] ? { title: posts[0].title, date: new Date(posts[0].date * 1000).toISOString().slice(0, 10) } : null,
  };
}

async function itchPage(url, counts) {
  const data = await json(`${url}/data.json`);
  const own = counts?.get(data.id);
  return {
    id: String(data.id), title: decode(data.title), url,
    price: !data.price || data.price === '$0.00' ? 'Free' : data.price, fullPrice: data.sale ? data.original_price ?? null : null, discount: data.sale?.rate ?? 0,
    figures: { ...itchRating(await get(url)), ...(own ? { views: own.views_count, downloads: own.downloads_count, plays: own.browser_plays_count ?? 0 } : {}) },
  };
}

// Reads every listing of one store; keeps the last known version of any that fails.
export async function readStore(keys, read, before, today, log) {
  const listings = [];
  let fresh = 0;
  for (const key of keys) {
    const previous = before.find((entry) => entry.key === key);
    try {
      const listing = await read(key);
      if (!listing) continue;
      fresh += 1;
      // A figure that needs a key keeps its last value on a run without that key.
      listings.push({ key, ...listing, figures: { ...previous?.figures, ...listing.figures }, checked: today });
    } catch (error) {
      log(`kept ${key} from ${previous?.checked ?? 'never'}: ${error.message}`);
      if (previous) listings.push(previous);
    }
  }
  return { listings, fresh };
}

export function addToHistory(history, today, listings) {
  const row = { date: today, ...Object.fromEntries(listings.map(({ store, key, figures }) => [`${store}:${key}`, figures])) };
  return [...history.filter((entry) => entry.date !== today), row].slice(-HISTORY_DAYS);
}

async function main() {
  const write = process.argv.includes('--write');
  const today = new Date().toISOString().slice(0, 10);
  const config = JSON.parse(await fs.readFile(configFile, 'utf8'));
  const before = JSON.parse(await fs.readFile(file, 'utf8').catch(() => '{"steam":[],"itch":[],"history":[]}'));
  const failures = [];
  const next = { asOf: before.asOf ?? null };

  async function store(name, discover, read) {
    let keys = before[name].map((entry) => entry.key);
    try {
      const found = await discover();
      if (!found.length) throw new Error('nothing listed');
      keys = [...new Set([...found, ...keys])];
    } catch (error) { console.log(`${name}: could not list releases (${error.message}); using the known ones`); }
    const { listings, fresh } = await readStore(keys, read, before[name], today, (line) => console.log(`${name}: ${line}`));
    if (!fresh) failures.push(name);
    next[name] = listings.map((listing) => ({ ...listing, project: config[name].projects[listing.key] ?? null }));
    for (const listing of next[name]) {
      if (!listing.project) console.log(`::warning::${name}: "${listing.title}" (${listing.key}) has no project in src/stores.config.json`);
      console.log(`${name} ${listing.title}: ${listing.price}${listing.discount ? ` (-${listing.discount}%)` : ''} ${JSON.stringify(listing.figures)}`);
    }
  }

  await store('steam', async () => steamIds(await json(`https://store.steampowered.com/search/results/?developer=${encodeURIComponent(config.steam.developer)}&json=1&cc=us&l=en`)), steamApp);

  let counts = null;
  if (process.env.ITCH_API_KEY) {
    try {
      const body = await json('https://api.itch.io/profile/games', { headers: { authorization: `Bearer ${process.env.ITCH_API_KEY}` } });
      counts = new Map(body.games.map((game) => [game.id, game]));
    } catch (error) { console.log(`::warning::itch: the key was refused (${error.message}); public figures only`); }
  } else console.log('itch: ITCH_API_KEY not set; public figures only');
  const slugOf = (url) => new URL(url).pathname.replace(/\//g, '');
  await store('itch', async () => itchPages(await get(config.itch.profile)).map(slugOf), (slug) => itchPage(new URL(slug, config.itch.profile).href, counts));

  if (failures.length < 2) next.asOf = today;
  next.history = addToHistory(before.history, today, [...next.steam.map((entry) => ({ ...entry, store: 'steam' })), ...next.itch.map((entry) => ({ ...entry, store: 'itch' }))]);
  if (write) {
    await fs.writeFile(file, `${JSON.stringify(next, null, 1)}\n`);
    console.log(`Wrote src/project-stores.json: ${next.steam.length} on Steam, ${next.itch.length} on itch.io.`);
  } else console.log('Dry run: nothing written.');
  if (failures.length) { console.log(`::error::nothing could be read from: ${failures.join(', ')}`); process.exitCode = 1; }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
