/* Checks everything the guests can say beyond the four main questions, by playing thousands of made-up nights without a browser.
   Run: node tests/dialogue-test.js [weeks] [first week]   (200 weeks by default) */
const assert = require('assert'), fs = require('fs'), path = require('path'), D = require('../js/data.js'), Case = require('../js/case.js'), Dialogue = require('../js/dialogue.js'), L = Dialogue.L, WEEKS = +process.argv[2] || 200, FROM = +process.argv[3] || 0;
const who8 = Object.keys(D.SUSPECTS), leaves = o => typeof o === 'string' ? [o] : Object.values(o).flatMap(leaves), src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');

/* 1. The words. Everybody has every kind of line, no two are the same, and none of them is longer than the page. */
const shape = (o, p = '') => typeof o === 'string' ? [p] : Object.entries(o).flatMap(([k, v]) => shape(v, p + '/' + k)), base = shape(L.brine).filter(x => !x.startsWith('/people')).sort(), all = who8.flatMap(s => leaves(L[s]));
for (const s of who8) { assert.deepStrictEqual(shape(L[s]).filter(x => !x.startsWith('/people')).sort(), base, s + ' has every kind of line'); assert.deepStrictEqual(Object.keys(L[s].people).sort(), who8.filter(x => x !== s).sort(), s + ' has a view of everybody'); }
assert.strictEqual(new Set(all).size, all.length, 'no line is used twice'); for (const t of all) { assert(/^[nthais](>[nthais])?\|[^|]+$/.test(t), t); assert(t.length < 260, 'too long: ' + t); assert(!/["']/.test(t), 'straight quotes: ' + t); }
for (const s of ['sable', 'thrupp']) for (const t of leaves(L[s])) assert(!/(n’t|\b(I|you|we|they|it|that|he|she|there)’(m|ve|d|ll|s|re))\b/i.test(t), s + ' never shortens a word: ' + t);

/* 2. Nothing in the code knows who did it. */
for (const f of ['dialogue.js']) assert(!/culprit|liar|\.lie\b(?! \|\|)|magpie\b(?=[.\]])|\.hide\b|\.truth/.test(src(f).replace(/r\.lie \|\| \[\]/g, '').replace(/The Magpie/g, '')), f + ' never looks at the answer');

/* What somebody would know after a thorough night, and every connection there is to make. */
const night = (seed, n, spoken) => { const C = Case.make(seed, n), S = { seed, night: n, known: Object.keys(C.clue).filter(i => !i.startsWith('confront:')), pins: {}, lies: {}, marks: {}, talks: {}, visits: {}, hi: {}, spoken }; for (let i = 0; i < S.known.length; i++) for (let j = i + 1; j < S.known.length; j++) { const r = Case.relate(C, S.known[i], S.known[j]); if (r) { S.pins[r.id] = { a: r.a, b: r.b }; for (const s of [].concat(r.lie || [])) S.lies[s] = 1; } } return [C, S]; };
const heard = {}, roles = {}, count = { said: 0, nights: 0, most: 0 }, thanked = {}, put = {}, fail = [];
for (let w = FROM; w < FROM + WEEKS; w++) {
  const seed = 'SAY' + w, spoken = {}, before = {};
  for (let n = 1; n <= 5; n++) {
    const [C, S] = night(seed, n, spoken), tonight = {}; count.nights++;
    /* 3. A challenge needs a connection. With nothing pinned there is nothing to put to anybody, and a clue about their own story can't be shown to them. */
    for (const s of C.cast) { const bare = { ...S, pins: {}, lies: {} }, m = Dialogue.menu(C, bare, s), a = C.clue[`alibi:${s}`]; assert.deepStrictEqual(m.put, [], 'nothing to put without a connection'); assert(!m.clues.some(x => x.id === `clue:state:${a.room}`), `${s} isn't shown the room from their own story`); if (C.clue[`state:${a.room}`] && ['empty', 'occupied'].includes(C.clue[`state:${a.room}`].value)) assert(m.held, 'and is told why'); }
    if (w % 2) S.known = S.known.filter(i => !/^(watch|worry):/.test(i));      // every other week, nobody has been looked over yet, so the guests have something to give
    for (const s of C.cast) {
      let g = 0; const g1 = Dialogue.greet(C, S, s, true); assert(g1.line && (g1.mood || g1.key)); S.hi[s] = S.hi[s] || n;
      for (;;) {
        const m = Dialogue.menu(C, S, s), next = [...m.put.filter(x => x.id !== 'confront'), ...m.clues, ...m.talk][0]; if (!next) break; if (++g > 60) { fail.push('never ends ' + seed); break; }
        assert(next.label && next.use, `${seed} ${n} ${s} ${next.id}`); const e = Dialogue.answer(C, S, s, next.id, ['attic']); assert(e, next.id); count.said++;
        for (const p of [e, e.also].filter(Boolean)) {
          assert(!/[{}|]|undefined|null|NaN/.test(p.text + (p.beat || '') + e.q + e.label), `${s} ${e.id}: ${p.text}`); assert(/^[A-Z‘“1-9]/.test(p.text), 'starts with a capital: ' + p.text); assert(!/[.!?] [a-z]/.test(p.text.replace(/… [a-z]/g, '')), 'a capital after a stop: ' + p.text);
          /* 4. The same words, whoever they come from: every kind of line has been said by the thief and by somebody who has nothing to do with it. */
          const k = `${s} ${p.text}`; heard[k] = 1;
        }
        const kind = e.kind; (roles[kind] = roles[kind] || new Set()).add(s === C.culprit ? 'thief' : s === C.liar ? 'fibber' : 'honest'); put[kind] = (put[kind] || 0) + 1; if (e.thanks) thanked[e.learn ? 'looks' : 'room'] = 1;
        if (e.learn) { assert(C.clue[e.learn], 'a real clue'); if (!S.known.includes(e.learn)) S.known.push(e.learn); }
        /* 5. What they say about somebody else is true. */
        const m2 = e.text + (e.also ? e.also.text : ''); for (const x of C.cast) { const nm = D.SUSPECTS[x].name, t = C.traits[x], q = m2.match(new RegExp(`${nm} is (left|right)-handed`)); if (q) assert.strictEqual(q[1], t.hand); const z = m2.match(new RegExp(`${nm} smells of (pipe smoke|lavender|peppermint)`)); if (z) assert.strictEqual(z[1], t.scent); }
        /* 6. Never the same line two nights running, and never twice in one night. */
        const at = `${s}: ${e.text}`; if (tonight[at]) fail.push(`twice in a night: ${at}`); tonight[at] = 1; if (before[at] === n - 1 && !/one word/.test(at)) fail.push(`two nights running: ${at}`); before[at] = n;
      }
      count.most = Math.max(count.most, g);
    }
  }
}
assert.deepStrictEqual(fail.slice(0, 5), []);
for (const k of ['clue', 'talk', 'fits', 'motive']) assert.strictEqual(roles[k].size, 3, `${k}: said by a thief, a fibber and somebody honest`);
assert(put.holds && put.notme && thanked.looks, 'clearing somebody is worth something');

/* 7. Every line can really come up, given enough weeks. What only comes later the same evening is asked for by hand. */
const used = new Set(Object.keys(heard).map(k => k.slice(k.indexOf(' ') + 1))), test = t => { const w = Dialogue.words(t).split(/\{\w+\}/).sort((a, b) => b.length - a.length)[0]; return [...used].some(u => u.includes(w.trim())); };
const quiet = who8.flatMap(s => Object.entries(L[s]).filter(([k]) => !['hi', 'back', 'sore', 'owned', 'warm', 'where', 'none', 'tip'].includes(k)).flatMap(([k, v]) => leaves(v).filter(t => !test(t)).map(t => `${s} ${k}: ${t}`)));
if (WEEKS >= 200) assert.deepStrictEqual(quiet.slice(0, 5), [], `${quiet.length} lines never come up`);

/* 8. Asking the same thing about the same clue gets the same answer whoever did it: take a night and swap the thief's name, and nothing changes. */
for (let w = 0; w < 60; w++) { const [C, S] = night('SWAP' + w, 1 + w % 5, {}), X = { ...C, culprit: C.cast.find(s => s !== C.culprit), liar: null }; for (const s of C.cast) assert.deepStrictEqual(Dialogue.menu(X, S, s), Dialogue.menu(C, S, s)); }

/* 9. Greetings: a different one each night, and later the same evening they depend on how things were left. */
for (let w = 0; w < 80; w++) { const seen = {}; const hi = {}; for (let n = 1; n <= 5; n++) { const [C, S] = night('HI' + w, n, {}); S.hi = hi; S.known = []; for (const s of C.cast) { const g = Dialogue.greet(C, S, s, true).line; assert(!(seen[s] || []).includes(g), `${s} says the same hello twice in a week: ${g}`); (seen[s] = seen[s] || []).push(g); hi[s] = hi[s] || n; const b = [0, 1, 2].map(i => Dialogue.greet(C, { ...S, visits: { [s]: i } }, s, false).line); assert.strictEqual(new Set(b).size, 3); } } }
console.log(`${all.length} lines, ${count.said} answers over ${count.nights} nights, up to ${count.most} things to ask one guest in a night`); console.log('dialogue: every line can come up, nobody repeats themselves, and nothing gives the thief away');
