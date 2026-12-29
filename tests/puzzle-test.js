/* Checks the close-up puzzles in the real game: every moving part answers to the real puzzle, progress is kept when the player steps away and cleared
   when they ask, nothing goes off after they've left, nothing is ever handed over or charged twice, and they work by mouse, touch and keyboard.
   Needs Playwright. Run: node tests/puzzle-test.js [part]   parts: drawer, keys, fuse, wander, once, force, phone, wide, calm, letter, cipher, piano, soft, touch (all of them by default) */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), PAGE = 'file://' + path.resolve(__dirname, '../index.html');
const js = (pg, f, a) => pg.evaluate(f, a), wait = ms => new Promise(r => setTimeout(r, ms)), ROOM = { code: 'study', letter: 'library', cipher: 'attic', piano: 'gallery', wires: 'boathouse' };

/* Stand in the right room, with the counting note found, in front of an unsolved puzzle. */
async function open(b, kind, { size = { width: 1440, height: 870 }, calm = false, more = {}, touch = false } = {}) {
  const pg = await (await b.newContext({ viewport: size, reducedMotion: calm ? 'reduce' : 'no-preference', hasTouch: touch })).newPage(); pg.errors = []; pg.on('pageerror', e => pg.errors.push(e.stack)); pg.on('console', m => m.type() === 'error' && pg.errors.push(m.text())); await pg.goto(PAGE);
  await js(pg, ([kind, room, more]) => {
    let c, seed; for (let i = 0; ; i++) { seed = 'LOCK' + i; c = Case.make(seed, 2); if (c.puzzles[kind] && !c.locked && !c.twists.includes('blackout') && (kind !== 'code' || c.code.every(n => n))) break; }
    localStorage.setItem('gullwick.run4', JSON.stringify(Object.assign({ v: 3, rules: 4, seed, mode: 'timed', night: 2, candles: 3, gadgets: ['picks'], solvedCount: 1, facts: [], met: [], told: [], pacts: [], used: 40, room, known: Object.keys(c.clue).filter(i => i.startsWith('item')), done: {}, solved: {}, searched: {}, pins: {}, lies: {}, marks: {}, wrong: [], late: false, spent: {}, phase: 'play' }, more)));
  }, [kind, ROOM[kind], more]);
  await pg.reload(); await pg.click('[data-a=resume]'); await lean(pg, kind); return pg;
}
const lean = async (pg, kind) => { await js(pg, k => { const r = D.SPOTS[Game.S.room], id = Object.keys(r).find(i => r[i].puzzle === k); document.querySelector(`#spots [data-v="${id}"]`).click(); }, kind); await pg.waitForFunction(() => { const c = document.querySelector('.cu.in'); return c && getComputedStyle(c).transform === 'none' && !c.getAnimations().length; }, null, { timeout: 20000 }); await wait(80); };
const away = pg => pg.click('.cu-tag[data-a=close]'), state = pg => js(pg, () => ({ solved: { ...Game.S.solved }, used: Game.S.used, known: Game.S.known.length, spent: { ...Game.S.spent }, sheet: !document.getElementById('sheet').hidden }));
const code = pg => js(pg, () => Game.C.code), dials = pg => pg.$$eval('.wheel', w => w.map(e => +e.getAttribute('aria-valuenow')));
/* The number each wheel is really showing, read from the picture it has turned to. */
const seen = pg => pg.$$eval('.wheel > i', w => w.map(e => { const [x, y] = getComputedStyle(e).backgroundPosition.split(' ').map(parseFloat); return y === 0 ? Math.abs(Math.round(-x / 116)) : 'between'; }));
const settle = pg => pg.waitForFunction(() => [...document.querySelectorAll('.wheel')].every(w => { const [x, y] = getComputedStyle(w.firstElementChild).backgroundPosition.split(' ').map(parseFloat); return y === 0 && Math.round(-x / 116) === +w.getAttribute('aria-valuenow'); }), null, { timeout: 25000 });
const dial = async (pg, want) => { for (let i = 0; i < 3; i++) { await pg.focus(`.wheel[data-w="${i}"]`); await pg.keyboard.press(String(want[i])); } await settle(pg); };
const given = (pg, kind) => pg.waitForFunction(k => Game.S.solved[k] && !document.querySelector('.cu'), kind, { timeout: 30000 });

/* Read the fuse box as it stands: which ways each porcelain switch joins, which are live, and a route from the live fuse to the bulb's. */
const board = pg => js(pg, () => {
  const W = 5, H = 4, dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0], el = [...document.querySelectorAll('.tile')], t = el.map(b => b.dataset.ports.split(',').map(Number)), row = s => +document.querySelector(`.fuse-link[data-side="${s}"]`).dataset.row, a = row(-1), z = row(1);
  const live = new Set(), q = t[a * W].includes(3) ? [a * W] : []; while (q.length) { const i = q.pop(); if (live.has(i)) continue; live.add(i); for (const d of t[i]) { const X = i % W + dx[d], Y = Math.floor(i / W) + dy[d], j = Y * W + X; if (X >= 0 && X < W && Y >= 0 && Y < H && t[j].includes((d + 2) % 4)) q.push(j); } }
  const go = (x, y, from, been) => { const i = y * W + x; for (let k = 0; k < 4; k++) { const p = t[i].map(d => (d + k) % 4); if (!p.includes(from)) continue; for (const d of p) { if (d === from) continue; if (x === W - 1 && y === z && d === 1) return [[i, k]]; const X = x + dx[d], Y = y + dy[d]; if (X < 0 || X >= W || Y < 0 || Y >= H || been.has(Y * W + X)) continue; const r = go(X, Y, (d + 2) % 4, new Set([...been, Y * W + X])); if (r) return [[i, k], ...r]; } } return null; };
  return { t, live: [...live].sort((x, y) => x - y), lit: el.flatMap((e, i) => e.classList.contains('lit') ? [i] : []), moves: go(0, a, 3, new Set([a * W])).flatMap(([i, k]) => Array(k).fill(i)), shown: el.map(e => { const [x, y] = getComputedStyle(e.firstElementChild).backgroundPosition.split(' ').map(parseFloat); return Math.round(-x / 106) + 12 * Math.round(-y / 106); }) };
});
/* Each picture of a switch shows one shape at one angle. Six pictures to a quarter turn. */
const pictured = f => { const s = Math.floor(f / 24), a = f % 24; return a % 6 ? 'between' : [[0, 2], [0, 1], [0, 1, 2]][s].map(d => (d + a / 6) % 4).join(); };
const still = pg => pg.waitForFunction(() => !document.querySelector('.tile.turning') && !document.querySelector('.dead'), null, { timeout: 25000 });
const honest = async pg => { await wait(120); await still(pg); const q = await board(pg); assert.deepStrictEqual(q.lit, q.live, 'exactly the joined-up switches are live'); q.t.forEach((p, i) => assert.strictEqual(pictured(q.shown[i]), p.join(), `switch ${i} is drawn the way it really sits`)); return q; };
const press = (pg, i) => pg.click(`.tile[data-i="${i}"]`);

/* Which piece lies in each of the nine places, and putting them right with whatever `tap` does. */
const lay = pg => pg.$$eval('.bit', a => a.sort((x, y) => x.dataset.i - y.dataset.i).map(e => +e.dataset.p));
async function mend(pg, tap) { for (let g = 0; g < 12; g++) { const o = await lay(pg), i = o.findIndex((v, k) => v !== k); if (i < 0) return; await tap(i); await tap(o.indexOf(i)); } }
/* What the wheel shows: the turn of the ring must match the line being read, and reading each letter off the ring must give the pencilled one. */
async function agrees(pg, rot, on) {
  await pg.waitForFunction(r => { const m = /rotate\(([-\d.]+)/.exec(document.querySelector('.ring').style.transform); return ((-Math.round(m[1] / (360 / 26)) % 26) + 26) % 26 === r && Math.abs(m[1] / (360 / 26) - Math.round(m[1] / (360 / 26))) < .001; }, rot[on], { timeout: 20000 });
  const bad = await js(pg, rot => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return [...document.querySelectorAll('.cline')].flatMap((l, i) => [...l.querySelectorAll('span i')].filter(q => { const [x, y] = [q.children[0].textContent, q.children[1].textContent]; return A.includes(x) ? y !== A[(A.indexOf(x) - rot[i] + 26) % 26] : x !== y; })).length; }, rot); assert.strictEqual(bad, 0, 'the pencil agrees with the wheel');
}

/* A phone: everything that can be pressed is on the screen, and both can be solved by touch. */
async function small(b, size) {
  const [one, two] = await Promise.all(['wires', 'code'].map(async kind => {
    const pg = await open(b, kind, { size, touch: true }), name = `${kind} ${size.width}x${size.height}`, boxes = await js(pg, () => ({ W: innerWidth, H: innerHeight, parts: [...document.querySelectorAll('.tile, .wheel, #tryit, .cu-tag, .lever')].map(e => { const r = e.getBoundingClientRect(); return [e.className, r.left, r.top, r.right, r.bottom]; }) }));
      for (const [n, l, t, r, bt] of boxes.parts) assert(l >= -1 && t >= -1 && r <= boxes.W + 1 && bt <= boxes.H + (n === 'lever' ? 40 : 1), `${name}: ${n} is on the screen (${[l, t, r, bt].map(Math.round)})`);
      if (kind === 'wires') for (const i of (await board(pg)).moves) await pg.tap(`.tile[data-i="${i}"]`); else { const c = await code(pg); for (let i = 0; i < 3; i++) for (let k = 0; k < Math.min(c[i], 10 - c[i]); k++) await pg.tap(`[data-d="${i}"][data-s="${c[i] <= 5 ? 1 : -1}"]`); await settle(pg); await pg.tap('#tryit'); }
      await given(pg, kind); return pg;
  })); one.errors.push(...two.errors); return [one, `phone, ${size.width} by ${size.height}: both fit and can be solved by touch`];
}

const parts = {
  async drawer(b) {
    const pg = await open(b, 'code'), c = await code(pg); assert.deepStrictEqual(await seen(pg), [0, 0, 0]);
    await pg.click('[data-d="0"][data-s="1"]'); await settle(pg); assert.deepStrictEqual(await seen(pg), [1, 0, 0]); await pg.click('[data-d="0"][data-s="-1"]'); await pg.click('[data-d="0"][data-s="-1"]'); await settle(pg); assert.deepStrictEqual(await seen(pg), [9, 0, 0], 'round past nought to nine');
    const w = await pg.locator('.wheel[data-w="1"]').boundingBox(), x = w.x + w.width / 2, y = w.y + w.height / 2; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y - w.height * .9, { steps: 12 }); await pg.mouse.up(); await settle(pg); const two = (await dials(pg))[1]; assert(two >= 1 && two <= 3, 'a wheel can be dragged round: ' + two);
    await pg.mouse.move(x, y); await pg.mouse.wheel(0, -100); await wait(150); assert.strictEqual((await dials(pg))[1], two + 1, 'and turned with the mouse wheel');
    const was = await state(pg); await pg.click('#tryit'); await wait(600); assert((await pg.textContent('.mutter')).length > 5, 'the wrong numbers get an answer'); assert.deepStrictEqual(await state(pg), was, 'and nothing else happens');
    for (let i = 0; i < 3; i++) { const now = (await dials(pg))[i]; for (let k = 0; k < (c[i] - now + 10) % 10; k++) await pg.click(`[data-d="${i}"][data-s="1"]`); } await settle(pg); assert.deepStrictEqual(await seen(pg), c); await pg.click('#tryit'); await given(pg, 'code');
    assert.strictEqual((await state(pg)).known, was.known + 1); return [pg, 'drawer: clicked, dragged and wheeled; wrong numbers hold and the right ones open it'];
  },
  async keys(b) {
    const pg = await open(b, 'code'), c = await code(pg); await pg.keyboard.press('Tab'); assert(await js(pg, () => document.activeElement.matches('.wheel[data-w="0"]')), 'the first wheel is one Tab away');
    await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowDown'); assert.deepStrictEqual(await dials(pg), [1, 0, 0]); for (const n of c) await pg.keyboard.press(String(n)); assert.deepStrictEqual(await dials(pg), c); assert(await js(pg, () => document.activeElement.id === 'tryit')); await pg.keyboard.press('Enter'); await given(pg, 'code');
    const p2 = await open(b, 'wires'); await p2.keyboard.press('Tab'); let at = 0; for (const i of (await board(p2)).moves) { while (at % 5 !== i % 5) { const d = i % 5 > at % 5; await p2.keyboard.press(d ? 'ArrowRight' : 'ArrowLeft'); at += d ? 1 : -1; } while (at !== i) { const d = i > at; await p2.keyboard.press(d ? 'ArrowDown' : 'ArrowUp'); at += d ? 5 : -5; } await p2.keyboard.press('Enter'); } await given(p2, 'wires');
    pg.errors.push(...p2.errors); return [pg, 'keyboard: both can be solved without a mouse'];
  },
  async fuse(b) {
    const pg = await open(b, 'wires'), one = await honest(pg); for (const i of one.moves.slice(0, -1)) { await press(pg, i); } const q = await honest(pg); assert(q.live.length > 1); assert.strictEqual((await state(pg)).solved.wires, undefined);
    assert(await pg.locator('.tile.lit svg path').count() >= q.live.length - 1, 'live switches carry moving lights, not only a colour'); const says = await pg.getAttribute(`.tile[data-i="${q.live[0]}"]`, 'aria-label'); assert(/live/.test(says), says);
    assert.strictEqual(await js(pg, () => +getComputedStyle(document.querySelector('.lamp')).opacity), 0, 'the bulb is dark until the end'); await press(pg, one.moves.at(-1)); await pg.waitForSelector('.cu.alight', { timeout: 25000 }); assert.strictEqual(await js(pg, () => +getComputedStyle(document.querySelector('.lamp')).opacity), 1, 'then it lights'); await given(pg, 'wires');
    return [pg, 'fuse box: every switch is drawn as it sits, the live ones are the joined ones, and the bulb waits for the full circuit'];
  },
  async wander(b) {
    const pg = await open(b, 'wires'), first = (await board(pg)).t, m = (await board(pg)).moves; for (const i of m.slice(0, 3)) await press(pg, i); const mid = (await honest(pg)).t; await away(pg); await lean(pg, 'wires'); assert.deepStrictEqual((await honest(pg)).t, mid, 'kept after stepping back');
    await away(pg); await pg.click('#hud [data-a=book]'); await pg.keyboard.press('Escape'); await pg.reload(); await pg.click('[data-a=resume]'); await lean(pg, 'wires'); assert.deepStrictEqual((await honest(pg)).t, mid, 'kept after closing the game'); await pg.click('.lever'); await wait(300); await pg.waitForFunction(() => !document.querySelector('.dead') && !Closeup.live.busy, null, { timeout: 25000 }); assert.deepStrictEqual((await honest(pg)).t, first, 'the lever puts it back as it was found');
    await away(pg); await lean(pg, 'wires'); assert.deepStrictEqual((await honest(pg)).t, first); const p2 = await open(b, 'code'); await dial(p2, [4, 5, 6]); await away(p2); await lean(p2, 'code'); assert.deepStrictEqual(await seen(p2), [4, 5, 6]); await p2.click('.cu-tag[data-a=again]'); await settle(p2); assert.deepStrictEqual(await seen(p2), [0, 0, 0]);
    pg.errors.push(...p2.errors); return [pg, 'progress: kept when you step back, open the notebook or close the game, and cleared only when asked'];
  },
  async once(b) {
    const pg = await open(b, 'code'), c = await code(pg), was = await state(pg); await dial(pg, c); await pg.click('#tryit'); await wait(350); await pg.reload(); await pg.click('[data-a=resume]'); await wait(3500); assert.deepStrictEqual(await state(pg), { ...was, sheet: false }, 'close the game while it opens and nothing is given or charged');
    await lean(pg, 'code'); assert.deepStrictEqual(await seen(pg), c, 'the numbers are still set'); await js(pg, () => { for (let i = 0; i < 5; i++) document.querySelector('#tryit').click(); }); await wait(300); await js(pg, () => { for (let i = 0; i < 5; i++) { const t = document.querySelector('#tryit'); t && t.click(); Closeup.give(); } }); await given(pg, 'code'); await wait(2500); const now = await state(pg); assert.strictEqual(now.known, was.known + 1, 'one clue, however hard it’s pressed'); const cost = now.used - was.used;
    const p2 = await open(b, 'wires'), w2 = await state(p2), m = (await board(p2)).moves; for (const i of m) await press(p2, i); await wait(300); await p2.keyboard.press('Escape'); await given(p2, 'wires'); await wait(1500); assert(await p2.locator('.ex-slip').count(), 'Esc brings what was inside, it doesn’t walk away from it'); await p2.keyboard.press('Escape'); await p2.click('#hud [data-a=book]'); await wait(3500); assert(await p2.locator('.nb').count(), 'the notebook isn’t shut by a fuse box'); await p2.keyboard.press('Escape'); const end = await state(p2); assert.strictEqual(end.known, w2.known + 1); assert.strictEqual(end.used - w2.used, cost, 'the same few minutes as any other search');
    pg.errors.push(...p2.errors); return [pg, 'closing the game early gives nothing and loses nothing, Esc brings the clue, and it comes only once'];
  },
  async force(b) {
    const price = {}; const go = async (kind, a) => { const pg = await open(b, kind), was = await state(pg); await pg.click(`.cu-tag[data-a=${a}]`); await wait(250); await pg.keyboard.press('Escape'); await wait(2600); assert.deepStrictEqual(await state(pg), { ...was, sheet: false }, `${a}: leaving before it gives costs nothing`); await lean(pg, kind); await pg.click(`.cu-tag[data-a=${a}]`); if (kind === 'wires') { await wait(1000); assert.strictEqual(await js(pg, () => +getComputedStyle(document.querySelector('.lamp')).opacity), 0, 'forcing it doesn’t light a bulb that isn’t joined up'); } await given(pg, kind); await wait(1200); const now = await state(pg); assert.strictEqual(now.known, was.known + 1); assert.strictEqual(!!now.spent.picks, a === 'pick'); price[kind + a] = now.used - was.used; return pg; };
    const all = await Promise.all([go('code', 'force'), go('wires', 'pick')]), pg = all[0]; pg.errors.push(...all[1].errors); assert(price.codeforce > price.wirespick, 'forcing costs more than the picks'); return [pg, `forcing costs ${price.codeforce} minutes, the picks ${price.wirespick}, once each`];
  },
  phone: b => small(b, { width: 390, height: 844 }), wide: b => small(b, { width: 844, height: 390 }),
  async calm(b) {
    const pg = await open(b, 'wires', { calm: true }); assert.strictEqual(await js(pg, () => { const a = document.querySelector('.tile.lit path'); return a ? getComputedStyle(a).animationName === 'none' || parseFloat(getComputedStyle(a).animationDuration) < .01 : true; }), true, 'the lights stand still'); const t0 = Date.now(); for (const i of (await board(pg)).moves) { await press(pg, i); } await honest(pg).catch(e => { if (!/null|undefined/.test(e.message)) throw e; }); await given(pg, 'wires');
    const p2 = await open(b, 'code', { calm: true }), c = await code(p2); await p2.focus('.wheel[data-w="0"]'); for (const n of c) await p2.keyboard.press(String(n)); assert.deepStrictEqual(await seen(p2), c, 'the wheels go straight to the number'); await p2.keyboard.press('Enter'); await given(p2, 'code'); pg.errors.push(...p2.errors); return [pg, 'reduced motion: the same puzzles without the movement'];
  },
  async letter(b) {
    const pg = await open(b, 'letter'), was = await state(pg), one = await lay(pg); assert(one.some((v, i) => v !== i)); assert.strictEqual(await js(pg, () => [...document.querySelectorAll('.bit canvas')].filter(c => { const g = c.getContext('2d'); try { return g.getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255; } catch { return true; } }).length), 9, 'nine pieces are drawn');
    const says = (await pg.$$eval('.bit', a => a.map(e => e.getAttribute('aria-label')))).join(' '), want = await js(pg, () => document.querySelector('.bits').textContent + Game.C.puzzles.letter); assert(/a piece with “/.test(says), says + want);
    await pg.click('.bit[data-i="0"]'); assert.strictEqual(await pg.locator('.bit.up').count(), 1, 'the piece in hand stands out'); await pg.click('.bit[data-i="0"]'); assert.strictEqual(await pg.locator('.bit.up').count(), 0); await pg.click('.bit[data-i="0"]'); await pg.click('.bit[data-i="4"]'); const two = await lay(pg); assert.deepStrictEqual([two[0], two[4]], [one[4], one[0]], 'a tap on each swaps them'); await wait(400);
    const box = async i => { const q = await pg.locator(`.bit[data-i="${i}"]`).boundingBox(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [x, y] = await box(2), [X, Y] = await box(6); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move((x + X) / 2, (y + Y) / 2, { steps: 5 }); await pg.mouse.move(X, Y, { steps: 5 }); await pg.mouse.up(); const three = await lay(pg); assert.deepStrictEqual([three[2], three[6]], [two[6], two[2]], 'so does dragging one onto the other'); await wait(500);
    await away(pg); await pg.reload(); await pg.click('[data-a=resume]'); await lean(pg, 'letter'); assert.deepStrictEqual(await lay(pg), three, 'the pieces stay where they were put'); await pg.click('.cu-tag[data-a=again]'); assert.deepStrictEqual(await lay(pg), one, 'until you start again');
    await pg.focus('.bit[data-i="0"]'); await mend(pg, async i => { let [r, c] = await js(pg, () => { const i = +document.activeElement.dataset.i; return [Math.floor(i / 3), i % 3]; }); while (c !== i % 3) { await pg.keyboard.press(i % 3 > c ? 'ArrowRight' : 'ArrowLeft'); c += i % 3 > c ? 1 : -1; } while (r !== Math.floor(i / 3)) { const d = Math.floor(i / 3) > r; await pg.keyboard.press(d ? 'ArrowDown' : 'ArrowUp'); r += d ? 1 : -1; } await pg.keyboard.press('Enter'); });
    await pg.waitForSelector('.whole', { timeout: 20000 }); await given(pg, 'letter'); assert.strictEqual((await state(pg)).known, was.known + 1); return [pg, 'letter: tapped, dragged and done by keyboard; the pieces stay put when you leave'];
  },
  async cipher(b) {
    const pg = await open(b, 'cipher'), c = await js(pg, () => Game.C.cipher), was = await state(pg); await agrees(pg, [0, 0], 0); await pg.click('[data-t="1"]'); await agrees(pg, [1, 0], 0); await pg.click('[data-t="-1"]'); await pg.click('[data-t="-1"]'); await agrees(pg, [25, 0], 0);
    const q = await pg.locator('.turner').boundingBox(), R = q.width * .4, cx = q.x + q.width / 2, cy = q.y + q.height / 2, p = a => [cx + R * Math.sin(a), cy - R * Math.cos(a)]; await pg.mouse.move(...p(0)); await pg.mouse.down(); for (let k = 1; k <= 12; k++) await pg.mouse.move(...p(k / 12 * Math.PI / 2)); await pg.mouse.up(); await wait(500); const now = await js(pg, () => +document.querySelector('.turner').getAttribute('aria-valuenow')); if (now !== c[0]) { assert([18, 19].includes(now), 'a quarter turn by hand is six or seven letters: ' + now); await agrees(pg, [now, 0], 0); }
    await pg.click('[data-l="1"]'); await pg.click('[data-t="1"]'); await agrees(pg, [now, 1], 1); assert(await pg.locator('.cline.on').getAttribute('data-l') === '1', 'the line on the wheel is marked'); await away(pg); await lean(pg, 'cipher'); await agrees(pg, [now, 1], 1); await pg.click('.cu-tag[data-a=again]'); await agrees(pg, [0, 0], 0);
    await pg.focus('.turner'); await pg.keyboard.press('ArrowDown'); for (let k = 0; k < c[1]; k++) await pg.keyboard.press('ArrowLeft'); assert.strictEqual(await pg.locator('.cline.ok').count(), 1); await pg.keyboard.press('ArrowUp'); for (let k = 0; k < c[0]; k++) await pg.keyboard.press('ArrowLeft'); await given(pg, 'cipher'); assert.strictEqual((await state(pg)).known, was.known + 1); return [pg, 'cipher: the ring really decodes the line, by button, by hand and by keyboard'];
  },
  async piano(b) {
    const pg = await open(b, 'piano'), t = await js(pg, () => Game.C.tune), was = await state(pg), up = () => pg.locator('.pin.on').count(); assert.strictEqual(await pg.locator('.nt').count(), 6, 'the tune is on the music desk'); assert.strictEqual(await up(), 0);
    await pg.click(`[data-k="${t[0]}"]`, { delay: 60 }); assert.strictEqual(await up(), 1, 'the first pin rises'); await pg.click('.ebony >> nth=6', { force: true }); assert.strictEqual(await up(), 0, 'a wrong note drops them'); await pg.focus('[data-k="0"]'); for (const k of t.slice(0, 5)) await pg.keyboard.press(String(k + 1)); assert.strictEqual(await up(), 5); await wait(400); assert.strictEqual(await pg.locator('.key.down').count(), 0, 'the keys come back up'); await js(pg, k => { const e = document.querySelector(`[data-k="${k}"]`); e.click(); e.click(); e.click(); }, t[5]); await given(pg, 'piano'); await wait(1500); assert.strictEqual((await state(pg)).known, was.known + 1);
    const p2 = await open(b, 'piano', { more: { known: [] } }); assert.strictEqual(await p2.locator('.nt').count(), 0, 'no page, no tune'); for (const k of await js(p2, () => Game.C.tune)) await p2.keyboard.press(String(k + 1)); await wait(2500); assert.strictEqual((await state(p2)).solved.piano, undefined, 'and it can’t be guessed'); pg.errors.push(...p2.errors); return [pg, 'piano: the keys play and move, the pins follow the tune, and the page is needed first'];
  },
  async soft(b) {     // leaving during the ending, then forcing, for the other three
    await Promise.all(['letter', 'cipher', 'piano'].map(async kind => { const pg = await open(b, kind), was = await state(pg); await pg.click('.cu-tag[data-a=force]'); await wait(250); await pg.keyboard.press('Escape'); await wait(2800); assert.deepStrictEqual(await state(pg), { ...was, sheet: false }, kind + ': leaving before it gives costs nothing'); await lean(pg, kind); await pg.click('.cu-tag[data-a=pick]'); await given(pg, kind); await wait(1000); const now = await state(pg); assert.strictEqual(now.known, was.known + 1); assert.strictEqual(now.spent.picks, 1); assert.deepStrictEqual(pg.errors, []); await pg.context().close(); }));
    const pg = await open(b, 'letter', { calm: true }); await mend(pg, i => pg.click(`.bit[data-i="${i}"]`)); await given(pg, 'letter'); return [pg, 'the other three: leaving early costs nothing, the picks work once, and reduced motion is fine'];
  },
  async touch(b) {
    const sizes = [{ width: 390, height: 844 }, { width: 844, height: 390 }]; let last; for (const size of sizes) await Promise.all(['letter', 'cipher', 'piano'].map(async kind => {
      const pg = await open(b, kind, { size, touch: true }), name = `${kind} ${size.width}x${size.height}`, q = await js(pg, () => ({ W: innerWidth, H: innerHeight, parts: [...document.querySelectorAll('.bit, .turner, .thumb, .cline, .key[data-k], .cu-tag, .fall')].map(e => { const r = e.getBoundingClientRect(); return [e.className, r.left, r.top, r.right, r.bottom]; }), over: [...document.querySelectorAll('.cline')].some(c => c.scrollWidth > c.clientWidth + 2) }));
      for (const [n, l, t, r, bt] of q.parts) assert(l >= -2 && t >= -2 && r <= q.W + 2 && bt <= q.H + 2, `${name}: ${n} is on the screen (${[l, t, r, bt].map(Math.round)})`); assert(!q.over, name + ': the lines fit the page');
      if (kind === 'letter') await mend(pg, i => pg.tap(`.bit[data-i="${i}"]`)); if (kind === 'piano') for (const k of await js(pg, () => Game.C.tune)) { const r = await pg.locator(`[data-k="${k}"]`).boundingBox(); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height * .85); await wait(40); } if (kind === 'cipher') { const c = await js(pg, () => Game.C.cipher); for (let l = 0; l < 2; l++) { await pg.tap(`[data-l="${l}"]`); for (let k = 0; k < Math.min(c[l], 26 - c[l]); k++) await pg.tap(`[data-t="${c[l] <= 13 ? 1 : -1}"]`); } }
      await given(pg, kind).catch(async e => { throw Error(`${name}: not solved. ${await js(pg, () => JSON.stringify([Game.S.prog, Game.C.cipher, Game.C.tune, document.querySelector('.cu')?.className]))}`); }); assert.deepStrictEqual(pg.errors, []); if (last) await last.context().close(); last = pg;
    })); return [last, 'phone: the other three fit either way up and can be solved by touch'];
  },
};
(async () => {
  const b = await chromium.launch(), todo = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts); let bad = 0;
  await Promise.all([0, 1].map(async () => { while (todo.length) { const n = todo.shift(); try { const [pg, msg] = await parts[n](b); assert.deepStrictEqual(pg.errors, []); console.log('ok   ' + msg); await pg.context().close(); } catch (e) { bad++; console.log(`FAIL ${n}: ${e.stack.split('\n').slice(0, 5).join('\n')}`); } } })); await b.close(); if (bad) process.exit(1); console.log('Puzzle test passed.');
})();
