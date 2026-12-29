/* Tests the house map and the shelf along the top, in a real browser. node tests/map-test.js [parts...]  Needs Playwright. */
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html'), wait = ms => new Promise(r => setTimeout(r, ms));
const LEVELS = { hall: 'ground', gallery: 'ground', kitchen: 'ground', library: 'up', study: 'up', attic: 'up', conservatory: 'out', boathouse: 'out' }, ROOMS = Object.keys(LEVELS);
const SIZES = [['desktop', 1440, 870], ['big screen', 1920, 1080], ['small Mac', 1180, 660], ['tablet', 1024, 768, 1], ['tablet upright', 820, 1180, 1], ['phone', 390, 780, 1], ['small phone', 360, 640, 1], ['phone on its side', 844, 390, 1], ['small phone on its side', 667, 375, 1]];
/* Four windows at a time, or a slow computer trips over itself. */
let free = 4; const queue = [], turn = async f => { if (free) free--; else await new Promise(r => queue.push(r)); try { return await f(); } finally { if (queue.length) queue.shift()(); else free++; } };
const seeds = {};
/* A game saved part of the way through a night, with whatever the test needs. */
async function open(b, { w = 1440, h = 870, mob, twist, more = {}, still } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(mob ? { isMobile: true, hasTouch: true } : {}), ...(still ? { reducedMotion: 'reduce' } : {}) }), pg = await ctx.newPage(); pg.errors = []; pg.setDefaultTimeout(20000); pg.on('pageerror', e => pg.errors.push(e.message)); await pg.goto(URL_);
  const key = twist || '-'; seeds[key] ||= await pg.evaluate(t => { for (let i = 0; ; i++) { const c = Case.make('MAP' + i, 2); if (t ? c.twists.includes(t) : !c.twists.some(q => ['locked', 'restless', 'ferry'].includes(q))) return 'MAP' + i; } }, twist);
  await ctx.addInitScript(s => { if (!localStorage.getItem('gullwick.run4')) localStorage.setItem('gullwick.run4', JSON.stringify(s)); }, { v: 3, rules: 4, facts: [], met: [], told: [], pacts: [], seed: seeds[key], mode: 'timed', night: 2, candles: 3, gadgets: [], solvedCount: 1, used: 20, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, when: {}, proof: {}, tried: {}, wrong: [], late: false, spent: {}, prog: {}, phase: 'play', ...more });
  await pg.reload(); await pg.click('[data-a=resume]'); await pg.waitForSelector('#hud [data-a=map]'); return pg;
}
const map = async pg => { await pg.click('#hud [data-a=map]'); await pg.waitForSelector('.s-map .cell'); };
const cells = pg => pg.$$eval('.cell', c => Object.fromEntries(c.map(e => [e.dataset.v, { text: e.innerText.replace(/\s+/g, ' '), label: e.getAttribute('aria-label'), here: e.getAttribute('aria-current'), cost: !!e.querySelector('.cost'), left: !!e.querySelector('.left'), lock: !!e.querySelector('.hm-lock'), who: (e.querySelector('.hm-who img') || { getAttribute() {} }).getAttribute('src'), img: e.querySelector('.art').getAttribute('src') }])));
const S = pg => pg.evaluate(() => ({ room: Game.S.room, used: Game.S.used, at: Game.at, locked: Game.C.locked, names: Object.fromEntries(Object.entries(D.SUSPECTS).map(([k, v]) => [k, v.name])) }));

const parts = {
  /* The same eight rooms, on the same floors, for the same price. */
  async rooms(b) {
    const pg = await open(b); await map(pg); const c = await cells(pg), s = await S(pg); assert.deepStrictEqual(Object.keys(c).sort(), [...ROOMS].sort()); assert.deepStrictEqual(await pg.evaluate(() => Object.fromEntries(Object.entries(D.ROOMS).map(([k, v]) => [k, v.level]))), LEVELS);
    for (const r of ROOMS) { assert(c[r].img.includes(`rooms/${r}-small`), r + ' shows its own picture'); assert(c[r].label.includes({ up: 'upstairs', ground: 'ground floor', out: 'outside' }[LEVELS[r]]), r); assert.strictEqual(c[r].here, r === 'gallery' ? 'location' : null); assert.strictEqual(c[r].cost, r !== 'gallery', r + ' says what the walk costs'); assert.strictEqual(c[r].who || null, s.at[r] ? `img/people/${s.at[r]}-head.webp` : null, r); if (s.at[r]) assert(c[r].label.includes(s.names[s.at[r]] + ' is here')); }
    assert(/You are here/.test(c.gallery.text)); assert(/5 min/.test(c.library.text) && /5 minutes to walk there/.test(c.library.label));
    /* upstairs is higher than the ground floor, and the boathouse is lowest of all */
    const y = await pg.$$eval('.cell', a => Object.fromEntries(a.map(e => [e.dataset.v, e.getBoundingClientRect().y]))); assert(y.attic < y.library && y.library === y.study && y.study < y.kitchen && y.kitchen === y.hall && y.hall === y.gallery && y.boathouse > y.gallery);
    let n = s.used; for (const r of ROOMS.filter(r => r !== 'gallery')) { await pg.click(`.cell[data-v=${r}]`); const t = await S(pg); assert.strictEqual(t.room, r); assert.strictEqual(t.used, n += 5, 'five minutes to the ' + r); assert(await pg.locator('#sheet').isHidden()); await pg.waitForFunction(r => document.getElementById('live').textContent.startsWith(`You’re ${D.ROOMS[r].in}.`), r, { timeout: 4000 }); await map(pg); }
    const last = (await S(pg)).used; await pg.click('.cell.here'); assert.strictEqual((await S(pg)).used, last, 'staying put is free'); return [pg, 'eight rooms on the right floors, their own pictures, who is where, five minutes a walk'];
  },
  async locked(b) {
    const pg = await open(b, { twist: 'locked', more: { gadgets: ['glass'] } }); await map(pg); const s = await S(pg), c = await cells(pg), L = c[s.locked]; for (const r of ROOMS) assert.strictEqual(c[r].lock, r === s.locked, r); assert(/Locked/.test(L.text) && /locked/.test(L.label) && !L.cost && !L.left, 'a padlock, the word, no price and no clue count');
    await pg.click(`.cell[data-v=${s.locked}]`); assert((await pg.textContent('#toast')).startsWith('Locked.')); let t = await S(pg); assert.deepStrictEqual([t.room, t.used], [s.room, s.used], 'trying the door is free');
    await pg.evaluate(() => { Game.S.known.push('item:key'); }); await pg.keyboard.press('Escape'); await map(pg); assert(!(await cells(pg))[s.locked].lock); await pg.click(`.cell[data-v=${s.locked}]`); assert.strictEqual((await S(pg)).room, s.locked, 'the key opens it'); return [pg, 'the locked room says so, costs nothing to try and opens with the key'];
  },
  /* Nothing a gadget tells you is anywhere in the page until you own the gadget. */
  async gadgets(b) {
    const read = pg => pg.evaluate(() => document.getElementById('sheet').innerHTML + document.getElementById('hud').innerHTML);
    let pg = await open(b); await map(pg); let c = await cells(pg), h = await read(pg); assert(!ROOMS.some(r => c[r].left)); assert(!/clues? (still|left)|class="left"|red numbers/i.test(h), 'no clue counts'); assert(!/biscuit/i.test(h), 'no Biscuit'); assert(!(await pg.textContent('.where')).includes('clue')); await pg.context().close();
    pg = await open(b, { more: { gadgets: ['glass', 'biscuit', 'shoes'] } }); await map(pg); c = await cells(pg); assert(/2 min/.test(c.library.text), 'soft shoes'); for (const r of ROOMS) assert(c[r].left && /\d+ clues? left/.test(c[r].label), r); assert((await pg.textContent('.where')).includes('clue'));
    await pg.click('[data-a=biscuit]'); assert.strictEqual(await pg.locator('.cell.sniff').count(), 1); assert(/Biscuit is pulling this way/.test(await pg.getAttribute('.cell.sniff', 'aria-label'))); const name = await pg.textContent('.cell.sniff b'); assert((await pg.textContent('#toast')).toLowerCase().includes(name.toLowerCase())); assert.strictEqual(await pg.locator('[data-a=biscuit]').count(), 0, 'once a night'); await pg.keyboard.press('Escape'); await map(pg); assert.strictEqual(await pg.locator('.sniff').count(), 0); await pg.context().close();
    pg = await open(b, { more: { mode: 'calm' } }); await map(pg); c = await cells(pg); assert(!ROOMS.some(r => c[r].cost)); assert(!/minute|\bmin\b|ferry/i.test(await pg.textContent('.house')), 'no prices without a clock'); assert.strictEqual(await pg.locator('.candles').count(), 0); await pg.click('.cell[data-v=attic]'); assert.strictEqual((await S(pg)).room, 'attic'); await pg.context().close();
    pg = await open(b); await pg.evaluate(() => { Game.S.used = Game.C.minutes - 3; }); await map(pg); const end = await pg.evaluate(() => document.querySelector('.house p').textContent); assert(/ferry leaves first/.test(end), 'a warning before the last walk: ' + end); return [pg, 'clue counts, Biscuit, soft shoes and prices only when they should be there'];
  },
  /* Everything on the shelf is on the screen, in words, big enough to press, and off the room. Every spot in every room can be reached. */
  async shelf(b) {
    const out = [], under = []; await Promise.all(SIZES.map(([n, w, h, mob]) => turn(async () => {
      const pg = await open(b, { w, h, mob, more: { gadgets: ['glass'], candles: 4 } }), room = [];
      for (const r of ROOMS) {
        await pg.evaluate(r => { if (r !== Game.S.room) { document.querySelector('[data-a=map]').click(); document.querySelector(`.cell[data-v=${r}]`).click(); } }, r); await pg.waitForSelector('#stage.ready:not(.turning)', { timeout: 60000 }); await pg.evaluate(() => document.querySelector('#spots [data-a=poke]').click()); await pg.waitForTimeout(350);
        const o = await pg.evaluate(() => {
          const R = e => e.getBoundingClientRect(), st = R(document.getElementById('stage')), hit = (a, c) => a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1, bad = [], shelf = [...document.querySelectorAll('#hud .time, #hud .candles, #hud .where, #hud nav button')];
          for (const e of shelf) { const r = R(e); if (r.left < -1 || r.top < -9 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push('off the screen: ' + e.className); if (hit(r, st)) bad.push('over the room: ' + e.className); if (e.scrollWidth > e.clientWidth + 2) bad.push('too tight: ' + e.className); for (const f of shelf) if (f !== e && hit(r, R(f))) bad.push(`${e.className} over ${f.className}`); }
          for (const e of document.querySelectorAll('#hud nav button')) { const r = R(e); if (r.width < 44 || r.height < 44) bad.push('small: ' + e.className); if (!e.innerText.trim()) bad.push('no words: ' + e.className); }
          const say = document.getElementById('say'), covered = () => [...document.querySelectorAll('#spots [data-a=look]')].filter(e => { const r = R(e), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return !t || !(t.closest('#spots') || t.closest('#guest')); }).map(e => e.dataset.v);
          const withSlip = say.hidden ? [] : covered(), close = say.hidden || !!say.querySelector('[data-a=hush]'); document.querySelectorAll('.pass').forEach(e => e.remove()); say.hidden = true; const plain = covered(); return { bad, withSlip, plain, close, share: st.width * st.height / innerWidth / innerHeight, wide: document.documentElement.scrollWidth > innerWidth };
        });
        assert.deepStrictEqual(o.bad, [], `${n}, ${r}`); assert.deepStrictEqual(o.plain, [], `${n}, ${r}: something is lying over a spot`); if (o.withSlip.length) under.push(`${n}, ${r}: ${o.withSlip}`); assert(o.close && !o.wide); room.push(o.share);
      }
      out.push([n, Math.round(room[0] * 100) + '%']); assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    }))); console.log('     the room fills: ' + SIZES.map(([n]) => out.find(o => o[0] === n).join(' ')).join(', ')); console.log('     under the slip: ' + (under.join(' / ') || 'nothing')); assert(under.length < 6 && !under.some(u => /,.*,.*,/.test(u)), 'the slip gets out of the way'); return [{ errors: [] }, 'nine screen sizes, eight rooms: shelf on the screen and readable, every spot in reach'];
  },
  async sizes(b) {
    await Promise.all(SIZES.map(([n, w, h, mob]) => turn(async () => {
      const pg = await open(b, { w, h, mob, twist: 'locked', more: { gadgets: ['glass', 'biscuit'] } }); await map(pg); await pg.waitForTimeout(500);
      const bad = await pg.evaluate(() => {
        const R = e => e.getBoundingClientRect(), bad = [], hit = (a, c) => a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1, inside = (e, what) => { const r = R(e); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(what + ' off the screen'); }, all = [...document.querySelectorAll('.cell')];
        inside(document.querySelector('.house h2'), 'title'); inside(document.querySelector('.house p'), 'note'); inside(document.querySelector('.house .x'), 'close'); inside(document.querySelector('[data-a=biscuit]'), 'Biscuit');
        for (const e of all) {
          const v = e.dataset.v, r = R(e), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); inside(e, v); if (r.width < 60 || r.height < 44) bad.push(v + ' too small'); if (!t || t.closest('.cell') !== e) bad.push(v + ' covered'); for (const f of all) if (f !== e && hit(r, R(f))) bad.push(`${v} over ${f.dataset.v}`); if (hit(r, R(document.querySelector('.house h2'))) || hit(r, R(document.querySelector('.house p'))) || hit(r, R(document.querySelector('[data-a=biscuit]')))) bad.push(v + ' under the words');
          const name = e.querySelector('.hm-lbl b'), N = document.createRange(); N.selectNodeContents(name); const nr = N.getBoundingClientRect(); if (nr.right > r.right + 1 || nr.left < r.left) bad.push(v + ' name too long'); if (parseFloat(getComputedStyle(name).fontSize) < 15) bad.push(v + ' name too small');
          for (const q of ['.hm-who', '.hm-me', '.hm-bits', '.hm-lock em']) { const o = e.querySelector(q); if (o && R(o).width && hit(nr, R(o))) bad.push(`${v}: ${q} over the name`); } const B = e.querySelector('.hm-bits'), W = e.querySelector('.hm-who'); if (W && hit(R(B), R(W))) bad.push(v + ': the numbers and the portrait');
        }
        return bad;
      }); assert.deepStrictEqual(bad, [], n); assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    }))); return [{ errors: [] }, 'nine screen sizes: whole house in view, no room, name, number or portrait over another'];
  },
  /* The same answer from everything you can press. */
  async states(b) {
    const pg = await open(b); await pg.focus('#hud [data-a=spots]'); const look = (q, p) => pg.$eval(q, (e, p) => getComputedStyle(e)[p], p);
    await pg.keyboard.press('Tab'); assert.strictEqual(await look(':focus', 'outlineStyle'), 'solid'); await pg.keyboard.press('h'); await pg.waitForSelector('.s-map'); const seen = []; for (let i = 0; i < 9; i++) { await pg.keyboard.press('Tab'); const v = await pg.evaluate(() => document.activeElement.dataset.v || document.activeElement.dataset.a); seen.push(v); if (ROOMS.includes(v)) await wait(180), assert(await pg.evaluate(() => { const e = document.activeElement.querySelector('.hm-ring'), c = getComputedStyle(e); return c.borderTopColor === 'rgb(255, 226, 160)' || c.backgroundColor === 'rgb(255, 226, 160)'; }), v + ' shows the focus'); }
    assert.deepStrictEqual(seen, ['attic', 'library', 'study', 'kitchen', 'hall', 'gallery', 'conservatory', 'boathouse', 'close'], 'top to bottom, left to right'); await pg.focus('.c-attic'); await pg.keyboard.press('Enter'); assert.strictEqual((await S(pg)).room, 'attic'); assert.strictEqual(await pg.locator('.pass').count(), 1, 'the doors open'); await pg.waitForFunction(() => !document.querySelector('.pass'), null, { timeout: 6000 });
    await pg.click('[data-a=spots]'); assert.strictEqual(await pg.getAttribute('[data-a=spots]', 'aria-pressed'), 'true'); const spot = pg.locator('#spots [data-a=look]').first(), v = await spot.getAttribute('data-v'); await spot.dispatchEvent('click'); await wait(400); await pg.keyboard.press('Escape'); await wait(700); if (await pg.locator('#sheet').isVisible()) await pg.keyboard.press('Escape'); await pg.evaluate(() => document.querySelector('[data-a=spots]').click()); if ((await pg.locator(`#spots [data-v="${v}"].seen`).count())) { assert(/looked at/.test(await pg.getAttribute(`#spots [data-v="${v}"]`, 'aria-label'))); assert.strictEqual(await pg.$eval(`#spots [data-v="${v}"] i`, e => getComputedStyle(e, '::after').content), '"✓"'); }
    await pg.click('#hud [data-a=accuse]'); const btn = '[data-a=point]'; assert(await pg.locator(btn).isDisabled()); assert.strictEqual(await look(btn, 'opacity'), '1', 'readable when it can’t be pressed'); assert(/still need a name, a tool/.test(await pg.textContent('#need'))); await pg.locator('.opt').first().click(); assert.strictEqual(await pg.locator('.opt[aria-pressed=true]').count(), 1); assert.strictEqual(await pg.$eval('.opt.on', e => getComputedStyle(e, '::after').content), '"✓"'); assert(!/a name/.test(await pg.textContent('#need')));
    const p2 = await open(b, { still: 1 }); await map(p2); await p2.click('.cell[data-v=attic]'); await p2.waitForSelector('#stage.ready:not(.turning)', { timeout: 60000 }); assert.strictEqual(await p2.$$eval('.pass', e => e.filter(q => getComputedStyle(q).display !== 'none').length), 0, 'no doors when less movement is asked for'); assert.deepStrictEqual(p2.errors, []); return [pg, 'focus, keyboard order, chosen, not yet, looked at, doors, reduced motion'];
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2); let bad = 0;
  await Promise.all(Object.entries(parts).filter(([k]) => !want.length || want.includes(k)).map(async ([k, f]) => { try { const [pg, msg] = await f(b); assert.deepStrictEqual(pg.errors, []); console.log(`ok   ${k}: ${msg}`); } catch (err) { bad = 1; console.log(`FAIL ${k}: ${err.stack.slice(0, 1100)}`); } }));
  await b.close(); process.exit(bad);
})();
