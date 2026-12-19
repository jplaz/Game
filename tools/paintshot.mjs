/*
 * Pictures of the painted game, on a phone-sized screen.
 *
 * Serves the repository, opens the real entry page in a phone viewport, starts
 * a new game, drops the player at each named place and takes a picture. Any
 * error the page throws is printed, and makes the run fail.
 *
 *   node tools/paintshot.mjs [outDir] [map:x:y ...]
 *
 * With no places named it visits Winterfell, the Wall, King's Landing and an
 * inn. `--scale 2` takes the pictures at twice the size, for people to look at.
 */
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, normalize, extname, resolve } from 'node:path';

const { chromium, executablePath } = await import('./chromium.mjs');

const ROOT = resolve(process.cwd());
const args = process.argv.slice(2);
let scale = 1;
let width = 390;
let height = 844;
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--scale') scale = Number(args[++i]);
  else if (args[i] === '--size') [width, height] = args[++i].split('x').map(Number);
  else rest.push(args[i]);
}
const OUT = resolve(rest.shift() ?? 'shots');
const PLACES = rest.length ? rest : ['winterfell', 'castleBlack', 'kingsLanding', 'winterfellInn'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
};

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const target = join(ROOT, normalize(path === '/' ? '/index.html' : path));
  if (!target.startsWith(ROOT)) return void res.writeHead(403).end();
  try {
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': MIME[extname(target)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--mute-audio'] });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: scale,
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
const thrown = [];
page.on('pageerror', (e) => thrown.push(e.stack ?? String(e)));
page.on('console', (m) => { if (m.type() === 'error') thrown.push(m.text()); });

await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => document.fonts?.status === 'loaded', null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(1800);
await page.screenshot({ path: join(OUT, '00-title.png') });

for (const [i, place] of PLACES.entries()) {
  const [map, x, y, dir] = place.split(':');
  const result = await page.evaluate(async ({ map, x, y, dir }) => {
    const { game, setState, newGame } = await import('/src/game/state.js');
    const { scenes } = await import('/src/engine/scenes.js');
    const { Overworld } = await import('/src/scenes/overworld.js');
    const { getMap } = await import('/src/data/maps.js');
    const m = getMap(map);
    if (!m) return `no map ${map}`;
    if (!game.state?.started) setState(newGame('Snow'));
    let px = x === undefined ? null : Number(x);
    let py = y === undefined ? null : Number(y);
    if (px === null) {
      const w = m.warps?.[0];
      px = w ? w.x : Math.floor(m.width / 2);
      py = w ? w.y : Math.floor(m.height / 2);
    }
    game.state.position = { map, x: px, y: py, dir: dir ?? 'down' };
    while (scenes.stack.length) scenes.stack.pop();
    scenes.push(new Overworld());
    return 'ok';
  }, { map, x, y, dir });
  if (result !== 'ok') { console.log(place, result); continue; }
  await page.waitForTimeout(1400);
  const file = join(OUT, `${String(i + 1).padStart(2, '0')}-${map}.png`);
  await page.screenshot({ path: file });
  console.log('shot', file);
}

await browser.close();
server.close();
if (thrown.length) {
  console.log(`\n${thrown.length} error(s):`);
  for (const t of [...new Set(thrown)].slice(0, 12)) console.log('-', t);
  process.exitCode = 1;
}
