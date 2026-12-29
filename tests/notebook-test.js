/* Checks the notebook in the real game: reading is free and never starts a deduction, clues stay on the table, connections are kept and explained,
   the player's own marks are kept apart from the evidence, older saves still open, and nothing gives the answer away.
   Needs Playwright. Run: node tests/notebook-test.js [part]   parts: one, many, wrong, saves, fifth, leaks, phone (all of them by default) */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), PAGE = 'file://' + path.resolve(__dirname, '../index.html');
const TABS = ['case', 'suspects', 'evidence', 'links', 'grid', 'magpie'];
const js = (pg, f, a) => pg.evaluate(f, a), S = pg => js(pg, () => Game.S), tap = (pg, a, v) => pg.locator(`.nb [data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).first().click({ timeout: 20000 });
const press = (pg, a, v) => js(pg, ([a, v]) => document.querySelector(`.nb [data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).click(), [a, v]);

/* Open a saved game with this many clues already found. `old` leaves out everything the newer notebook saves. */
async function open(b, { seed = 'NOTE7', night = 3, clues = 99, old = false, size = { width: 1440, height: 870 }, more = {} } = {}) {
  const pg = await (await b.newContext({ viewport: size, reducedMotion: 'reduce' })).newPage(); pg.errors = []; pg.on('pageerror', e => pg.errors.push(e.stack)); pg.on('console', m => m.type() === 'error' && pg.errors.push(m.text())); await pg.goto(PAGE);
  await js(pg, ([seed, night, clues, old, more]) => {
    const c = Case.make(seed, night), w = c.week, s = { v: 3, rules: 4, seed, mode: 'timed', night, candles: 3, gadgets: [], solvedCount: night - 1, facts: w.timers.slice(0, night - 1).map(t => 'mag:' + t), met: [], told: [], pacts: [], sealed: null, used: 0, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, wrong: [], late: false, spent: {}, phase: 'play' };
    if (night === 5) s.known = Object.keys(c.clue).filter(i => i.startsWith('absent:') || s.facts.includes(i)); const when = {};
    Object.keys(c.clue).filter(i => !/^(confront|not|pointed|absent|tip|hint|mag)/.test(i)).slice(0, clues).forEach((i, k) => { const q = c.clue[i]; s.known.push(i); s.used = Math.min(140, 4 + k * 4); when[i] = { t: s.used, r: q.room || 'hall' }; if (q.type === 'tool' && q.value === 'there') s.marks['how.' + q.tool] = 'x'; if (q.type === 'watch') s.met.push(q.who); });
    if (!old) s.when = when; localStorage.setItem('gullwick.run4', JSON.stringify(Object.assign(s, more)));
  }, [seed, night, clues, old, more]);
  await pg.reload(); await pg.click('[data-a=resume]'); await js(pg, () => document.querySelector('#hud [data-a=book]').click()); await pg.waitForSelector('.nb'); return pg;
}
const pairs = (pg, want) => js(pg, want => { const { C, S } = Game, K = S.known.filter(i => C.clue[i].type !== 'item'), out = []; K.forEach((x, i) => K.slice(i + 1).forEach(y => { const r = Case.relate(C, x, y); if (want === 'none' ? !r : r && (want === 'lie' ? r.lie : r.cross.length)) out.push([x, y]); })); return out; }, want);
async function connect(pg, [x, y]) { if (!(await pg.locator('.t-links').count())) await tap(pg, 'tab', 'links'); if (await pg.locator('.nb [data-a=clear]').count()) await press(pg, 'clear'); await press(pg, 'pin', x); await press(pg, 'pin', y); if (await pg.locator('.nb [data-a=connect]').count()) await tap(pg, 'connect'); }
const table = pg => js(pg, () => [...document.querySelectorAll('.held .mini')].map(e => e.dataset.v));

const parts = {
  async one(b) {
    const pg = await open(b, { night: 1, clues: 1 }), was = (await S(pg)).used; for (const t of TABS) { await tap(pg, 'tab', t); assert(await pg.locator('.pg.l .in > *').count(), t + ' has something on it'); }
    await tap(pg, 'tab', 'suspects'); assert(await pg.locator('.unk').count(), 'what you don’t know yet says so'); await tap(pg, 'tab', 'evidence'); assert.strictEqual(await pg.locator('.clip').count(), 1); assert.strictEqual((await S(pg)).used, was, 'reading costs no time');
    return [pg, 'one clue: every section opens, and what isn’t known says so'];
  },
  async many(b) {
    const pg = await open(b), was = (await S(pg)).used, [lie] = await pairs(pg, 'lie'), cross = (await pairs(pg, 'cross')).slice(0, 8);
    await tap(pg, 'tab', 'evidence'); await tap(pg, 'read'); assert(await pg.locator('.pg.r .full .src').count(), 'a clue opens at full size'); assert.deepStrictEqual(await table(pg), [], 'reading a clue doesn’t pick it');
    const first = await pg.locator('.clip [data-a=pin]').first().getAttribute('data-v'); await tap(pg, 'pin', first); for (const t of TABS) { await tap(pg, 'tab', t); assert.deepStrictEqual(await table(pg), [first], 'the first clue stays on the table in ' + t); }
    await tap(pg, 'tab', 'suspects'); await tap(pg, 'read'); assert(await pg.locator('.overpage .typed').count(), 'statements open over the page'); assert.deepStrictEqual(await table(pg), [first]); await pg.keyboard.press('Escape'); assert(await pg.locator('.nb').count(), 'Escape shuts the clue, not the book'); assert.strictEqual(await pg.locator('.overpage').count(), 0);
    await tap(pg, 'tab', 'links'); await press(pg, 'pin', first); await press(pg, 'pin', cross[0][0]); await press(pg, 'pin', cross[0][1]); assert.strictEqual(await pg.locator('.slot .body, .slot .typed').count(), 2, 'both clues can be read side by side'); assert.strictEqual(Object.keys((await S(pg)).pins).length, 0, 'nothing is connected until you say so');
    for (const p of [lie, ...cross]) { await connect(pg, p); assert(await pg.locator('.verdict.yes').count() && await pg.locator('.yarn').count(), 'it says what the pair proves'); assert(await pg.locator('.verdict .chip').count(), 'and what it affects'); }
    let s = await S(pg); assert.strictEqual(s.used, was, 'connecting costs no time'); assert.strictEqual(await pg.locator('.made li').count(), Object.keys(s.pins).length, 'every connection is written down');
    await tap(pg, 'tab', 'grid'); const ink = await pg.locator('.grid .ink.m-x').count(); assert(ink, 'the evidence crosses things off in ink'); await pg.locator('.grid .ink.m-x .body').first().click(); assert(await pg.locator('.overpage .reason').count(), 'and says why'); await pg.keyboard.press('Escape');
    const own = pg.locator('.grid .own.m-none .box').first(), v = await own.getAttribute('data-v'); await own.click(); s = await S(pg); assert.strictEqual(s.marks[v], '?'); assert(!s.proof[v], 'your own marks have no proof'); assert(await pg.locator(`.grid .own.m-q [data-v="${v}"]`).count(), 'and look different');
    const box = pg.locator('.grid .ink.m-x .box').first(), k = await box.getAttribute('data-v'); await box.click(); assert.strictEqual((await S(pg)).marks[k], 'x', 'a slip of the finger can’t undo the evidence'); await tap(pg, 'set', k + '.?'); assert.strictEqual((await S(pg)).marks[k], '?', 'but you can change your mind'); await pg.keyboard.press('Escape');
    const text = async () => { await tap(pg, 'tab', 'links'); const out = []; for (let i = 0; i < await pg.locator('.made button').count(); i++) { await js(pg, i => document.querySelectorAll('.made button')[i].click(), i); out.push(await pg.textContent('.verdict h3') + await pg.textContent('.verdict > p:not(.kick)')); } return out; };
    const before = await text(); await pg.reload(); await pg.click('[data-a=resume]'); await js(pg, () => document.querySelector('#hud [data-a=book]').click()); assert.deepStrictEqual(await text(), before, 'connections read the same after closing the game'); assert.strictEqual((await S(pg)).used, was);
    return [pg, `dozens of clues: ${s.known.length} clues, ${before.length} connections kept and explained, no time spent`];
  },
  async wrong(b) {
    const pg = await open(b), was = JSON.stringify([(await S(pg)).marks, (await S(pg)).used]), p = (await pairs(pg, 'none'))[3]; await connect(pg, p); assert(await pg.locator('.verdict.no').count()); let s = await S(pg); assert.strictEqual(JSON.stringify([s.marks, s.used]), was, 'a wrong guess costs nothing and marks nothing'); assert.strictEqual(Object.keys(s.pins).length, 0); assert.deepStrictEqual((await table(pg)).length, 2, 'both clues stay put');
    await press(pg, 'clear'); await press(pg, 'pin', p[1]); await press(pg, 'pin', p[0]); assert((await pg.textContent('.verdict')).includes('tried'), 'it remembers a pair you’ve tried'); await tap(pg, 'think'); assert((await S(pg)).used > s.used, 'only thinking it over takes time'); assert(await pg.locator('.verdict').count());
    return [pg, 'failed connection: nothing lost, and it’s remembered'];
  },
  async saves(b) {
    // A game saved before the notebook was redesigned, with connections and marks but no times or reasons.
    let pg = await open(b); const c = (await pairs(pg, 'cross')).slice(0, 3), l = (await pairs(pg, 'lie'))[0]; const more = await js(pg, L => { const pins = {}, marks = {}; for (const [x, y] of L) { const r = Case.relate(Game.C, x, y); pins[r.id] = { a: x, b: y }; r.cross.forEach(q => { marks[q.join('.')] = 'x'; }); [].concat(r.lie || []).forEach(s => { marks['who.' + s] = marks['who.' + s] || '?'; }); } marks['where.kettle'] = marks['where.kettle'] || 'ok'; return { pins, marks }; }, [...c, l]); await pg.close();
    pg = await open(b, { old: true, more }); const s = await S(pg); assert.deepStrictEqual(s.pins, more.pins, 'the old connections are kept as they were'); for (const [k, v] of Object.entries(more.marks)) assert.strictEqual(s.marks[k], v, 'the old marks are kept'); assert(Object.keys(s.proof).length >= 3, 'the reasons are worked out again'); for (const t of TABS) await tap(pg, 'tab', t);
    await tap(pg, 'tab', 'links'); assert.strictEqual(await pg.locator('.made li').count(), Object.keys(more.pins).length); assert(!/undefined|NaN|null/.test(await pg.textContent('.nb')), 'nothing blank shows through');
    return [pg, 'older saves: open with their marks, and with the reasons filled in'];
  },
  async fifth(b) {
    const seed = 'NOTE7', more = await (async () => { const pg = await open(b, { seed, night: 5 }), m = await js(pg, () => { const w = Game.C.week, f = []; return { pacts: [w.thieves[0]], sealed: { who: w.magpie, night: 3 }, facts: [...Game.S.facts, 'hint:fate', 'tip:grudge'], met: Object.keys(D.SUSPECTS) }; }); await pg.close(); return m; })();
    const pg = await open(b, { seed, night: 5, more }), all = await pairs(pg, 'cross'); for (const p of all.slice(0, 14)) await connect(pg, p); await tap(pg, 'tab', 'magpie'); assert.strictEqual(await pg.locator('.week li').count(), 5); assert(await pg.locator('.facts li').count() >= 5, 'what the week turned up is all there'); assert.strictEqual(await pg.locator('.board li').count(), 8); assert(await pg.locator('.board .no').count() >= 4, 'the four thieves are off the list'); const env = await pg.textContent('.nb .sealed'), nm = await js(pg, () => D.SUSPECTS[Game.C.week.magpie].name); assert(env.includes('night 3') && !env.includes(nm), 'the envelope stays shut');
    const s = await S(pg), truth = await js(pg, () => ({ who: Game.C.culprit, how: Game.C.tool, where: Game.C.hide, why: Game.C.why })); for (const [k, v] of Object.entries(truth)) assert.notStrictEqual(s.marks[`${k}.${v}`], 'x', 'the truth is never crossed off');
    return [pg, `fifth night: ${s.known.length} clues, ${Object.keys(s.pins).length} connections and the whole week on one page`];
  },
  async leaks(b) {
    // With almost nothing found, no page may name the tool, the hiding place, tonight's Magpie clue or anything else that hasn't been discovered.
    let n = 0; for (const [seed, night] of [['LEAK1', 2], ['LEAK2', 5], ['LEAK3', 3], ['LEAK4', 5]]) await (async () => { const pg = await open(b, { seed, night, clues: 0, more: { facts: [], known: [], met: [] } }); let all = ''; for (const t of TABS) { await tap(pg, 'tab', t); all += await js(pg, () => document.querySelector('.pages').innerHTML); } const bad = await js(pg, all => { const c = Game.C, w = c.week, out = []; if (/data-v="(alibi|watch|state|trait|tool|mag)[:"]/.test(all)) out.push('an unfound clue'); if (all.includes(D.TIMER[w.timers[4]].short(w.who[w.magpie][w.timers[4]]))) out.push('tonight’s timer'); for (const s of c.cast) for (const v of [c.traits[s].scent, D.TRAITS.shoes.say[c.traits[s].shoes]]) if (new RegExp(`>${v}<`, 'i').test(all)) out.push(`${s}: ${v}`); return out; }, all); assert.deepStrictEqual(bad, [], `${seed} night ${night}`); assert.deepStrictEqual(pg.errors, []); n++; await pg.close(); })();
    return [null, `nothing given away: ${n} cases read with nothing found`];
  },
  async phone(b) {
    const out = []; for (const [width, height] of [[390, 844], [360, 640], [820, 1180], [1100, 640]]) out.push(await (async () => { const pg = await open(b, { size: { width, height } }), p = (await pairs(pg, 'cross'))[0]; for (const t of TABS) { await tap(pg, 'tab', t); const w = await js(pg, () => ({ wide: document.querySelector('.pages').scrollWidth - document.querySelector('.pages').clientWidth, small: Math.min(...[...document.querySelectorAll('.nb small, .nb p, .nb b')].filter(e => e.offsetParent && e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize))), off: [...document.querySelectorAll('.index button')].some(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth || r.left < 0; }) })); assert(w.wide <= 1, `${t} doesn’t slide sideways at ${width}`); assert(w.small >= 14, `${t}: writing is at least 14 px at ${width}, not ${w.small}`); assert(!w.off, 'every tab is in reach'); } await connect(pg, p); assert(await pg.locator('.verdict.yes').isVisible()); assert.deepStrictEqual(pg.errors, []); await pg.close(); return width; })());
    return [null, `small screens: ${out.join(', ')} px wide, all readable`];
  },
};
(async () => {
  const b = await chromium.launch(), run = process.argv[2] ? [process.argv[2]] : Object.keys(parts); let bad = 0;
  const next = async () => { const k = run.shift(); if (!k) return; try { const [pg, msg] = await parts[k](b); if (pg) assert.deepStrictEqual(pg.errors, []); console.log('ok  ', msg); } catch (e) { bad = 1; console.log('FAIL', k, (e.stack || e).split('\n').slice(0, 9).join('\n')); } return next(); };
  await Promise.all([next(), next(), next()]); await b.close(); process.exit(bad);
})();
