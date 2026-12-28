/* Faults that testers found by playing, each one played again the way they found it. node tests/regress-test.js [parts...]  Needs Playwright. */
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), fs = require('fs');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html'), Case = require('../js/case.js'), D = require('../js/data.js');
/* A saved game to start from. */
const blank = more => ({ v: 3, facts: [], met: [], told: [], pacts: [], seed: 'FAULT1', mode: 'timed', night: 2, candles: 3, gadgets: [], solvedCount: 1, used: 20, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, when: {}, proof: {}, tried: {}, wrong: [], late: false, spent: {}, prog: {}, phase: 'play', ...more });
async function open(b, more, { w = 1180, h = 700, mob, go = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(mob ? { isMobile: true, hasTouch: true } : {}) }), pg = await ctx.newPage(); pg.errors = []; pg.setDefaultTimeout(15000); pg.on('pageerror', e => pg.errors.push(e.message));
  if (more) await ctx.addInitScript(s => { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', 1); localStorage.setItem('gullwick.run4', JSON.stringify(s)); } }, blank(more));
  await pg.goto(URL_); if (more && go) { await pg.click('[data-a=resume]'); await pg.waitForSelector('#stage:not(.turning)'); } return pg;
}
const S = pg => pg.evaluate(() => JSON.parse(JSON.stringify(Game.S))), shut = async pg => { assert.deepStrictEqual(pg.errors, []); await pg.context().close(); };
const find = (f, night = 2) => { for (let i = 0; i < 4000; i++) { const c = Case.make('FAULT' + i, night); if (f(c)) return c; } throw new Error('no such case'); };
const PHONE = { w: 390, h: 780, mob: 1 }, SIDE = { w: 844, h: 390, mob: 1 };

const parts = {
  /* One style name, two things: a part of the fuse box made the question invisible, squashed the links on the title page and cut faces in half. */
  async styles(b) {
    for (const size of [{}, PHONE, SIDE]) {
      let pg = await open(b, null, size); const links = await pg.$$eval('.cover .row .link', a => a.map(e => { const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); return { t: e.textContent, lines: g.getClientRects().length, x: r.x, y: r.y, r: r.right, b: r.bottom }; }));
      for (const l of links) { assert.strictEqual(l.lines, 1, `“${l.t}” is on ${l.lines} lines`); for (const m of links) if (m !== l) assert(l.r <= m.x + 1 || m.r <= l.x + 1 || l.b <= m.y + 1 || m.b <= l.y + 1, `“${l.t}” is under “${m.t}”`); } await shut(pg);
      const c = find(c => !c.locked && !c.twists.includes('restless') && c.homes(0).kitchen), who = c.homes(0).kitchen;
      pg = await open(b, { seed: c.seed, room: 'kitchen', known: ['alibi:' + who], lies: { [who]: 1 } }, size); await pg.click('#guest button'); const q = pg.locator('[data-a=ask][data-v=confront]'); await q.waitFor(); await pg.waitForTimeout(500);
      assert.deepStrictEqual(await q.evaluate(e => [getComputedStyle(e).opacity, getComputedStyle(e).backgroundImage]), ['1', 'none'], 'the question that matters most can’t be seen'); await pg.click('#talk [data-a=hush]');
      await pg.click('#hud [data-a=book]'); await pg.click('.index [data-v=suspects]'); for (const s of c.cast) { await pg.click(`.faces [data-v=${s}]`); const f = await pg.evaluate(async () => { const i = document.querySelector('.photo.big .bust img'); await i.decode(); const I = { l: i.offsetLeft, t: i.offsetTop, w: i.offsetWidth, h: i.offsetHeight }, W = i.parentElement.clientWidth, H = i.parentElement.clientHeight; return { left: I.l / W, wide: I.w / W, ratio: I.w / I.h, own: i.naturalWidth / i.naturalHeight, covers: I.l <= 0 && I.t <= 0 && I.l + I.w >= W && I.t + I.h >= H }; }); assert(f.covers && Math.abs(f.wide - 4.41) < .1 && Math.abs(f.left + .235) < .03 && Math.abs(f.ratio / f.own - 1) < .02, `${s}: the photograph is not of a whole face ${JSON.stringify(f)}`); }
      await shut(pg);
    }
    /* and none of the names used inside the close-ups is used, on its own, for anything else */
    const css = fs.readFileSync(path.join(__dirname, '../css/game.css'), 'utf8').replace(/url\([^)]*\)/g, ''), inside = new Set(), own = fs.readFileSync(path.join(__dirname, '../js/puzzles.js'), 'utf8'); for (const m of own.matchAll(/class="([a-z][\w -]*)"/g)) m[1].split(' ').forEach(c => inside.add(c));
    const rest = ['game', 'house', 'talk', 'cast'].map(f => fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8')).join('\n'), names = new Set([...rest.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].match(/[a-z][\w-]*/g) || [])), both = [...inside].filter(c => names.has(c) && new RegExp(`(^|[}\\n,] ?)\\.${c} ?[{,]`).test(css) && !/^cu-|^btn$|^sr$/.test(c)); assert.deepStrictEqual(both, [], 'one style name for two things');
    return 'the question, the title links and the photographs, on three screens';
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2), run = Object.entries(parts).filter(([k]) => !want.length || want.includes(k)); let bad = 0;
  for (const [k, f] of run) try { console.log(`${k}: ${await f(b)}`); } catch (e) { bad++; console.log(`FAILED ${k}: ${e.message.split('\n').slice(0, 8).join(' ')}`); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
