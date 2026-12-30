/* What there is to talk about, and which line somebody answers with. No page code in here, so tests can run it in Node.
   There are three things to do with a guest beyond the main questions:
     clues   show them something you've found, and hear what they make of it
     talk    ask about themselves, the others, and more about what they've already told you
     put     put a connection to them. Two clues have to be connected in the notebook first: that's the only way to challenge a story, or to clear one.
   Nothing here ever looks at who did it, or at whether a story is true. An answer depends only on the clues in the notebook, on what anybody could see, and on the night. */
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.D, L = node ? require('./lines.js') : root.Lines, Case = node ? require('./case.js') : root.Case;
  const FACE = { n: 'neutral', t: 'talking', h: 'thoughtful', a: 'amused', i: 'irritated', s: 'surprised' };
  const face = s => s.slice(0, s.indexOf('|')).split('>').map(c => FACE[c]).join('>'), words = s => s.slice(s.indexOf('|') + 1);
  const cap = s => s[0].toUpperCase() + s.slice(1), nm = s => D.SUSPECTS[s].name, V = s => D.SUSPECTS[s], he = s => V(s).they === 'he', him = s => he(s) ? 'him' : 'her';

  /* The questions about themselves. The first of each night belongs to that night, and the second is dealt out afresh every week. */
  const CHAT = { A1: 'How do you know Lady Gullwick?', A2: 'What do you make of last night?', A3: 'Are you sleeping?', A4: 'Why haven’t you gone home?', A5: 'Who do you think it is?',
    B1: 'What did you think of supper?', B2: 'What were you like as a child?', B3: 'What are you afraid of?', B4: 'What would you save from a fire?', B5: 'Do you believe in ghosts?' };
  const MORE = { money: 'How bad is it?', past: 'What really happened?', future: 'How much do you want it?' };

  /* Fills in the names. A word at the start of a sentence gets its capital. */
  function fill(line, o = {}) {
    const x = o.x, m = x && (he(x) ? ['he', 'him', 'his', 'He'] : ['she', 'her', 'her', 'She']), set = { x: x && nm(x), xhe: x && m[0], xhim: x && m[1], xhis: x && m[2], xCap: x && m[3], room: o.room && D.ROOMS[o.room].the, fact: o.fact, looks: o.looks };
    return words(line).replace(/\{(\w+)\}/g, (all, k, i, s) => { const v = set[k]; if (v === undefined) return all; const from = s.slice(0, i); return !from || /[.!?…] $/.test(from) && !/, $/.test(from) ? cap(v) : v; });
  }

  /* Which wording. The list is turned round by a different amount every week, and nothing is used twice until it all has been. `spare`: lines that can come round again if they must. */
  function choose(C, S, who, path, list, spare) {
    const n = list.length, from = Math.floor(Case.rng(`${S.seed}/say/${who}/${path}`)() * n), spoken = S.spoken || {}, ids = list.map((_, i) => (i + from) % n), key = i => `${who}/${path}/${i}`;
    const fresh = ids.find(i => !spoken[key(i)]); if (fresh !== undefined) return { key: key(fresh), line: list[fresh] };
    if (!spare) return null; const i = ids.reduce((a, b) => spoken[key(b)] < spoken[key(a)] ? b : a); return { key: key(i), line: list[i] };
  }
  const one = (S, who, path, line) => line && !(S.spoken || {})[`${who}/${path}/0`] ? { key: `${who}/${path}/0`, line } : null;
  const nth = (S, who, path, list, i) => { const line = list[i]; return line && !(S.spoken || {})[`${who}/${path}/${i}`] ? { key: `${who}/${path}/${i}`, line } : null; };

  const said = (S, who) => ((S.talks || {})[who]) || [];
  const known = (C, S) => S.known.map(i => C.clue[i]).filter(Boolean), has = (S, id) => S.known.includes(id);
  /* Somebody they happened to notice, and one thing about them. It's true, and it's picked without a thought for whether it helps. */
  function noticed(C, S, who) {
    if (said(S, who).some(e => e.saw)) return null; const line = choose(C, S, who, 'see', L[who].see); if (!line) return null;
    const R = Case.rng(`${S.seed}/${S.night}/see/${who}`), pool = C.cast.filter(s => s !== who && !has(S, `watch:${s}`)); if (!pool.length) return null;
    const x = R.pick(pool), t = R.pick(['hand', 'shoes', 'scent']), v = C.traits[x][t]; return { ...line, o: { x, fact: { hand: `is ${v}-handed`, shoes: `is wearing ${D.TRAITS.shoes.say[v]}`, scent: `smells of ${v}` }[t] } };
  }

  /* ---------- show them a clue ---------- */
  function clues(C, S, who) {
    const W = L[who], out = [], add = (id, label, use, o = {}, q) => use && out.push({ id: `clue:${id}`, label, use, o, q });
    for (const k of known(C, S)) switch (k.type) {
      case 'mark': add(k.id, 'The display case', one(S, who, `mark/${k.value}`, W.mark[k.value]), {}, 'You describe the state of the display case.'); break;
      case 'trait': add(k.id, D.TRAITS[k.trait].title[k.value], choose(C, S, who, `trait/${k.trait}/${C.traits[who][k.trait] === k.value ? 0 : 1}`, W.trait[k.trait][C.traits[who][k.trait] === k.value ? 0 : 1]), { sees: true }, `You show ${him(who)} ${D.TRAITS[k.trait].thing}. ${{ hair: 'A hair is caught in it.', height: 'You explain where it came from.', hand: 'You turn the knot to the light.', shoes: 'There’s a print on it.', scent: 'You hold it out to be smelled.' }[k.trait]}`); break;
      case 'tool': if (k.value === 'gone') add(k.id, `The missing ${D.TOOLS[k.tool].name.toLowerCase()}`, one(S, who, `tool/${k.tool}`, W.tool[k.tool]), {}, `You ask about ${D.TOOLS[k.tool].a}.`); break;
      case 'state': if (['occupied', 'passed'].includes(k.value) || k.value === 'empty') { if (mine(C, S, who, k)) break; const list = W.room[k.value]; add(k.id, `${cap(D.ROOMS[k.room].the)} at nine`, Array.isArray(list) ? choose(C, S, who, `room/${k.value}`, list) : one(S, who, 'room/empty', list), { room: k.room }, `You describe what you saw ${D.ROOMS[k.room].in}.`); } break;
      case 'level': if (!k.from) add(k.id, 'The trail', one(S, who, `level/${k.value}`, W.level[k.value]), {}, 'You say which way the thief went.'); break;
      case 'touch': add(k.id, D.TOUCH[k.value].title, one(S, who, `touch/${k.value}`, W.touch[k.value]), {}, `You show ${him(who)} what was left behind.`); break;
      case 'tone': add(k.id, 'The Magpie’s letter', one(S, who, `tone/${k.value}`, W.tone[k.value]), {}, 'You read the letter aloud.'); break;
      case 'topic': add(k.id, D.TOPIC[k.value].title, one(S, who, `letter/${k.value}`, W.letter[k.value]), {}, `You lay it on the table in front of ${him(who)}.`); break;
      case 'mag': if (k.night === S.night && !C.last) add(k.id, 'The clockwork timer', nth(S, who, 'timer', W.timer, S.night - 1), {}, 'You describe the timer in the fuse box.'); break;
      /* What you kept from earlier in the week isn't brought up here: it's the find itself that they answer. */
      case 'fate': if (!k.from) add(k.id, 'The Magpie’s nest', one(S, who, `last/${k.value}`, W.last[k.value]), {}, 'You say what was behind the brick.'); break;
      case 'grudge': if (!k.from) add(k.id, 'The letter never sent', one(S, who, `last/${k.value}`, W.last[k.value]), {}, 'You read the letter aloud.'); break;
      case 'secret': if (k.who !== who) add(k.id, 'An odd thing to find', choose(C, S, who, 'secret', W.secret), {}, `You describe it: ${V(k.who).item}. You don’t say whose it is.`); break;
      case 'gossip': if (k.about === who) add(k.id, `What ${nm(k.who)} said`, choose(C, S, who, 'gossip', W.gossip), { x: k.who }, `You say that ${nm(k.who)} has been talking about ${him(who)}.`); break;
    }
    return out;
  }
  /* A find that bears on this guest's own story can't just be shown to them. It has to be connected first. */
  const mine = (C, S, who, k) => { const a = C.clue[`alibi:${who}`]; return has(S, a.id) && a.room === k.room; };
  function held(C, S, who) {
    if (has(S, `confront:${who}`)) return ''; const a = `alibi:${who}`, pin = id => (S.pins || {})[[a, id].sort().join('+')];
    for (const k of known(C, S)) { if (k.type === 'state' && k.value !== 'unclear' && k.value !== 'passed' && mine(C, S, who, k) && !pin(k.id)) return `${cap(V(who).they)} told you about ${D.ROOMS[k.room].the}, and you’ve seen it for yourself. Connect the two in your notebook before you bring it up.`; if (k.type === 'secret' && k.who === who && has(S, a) && !pin(k.id)) return `You’ve found something of ${he(who) ? 'his' : 'hers'}. Connect it with ${he(who) ? 'his' : 'her'} story in your notebook before you bring it up.`; }
    return '';
  }

  /* ---------- just talk ---------- */
  const order = S => Case.rng(`${S.seed}/chat`).shuffle(['B1', 'B2', 'B3', 'B4', 'B5']);
  function chat(C, S, who) {
    const W = L[who], out = [], add = (id, label, use, o = {}) => use && out.push({ id: `talk:${id}`, label, use, o, q: `“${label}”` });
    if (has(S, `worry:${who}`)) { const w = C.traits[who].worry, use = nth(S, who, `more/${w}`, W.more[w], 0) || nth(S, who, `more/${w}`, W.more[w], 1); if (!said(S, who).some(e => e.id === 'talk:more')) add('more', MORE[w], use); if (use === null || said(S, who).some(e => e.id === 'talk:more')) add('would', 'Would you break the law for it?', choose(C, S, who, 'would', W.would)); }
    if (has(S, `alibi:${who}`)) add('dark', ['What was it like in the dark?', 'And in the dark, this time?', 'What was the dark like tonight?', 'How did you find the dark tonight?', 'And the dark, this last time?'][S.night - 1], choose(C, S, who, 'dark', W.dark));
    for (const c of [`A${S.night}`, order(S)[S.night - 1]]) add(c, CHAT[c], one(S, who, `chat/${c}`, W.chat[c]));
    const gone = S.night > 1 ? C.week.thieves[S.night - 2] : null; if (gone && gone !== who) add(`gone:${gone}`, `What about ${nm(gone)}?`, choose(C, S, who, 'gone', W.gone), { x: gone });
    for (const x of C.cast) if (x !== who) add(`about:${x}`, `What do you make of ${nm(x)}?`, nth(S, who, `people/${x}`, W.people[x], S.night > 2 ? 1 : 0), { x });
    return out;
  }

  /* ---------- put a connection to them ---------- */
  /* What a connection means for one guest: confront (it breaks their story), secret (it explains it), holds or notme (it clears them), fits or motive (it points at them). */
  function bears(C, S, who, r) {
    const a = C.clue[r.a], b = C.clue[r.b], is = (x, y) => a.type === x && b.type === y || a.type === y && b.type === x, of = t => a.type === t ? a : b;
    if ([].concat(r.lie || []).includes(who)) return S.lies[who] ? 'confront' : null;
    if ((a.type === 'secret' && a.who === who) || (b.type === 'secret' && b.who === who)) return has(S, `confront:${who}`) ? null : 'secret';
    const crossed = r.cross.some(([c, s]) => c === 'who' && s === who);
    if (is('alibi', 'state') || a.type === 'alibi' && b.type === 'alibi') return crossed ? 'holds' : null;
    if (is('trait', 'watch') || is('mag', 'watch')) return of('watch').who !== who || r.strike ? null : crossed ? 'notme' : 'fits';
    if (is('topic', 'worry')) return of('worry').who !== who ? null : crossed ? 'notme' : 'motive';
    return null;
  }
  const memo = new WeakMap(), related = (C, id, p) => { let m = memo.get(C); if (!m) memo.set(C, m = {}); return id in m ? m[id] : m[id] = Case.relate(C, p.a, p.b); };      // a connection means the same thing however often it's looked at
  const Q = { holds: 'You lay it out: the story, and the proof of it.', notme: 'You explain why it can’t be them.', fits: 'You put the two things side by side, and wait.', motive: 'You put the letter next to what they told you.' };
  function put(C, S, who) {
    const W = L[who], out = [], done = k => said(S, who).some(e => e.kind === k), all = Object.entries(S.pins || {}).map(([id, p]) => ({ id, r: related(C, id, p) })).filter(l => l.r).map(l => ({ ...l, kind: bears(C, S, who, l.r) })).filter(l => l.kind), clear = all.some(l => l.kind === 'holds' || l.kind === 'notme') || (S.marks || {})[`who.${who}`] === 'x';
    if (!has(S, `confront:${who}`)) { const l = S.lies[who] || all.find(x => x.kind === 'confront'); if (l) out.push({ id: 'confront', kind: 'confront', label: 'That wasn’t true, was it?', hot: true }); else { const s = all.find(x => x.kind === 'secret'); if (s) out.push({ id: 'confront', kind: 'secret', label: 'I know where you really were.', hot: true }); } }
    for (const kind of ['holds', 'notme']) { const l = all.find(x => x.kind === kind); if (l && !done('holds') && !done('notme') && !out.some(x => x.kind === 'holds')) out.push({ id: `put:${l.id}`, kind, link: l.id, label: kind === 'notme' ? 'It can’t have been you.' : has(S, `alibi:${who}`) ? 'Your story checks out.' : 'I know where you were at nine.', use: choose(C, S, who, kind, W[kind], true), o: {}, q: kind === 'holds' && !has(S, `alibi:${who}`) ? `You haven’t asked, but somebody else has told you where ${V(who).they} was, and you’ve proved it.` : Q[kind].replace('them', him(who)) }); }
    if (!clear) for (const l of all) if ((l.kind === 'fits' && !done('fits') || l.kind === 'motive' && !done('motive'))) {
      const a = C.clue[l.r.a], b = C.clue[l.r.b], t = ['trait', 'mag'].includes(a.type) ? a : b, w = C.traits[who].worry;
      out.push({ id: `put:${l.id}`, kind: l.kind, link: l.id, label: l.kind === 'motive' ? 'That letter could have been written to you.' : `${t.type === 'mag' ? D.TIMER[t.trait].short(t.value) : D.TRAITS[t.trait].list(t.value)}. So could you explain that?`, use: l.kind === 'motive' ? choose(C, S, who, `motive/${w}`, W.motive[w], true) : choose(C, S, who, 'fits', W.fits, true), o: {}, q: (l.kind === 'motive' ? Q.motive.replace('they told', `${V(who).they} told`) : Q.fits) });
    }
    const asked = new Set(said(S, who).map(e => e.id)); return out.filter(x => !asked.has(x.id));
  }

  /* What they give you once you've proved something in their favour: how somebody else looks, or a room you haven't finished with. `rooms`: the ones with something left to find. */
  function thanks(C, S, who, rooms) {
    if (said(S, who).some(e => e.thanks)) return null; const W = L[who], R = Case.rng(`${S.seed}/${S.night}/thanks/${who}`), pool = C.cast.filter(s => s !== who && !has(S, `watch:${s}`) && (S.marks || {})[`who.${s}`] !== 'x');
    if (pool.length) { const x = R.pick(pool), k = C.clue[`watch:${x}`]; return { ...choose(C, S, who, 'tip', W.tip, true), o: { x, looks: `${k.hand}-handed, ${D.TRAITS.shoes.say[k.shoes]}, and a smell of ${k.scent}` }, learn: k.id }; }
    if (rooms.length) return { ...choose(C, S, who, 'where', W.where, true), o: { room: R.pick(rooms) } };
    return one(S, who, 'none', W.none);
  }

  /* Everything that can be brought up with somebody now. What has been said already tonight can always be heard again. */
  function menu(C, S, who) { const old = said(S, who), drop = l => l.filter(x => !old.some(e => e.id === x.id)); return { clues: drop(clues(C, S, who)), talk: drop(chat(C, S, who)), put: put(C, S, who), held: held(C, S, who), said: old }; }

  /* Say it. Marks the lines as used, and returns what to show and what goes into the notebook. */
  function answer(C, S, who, id, rooms = []) {
    const m = menu(C, S, who), item = [...m.clues, ...m.talk, ...m.put].find(x => x.id === id); if (!item || !item.use) return null;
    S.spoken = S.spoken || {}; S.talks = S.talks || {}; let n = Object.keys(S.spoken).length; const use = u => { S.spoken[u.key] = ++n; for (const k in S.spoken) n = Math.max(n, S.spoken[k]); };
    const e = { id, kind: item.kind || id.split(':')[0], label: item.label, q: item.q, text: fill(item.use.line, item.o), mood: face(item.use.line) }; use(item.use);
    const add = (u, beat) => { use(u); e.also = { beat, text: fill(u.line, u.o), mood: face(u.line) }; };
    if (item.o && item.o.sees) { const s = noticed(C, S, who); if (s) { add(s, ''); e.saw = 1; } }
    if (['holds', 'notme'].includes(item.kind)) { const t = thanks(C, S, who, rooms); if (t) { add(t, ''); e.thanks = 1; if (t.learn) e.learn = t.learn; } }
    if (item.kind === 'fits' && !C.last && !has(S, `worry:${who}`)) { const w = C.clue[`worry:${who}`]; if (w) { e.also = { beat: '“Then tell me what’s on your mind.”', text: V(who).worry[w.value], mood: null }; e.learn = w.id; } }
    (S.talks[who] = S.talks[who] || []).push(e); return e;
  }

  /* How they greet Tess: the first time each night, and again later on, when it depends on how things were left. */
  function greet(C, S, who, first) {
    const W = L[who], M = D.MORE[who], v = V(who), n = S.night, met = S.hi && S.hi[who] && S.hi[who] < n;
    if (!first) { const c = C.clue[`confront:${who}`], old = has(S, `confront:${who}`); if (old && c.type === 'confession') return { line: words(W.owned), mood: face(W.owned) }; if (old) return { line: words(W.sore), mood: face(W.sore) }; if (said(S, who).some(e => e.kind === 'holds' || e.kind === 'notme')) return { line: words(W.warm), mood: face(W.warm) }; const i = ((S.visits || {})[who] || 0) % W.back.length; return { line: words(W.back[i]), mood: face(W.back[i]) }; }
    const was = C.last ? ['last', v.last] : !met ? ['hello', v.hello] : n === 2 ? ['hello', M.second] : n === 3 ? ['later', v.later] : n === 4 ? ['later', M.fourth] : ['hello', v.hello], alt = W.hi[C.last ? 5 : met ? n : 1];
    return Case.rng(`${S.seed}/hi/${who}/${C.last ? 5 : met ? n : 1}`)() < .5 ? { line: was[1], key: was[0] } : { line: words(alt), mood: face(alt) };
  }

  const api = { menu, answer, greet, bears, said, fill, face, words, CHAT, L };
  if (node) module.exports = api; else root.Dialogue = api;
})(typeof window !== 'undefined' ? window : globalThis);
