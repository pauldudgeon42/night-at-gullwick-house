/* Tests Tess's notes: the help a new player gets on the first night. node tests/guide-test.js [parts...]  Needs Playwright, except for `logic`. */
const assert = require('assert'), path = require('path'), Case = require('../js/case.js'), D = require('../js/data.js'), Guide = require('../js/guide.js'), Dialogue = require('../js/dialogue.js');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html');
const SIZES = [['desktop', 1440, 870], ['small Mac', 1180, 660], ['tablet', 1024, 768, 1], ['tablet upright', 820, 1180, 1], ['phone', 390, 780, 1], ['small phone', 360, 640, 1], ['phone on its side', 844, 390, 1]];
async function open(b, { w = 1180, h = 660, mob, prefs, book } = {}) { const c = await b.newContext({ viewport: { width: w, height: h }, ...(mob ? { isMobile: true, hasTouch: true } : {}) }), pg = await c.newPage(); pg.errors = []; pg.setDefaultTimeout(15000); pg.on('pageerror', e => pg.errors.push(e.message)); await c.addInitScript(([p, k]) => { if (p && !localStorage.getItem('gullwick.prefs')) localStorage.setItem('gullwick.prefs', JSON.stringify(p)); if (k) localStorage.setItem('gullwick.casebook', JSON.stringify(k)); }, [prefs, book]); await pg.goto(URL_); return pg; }
const begin = async (pg, seed) => { await pg.click('[data-a=seed]'); await pg.fill('#seedbox', seed); await pg.click('[data-m=timed]'); await pg.click('[data-a=begin]'); };
const now = pg => pg.evaluate(() => { const v = e => e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', t = document.querySelector('#tess'), i = document.querySelector('#sheet .tess-in'); return { note: v(t) ? t.querySelector('p').textContent : v(i) ? i.textContent : '', lit: [...document.querySelectorAll('.tip-on')].filter(v).map(e => `${e.dataset.a}${e.dataset.v ? '.' + e.dataset.v : ''}`), learnt: (JSON.parse(localStorage.getItem('gullwick.prefs') || '{}')).learnt || {} }; });

const parts = {
  /* Follows the notes on hundreds of first nights, without a browser: whatever the case, they lead to a mark, a guest it doesn't fit and a name crossed off,
     then to a story and the room that settles it, and then they stop. They never say who did it. */
  async logic() {
    let most = 0; const N = 600;
    for (let i = 0; i < N; i++) {
      const C = Case.make('NOTE' + i, 1), S = { seed: 'NOTE' + i, talks: {}, visits: {}, spoken: {}, lies: {}, known: [], pins: {}, marks: {}, tried: {}, done: {}, room: 'gallery', solvedCount: 0, night: 1 }, at = C.homes(0), learnt = {}, said = [], tag = 'seed NOTE' + i; let steps = 0, tab = 'case', a = null, b = null, t = 0, compared = null;
      const learn = id => { if (id && !S.known.includes(id)) S.known.push(id); }, look = id => { const s = D.SPOTS[S.room][id]; assert(s, `${tag}: no such spot as ${S.room}.${id}`); S.done[`${S.room}.${id}`] = 1; t += 3; learn(s.kind === 'mark' ? 'mark' : s.kind === 'state' ? `state:${S.room}` : s.kind === 'slot' ? C.slotClue[`${S.room}.${id}`] : null); };
      for (;;) {
        Object.assign(learnt, Guide.shown(C, S)); const n = Guide.next({ C, S, at, learnt, tab, a, b }); assert(steps++ < 60, `${tag}: going round in circles at ${n && n.say}`); if (!n || n.id === 'accuse') break; if (said[said.length - 1] !== n.id) said.push(n.id);
        assert(n.say.length < 150 && !/undefined|null|NaN/.test(n.say + (n.book || '')), `${tag}: ${n.say}`); for (const q of n.at) assert(/^(#|\.)|\[data-a=/.test(q));
        if (n.id === 'case') look('case');
        else if (n.id === 'drop') look(Object.keys(D.SPOTS.gallery).find(k => D.SPOTS.gallery[k].kind === 'slot' && !S.done['gallery.' + k]));
        else if (n.id === 'drop2') { look(n.at[0].match(/"(.+)"/)[1]); assert(S.known.some(k => C.clue[k].type === 'trait'), tag + ': pointed at the wrong thing'); }
        else if (n.id === 'find' || n.id === 'room' || n.id === 'askall') { S.room = n.at[1].match(/"(.+)"/)[1]; t += 5; assert(D.ROOMS[S.room]); }
        else if (n.id === 'watch') { learn('watch:' + at[S.room]); t += 2; } else if (n.id === 'ask') { learn('alibi:' + at[S.room]); t += 4; } else if (n.id === 'state') look(n.at[0].match(/"(.+)"/)[1]);
        else if (n.id === 'fuse') { if (S.room !== 'boathouse') { S.room = n.at[1].match(/"(.+)"/)[1]; assert.strictEqual(S.room, 'boathouse'); } else { assert(D.SPOTS.boathouse[n.at[0].match(/"(.+)"/)[1]].puzzle === 'wires'); S.done['boathouse.fuse'] = 1; } }
        else if (n.id === 'put') { if (n.at[0] === '.h-map') { S.room = n.at[1].match(/"(.+)"/)[1]; t += 5; } else { const w = at[S.room], m = Dialogue.menu(C, S, w).put; assert(m.length, `${tag}: nothing to put to ${w}`); if (m[0].id === 'confront') learn('confront:' + w); else assert(Dialogue.answer(C, S, w, m[0].id, [])); t += 2; } }
        else if (n.id === 'compare' || n.id === 'story') {
          if (tab !== 'links') { assert.deepStrictEqual(n.at, ['.h-book', '.index [data-v=links]']); tab = 'links'; continue; }
          if (n.id === 'compare') { const m = n.at[1].match(/data-v="(.+)"/); if (m) { if (!a) a = m[1]; else b = m[1]; continue; } assert.strictEqual(n.at[1], '[data-a=connect]'); }
          else { assert(!n.at.some(q => q.includes('pin]')), tag + ': by now the player chooses the pins'); const k = S.known.map(x => C.clue[x]).find(x => x.type === 'alibi' && S.known.includes('state:' + x.room) && !S.pins[[x.id, 'state:' + x.room].sort().join('+')] && ['empty', 'occupied'].includes(x.value || C.state[x.room]) && S.marks['who.' + x.who] !== 'x'); a = k.id; b = 'state:' + k.room; }
          const r = Case.relate(C, a, b); assert(r, `${tag}: ${a} and ${b} have nothing to do with each other`); if (n.id === 'compare') { assert.strictEqual(r.cross.length, 1, tag + ': the first connection has to cross off a name'); assert.strictEqual(r.cross[0][0], 'who'); compared = t; } else assert(r.cross.length || r.lie, tag + ': the story has to be settled');
          S.pins[r.id] = { a, b }; for (const [c, x] of r.cross) S.marks[`${c}.${x}`] = 'x'; a = b = null; tab = 'case';
        } else assert.fail(`${tag}: ${n.id}`);
      }
      assert(learnt.look && learnt.compare && learnt.story && learnt.put && (learnt.fuse || C.locked === 'boathouse'), `${tag}: stopped early after ${said}`); assert(compared <= 45, `${tag}: ${compared} minutes to the first name`); most = Math.max(most, compared); assert(S.marks['who.' + C.culprit] !== 'x');
    }
    return `${N} first nights: every one leads to a mark, a name crossed off within ${most} minutes, a story settled and put to the guest, the fuse box opened, and then quiet`;
  },
  /* The same with real clicks, taking whatever is lit. */
  async clicks(b) {
    for (const [seed, o] of [['QA9', {}], ['QA10', { w: 360, h: 640, mob: 1 }]]) {
      const pg = await open(b, o), notes = []; await begin(pg, seed); let n, poked = 0;
      for (let i = 0; i < 45; i++) {
        await pg.waitForSelector('#stage:not(.turning)'); await pg.waitForTimeout(120); n = await now(pg); if (n.note) notes.push(n.note); if (n.learnt.compare && n.note.startsWith('One name')) break;
        if (await pg.locator('#sheet.s-close:not([hidden]) .cu-tag[data-a=close]').count()) { await pg.click('.cu-tag[data-a=close]'); continue; }
        if (n.lit.length) { const [a, v] = n.lit[0].split(/\.(.*)/), at = pg.locator(`.tip-on[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).first(), r = await at.boundingBox(), vp = pg.viewportSize(); assert(r && r.y + r.height / 2 > 0 && r.y + r.height / 2 < vp.height, `${seed}: ${n.lit[0]} is lit up off the screen`); await at.click(); if (a === 'ask') await pg.locator('#talk [data-a=hush]').last().click(); }
        else if (await pg.locator('#say:not([hidden]) .x').count()) await pg.click('#say .x'); else { const left = pg.locator('#spots [data-a=look]:not(.seen)'); await left.nth(poked++ % await left.count()).click({ force: true }); }      // a lock can be walked away from
      }
      assert(n.learnt.look && n.learnt.compare, `${seed}: ${notes.join(' / ')}`); assert.strictEqual(await pg.evaluate(() => Object.keys(Game.S.pins).length), 1); assert.strictEqual(await pg.evaluate(() => Object.keys(Game.S.marks).filter(k => k.startsWith('who.') && Game.S.marks[k] === 'x').length), 1, 'one name crossed off'); assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    }
    return 'one clue, one guest and one name crossed off, by pressing whatever is lit, on a computer and a small phone';
  },
  /* Never over anything that can be pressed, at any size. */
  async clear(b) {
    await Promise.all([0, 1, 2].map(async k => { for (const [name, w, h, mob] of SIZES.filter((_, i) => i % 3 === k)) {
      const pg = await open(b, { w, h, mob }); await begin(pg, 'NOTES1'); await pg.evaluate(() => { document.querySelector('#say [data-a=hush]').click(); });
      for (const r of Object.keys(D.ROOMS)) {
        if (r !== 'gallery') { await pg.evaluate(r => { document.querySelector('[data-a=map]').click(); document.querySelector(`.cell[data-v=${r}]`).click(); }, r); await pg.waitForSelector('#stage:not(.turning)'); } await pg.waitForTimeout(60);
        const o = await pg.evaluate(() => { const t = document.getElementById('tess'); t.getAnimations().forEach(a => a.finish()); const R = t.getBoundingClientRect(), bad = [...document.querySelectorAll('#spots button, #guest button, #hud nav button')].filter(e => { const q = e.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; return x > R.left && x < R.right && y > R.top && y < R.bottom; }).map(e => e.dataset.v || e.dataset.a), p = t.querySelector('p'), x = t.querySelector('.x').getBoundingClientRect(); return { hidden: t.hidden, bad, off: R.left < 0 || R.right > innerWidth || R.top < 0 || R.bottom > innerHeight, tight: p.scrollWidth > p.clientWidth + 1, x: Math.min(x.width, x.height) }; });
        assert(!o.hidden, `${name}, ${r}: no note`); assert.deepStrictEqual(o.bad, [], `${name}, ${r}: the note is lying over something`); assert(!o.off && !o.tight, `${name}, ${r}`); assert(o.x >= 28, name);
      }
      assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    } }));
    return `${SIZES.length} sizes and eight rooms, and never over anything that can be pressed`;
  },
  /* It can be put away, brought back, and is never there for somebody who doesn't need it. */
  async off(b) {
    let pg = await open(b); await begin(pg, 'QA7'); assert.strictEqual((await now(pg)).note, '', 'not while Tess is saying the same thing'); await pg.click('#say .x'); assert((await now(pg)).note.startsWith('Start with the glass case')); assert.strictEqual(await pg.getAttribute('#tess', 'role'), 'status');
    await pg.click('#tess .x'); let n = await now(pg); assert.deepStrictEqual([n.note, n.lit], ['', []]); assert((await pg.textContent('#toast')).includes('menu')); await pg.reload(); await pg.click('[data-a=resume]'); await pg.click('#say .x'); assert.strictEqual((await now(pg)).note, '', 'still away after coming back');
    await pg.click('#hud [data-a=menu]'); assert((await pg.textContent('[data-a=tessnotes]:not(.x)')).includes('off')); await pg.click('#sheet [data-a=tessnotes]'); await pg.click('#sheet .x'); assert((await now(pg)).note.startsWith('Start with the glass case'), 'and back again'); assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    pg = await open(b, { book: { runs: 3, wins: 0, solved: 4, caught: {}, magpies: {}, endings: {}, log: [] } }); await begin(pg, 'QA7'); await pg.click('#say .x'); n = await now(pg); assert.deepStrictEqual([n.note, n.lit], ['', []], 'an old hand is left alone'); await pg.context().close();
    return 'away with one press, back from the menu, and nothing at all for somebody who has caught a thief before';
  },
};
(async () => {
  const want = process.argv.slice(2), run = Object.entries(parts).filter(([k]) => !want.length || want.includes(k)); let bad = 0; const b = run.some(([k]) => k !== 'logic') && await require('playwright').chromium.launch();
  for (const [k, f] of run) try { console.log(`${k}: ${await f(b)}`); } catch (e) { bad++; console.log(`FAILED ${k}: ${e.message.split('\n').slice(0, 8).join(' ')}`); }
  if (b) await b.close(); process.exit(bad ? 1 : 0);
})();
