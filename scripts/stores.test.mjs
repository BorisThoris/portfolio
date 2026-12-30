import test from 'node:test';
import assert from 'node:assert/strict';
import { addToHistory, decode, itchPages, itchRating, readStore, steamIds } from './refresh-stores.mjs';

test('Steam apps are found by their picture address, once each', () => {
  const logo = (id) => ({ logo: `https://x/steam/apps/${id}/abc/capsule.jpg` });
  assert.deepEqual(steamIds({ items: [logo(5664040), logo(5675980), logo(5664040), {}] }), ['5664040', '5675980']);
});
test('itch.io pages and ratings are read from the page', () => {
  assert.deepEqual(itchPages('<a class="title game_link" data-x="1" href="https://a.itch.io/b">B</a><a class="title game_link" href="https://a.itch.io/b">B</a>'), ['https://a.itch.io/b']);
  assert.deepEqual(itchRating('{"ratingValue":"4.5","ratingCount":12}'), { rating: 4.5, ratings: 12 });
  assert.deepEqual(itchRating('<p>none</p>'), { rating: null, ratings: 0 });
  assert.equal(decode('Hit &amp; Run'), 'Hit & Run');
});
test('a listing that fails keeps its old figures and date, and is not counted as fresh', async () => {
  const before = [{ key: 'a', figures: { views: 5, ratings: 1 }, checked: '2026-01-01' }, { key: 'b', figures: { views: 9 }, checked: '2026-01-01' }];
  const read = async (key) => { if (key === 'b') throw new Error('down'); return { figures: { ratings: 2 } }; };
  const { listings, fresh } = await readStore(['a', 'b', 'c-new-and-down'].slice(0, 2), read, before, '2026-01-02', () => {});
  assert.equal(fresh, 1);
  assert.deepEqual(listings[0], { key: 'a', figures: { views: 5, ratings: 2 }, checked: '2026-01-02' });
  assert.equal(listings[1], before[1]);
});
test('history holds one row a day', () => {
  const rows = addToHistory([{ date: '2026-01-01' }, { date: '2026-01-02', 'itch:a': { views: 1 } }], '2026-01-02', [{ store: 'itch', key: 'a', figures: { views: 3 } }]);
  assert.deepEqual(rows, [{ date: '2026-01-01' }, { date: '2026-01-02', 'itch:a': { views: 3 } }]);
});
