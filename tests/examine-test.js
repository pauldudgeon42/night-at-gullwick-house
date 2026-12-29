/* Checks the evidence close-ups in the real game: every clue that has one shows the picture that belongs to it, the words are the clue's own, looking again is
   free, and it can all be done by mouse, touch or keyboard. Needs Playwright. Run: node tests/examine-test.js [part]
   parts: every, match, once, hands, keys, touch, papers, timers, leave, late, calm, phone, wide (all of them by default) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert'), ROOT = path.resolve(__dirname, '..'), PAGE = 'file://' + ROOT + '/index.html';
const js = (pg, f, a) => pg.evaluate(f, a), wait = ms => new Promise(r => setTimeout(r, ms));

/* A game in progress. `find` picks the seed; `more` changes the save. */
async function game(b, { size = { width: 1440, height: 870 }, calm = false, touch = false, night = 1, find = 'true', more = {}, room = 'gallery' } = {}) {
  const pg = await (await b.newContext({ viewport: size, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch })).newPage(); pg.errors = []; pg.on('pageerror', e => pg.errors.push(e.stack)); pg.on('console', m => m.type() === 'error' && pg.errors.push(m.text())); pg.on('requestfailed', r => pg.errors.push('missing ' + r.url())); await pg.goto(PAGE);
  await js(pg, ([night, find, more, room]) => {
    let c, seed, ok = Function('c', 'return ' + find); for (let i = 0; ; i++) { seed = 'LOOK' + i; c = Case.make(seed, night); if (!c.locked && !c.twists.includes('blackout') && ok(c)) break; }
    localStorage.setItem('gullwick.run4', JSON.stringify(Object.assign({ v: 3, rules: 4, seed, mode: 'timed', night, candles: 3, gadgets: [], solvedCount: night - 1, facts: [], met: [], told: [], pacts: [], used: 10, room, known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, wrong: [], late: false, spent: {}, phase: 'play' }, more)));
  }, [night, find, more, room]); await pg.reload(); await pg.click('[data-a=resume]'); return pg;
}
const seen = pg => pg.waitForSelector('.ex.noted', { timeout: 20000 }), spotOf = (pg, kind, v) => js(pg, ([k, v]) => Object.entries(D.SPOTS[Game.S.room]).find(([, s]) => s.kind === k && (!v || s.tool === v))[0], [kind, v]);
const look = async (pg, kind, v) => { const id = await spotOf(pg, kind, v); await pg.locator(`#spots [data-v="${id}"]`).dispatchEvent('click'); await seen(pg); }, away = pg => pg.click('.cu-tag[data-a=close]');
const state = pg => js(pg, () => ({ used: Game.S.used, known: [...Game.S.known], spent: { ...Game.S.spent } })), scale = pg => js(pg, () => +getComputedStyle(document.querySelector('.ex-pic')).transform.match(/matrix\(([\d.]+)/)[1]);
const landed = pg => pg.waitForFunction(() => !document.querySelector('.ex-ghost'), null, { timeout: 8000 }), until = async (pg, ok, why) => { for (let i = 0; i < 60; i++) { if (ok(await scale(pg))) return; await wait(100); } assert(ok(await scale(pg)), why); };
const face = pg => js(pg, () => { const t = document.querySelector('.turned'); return document.querySelector('.rest').hidden ? +t.dataset.f : 3; });

const parts = {
  /* The room in the background and the close-up of it must tell the same story, for everything a case can leave in a room. */
  async match(b) {
    const want = []; for (const r of ['kitchen', 'library', 'attic', 'conservatory', 'boathouse']) for (const v of ['empty', 'occupied', 'pair', 'unclear', 'passed']) want.push([r, v, `(k => k && k.value === '${v === 'pair' ? 'occupied' : v}' && !!k.two === ${v === 'pair'})(c.clue['state:${r}'])`]);
    for (const v of ['picked', 'prised', 'clean']) want.push(['gallery', v, `c.clue.mark.value === '${v}'`]); for (const v of ['ground', 'up', 'out']) want.push(['hall', v, `c.clue.level.value === '${v}'`]);
    const pg = await game(b), plain = ['occupied', 'picked', 'up']; let n = 0;
    for (const [r, v, find] of want) {
      const got = await js(pg, ([r, find]) => { const ok = Function('c', 'return ' + find); for (let i = 0; i < 4000; i++) { const c = Case.make('LOOK' + i, 1); if (!c.locked && ok(c)) return 'LOOK' + i; } return null; }, [r, find]); if (!got) { assert(v === 'unclear' || v === 'pair', `no case has ${r} ${v}`); continue; }
      await js(pg, ([seed, room]) => { const s = JSON.parse(localStorage.getItem('gullwick.run4')); localStorage.setItem('gullwick.run4', JSON.stringify({ ...s, seed, room, known: [], done: {} })); }, [got, r]); await pg.reload(); await pg.click('[data-a=resume]'); await pg.waitForFunction(r => document.getElementById('stage').dataset.room === r, r);
      const o = await js(pg, r => { const C = Game.C, k = r === 'gallery' ? C.clue.mark : r === 'hall' ? C.clue.level : C.clue['state:' + r], h = document.getElementById('stage').innerHTML; return { room: Object.keys(ROOM_PICS[r].cuts).filter(t => !/^(n\d|gone)$/.test(t) && h.includes(`${r}-${t}-`)), near: Examine.views(k, { title: '', text: '' })[0].name }; }, r);
      assert.deepStrictEqual(o.room, plain.includes(v) ? [] : [v], `${r} ${v} (${got}): the room shows ${o.room}`); assert.strictEqual(o.near, (r === 'gallery' ? 'mark' : r === 'hall' ? 'level' : r) + '-' + v, `${r} ${v}: the close-up`); n++;
    }
    return [pg, `match: ${n} things a case can leave in a room, the same in the room and close up`];
  },
  async every(b) {
    const pg = await game(b), got = await js(pg, async () => {
      const out = [], miss = [], shut = [], see = (k, name) => { const d = { title: 'x', text: '“x”' }, V = Examine.views({ tune: [1, 2, 3, 4, 5, 6], ...k }, d); out.push([name, V ? V.map(v => v.kind === 'paper' ? 'paper ' + v.name : v.name).join(' + ') : null, V ? Examine.pictures(V) : [], V && V[0].kind, V && !!V[0].magpie]); };
      for (const v of Object.keys(D.MARKS)) see({ type: 'mark', value: v }, 'mark ' + v); for (const v of Object.keys(D.LEVELS)) see({ type: 'level', value: v }, 'level ' + v);
      for (const t of Object.keys(D.TOOLS)) for (const v of ['there', 'gone']) see({ type: 'tool', tool: t, value: v }, `tool ${t} ${v}`);
      for (const r of Object.keys(D.STATES)) for (const v of ['empty', 'occupied', 'pair', 'unclear', 'passed']) see({ type: 'state', room: r, value: v === 'pair' ? 'occupied' : v, two: v === 'pair' }, `state ${r} ${v}`);
      for (const [t, q] of Object.entries(D.TRAITS)) for (const v of Object.keys(q.title)) see({ type: 'trait', trait: t, value: v }, `trait ${t} ${v}`); for (const v of Object.keys(D.TOUCH)) see({ type: 'touch', value: v }, 'touch ' + v); for (const v of Object.keys(D.TOPIC)) see({ type: 'topic', value: v }, 'topic ' + v);
      for (const t of ['hair', 'height', 'hand', 'scent', 'place']) for (const v of t === 'place' ? ['staff', 'guest'] : Object.keys(D.TRAITS[t].title)) { see({ type: 'mag', trait: t, value: v }, `mag ${t} ${v}`); see({ type: 'mag', trait: t, value: v, wedge: 'sold' }, `mag ${t} ${v} sold`); see({ type: 'mag', trait: t, value: v, wedge: 'kept' }, `mag ${t} ${v} kept`); see({ type: 'fate', value: 'sold', timer: `${t}_${v}` }, `fate sold ${t} ${v}`); see({ type: 'fate', value: 'kept', timer: `${t}_${v}` }, `fate kept ${t} ${v}`); }
      for (const v of ['size', 'metal', 'tone', 'grudge']) see({ type: v, value: 'x' }, v); for (const i of ['code', 'sheet', 'key']) see({ type: 'item', item: i }, 'item ' + i); for (const t of ['alibi', 'noise', 'way', 'gossip', 'watch', 'worry', 'secret', 'confession', 'caught', 'firm', 'absent', 'not', 'pointed']) see({ type: t, value: 'x', who: 'brine' }, 'said ' + t); see({ type: 'level', value: 'up', from: 'tip' }, 'said level');
      return { out, notes: Object.keys(Examine.NOTES), win: Object.keys(EVIDENCE), rects: EVIDENCE, spots: Object.fromEntries(Object.entries(D.SPOTS).map(([r, S]) => [r, Object.values(S).map(s => [s.kind, s.tool, s.box])])) };
    });
    /* the name of the picture has to spell out the clue's own value */
    const slug = s => s.replace(/ /g, '-'); let n = 0; for (const [name, shown, , kind, magpie] of got.out) {
      const [type, a, b_, ...c] = name.split(' '), rest = slug(name.split(' ').slice(2).join(' ')); let want;
      if (type === 'said' || name === 'item key') want = null; else if (type === 'mark' || type === 'level') want = `${type}-${a}`; else if (type === 'tool') want = `${a}-${b_}`; else if (type === 'state') want = ['hall', 'study'].includes(a) ? a : `${a}-${b_}`;
      else if (type === 'trait') want = `${a}_${rest}`; else if (type === 'touch') want = `glove_${a}`; else if (type === 'topic') want = `topic_${a}`; else if (['size', 'metal', 'tone'].includes(type)) want = 'paper order'; else if (type === 'grudge') want = 'paper letter'; else if (type === 'item') want = 'paper ' + a;
      else if (type === 'mag') { const w = /-(sold|kept)$/.exec(rest); want = `timer_${a}_${w ? rest.slice(0, -5) : rest}${w ? ` + wedge_${w[1]}` : ''}`; } else if (type === 'fate') want = `fate_${a} + timer_${b_}_${slug(c.join(' '))}`;
      assert.strictEqual(shown, want, name); if (want) { n++; assert.strictEqual(!!magpie, ['size', 'metal', 'tone', 'grudge', 'mag', 'fate'].includes(type), name + ': only the Magpie’s things have the Magpie’s look'); }
    }
    const used = new Set(got.out.flatMap(q => q[2]).map(f => path.basename(f))), have = fs.readdirSync(ROOT + '/img/evidence').filter(f => !f.startsWith('tray-')); assert.deepStrictEqual(have.sort(), [...used].sort(), 'img/evidence holds every picture the game can ask for, and no others');
    for (const w of got.notes) assert(used.has(w + '.webp'), `notes for ${w}, which isn’t a picture`); for (const q of used) if (!q.includes('-turn')) assert(got.notes.includes(q.replace('.webp', '')), `${q} has nothing pointed out`);
    for (const [k, r] of Object.entries(got.rects)) { assert(used.has(k + '.webp'), k); assert(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= 1600 && r[1] + r[3] <= 900, k + ' looks at a part of the room'); assert(Math.abs(r[2] / r[3] - r[4] / r[5]) < .02, k + ' isn’t stretched'); }
    return [pg, `every: ${n} clues each show their own picture (${used.size} pictures), and what people say has none`];
  },
  async once(b) {
    const pg = await game(b); await look(pg, 'mark'); const s = await state(pg), v = await js(pg, () => [Game.C.clue.mark.value, document.querySelector('.rest').getAttribute('src'), document.querySelector('.ex-text').textContent, document.querySelector('.ex-noted').textContent, D.MARKS[Game.C.clue.mark.value].text]);
    assert.strictEqual(v[1], `img/evidence/mark-${v[0]}.webp`); assert.strictEqual(v[2], v[4], 'the words are the clue’s own'); assert.strictEqual(v[3], 'Added to your notebook: a clue to the tool'); assert(s.known.includes('mark') && s.used > 10, 'found, and paid for once'); await away(pg); await landed(pg);
    await look(pg, 'mark'); assert.strictEqual(await pg.textContent('.ex-noted'), 'Already in your notebook'); assert.deepStrictEqual(await state(pg), s, 'looking again is free'); await away(pg); assert.strictEqual(await pg.locator('.ex-ghost').count(), 0, 'nothing flies into the notebook twice');
    await pg.click('#hud [data-a=book]'); await pg.click('[data-a=clue][data-v=mark], [data-v=mark]'); await pg.click('[data-a=examine][data-v=mark]'); await seen(pg); assert.strictEqual(await pg.textContent('.cu-tag'), 'Back to the notebook'); await away(pg); await pg.waitForSelector('#sheet.s-book'); assert.deepStrictEqual(await state(pg), s, 'nor does it cost anything from the notebook');
    return [pg, 'once: a find is written down and paid for once, and can be looked at again for nothing'];
  },
  async hands(b) {
    const pg = await game(b, { more: {} }); await look(pg, 'mark'); const z0 = await scale(pg), box = await pg.locator('.ex-pic').boundingBox(); await pg.mouse.move(500, 400); await pg.mouse.wheel(0, -400); await pg.mouse.wheel(0, -400); await until(pg, q => q > z0 * 1.5, 'the wheel leans in'); await pg.mouse.down(); await pg.mouse.move(300, 300, { steps: 4 }); await pg.mouse.up(); const p = await pg.locator('.ex-pic').boundingBox(); assert(p.x < box.x || p.y < box.y, 'and it can be moved about'); assert(p.x <= 1 && p.x + p.width >= 1439 && p.y <= 1 && p.y + p.height >= 869, 'without running off the edge');
    await pg.click('.ex-lens'); await until(pg, q => Math.abs(q - z0) < .01, 'the lens puts it back'); await pg.click('.ex-note span >> nth=0'); await until(pg, q => q > z0 * 1.4, 'a note leans in on what it points to'); await away(pg);
    const r = await findThing(pg); await pg.click('.ex-turn[data-turn="1"]'); assert.strictEqual(await face(pg), 4); await pg.click('.ex-turn[data-turn="-1"]'); assert.strictEqual(await face(pg), 3); await pg.mouse.move(400, 300); await pg.mouse.down(); await pg.mouse.move(530, 300, { steps: 5 }); await pg.mouse.up(); assert.strictEqual(await face(pg), 5, 'dragging turns it'); for (let i = 0; i < 6; i++) await pg.click('.ex-turn[data-turn="1"]'); assert.strictEqual(await face(pg), 6, 'and it stops at the end');
    return [pg, `hands: lean in, move about, follow a note, and turn ${r}`];
  },
  async keys(b) {
    const pg = await game(b); await look(pg, 'mark'); const z = await scale(pg); await pg.keyboard.press('+'); await until(pg, q => q > z * 1.3, '+ leans in'); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('0'); await until(pg, q => Math.abs(q - z) < .01, '0 stands back'); await pg.keyboard.press('Escape'); await pg.waitForFunction(() => document.getElementById('sheet').hidden); await wait(100);
    await findThing(pg); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowLeft'); assert.strictEqual(await face(pg), 1); await pg.keyboard.press('Tab'); assert(await js(pg, () => document.activeElement.closest('.cu-box') !== null), 'Tab stays with the close-up'); await pg.keyboard.press('Escape'); assert(await js(pg, () => document.getElementById('sheet').hidden)); return [pg, 'keys: + - 0, the arrows, Tab and Escape all work'];
  },
  async touch(b) {
    const pg = await game(b, { size: { width: 390, height: 844 }, touch: true }); await look(pg, 'mark'); const z = await scale(pg); await js(pg, () => { const x = document.querySelector('.ex'), f = (t, id, X) => (t === 'pointerdown' ? x : window).dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: X, clientY: 200, bubbles: true, pointerType: 'touch' })); f('pointerdown', 1, 160); f('pointerdown', 2, 220); f('pointermove', 1, 100); f('pointermove', 2, 290); f('pointerup', 1, 100); f('pointerup', 2, 290); }); assert(await scale(pg) > z * 2.2, 'two fingers lean in'); await pg.tap('.ex-lens'); await until(pg, q => Math.abs(q - z) < .01, 'the lens puts it back'); await pg.tap('.cu-tag[data-a=close]');
    await findThing(pg); await pg.tap('.ex-turn[data-turn="1"]'); assert.strictEqual(await face(pg), 4); return [pg, 'touch: two fingers lean in, one turns'];
  },
  async papers(b) {
    const pg = await game(b, { night: 2, find: "c.clue.topic && c.clue.topic.value === 'past'" }), ids = await js(pg, () => Object.keys(Game.C.clue).filter(i => ['size', 'metal', 'tone', 'grudge', 'topic', 'item'].includes(Game.C.clue[i].type) && !Game.C.clue[i].from)); let n = 0;
    for (const id of ids) { await js(pg, id => { if (!Game.S.known.includes(id)) Game.S.known.push(id); Game.S.when[id] = { t: 20, r: 'gallery' }; }, id); if (!await reopen(pg, id)) { assert.strictEqual(id, 'item:key'); continue; } n++;
      const t = await js(pg, () => [document.querySelector('.ex-doc:not(.verso) p, .ex-doc.verso p')?.closest('.ex-doc').innerText.replace(/\s+/g, ' ').trim(), document.querySelector('.ex-text').textContent]); if (t[0] && !/verso/.test(t[0]) && !id.startsWith('topic') && id !== 'item:sheet') { const q = /“([^”]+)”/.exec(t[1])[1], flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''); assert.strictEqual(flat(t[0]), flat(q), id + ' reads the same on the paper as in the notebook'); }
      const over = await js(pg, () => { const d = document.querySelector('.ex-doc:not(.verso)'); return d ? [...d.querySelectorAll('p')].some(p => p.offsetTop < 0 || p.offsetTop + p.offsetHeight > d.clientHeight || p.scrollWidth > d.clientWidth) : false; }); assert(!over, id + ' fits on its paper'); if (await js(pg, () => Game.C.clue && !!document.querySelector('.overs'))) { await pg.click('.ex-over'); await wait(400); assert.strictEqual(await pg.textContent('.ex-over'), 'Turn it back'); } await away(pg); }
    return [pg, `papers: ${n} read word for word as the notebook has them`];
  },
  async timers(b) {
    let pg; for (const [night, find, leaves] of [[1, 'true', 1], [4, 'true', 2], [5, 'true', 2]]) { if (pg) await pg.context().close(); pg = await game(b, { night, find }); const ids = await js(pg, () => Object.values(Game.C.clue).filter(k => k.type === 'fate' || k.type === 'mag' && k.night === Game.S.night && !k.by).map(k => k.id)), id = ids.find(i => i.startsWith('fate')) || ids[0]; assert(id, `night ${night} has something of the Magpie’s`); await js(pg, id => { Game.S.known.push(id); Game.S.when[id] = { t: 20, r: 'boathouse' }; }, id); assert(await reopen(pg, id)); assert(await pg.locator('.ex.magpie').count());
      const k = await js(pg, id => ({ ...Game.C.clue[id], timer: Game.C.clue[id].sign && Game.C.clue[Game.C.clue[id].sign] }), id), t = k.timer || k, src = await pg.$$eval('.ex-leaves img, .rest', m => m.map(q => q.getAttribute('src'))); assert(src.includes(`img/evidence/timer_${t.trait}_${t.value.replace(/ /g, '-')}.webp`), `${src} should show ${t.trait} ${t.value}`); assert.strictEqual(await pg.locator('.ex-leaves button').count() || 1, leaves, `night ${night}`); if (leaves > 1) { await pg.click('[data-leaf="1"]'); await wait(100); assert.strictEqual(await pg.locator('[data-leaf="1"][aria-pressed=true]').count(), 1); } }
    return [pg, 'timers: each night’s timer, the catalogue page and the nest have the Magpie’s own look'];
  },
  async leave(b) {
    const pg = await game(b), id = await spotOf(pg, 'mark'); await pg.locator(`#spots [data-v="${id}"]`).dispatchEvent('click'); await wait(150); await pg.keyboard.press('Escape'); await wait(1600); assert(await js(pg, () => document.getElementById('sheet').hidden && !document.querySelector('.ex') && !Examine.live && Game.S.known.includes('mark')), 'leaving at once still keeps the find'); await landed(pg);
    for (let i = 0; i < 4; i++) { await pg.locator(`#spots [data-v="${id}"]`).dispatchEvent('click'); await wait(40 + i * 90); await pg.keyboard.press('Escape'); } await wait(800); assert(await js(pg, () => document.getElementById('sheet').hidden)); await look(pg, 'mark'); await pg.click('#sheet .cu-tag'); await pg.click('#hud [data-a=book]'); await pg.waitForSelector('#sheet.s-book'); await wait(900); assert.strictEqual(await pg.locator('#sheet.s-book').count(), 1, 'nothing left over from the close-up shuts the notebook'); return [pg, 'leave: stepping away early or often leaves nothing behind'];
  },
  async late(b) {
    const pg = await game(b); await js(pg, () => { const s = Game.S; s.known.push('mark'); s.when.mark = { t: 20, r: 'gallery' }; s.late = true; }); await js(pg, () => { const q = document.createElement('button'); q.dataset.a = 'look'; q.dataset.v = Object.keys(D.SPOTS.gallery)[0]; document.body.append(q); q.click(); q.remove(); }); await wait(300); assert.strictEqual(await pg.locator('.ex').count(), 0, 'no more looking round the room once the ferry is in'); assert(await reopen(pg, 'mark'), 'but the notebook can still be gone through'); return [pg, 'late: after time only the notebook’s finds can be looked at'];
  },
  async calm(b) { const pg = await game(b, { calm: true }); await look(pg, 'mark'); assert(await js(pg, () => Closeup.calm)); await wait(80); assert.strictEqual(await js(pg, () => getComputedStyle(document.querySelector('.ex-marks path')).strokeDashoffset), '0px'); await away(pg); await wait(60); assert.strictEqual(await pg.locator('.ex-ghost').count(), 0, 'nothing flies about'); return [pg, 'calm: with less motion everything is simply there']; },
  async phone(b) { const pg = await game(b, { size: { width: 390, height: 844 }, touch: true }); await fits(pg); return [pg, 'phone: the find, the notes and the buttons all fit']; },
  async wide(b) { const pg = await game(b, { size: { width: 844, height: 390 }, touch: true }); await fits(pg); return [pg, 'wide: and on its side']; },
};
/* Open a known find again as the notebook does. */
async function reopen(pg, id) { await js(pg, id => { const q = document.createElement('button'); q.dataset.a = 'examine'; q.dataset.v = id; document.body.append(q); q.click(); q.remove(); }, id); if (!await pg.locator('.ex').count()) return false; await seen(pg); await js(pg, () => { Examine.live.after = null; }); return true; }
async function findThing(pg) { const id = await js(pg, () => { const id = Object.keys(Game.C.clue).find(i => i.startsWith('trait')); Game.S.known.includes(id) || Game.S.known.push(id); Game.S.when[id] = { t: 20, r: 'gallery' }; return id; }); assert(await reopen(pg, id)); return id.replace('trait:', 'the clue about '); }
async function fits(pg) {
  await look(pg, 'mark'); for (const what of ['mark', 'thing']) { if (what === 'thing') await findThing(pg); await pg.waitForFunction(() => !document.querySelector('.ex-slip').getAnimations().length);
    const o = await js(pg, () => { const W = innerWidth, H = innerHeight, r = q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => { const b = e.getBoundingClientRect(); return [q, Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }), A = [...r('.ex-slip'), ...r('.ex-lens'), ...r('.ex-turn'), ...r('.cu-tag')], hit = (a, b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]; return { off: A.filter(q => q[1] < 0 || q[2] < 0 || q[3] > W || q[4] > H), over: A.flatMap((a, i) => A.slice(i + 1).filter(c => hit(a, c)).map(c => [a, c])), small: A.filter(q => q[0] !== '.ex-slip' && Math.min(q[3] - q[1], q[4] - q[2]) < 40), notes: r('.ex-note span').filter(q => q[1] < 0 || q[3] > W || q[2] < 0 || q[4] > H) }; });
    assert(JSON.stringify(o) === JSON.stringify({ off: [], over: [], small: [], notes: [] }), what + ': ' + JSON.stringify(o)); await away(pg); await landed(pg); }
}
(async () => {
  const b = await chromium.launch(), todo = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts); let bad = 0;
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const n = todo.shift(); try { const [pg, msg] = await parts[n](b); assert.deepStrictEqual(pg.errors, []); console.log('ok   ' + msg); await pg.context().close(); } catch (e) { bad++; console.log(`FAIL ${n}: ${e.stack.split('\n').slice(0, 6).join('\n')}`); } } })); await b.close(); if (bad) process.exit(1); console.log('Examine test passed.');
})();
