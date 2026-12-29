/* Going from room to room when the pictures are slow to come. The picture, the name over it, the guest and the spots must always belong together,
   and nothing from another night may be left on the walls. Needs Playwright. node tests/scene-test.js [parts...] */
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html'), ROOMS = ['hall', 'gallery', 'kitchen', 'library', 'study', 'attic', 'conservatory', 'boathouse'];
async function open(b, { still, slow, seed = 'SCENE1', night = 1, more = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 660 }, ...(still ? { reducedMotion: 'reduce' } : {}) }), pg = await ctx.newPage(); pg.errors = []; pg.asked = []; pg.setDefaultTimeout(20000); pg.on('pageerror', e => pg.errors.push(e.message));
  pg.on('request', r => { if (/img\/rooms\/(?!.*-small)/.test(r.url())) pg.asked.push(r.url().match(/rooms\/(.+)\.webp/)[1]); });
  await ctx.addInitScript(s => { if (window.name === 'begun') return; window.name = 'begun'; localStorage.setItem('gullwick.run4', JSON.stringify(s)); }, { v: 3, rules: 4, facts: [], met: [], told: [], pacts: [], seed, mode: 'calm', night, candles: 3, gadgets: [], solvedCount: night - 1, used: 0, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, when: {}, proof: {}, tried: {}, wrong: [], late: false, spent: {}, prog: {}, phase: 'play', ...more });
  if (slow) await pg.route(/img\/rooms\/(?!.*-small)(?!title)/, async r => { await new Promise(k => setTimeout(k, slow)); r.continue().catch(() => {}); });
  await pg.goto(URL_); return pg;
}
/* Watches every frame for a while. Says what's on the screen each time it changes. */
const frames = (pg, ms) => pg.evaluate(ms => new Promise(done => {
  const t0 = performance.now(), L = []; let last = '';
  const f = () => {
    const pics = [...new Set([...document.querySelectorAll('#scene .layer')].filter(e => +getComputedStyle(e).opacity > .02).map(e => ((e.querySelector('.lay-base img') || {}).src || '').replace(/.*rooms\/([a-z]+)-.*/, '$1')))], seen = q => getComputedStyle(document.querySelector(q)).visibility === 'visible', d = document.querySelector('.pass');
    const now = { pics, name: D.ROOMS[Game.S.room].name, room: Game.S.room, plate: (document.querySelector('.where b') || {}).textContent, spots: seen('#spots') && seen('#guest'), shut: !!d && d.classList.contains('wait') && getComputedStyle(d).display !== 'none', base: [...document.querySelectorAll('#scene .layer:last-child .lay-base img, #guest .inroom')].every(i => i.complete && i.naturalWidth) }; const key = JSON.stringify(now);
    if (key !== last) { L.push(now); last = key; } performance.now() - t0 < ms ? requestAnimationFrame(f) : done(L);
  }; f();
}), ms);
const watch = async (pg, ms) => { const L = await frames(pg, ms); await pg.waitForSelector('#stage:not(.turning)'); return [...L, ...await frames(pg, 600)]; };      // however slow the computer is
const together = (L, tag) => { for (const f of L) { assert.strictEqual(f.plate, f.name, tag); if (f.spots) { assert.deepStrictEqual(f.pics, [f.room], `${tag}: the spots of ${f.room} over a picture of ${f.pics}`); assert(f.base, tag + ': an empty picture'); } else assert(f.shut, `${tag}: neither the room nor a shut door`); } assert(L[L.length - 1].spots, tag + ': the room never opened'); };
const walk = async (pg, r) => { await pg.click('#hud [data-a=map]'); await pg.click(`.cell[data-v=${r}]`); };

const parts = {
  async slow(b) { const pg = await open(b, { slow: 400 }); await pg.click('[data-a=resume]'); together(await watch(pg, 1800), 'coming back to a saved game'); for (const r of ['hall', 'attic', 'boathouse']) { await walk(pg, r); together(await watch(pg, 1500), 'to the ' + r); } return [pg, 'the doors stay shut until the right picture is up']; },
  async still(b) { const pg = await open(b, { slow: 400, still: 1 }); await pg.click('[data-a=resume]'); together(await watch(pg, 1500), 'reduced motion'); for (const r of ['study', 'kitchen']) { await walk(pg, r); together(await watch(pg, 1300), 'reduced motion, to the ' + r); } return [pg, 'the same with reduced motion']; },
  /* Changing your mind while a door is still shut. */
  async quick(b) { const pg = await open(b, { slow: 500 }); await pg.click('[data-a=resume]'); await pg.waitForSelector('#stage:not(.turning)'); await walk(pg, 'library'); await walk(pg, 'conservatory'); const L = [...await watch(pg, 1200), ...await frames(pg, 1200)]; together(L, 'two walks in a row'); assert.strictEqual(L[L.length - 1].room, 'conservatory'); assert.strictEqual(await pg.locator('.pass').count(), 0, 'no door left standing'); return [pg, 'two walks one straight after the other']; },
  /* Every room is fetched while the player looks round, so later doors open without waiting for the network. */
  async ahead(b) { const pg = await open(b); await pg.click('[data-a=resume]'); const want = await pg.evaluate(() => Object.keys(D.ROOMS).length); for (let still = 0, last = 0; still < 8; still = pg.asked.length === last && last > 30 ? still + 1 : 0, last = pg.asked.length) await pg.waitForTimeout(500); const n = pg.asked.length; assert(new Set(pg.asked.map(f => f.split('-')[0])).size >= want); for (const r of ROOMS.slice(2)) { await walk(pg, r); await pg.waitForSelector('#stage:not(.turning)'); } assert.strictEqual(new Set(pg.asked).size, new Set(pg.asked.slice(0, n)).size, 'a room needed something new: ' + [...new Set(pg.asked.slice(n))].filter(f => !pg.asked.slice(0, n).includes(f))); return [pg, `all ${want} rooms fetched ahead`]; },
  /* A new night: nothing of the last one is left on the walls. */
  async nights(b) {
    const pg = await open(b, { seed: 'SCENE2' }); await pg.click('[data-a=resume]'); let n = 0;
    for (const night of [1, 2]) {
      if (night === 2) { await pg.evaluate(() => { const s = Game.S; s.night = 2; s.phase = 'intro'; Object.assign(s, { known: [], done: {}, solved: {}, when: {}, proof: {}, marks: {}, pins: {}, room: 'gallery' }); localStorage.setItem('gullwick.run4', JSON.stringify(s)); }); await pg.reload(); await pg.click('[data-a=resume]'); await pg.click('[data-a=begin]'); }
      for (const r of ROOMS) {
        if (await pg.evaluate(r => Game.C.locked === r, r)) continue; if (await pg.evaluate(() => Game.S.room) !== r) await walk(pg, r); await pg.waitForSelector('#stage:not(.turning)'); await pg.waitForTimeout(80);
        const o = await pg.evaluate(r => { const C = Game.C, st = C.clue['state:' + r], L = document.querySelector('#scene .layer:last-child'), cuts = [...new Set([...L.querySelectorAll('.cut')].map(e => e.style.background.match(/rooms\/([^"']+?)-\d+\.webp/)[1]))], P = ROOM_PICS[r].cuts, want = [C.counts[r] && C.counts[r] !== 5 && 'n' + C.counts[r], Object.values(D.SPOTS[r]).some(s => s.tool && C.missing.includes(s.tool)) && 'gone', r === 'gallery' && C.clue.mark.value, st && (st.two ? 'pair' : st.value), r === 'hall' && C.clue.level.value].filter(t => t && P[t]).map(t => `${r}-${t}`); return { cuts: cuts.sort(), want: want.sort() }; }, r);
        assert.deepStrictEqual(o.cuts, o.want, `night ${night}, ${r}`); n++;
      }
    }
    return [pg, `${n} rooms over two nights dressed for the right night`];
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2), run = Object.entries(parts).filter(([k]) => !want.length || want.includes(k)); let bad = 0;
  for (const [k, f] of run) try { const [pg, text] = await f(b); assert.deepStrictEqual(pg.errors, []); await pg.context().close(); console.log(`${k}: ${text}`); } catch (e) { bad++; console.log(`FAILED ${k}: ${e.message.split('\n').slice(0, 6).join(' ')}`); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
