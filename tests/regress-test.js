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
  /* A small thing lying on a big one, reached the way a hand moves: across the big one first. And every dot presses the thing it marks. */
  async reach(b) {
    const c = find(c => !c.locked && !c.twists.includes('blackout')); let pg = await open(b, { seed: c.seed, room: 'kitchen', mode: 'calm' }), n = 0;
    for (const r of Object.keys(D.ROOMS)) {
      if (r !== await pg.evaluate(() => Game.S.room)) { await pg.click('#hud [data-a=map]'); await pg.click(`.cell[data-v=${r}]`); await pg.waitForSelector('#stage:not(.turning)'); } await pg.evaluate(() => { document.getElementById('say').hidden = true; document.querySelectorAll('.pass').forEach(e => e.remove()); });
      const B = await pg.$$eval('#spots button', a => a.map(e => { const r = e.getBoundingClientRect(); return { v: e.dataset.v, a: e.dataset.a, x: r.x, y: r.y, w: r.width, h: r.height }; }));
      for (const s of B) for (const o of B) if (o !== s && s.a === 'look' && s.w * s.h < o.w * o.h && s.x > o.x && s.y > o.y && s.x + s.w < o.x + o.w && s.y + s.h < o.y + o.h) { const x = s.x + s.w / 2, y = s.y + s.h / 2; for (const [fx, fy] of [[o.x + 3, y], [x, o.y + o.h - 3], [x, o.y + 3]]) { await pg.mouse.move(fx, fy); await pg.mouse.move(x, y, { steps: 6 }); assert.strictEqual(await pg.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('button').dataset.v, [x, y]), s.v, `${r}: ${o.v} gets in front of ${s.v}`); n++; } }
    }
    assert(n > 2); await shut(pg); let dots = 0;
    for (const size of [{}, PHONE, SIDE]) { pg = await open(b, { seed: c.seed, mode: 'calm' }, size); if (size === undefined || !size.mob) await pg.click('#hud [data-a=spots]'); for (const r of Object.keys(D.ROOMS)) { await pg.evaluate(r => { if (r !== Game.S.room) { document.querySelector('[data-a=map]').click(); document.querySelector(`.cell[data-v=${r}]`).click(); } }, r); await pg.waitForSelector('#stage:not(.turning)'); const bad = await pg.evaluate(() => { document.getElementById('say').hidden = true; document.querySelectorAll('.pass').forEach(e => e.remove()); return [...document.querySelectorAll('#spots.show [data-a=look] i')].map(i => { const r = i.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), b = i.parentElement; return t && t.closest('button') === b ? 0 : `${b.dataset.v}'s dot presses ${t && t.closest('button') ? t.closest('button').dataset.v : 'nothing'}`; }); }); dots += bad.length; assert.deepStrictEqual(bad.filter(Boolean), [], r); } await shut(pg); }
    return `${n} ways to a small thing on a big one, and ${dots} dots on three screens`;
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2), run = Object.entries(parts).filter(([k]) => !want.length || want.includes(k)); let bad = 0;
  for (const [k, f] of run) try { console.log(`${k}: ${await f(b)}`); } catch (e) { bad++; console.log(`FAILED ${k}: ${e.message.split('\n').slice(0, 8).join(' ')}`); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
