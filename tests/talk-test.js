/* Checks the conversations: what each question costs, what has been asked, reading it all back, being caught out, and that nothing is left open when it shouldn't be.
   Above all, that a guest's face follows the words they say and never gives away who did it.
   Needs Playwright. Run: node tests/talk-test.js [part]   parts: faces, questions, caught, moving, keys, sizes (all of them by default) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert'), ROOT = path.resolve(__dirname, '..');
const wait = ms => new Promise(r => setTimeout(r, ms)), tap = (pg, a, v) => pg.locator(`[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).first().click({ timeout: 15000 });
async function open(b, o = {}) { const pg = await (await b.newContext({ viewport: { width: 1440, height: 870 }, reducedMotion: 'reduce', ...o })).newPage(); pg.errors = []; pg.on('pageerror', e => pg.errors.push(e.stack)); pg.on('console', m => m.type() === 'error' && pg.errors.push(m.text())); await pg.goto('file://' + ROOT + '/index.html'); return pg; }
/* Start on a night that has what the test needs: `want` is run in the page on each made-up night until it says yes. */
async function begin(pg, want, { night = 1, mode = 'timed', used = 0, gadgets = [] } = {}) {
  const seed = await pg.evaluate(([w, n]) => { const f = eval(w); for (let i = 0; i < 4000; i++) { const c = Case.make('TALK' + i, n); if (!c.locked && f(c)) return 'TALK' + i; } }, [want.toString(), night]); assert(seed, 'a night to test with');
  await pg.evaluate(([seed, mode, night, used, gadgets]) => localStorage.setItem('gullwick.run4', JSON.stringify({ v: 3, rules: 4, facts: [], met: [], told: [], pacts: [], seed, mode, night, candles: 3, gadgets, solvedCount: night - 1, used, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, when: {}, proof: {}, tried: {}, wrong: [], late: false, spent: {}, prog: {}, phase: 'play' })), [seed, mode, night, used, gadgets]);
  await pg.reload(); await tap(pg, 'resume'); return seed;
}
const goTo = async (pg, r) => { if (await pg.evaluate(() => Game.S.room) !== r) { await tap(pg, 'map'); await tap(pg, 'go', r); } await pg.waitForSelector('#stage:not(.turning)'); };
const meet = async (pg, who) => { const r = await pg.evaluate(w => Object.keys(Game.at).find(q => Game.at[q] === w), who); await goTo(pg, r); await pg.locator('#guest button').dispatchEvent('click'); await pg.waitForSelector('#talk .line'); return r; };
const state = pg => pg.evaluate(() => ({ used: Game.S.used, talk: Game.talk, known: Game.S.known.length, panel: !document.getElementById('talk').hidden, face: !document.getElementById('cameo').hidden, body: document.body.classList.contains('talking'), guest: !!document.querySelector('#guest button'), room: Game.S.room, line: (document.querySelector('#talk .line') || {}).textContent }));
const shut = async (pg, why) => { const s = await state(pg); assert.deepStrictEqual([s.talk, s.panel, s.face, s.body], [null, false, false, false], why + ': the conversation is over'); return s; };
const plain = c => !c.twists.length;
/* Let the test know everything needed to catch a guest out, the way the notebook would. */
const catchOut = (pg, who) => pg.evaluate(w => { const C = Game.C, S = Game.S; for (const id of Object.keys(C.clue)) { const r = Case.relate(C, 'alibi:' + w, id); if (r && [].concat(r.lie || []).includes(w)) { S.lies[w] = 1; if (!S.known.includes(id)) S.known.push(id); S.pins[r.id] = { a: r.a, b: r.b, t: S.used }; return id; } } }, who);

const parts = {
  /* The rule that matters most. On thousands of nights, the same words always come with the same face, whoever did it. */
  async faces(b) {
    const pg = await open(b); const src = fs.readFileSync(ROOT + '/js/cast.js', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); assert(!/culprit|liar|\.lie|thief|magpie|marks|Game|Case\./i.test(src), 'cast.js knows nothing about the case');
    const got = await pg.evaluate(() => {
      const bad = [], seen = {}; let n = 0;
      for (const s of Object.keys(D.SUSPECTS)) for (const [k, v] of Object.entries(Cast.LINES[s])) for (const m of v.split('>')) if (!Cast.MOODS.includes(m)) bad.push(`${s} ${k}: ${m}`);
      for (let i = 0; i < 700; i++) for (let night = 1; night <= 5; night++) { const C = Case.make('FACE' + i, night);
        for (const k of Object.values(C.clue)) if (k.who && ['alibi', 'noise', 'way', 'gossip', 'worry', 'watch', 'confession', 'caught', 'firm'].includes(k.type)) {
          const m = Cast.mood(k.who, Cast.line(k)), key = [k.who, k.type, k.type === 'alibi' ? !!k.with : k.value].join(' '); n++; if (!m) bad.push('no face for ' + key); const role = k.who === C.culprit ? 'thief' : k.who === C.liar ? 'fibber' : 'honest';
          (seen[key] = seen[key] || { m, roles: new Set() }).roles.add(role); if (seen[key].m !== m) bad.push(`${key} changes with the case`); } }
      return { bad, n, both: Object.entries(seen).filter(([k, v]) => /alibi/.test(k) && v.roles.size === 3).length, alibis: Object.keys(seen).filter(k => /alibi/.test(k)).length, moods: Object.keys(Cast.LINES).map(s => new Set(Object.values(Cast.LINES[s]).flatMap(v => v.split('>'))).size) };
    });
    assert.deepStrictEqual(got.bad, []); assert.strictEqual(got.both, got.alibis, 'every way of giving a story has been told by a thief, a fibber and somebody honest'); assert(Math.min(...got.moods) >= 5, 'everybody uses at least five of their faces');
    /* Every face and every pair of closed eyes is really there, in the place the game looks for it. */
    for (const s of [...await pg.evaluate(() => Object.keys(D.SUSPECTS)), 'tess']) {
      const f = `${ROOT}/img/people/${s}-talk.webp`; assert(fs.existsSync(f), s + ' has a picture for talking');
      const o = await pg.evaluate(async s => { const i = new Image(); i.src = `img/people/${s}-talk.webp`; await i.decode(); return { w: i.naturalWidth, h: i.naturalHeight, eyes: Object.keys(Cast.EYES[s] || {}).length, where: Object.values(Cast.EYES[s] || {}).every(([x, y]) => x > .1 && x < .5 && y > .1 && y < .3) }; }, s); assert.deepStrictEqual(o, { w: 2970, h: 2604, eyes: 6, where: true }, s);
    }
    return [pg, `${got.n} statements checked, and no face depends on who did it`];
  },
  async questions(b) {
    const pg = await open(b); await begin(pg, plain); const who = await pg.evaluate(() => Object.values(Game.at).find(w => w !== Game.at.gallery)); await meet(pg, who); const T = await pg.evaluate(w => ({ ...D.SUSPECTS[w], cost: { alibi: Case.COST.ask, heard: Case.COST.ask, watch: Case.COST.watch, worry: Case.COST.watch } }), who);
    assert.strictEqual(await pg.textContent('#talk h2'), T.name); assert.strictEqual(await pg.textContent('#talk header p'), T.role); assert.strictEqual((await state(pg)).line, `“${T.hello}”`); assert.strictEqual(await pg.locator('#talk .got').count(), 0);
    for (const [q, c] of Object.entries(T.cost)) {
      const bt = pg.locator(`#talk [data-a=ask][data-v=${q}]`); assert.strictEqual((await bt.locator('.cost').textContent()).trim(), `${c} min`, q + ' shows its cost'); const a = await state(pg); await bt.click(); const z = await state(pg);
      assert.strictEqual(z.used - a.used, c, q + ' costs what it says'); assert.strictEqual(z.known, a.known + 1); assert(await pg.locator('#talk .tk-note').isVisible(), 'the notebook note'); assert(await bt.evaluate(e => e.classList.contains('got') && /asked/.test(e.textContent) && !e.querySelector('.cost')), q + ' is marked as asked');
      const said = await pg.evaluate(([q, w]) => { const t = document.querySelector('#talk .line').textContent, V = D.SUSPECTS[w]; return q === 'watch' ? t.startsWith(V.name) : /^“.*”$/s.test(t); }, [q, who]); assert(said, q + ' has its line');
    }
    const a = await state(pg), first = await pg.evaluate(() => Game.S.when); await tap(pg, 'ask', 'alibi'); let z = await state(pg); assert.deepStrictEqual([z.used, z.known], [a.used, a.known], 'hearing it again is free'); assert.strictEqual(await pg.locator('#talk .tk-note').count(), 0); assert.strictEqual(await pg.textContent('#talk .tk-beat'), T.again); const again = z.line;
    await pg.locator('#talk [data-a=history]').click(); assert.strictEqual(await pg.locator('.hist li').count(), 4); assert((await pg.textContent('.hist li')).includes(again.slice(1, 30))); assert.strictEqual((await state(pg)).used, a.used, 'reading back is free');
    await pg.keyboard.press('Escape'); z = await state(pg); assert.deepStrictEqual([z.talk, z.line, z.used], [who, again, a.used], 'back to the same line'); await tap(pg, 'book'); await tap(pg, 'tab', 'suspects'); await tap(pg, 'suspect', who); assert(await pg.locator('.dossier [data-a=history]').count()); await tap(pg, 'close'); assert.strictEqual((await state(pg)).talk, who, 'the notebook leads back to them too'); assert.deepStrictEqual(await pg.evaluate(() => Game.S.when), first);
    await tap(pg, 'hush'); z = await shut(pg, 'leaving'); assert(z.guest, 'they are still in the room'); await begin(pg, plain, { mode: 'calm' }); await meet(pg, await pg.evaluate(() => Object.values(Game.at)[0])); assert.strictEqual(await pg.locator('#talk .cost').count(), 0, 'no costs on a relaxed run');
    return [pg, 'costs, answers, asking again and reading back'];
  },
  async caught(b) {
    const out = [], beats = {};
    for (const kind of ['caught', 'confession']) {
      const pg = await open(b, { reducedMotion: 'no-preference' }); await (kind === 'caught' ? begin(pg, plain) : begin(pg, c => c.liar && !c.twists.includes('restless') && !c.twists.includes('blackout'), { night: 2 })); const who = await pg.evaluate(k => k === 'caught' ? Game.C.culprit : Game.C.liar, kind);
      await meet(pg, who); await tap(pg, 'ask', 'alibi'); assert.strictEqual(await pg.locator('#talk .hot').count(), 0); assert(await catchOut(pg, who)); await tap(pg, 'ask', 'alibi'); assert.strictEqual(await pg.locator('#talk .hot').count(), 1); const told = (await state(pg)).line, a = await state(pg);
      await tap(pg, 'ask', 'confront'); assert(await pg.locator('#cameo.press').count(), 'the room falls away'); const q = await pg.textContent('#talk'); assert(q.includes(told) && q.includes('That wasn’t true')); assert.strictEqual(await pg.locator('#talk blockquote').count(), 2); assert.strictEqual(await pg.locator('#talk .asks').count(), 0); const z = await state(pg); assert.strictEqual(z.used - a.used, 4); assert(z.known > a.known, 'it is safely in the notebook before the pause');
      assert(!/secret|confess/i.test(await pg.getAttribute('#talk', 'class'))); beats[kind] = await pg.evaluate(w => [Talk.waiting, document.querySelector('.tk-beat').textContent === D.SUSPECTS[w].press], who);
      if (kind === 'caught') await tap(pg, 'goon'); else await pg.waitForFunction(() => !Talk.waiting, null, { timeout: 9000 }); const V = await pg.evaluate(([w, k]) => ({ t: D.SUSPECTS[w], k: Game.C.clue['confront:' + w].type }), [who, kind]); assert.strictEqual(V.k, kind); const line = (await state(pg)).line; assert(kind === 'caught' ? line === `“${V.t.caught}”` : line.includes(V.t.secret.split('{true}').pop().slice(0, 20)), line); assert.strictEqual(await pg.locator('#cameo.press').count(), 0); assert(await pg.locator('#talk.major .tk-note').count());
      assert.strictEqual(await pg.evaluate(w => Game.S.marks['who.' + w], who), kind === 'caught' ? '?' : 'x'); await tap(pg, 'ask', 'confront'); assert.strictEqual(await pg.locator('#cameo.press').count(), 0, 'only once'); out.push(pg);
      /* Walk off in the middle of the pause: nothing is lost and nothing pops back up. */
      if (kind === 'caught') { const w2 = await pg.evaluate(() => { const S = Game.S; S.known = S.known.filter(x => !x.startsWith('confront')); return Game.talk; }); await tap(pg, 'ask', 'alibi'); await tap(pg, 'ask', 'confront'); await tap(pg, 'map'); await shut(pg, 'the map'); await tap(pg, 'close'); await wait(7200); await shut(pg, 'after the pause would have ended'); assert(await pg.evaluate(w => Game.S.known.includes('confront:' + w), w2)); }
    }
    assert.deepStrictEqual(beats.caught, beats.confession, 'the pause looks the same whatever comes after it'); for (const p of out) assert.deepStrictEqual(p.errors, []); return [out[0], 'a lie, a silly secret, and walking off before the answer'];
  },
  async moving(b) {
    const pg = await open(b), rest = c => c.twists.length === 1 && c.twists[0] === 'restless' && Object.keys(c.homes(0)).some(r => c.homes(1)[r] !== c.homes(0)[r]); await begin(pg, rest, { night: 2, used: 0 });
    /* On a restless night the guest finishes the conversation before going after the others. */
    const who = await pg.evaluate(() => { const a = Game.C.homes(0), z = Game.C.homes(1); return a[Object.keys(a).find(r => z[r] !== a[r])]; }); const room = await meet(pg, who); await pg.evaluate(() => { Game.S.used = 28; }); await tap(pg, 'ask', 'alibi');
    let s = await state(pg); assert(s.used >= 30 && s.talk === who); assert((await pg.textContent('#talk .tk-beat')).includes('stays to finish')); assert.strictEqual(await pg.locator('#talk .asks button.new').count(), 3, 'every other question can still be asked'); assert.strictEqual(await pg.evaluate(r => Game.at[r], room), who); const homes = await pg.evaluate(() => Object.values(Game.at).sort()); assert.strictEqual(new Set(homes).size, homes.length, 'nobody is in two places');
    await tap(pg, 'ask', 'heard'); await tap(pg, 'hush'); s = await shut(pg, 'the guest leaves'); assert.notStrictEqual(await pg.evaluate(r => Game.at[r], room), who); assert.strictEqual(s.guest, await pg.evaluate(() => !!Game.at[Game.S.room]), 'the room shows whoever is really there'); assert((await pg.textContent('#toast')).includes('goes after the others'));
    /* Anything that covers the room or leaves it ends the conversation or comes back to it. */
    await begin(pg, plain); const a = await pg.evaluate(() => Object.values(Game.at)[0]); await meet(pg, a); await tap(pg, 'accuse'); await shut(pg, 'accusing'); await tap(pg, 'close'); assert((await state(pg)).guest); await pg.locator('#guest button').dispatchEvent('click'); await tap(pg, 'menu'); await shut(pg, 'menu'); await tap(pg, 'close'); assert.strictEqual((await state(pg)).talk, a, 'back from the menu');
    await tap(pg, 'map'); await pg.evaluate(() => document.querySelector('.cell:not(.here)').click()); await shut(pg, 'another room'); await meet(pg, a); await pg.reload(); await tap(pg, 'resume'); s = await shut(pg, 'reload'); assert(s.guest, 'the guest is back in the room after a reload'); await pg.locator('#guest button').dispatchEvent('click'); await pg.locator('.cm-room').click({ position: { x: 900, y: 60 } }); await shut(pg, 'clicking the room'); await pg.locator('#guest button').dispatchEvent('click'); await tap(pg, 'menu'); await tap(pg, 'title'); await shut(pg, 'the title');
    /* The clock runs out half-way through: the answer can still be read, nothing more can be asked, and the ferry sheet follows. */
    await begin(pg, plain); const l = await pg.evaluate(() => Object.values(Game.at)[0]); await meet(pg, l); await pg.evaluate(() => { Game.S.used = Game.C.minutes - 2; }); await tap(pg, 'ask', 'alibi'); s = await state(pg); assert(s.panel && s.line.startsWith('“')); assert.strictEqual(await pg.locator('#talk .asks button').count(), 0); assert((await pg.textContent('#talk')).includes('whistle')); await tap(pg, 'hush'); await pg.waitForSelector('.s-late', { timeout: 1000 }); await shut(pg, 'late'); await wait(200);
    return [pg, 'restless guests, the map, menu, reload, title and the last ferry'];
  },
  async keys(b) {
    const pg = await open(b); await begin(pg, plain); const who = await pg.evaluate(() => Object.values(Game.at)[0]); const r = await pg.evaluate(w => Object.keys(Game.at).find(q => Game.at[q] === w), who); await goTo(pg, r); await pg.locator('#guest button').focus(); await pg.keyboard.press('Enter'); await pg.waitForSelector('#talk .line');
    assert(await pg.evaluate(() => document.getElementById('talk').contains(document.activeElement)), 'the keyboard goes to the conversation'); assert.strictEqual(await pg.getAttribute('#talk', 'aria-label'), 'Talking to ' + await pg.evaluate(w => D.SUSPECTS[w].name, who)); assert(await pg.locator('.tk-said[aria-live=polite]').count(), 'read out as it comes'); assert.strictEqual(await pg.getAttribute('#cameo', 'aria-hidden'), 'true');
    await pg.keyboard.press('Tab'); await pg.keyboard.press('Enter'); assert(await pg.evaluate(w => Game.S.known.includes('alibi:' + w), who)); assert.strictEqual(await pg.evaluate(() => document.activeElement.dataset.v), 'alibi', 'the place is kept'); await pg.keyboard.press('2'); assert(await pg.evaluate(w => Game.S.known.includes('heard:' + w), who), 'number keys ask');
    await pg.keyboard.press('n'); assert(await pg.locator('.s-book').count()); await pg.keyboard.press('n'); assert.strictEqual((await state(pg)).talk, who, 'N there and back'); assert.strictEqual(await pg.evaluate(() => getComputedStyle(document.querySelector('.cm-who')).animationName), 'none', 'no movement when less is asked for'); assert.strictEqual(await pg.evaluate(() => document.querySelectorAll('.cm-face').length), 1); await pg.keyboard.press('Escape'); await shut(pg, 'Escape'); assert.strictEqual(await pg.evaluate(() => (document.activeElement.dataset || {}).a), 'talk', 'back to the guest');
    return [pg, 'keyboard, reading aloud and reduced motion'];
  },
  async sizes(b) {
    for (const [n, w, h, mob] of [['desktop', 1440, 870], ['small Mac', 1180, 660], ['narrow pane', 700, 820], ['phone', 390, 780, 1], ['small phone', 360, 640, 1], ['phone on its side', 844, 390, 1]]) {
      const pg = await open(b, { viewport: { width: w, height: h }, ...(mob ? { isMobile: true, hasTouch: true } : {}) }); await begin(pg, plain); const who = await pg.evaluate(() => Game.C.culprit); await meet(pg, who); for (const q of ['alibi', 'heard', 'worry']) await tap(pg, 'ask', q);
      for (const step of ['asking', 'pressing']) {
        if (step === 'pressing') { await catchOut(pg, who); await tap(pg, 'ask', 'alibi'); await tap(pg, 'ask', 'confront'); }
        const o = await pg.evaluate(() => { const P = document.getElementById('talk'), r = P.getBoundingClientRect(), clear = [...document.querySelectorAll('#hud .time, #hud .candles, #hud .where, #hud nav button')].every(b => { const q = b.getBoundingClientRect(); return q.right <= r.left + 1 || q.left >= r.right - 1 || q.bottom <= r.top + 1 || q.top >= r.bottom - 1; }), top = [...document.querySelectorAll('#hud nav button')].every(b => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return e && b.contains(e); }), face = document.querySelector('.cm-who').getBoundingClientRect(), foot = P.querySelector('footer button:last-child').getBoundingClientRect(), line = P.querySelector('.line, blockquote').getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && clear, wide: document.documentElement.scrollWidth <= innerWidth && P.scrollWidth <= P.clientWidth + 1, top, eyes: innerWidth / innerHeight > 1.1 ? face.left + face.width * .56 < r.left + 2 : face.top + face.height * .4 < r.top, foot: foot.bottom <= r.bottom + 1 && foot.height >= 44, line: line.top >= r.top && line.bottom <= r.bottom, small: [...P.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 41).length }; });
        assert.deepStrictEqual(o, { in: true, wide: true, top: true, eyes: true, foot: true, line: true, small: 0 }, `${n}, ${step}`);
      }
      assert.deepStrictEqual(pg.errors, []); await pg.context().close();
    }
    return [{ errors: [] }, 'six screen sizes: the face, the words, the way out and the shelf are never covered'];
  },
};
(async () => {
  const b = await chromium.launch(), want = process.argv.slice(2); let bad = 0;
  await Promise.all(Object.entries(parts).filter(([k]) => !want.length || want.includes(k)).map(async ([k, f]) => { try { const [pg, msg] = await f(b); assert.deepStrictEqual(pg.errors, []); console.log(`ok   ${k}: ${msg}`); } catch (err) { bad = 1; console.log(`FAIL ${k}: ${err.stack.slice(0, 900)}`); } }));
  await b.close(); process.exit(bad);
})();
