/* Faults that testers found by playing, each one played again the way they found it. node tests/regress-test.js [parts...]  Needs Playwright. */
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), fs = require('fs');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html'), Case = require('../js/case.js'), D = require('../js/data.js');
/* A saved game to start from. */
const blank = more => ({ v: 3, facts: [], met: [], told: [], pacts: [], seed: 'FAULT1', mode: 'timed', night: 2, candles: 3, gadgets: [], solvedCount: 1, used: 20, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, when: {}, proof: {}, tried: {}, wrong: [], late: false, spent: {}, prog: {}, phase: 'play', ...more });
async function open(b, more, { w = 1180, h = 700, mob, go = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(mob ? { isMobile: true, hasTouch: true } : {}) }), pg = await ctx.newPage(); pg.errors = []; pg.setDefaultTimeout(15000); pg.on('pageerror', e => pg.errors.push(e.message));
  await pg.goto(URL_); if (more) { await pg.evaluate(s => localStorage.setItem('gullwick.run4', JSON.stringify(s)), blank(more)); await pg.reload(); } if (more && go) { await pg.click('[data-a=resume]'); await pg.waitForSelector('#stage:not(.turning)'); } return pg;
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
  /* A double press: the second half used to choose whatever had just appeared. */
  async twice(b) {
    let n = 0; const both = async (pg, q, mob) => { await pg.locator(q).first().scrollIntoViewIfNeeded(); const r = await pg.locator(q).first().boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (mob) { await pg.touchscreen.tap(x, y); await pg.touchscreen.tap(x, y); } else await pg.mouse.dblclick(x, y); await pg.waitForTimeout(250); n++; };
    const c = find(c => !c.locked && !c.twists.includes('blackout')), right = { who: c.culprit, how: c.tool, where: c.hide, why: c.why };
    for (const size of [{}, { w: 1180, h: 660 }, PHONE]) {
      let pg = await open(b, { seed: c.seed }, size); await pg.click('#hud [data-a=accuse]'); for (const [k, v] of Object.entries(right)) await pg.click(`[data-v="${k}.${v}"]`); await pg.click('[data-a=point]'); await pg.waitForSelector('.s-win'); await pg.waitForTimeout(550);
      await both(pg, '[data-a=after]', size.mob); let s = await S(pg); assert.deepStrictEqual([s.phase, s.night, s.gadgets.length], ['gadget', 2, 0], 'a double press on “Go on” took a gadget'); await pg.waitForTimeout(550); await both(pg, '[data-a=take]', size.mob); s = await S(pg); assert.deepStrictEqual([s.phase, s.night], ['intro', 3], 'and began the next night'); await pg.waitForTimeout(550);
      await both(pg, '[data-a=begin]', size.mob); s = await S(pg); assert.deepStrictEqual([s.phase, s.used, await pg.evaluate(() => document.getElementById('sheet').hidden)], ['play', 0, true], 'something behind the letter was pressed'); await shut(pg);
      pg = await open(b, { phase: 'choice', night: 5, seed: c.seed }, { ...size, go: false }); await pg.click('[data-a=resume]'); await pg.evaluate(() => { Game.S.phase = 'choice'; }); await shut(pg);
      pg = await open(b, { seed: c.seed, mode: 'calm', known: ['mark'] }, size); await pg.click('#hud [data-a=book]'); await pg.waitForTimeout(550); await both(pg, '[data-a=think]', size.mob); assert.strictEqual((await S(pg)).used, 25, 'thought about it twice'); await pg.click('.x[data-a=close]');
      for (const r of ['conservatory', 'boathouse', 'kitchen']) { const was = (await S(pg)).used; await pg.waitForTimeout(550); await pg.click('#hud [data-a=map]'); await pg.waitForTimeout(550); await both(pg, `.cell[data-v=${r}]`, size.mob); await pg.waitForSelector('#stage:not(.turning)'); s = await S(pg); assert.deepStrictEqual([s.room, s.used - was], [r, 5], 'the second press landed in the room'); }
      /* but quick presses on purpose still count, one after the other */
      await pg.waitForTimeout(550); const mk = await pg.evaluate(() => { document.querySelector('#hud [data-a=book]').click(); const e = document.querySelector('.pages [data-a=mark]'); return e && e.dataset.v; }); if (mk) { await both(pg, `.pages [data-a=mark][data-v="${mk}"]`, size.mob); assert.strictEqual((await S(pg)).marks[mk], 'x', 'two quick presses on a pencil mark are two marks'); } await shut(pg);
    }
    return `${n} double presses on three screens, and none of them chose anything`;
  },
  /* What's behind an open page can't be reached, and the way back is the way in. */
  async behind(b) {
    let n = 0; const c = find(c => !c.locked);
    const inside = async (pg, what) => { for (let i = 0; i < 40; i++) { await pg.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab'); const w = await pg.evaluate(() => { const e = document.activeElement; return e === document.body || document.getElementById('sheet').contains(e) ? '' : `${e.id || e.dataset.a}.${e.dataset.v || ''}`; }); assert.strictEqual(w, '', `${what}: Tab got out, to ${w}`); n++; } };
    let pg = await open(b, null); await inside(pg, 'title'); await shut(pg);
    for (const phase of ['intro', 'gadget', 'play']) { pg = await open(b, { seed: c.seed, phase, late: phase === 'play', used: phase === 'play' ? 900 : 20 }, { go: false }); await pg.click('[data-a=resume]'); await pg.waitForSelector('#sheet:not([hidden]):not(.s-title)'); await inside(pg, phase); await shut(pg); }
    pg = await open(b, { seed: c.seed }); for (const [a, q] of [['book', '.x[data-a=close]'], ['map', '.x[data-a=close]'], ['accuse', '.x[data-a=close]'], ['menu', '.x[data-a=close]']]) { await pg.focus(`#hud [data-a=${a}]`); await pg.keyboard.press('Enter'); await inside(pg, a); await pg.keyboard.press('Escape'); assert.strictEqual(await pg.evaluate(() => document.activeElement.dataset.a), a, 'back to the button that opened it'); }
    await pg.focus('#spots [data-v=case]'); await pg.keyboard.press('Enter'); await pg.waitForSelector('.ex'); await inside(pg, 'a close-up'); await pg.keyboard.press('Escape'); assert.strictEqual((await S(pg)).used, 23); await pg.keyboard.press('Tab'); assert(await pg.evaluate(() => document.getElementById('play').contains(document.activeElement)), 'and the room is there again'); await shut(pg);
    /* walking, looking, and looking again keep the place too */
    const at = pg => pg.evaluate(() => { const e = document.activeElement; return `${e.dataset.a}.${e.dataset.v || ''}`; }); pg = await open(b, { seed: c.seed }); await pg.focus('#hud [data-a=map]'); await pg.keyboard.press('Enter'); await pg.focus('.cell[data-v=hall]'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#stage:not(.turning)'); assert.strictEqual(await at(pg), 'map.', 'walking to a room lost the place');
    for (const id of Object.keys(D.SPOTS.hall)) { await pg.focus(`#spots [data-v="${id}"]`); await pg.keyboard.press('Enter'); if (await pg.locator('.ex').count()) await pg.keyboard.press('Escape'); assert.strictEqual(await at(pg), 'look.' + id, `looking at ${id} lost the place`); } await shut(pg);
    /* choosing leaves you where you were, and a solved night stays solved */
    pg = await open(b, { seed: c.seed }); await pg.click('#hud [data-a=accuse]'); for (const [k, v] of Object.entries({ who: c.culprit, how: c.tool, where: c.hide, why: c.why })) { await pg.focus(`[data-v="${k}.${v}"]`); await pg.keyboard.press('Enter'); assert.strictEqual(await pg.evaluate(() => document.activeElement.dataset.v), `${k}.${v}`, 'the choice threw you back to the top'); } await pg.focus('[data-a=point]'); await pg.keyboard.press('Enter'); await pg.waitForSelector('.s-win');
    await pg.evaluate(() => document.querySelector('#hud [data-a=accuse]').click()); assert.strictEqual(await pg.locator('.s-win').count(), 1, 'a solved night was opened again'); assert.strictEqual((await S(pg)).solvedCount, 2); await shut(pg);
    return `${n} presses of Tab, and none of them left the page`;
  },
  /* The last minutes: nothing you've just been told is swept away, and no whistle blows in another game. */
  async whistle(b) {
    const c = find(c => !c.locked && !c.twists.includes('blackout')), end = c.minutes, wrong = c.cast.find(s => s !== c.culprit), late = pg => pg.evaluate(() => Game.S && Game.S.late);
    let pg = await open(b, { seed: c.seed, used: end - 2 }); await pg.click('#spots [data-v=case]'); await pg.waitForSelector('.ex'); assert(await late(pg)); await pg.waitForTimeout(2300); assert.strictEqual(await pg.locator('.ex').count(), 1, 'the clue was taken out of your hands'); await pg.keyboard.press('Escape'); await pg.waitForSelector('.s-late');
    await pg.click('#sheet [data-a=accuse]'); await pg.click('[data-a=lastlook]'); assert.strictEqual(await pg.locator('.nb').count(), 1, 'the notebook can still be read'); assert.strictEqual(await pg.locator('[data-a=think]').count(), 0); await pg.click('.x[data-a=close]'); await pg.waitForSelector('.s-accuse'); await pg.click('[data-a=lastlook]'); await pg.keyboard.press('Escape'); await pg.waitForSelector('.s-accuse'); await shut(pg);
    pg = await open(b, { seed: c.seed, used: end - 10 }); await pg.click('#hud [data-a=accuse]'); for (const [k, v] of Object.entries({ who: wrong, how: c.tool, where: c.hide, why: c.why })) await pg.click(`[data-v="${k}.${v}"]`); await pg.click('[data-a=point]'); await pg.waitForSelector('.s-wrong'); await pg.waitForTimeout(2300); assert.strictEqual(await pg.locator('.s-wrong').count(), 1, 'the answer was swept away'); await shut(pg);
    pg = await open(b, { seed: c.seed, used: end - 2 }); await pg.click('#spots [data-v=case]'); await pg.waitForSelector('.ex'); await pg.evaluate(() => { document.querySelector('.cu-tag[data-a=close]').click(); }); await pg.waitForSelector('.s-late'); await shut(pg);
    pg = await open(b, { seed: c.seed, used: end - 2 }); await pg.click('#spots [data-v=case]'); await pg.waitForSelector('.ex'); assert(await late(pg)); { await pg.evaluate(() => { document.querySelector('#hud [data-a=menu]').click(); document.querySelector('[data-a=title]').click(); }); await pg.waitForTimeout(100); await pg.waitForTimeout(2000); assert.strictEqual(await pg.locator('.s-title').count(), 1, 'the whistle blew over the title page'); } await shut(pg);
    pg = await open(b, { seed: c.seed, known: ['mark'] }); await pg.click('#hud [data-a=book]'); await pg.click('[data-a=think]'); const u = (await S(pg)).used; assert.strictEqual(await pg.evaluate(() => JSON.parse(localStorage.getItem('gullwick.run4')).used), u, 'thinking took no time after all'); await shut(pg);
    return 'the clue, the answer and the title page are all left alone, and the notebook can be opened to the end';
  },
  /* The accusation: the same wrong answer can't be paid for twice, what it cost is said out loud, and the sentence stays with its button. */
  async accuse(b) {
    const c = find(c => !c.locked && !c.twists.includes('blackout')), no = (l, r) => l.filter(x => x !== r), who = no(c.cast, c.culprit), how = no(Object.keys(D.TOOLS), c.tool), where = no(Object.keys(D.HIDES), c.hide), why = no(Object.keys(D.WHYS), c.why);
    const say = async (pg, o) => { for (const [k, v] of Object.entries(o)) await pg.click(`#sheet [data-v="${k}.${v}"]`); }, off = pg => pg.locator('[data-a=point]').isDisabled();
    for (const size of [{}, PHONE, SIDE]) {
      const pg = await open(b, { seed: c.seed }, size); await pg.click('#hud [data-a=accuse]'); const near = () => pg.evaluate(() => { const v = q => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }; return v('.acc-say') && v('[data-a=point]'); });
      for (const y of [0, 300, 9999]) { await pg.evaluate(y => { document.getElementById('sheet').scrollTop = y; }, y); assert(await near(), 'the sentence and the button are in sight together'); } assert(await off(pg));
      const one = { who: who[0], how: c.tool, where: c.hide, why: c.why }; await say(pg, one); assert.strictEqual(await off(pg), false); await pg.click('[data-a=point]'); await pg.waitForSelector('.s-wrong'); let t = await pg.textContent('.s-wrong'); assert(/Three of your four/.test(t) && t.includes('half an hour') && t.includes('10:20 pm') && t.includes('2 left'), t);
      await pg.click('#sheet [data-a=close]'); await pg.click('#hud [data-a=accuse]'); assert(await off(pg), 'the same answer again'); assert((await pg.textContent('#need')).includes('exactly that')); await pg.evaluate(() => { const e = document.querySelector('[data-a=point]'); e.disabled = false; }); let s = await S(pg); assert.deepStrictEqual([s.candles, s.wrong.length], [2, 1]);
      await say(pg, { who: who[1], how: how[0], where: where[0], why: why[0] }); await pg.click('[data-a=point]'); await pg.waitForSelector('.s-wrong'); t = await pg.textContent('.s-wrong'); assert(t.includes('None of it is right')); s = await S(pg); assert.deepStrictEqual([s.marks[`who.${who[1]}`], s.marks[`how.${how[0]}`], s.marks[`where.${where[0]}`], s.marks[`why.${why[0]}`], s.marks[`who.${who[0]}`]], ['x', 'x', 'x', 'x', undefined], 'all of it is certain, and only that');
      await pg.click('#sheet [data-a=close]'); await pg.click('#hud [data-a=book]'); await pg.click('.index [data-v=grid]'); await pg.evaluate(v => { document.querySelector(`[data-a=mark][data-v="${v}"]`).click(); }, `who.${who[1]}`); assert((await pg.textContent('.overpage')).includes('in front of everybody'), 'and the notebook knows why'); await pg.reload(); await pg.click('[data-a=resume]'); assert.strictEqual((await S(pg)).marks[`who.${who[1]}`], 'x'); await shut(pg);
    }
    return 'once each, with the time and the candle, on three screens';
  },
  /* Beginning again: nothing is thrown away without a word, and there are three ways to play. */
  async start(b) {
    const c = find(c => !c.locked);
    for (const size of [{}, PHONE]) {
      let pg = await open(b, { seed: c.seed, night: 3 }, { ...size, go: false }); assert((await pg.textContent('[data-a=resume]')).includes('night 3')); await pg.click('[data-a=new]'); assert((await pg.textContent('.warn')).includes('night 3'), 'the week you’re in is mentioned'); assert.strictEqual(await pg.evaluate(() => JSON.parse(localStorage.getItem('gullwick.run4')).night), 3); await pg.click('#sheet .x'); await pg.waitForSelector('[data-a=resume]'); await pg.waitForTimeout(550);
      await pg.click('[data-a=seed]'); assert(await pg.locator('.warn').count()); if (!size.mob) { await pg.keyboard.type('ba-na na!'); assert.strictEqual(await pg.inputValue('#seedbox'), 'BANANA', 'what you see is what you play'); await pg.keyboard.press('Escape'); await pg.waitForSelector('.s-title'); }
      await pg.evaluate(() => document.querySelector('[data-a=resume]') || document.querySelector('#sheet .x').click()); await pg.waitForTimeout(600); await pg.click('[data-a=new]'); await pg.click('[data-a=new][data-v=gentle]'); await pg.waitForSelector('.s-intro'); let s = await S(pg); assert.deepStrictEqual([s.mode, s.night, s.candles], ['gentle', 1, 5]); assert((await pg.textContent('.s-intro')).includes('1:55 am'), 'an hour later than 12:55'); await pg.waitForTimeout(550); await pg.click('[data-a=begin]'); assert.strictEqual(await pg.locator('#hud .candles i:not(.out)').count(), 5); assert((await pg.textContent('#hud .time')).includes('1:55')); await pg.evaluate(() => { Game.S.candles = 2; Game.S.used = Game.C.minutes + 10; }); await pg.click('#spots [data-v=case]'); await pg.waitForSelector('.ex'); s = await S(pg); assert.strictEqual(s.late, false, 'the extra hour is there to be used'); assert.strictEqual(await pg.locator('#hud .candles i').count(), 5); assert.strictEqual(await pg.locator('#hud .candles i.out').count(), 3); await shut(pg);
      /* asking for more time in the middle of a week */
      pg = await open(b, { seed: c.seed, candles: 1 }, size); await pg.click('#hud [data-a=menu]'); await pg.click('[data-a=ease]'); s = await S(pg); assert.deepStrictEqual([s.mode, s.candles, s.seed, s.night, s.used], ['gentle', 3, c.seed, 2, 20]); assert.strictEqual(await pg.locator('[data-a=ease]').count(), 0, 'once'); await pg.reload(); await pg.click('[data-a=resume]'); assert.strictEqual((await S(pg)).mode, 'gentle'); await shut(pg);
    }
    const pg = await open(b, null); await pg.click('[data-a=new]'); assert.strictEqual(await pg.locator('.warn').count(), 0); await pg.click('[data-a=new][data-v=calm]'); assert.deepStrictEqual([(await S(pg)).mode, await pg.locator('.candles').count()], ['calm', 0]); await shut(pg);
    return 'a week is never thrown away without a word, and the gentler clock works from the start or the middle';
  },
  /* Press any part of a guest you can see and they talk to you. Press just past them and you get what's there. */
  async people(b) {
    const O = require('../js/outline.js'), inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
    const all = Object.keys(D.ROOMS).flatMap(r => Object.keys(O[r]).map(w => [r, w])); assert.strictEqual(all.length, 64); let n = 0, past = 0;
    const some = all.filter((_, i) => !process.env.HALF || i % 2 === +process.env.HALF - 1);      // HALF=1 or 2: half of them, on a slow computer
    await Promise.all([0, 1].map(async k => { const pg = await open(b, {}); for (const [r, who] of some.filter((_, i) => i % 2 === k)) {
      const c = find(c => !c.locked && !['restless', 'blackout'].some(t => c.twists.includes(t)) && c.homes(0)[r] === who); await pg.evaluate(s => localStorage.setItem('gullwick.run4', JSON.stringify(s)), blank({ seed: c.seed, room: r, mode: 'calm' })); await pg.reload(); await pg.click('[data-a=resume]'); await pg.waitForSelector('#stage:not(.turning)'); await pg.evaluate(() => { document.getElementById('say').hidden = true; document.querySelectorAll('.pass').forEach(e => e.remove()); document.getElementById('tess').hidden = true; });
      const [fx, fy, h] = D.STAND[r], P = O[r][who].split(' ').map(q => q.split(',').map((v, i) => +v * (i ? 1.24 : 1.2) * h / 100 + (i ? fy - 1.12 * h : fx - .6 * h))), pts = []; for (let x = Math.max(6, fx - .6 * h); x < fx + .6 * h; x += 11) for (let y = fy - 1.12 * h; y < Math.min(894, fy + .12 * h); y += 11) if (y > 6) pts.push([x, y, inside(P, x, y)]);
      const o = await pg.evaluate(pts => { const S = document.getElementById('stage').getBoundingClientRect(), k = S.width / 1600; return pts.map(([x, y]) => { const e = document.elementFromPoint(S.x + x * k, S.y + y * k), b = e && e.closest('button'); return b ? b.dataset.a : ''; }); }, pts);
      const on = pts.map((p, i) => [p, o[i]]).filter(([p]) => p[2]), bad = on.filter(([, a]) => a !== 'talk'); assert(on.length > 60, r + who); assert(bad.length <= on.length * .02, `${r}, ${who}: ${bad.length} of ${on.length} places on them do something else, at ${bad.slice(0, 3).map(q => q[0].slice(0, 2).map(Math.round))}`); n += on.length; past += pts.filter((p, i) => !p[2] && ['look', 'poke'].includes(o[i])).length;
    } const sk = await pg.evaluate(() => { const r = document.querySelector('#guest .body').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * .55]; }); await pg.mouse.click(...sk); await pg.waitForSelector('#talk:not([hidden])'); await shut(pg); }));
    return `${some.length} guests in their rooms, ${n} places on them and all of them talk; ${past} places beside them still find what's there`;
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2), run = Object.entries(parts).filter(([k]) => !want.length || want.includes(k)); let bad = 0;
  for (const [k, f] of run) try { console.log(`${k}: ${await f(b)}`); } catch (e) { bad++; console.log(`FAILED ${k}: ${e.message.split('\n').slice(0, 8).join(' ')}`); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
