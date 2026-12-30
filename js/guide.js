/* Tess's notes to herself: a line of help at a time while somebody is new to the game.
   They follow what the player does, not a script. Each note belongs to something worth learning (SKILLS). Once the player has done that thing, however they
   got there, its notes stop for good, and each one points less than the one before: the first says where to press, the last only says what to think about.
   This file only decides what to say. js/game.js draws it. */
(function (root) {
  const D = root.D || require('./data.js'), Case = root.Case || require('./case.js'), Dialogue = root.Dialogue || require('./dialogue.js');
  const SKILLS = ['look', 'compare', 'story', 'put', 'fuse', 'why', 'accuse'];

  /* What the player has shown they can do. Only their own connections count, not the ones Tess spots when she thinks it over. */
  function shown(C, S) {
    const out = {}, known = S.known.map(i => C.clue[i]).filter(Boolean), is = (p, x, y) => { const t = [C.clue[p.a].type, C.clue[p.b].type]; return t.includes(x) && y.some(v => t.includes(v) && (v !== x || t[0] === t[1])); };
    if (known.some(k => k.type === 'trait' && k.room)) out.look = 1;
    for (const p of Object.values(S.pins)) { if (p.tess) continue; const r = Case.relate(C, p.a, p.b); if (!r) continue; if (r.cross.length || r.lie || r.strike) out.compare = 1; if (is(p, 'alibi', ['state', 'alibi', 'secret'])) out.story = 1; if (is(p, 'topic', ['worry'])) out.why = 1; }
    if (Object.values(S.talks || {}).some(l => l.some(e => e.id.startsWith('put:'))) || S.known.some(i => i.startsWith('confront:'))) out.put = 1;
    if (S.solvedCount) out.look = out.compare = out.story = out.put = out.accuse = 1;      // caught a thief: they know what they're doing
    if (S.solvedCount > 1) out.why = 1;
    if (S.done['boathouse.fuse'] || (S.solved || {}).wires || S.solvedCount > 1) out.fuse = 1;
    return out;
  }

  /* o: { C, S, at: who is where, learnt, locked: rooms that can't be entered, tab, a, b: the clues on the table }
     Returns null, or { id, say, book: what to say inside the notebook, at: what to light up }. */
  function next({ C, S, at, learnt, locked = [], tab, a, b }) {
    const has = id => S.known.includes(id), nm = s => D.SUSPECTS[s].name, him = s => D.SUSPECTS[s].they === 'he' ? 'him' : 'her', out = s => S.marks[`who.${s}`] === 'x', the = r => D.ROOMS[r].the, inn = r => D.ROOMS[r].in;
    const here = at[S.room], known = S.known.map(i => C.clue[i]).filter(Boolean), of = t => known.filter(k => k.type === t), pinned = (x, y) => S.pins[[x, y].sort().join('+')], tried = (x, y) => S.tried[[x, y].sort().join('+')];
    const spot = (r, f) => Object.keys(D.SPOTS[r]).find(id => f(D.SPOTS[r][id], id)), pick = id => `#spots [data-v="${id}"]`, cell = r => `.cell[data-v="${r}"]`;
    /* Two clues that settle something. `close` says how closely to point at the pins. */
    const pair = (id, x, y, say, close, names) => {
      const T = names, both = [x, y].every(i => i === a || i === b), one = [x, y].find(i => i === a || i === b), other = one === x ? 1 : 0;
      const book = tab !== 'links' ? { t: 'This is the page where I put two clues side by side.', at: ['.index [data-v=links]'] }
        : both ? { t: 'Now connect them, and see if one settles the other.', at: ['[data-a=connect]'] }
          : a && b ? null
            : one ? { t: `Now the pin on “${T[other]}”.`, at: [`.pg [data-a=pin][data-v="${[x, y][other]}"]`] }
              : a ? null
                : { t: close ? `Press the pin on “${T[0]}”.` : `“${T[0]}” and “${T[1]}”: do they agree?`, at: close ? [`.pg [data-a=pin][data-v="${x}"]`] : [] };
      return { id, say, at: ['.h-book', ...(close || tab !== 'links' ? book ? book.at : [] : [])], book: book && book.t };
    };

    /* 1. Find something the thief left behind. */
    if (!learnt.look) {
      if (!has('mark')) return S.room === 'gallery' ? { id: 'case', say: 'Start with the glass case. That’s where it happened.', at: [pick('case')] } : { id: 'case', say: 'I never looked at the glass case in the music room.', at: ['.h-map', cell('gallery')] };
      if (S.room !== 'gallery') return { id: 'drop', say: 'The thief left in a hurry. What did they drop on the way? Behind things, under things…', at: [] };
      const drop = Object.keys(C.slotClue).find(k => k.startsWith('gallery.') && C.clue[C.slotClue[k]].type === 'trait'), id = drop && drop.split('.')[1], n = Object.keys(S.done).filter(k => k.startsWith('gallery.') && k !== 'gallery.case').length;
      return n < 2 || !id ? { id: 'drop', say: 'So that’s how it was opened. Did the thief leave anything else behind in here?', at: [] } : { id: 'drop2', say: `Not there. What about the ${D.SPOTS.gallery[id].label.toLowerCase()}?`, at: [pick(id)] };
    }

    /* 2. Hold it up against a guest, and cross off a name. */
    if (!learnt.compare && !C.planted) {
      const marks = of('trait'), off = s => marks.find(t => C.traits[s][t.trait] !== t.value), cast = C.cast.filter(s => !out(s));
      const ready = cast.filter(s => has(`watch:${s}`) && off(s)).map(s => [off(s).id, `watch:${s}`, s]).find(([x, y]) => !pinned(x, y));
      if (ready) { const [x, y, s] = ready, t = C.clue[x]; return pair('compare', x, y, `Now I can check ${nm(s)} against what I found. It’s all in the notebook.`, true, [D.TRAITS[t.trait].title[t.value], `${nm(s)}, looked over`]); }
      const short = D.TRAITS[marks[0].trait].list(marks[0].value);
      if (here && !has(`watch:${here}`)) return { id: 'watch', say: `${short}. What about ${nm(here)}? I should look ${him(here)} over.`, at: ['#guest button', '[data-a=ask][data-v=watch]'] };
      const to = Object.keys(at).filter(r => r !== S.room && !locked.includes(r) && !has(`watch:${at[r]}`)).sort((p, q) => !!off(at[q]) - !!off(at[p]))[0];
      return to ? { id: 'find', say: `${short}. Now to find somebody and compare.`, at: ['.h-map', cell(to)] } : null;
    }

    /* 3. Test somebody's story against the room they say they were in. */
    if (!learnt.story) {
      const tale = of('alibi').filter(k => !out(k.who)), says = k => `${nm(k.who)} says ${D.SUSPECTS[k.who].they} was ${inn(k.room)} at nine`;
      const ready = tale.find(k => has(`state:${k.room}`) && C.state[k.room] !== 'unclear' && C.state[k.room] !== 'passed' && !pinned(k.id, `state:${k.room}`));
      if (ready) return pair('story', ready.id, `state:${ready.room}`, `${says(ready)}. I’ve seen the room, so I can test that.`, false, [`${nm(ready.who)}’s story`, `${D.ROOMS[ready.room].name} at nine`]);
      const go = tale.find(k => !has(`state:${k.room}`) && !locked.includes(k.room) && ['empty', 'occupied'].includes(C.state[k.room]));
      if (go) return go.room === S.room ? { id: 'state', say: `${says(go)}. Something in here will show if that’s true.`, at: [pick(spot(S.room, s => s.kind === 'state'))] } : { id: 'room', say: `${says(go)}. Does the room agree?`, at: ['.h-map', cell(go.room)] };
      if (here && !out(here) && !has(`alibi:${here}`)) return { id: 'ask', say: `Where was ${nm(here)} at nine o’clock?`, at: ['#guest button', '[data-a=ask][data-v=alibi]'] };
      const to = Object.keys(at).find(r => !locked.includes(r) && !out(at[r]) && !has(`alibi:${at[r]}`));
      if (to) return { id: 'askall', say: 'Where was everybody else at nine o’clock? Somebody’s story won’t hold up.', at: ['.h-map', cell(to)] };
    }

    /* A connection is only half of it. The other half is what they say when it's put to them. */
    if (!learnt.put) {
      const who = C.cast.filter(s => Dialogue.menu(C, S, s).put.length).sort((p, q) => (q === here) - (p === here))[0], room = who && Object.keys(at).find(r => at[r] === who);
      if (who && !locked.includes(room)) return who === here ? { id: 'put', say: `I’ve joined two things up about ${nm(who)}. Time to see what ${D.SUSPECTS[who].they} says.`, at: ['#guest button', '.asks .hot'] } : { id: 'put', say: `I’ve joined two things up about ${nm(who)}. Now to go and put it to ${him(who)}.`, at: ['.h-map', cell(room)] };
    }

    /* The Magpie's clue in the fuse box can't be had on any other night, and nothing else points to it. */
    if (!learnt.fuse && !C.last && C.puzzles.wires && !locked.includes('boathouse')) return S.room === 'boathouse' ? { id: 'fuse', say: 'The fuse box is down here. Somebody has been at it.', at: [pick('fuse')] } : { id: 'fuse', say: 'What put the lights out? The fuse box is in the boathouse.', at: ['.h-map', cell('boathouse')] };

    /* 4. From the second night: whose worry does the letter play on? */
    if (!learnt.why && C.night > 1 && !C.last && of('topic').length) {
      const t = of('topic')[0], w = of('worry').find(k => !out(k.who) && k.value !== t.value && !pinned(t.id, k.id) && !tried(t.id, k.id));
      if (w) return { id: 'why', say: `The Magpie sent ${{ money: 'that bill', past: 'that photograph', future: 'that calendar page' }[t.value] || 'that'} to somebody with something on their mind. Whose worry doesn’t fit?`, book: tab === 'links' ? 'What the Magpie sent, and a worry: put those together, and see who it wasn’t meant for.' : null, at: [] };
    }
    return ready1(C, S, learnt);
  }
  /* 5. One of everything left. */
  function ready1(C, S, learnt = {}) {
    if (learnt.accuse) return null;
    const one = (col, ids) => ids.some(i => S.marks[`${col}.${i}`] === 'ok') || ids.filter(i => S.marks[`${col}.${i}`] !== 'x').length === 1, Y = Case.reasons(C);
    return one('who', C.cast) && one('how', Object.keys(D.TOOLS)) && one('where', Object.keys(D.HIDES)) && (!Y || one('why', Object.keys(Y))) ? { id: 'accuse', say: `One name, one tool, one hiding place${Y ? ', one reason' : ''}. I’m ready.`, at: ['.h-accuse'] } : null;
  }

  /* What a new clue helps to answer. Said once, when it goes into the notebook. */
  const ABOUT = { trait: 'the thief', mark: 'the tool', size: 'the tool', noise: 'the tool', tool: 'the tool', level: 'the hiding place', way: 'the hiding place', touch: 'the hiding place', metal: 'the hiding place', topic: 'the reason', tone: 'the reason', fate: 'the Magpie’s reason', grudge: 'the Magpie’s reason', state: 'who was where at nine', mag: 'the Magpie' };
  const about = k => k.value === 'unclear' ? '' : ABOUT[k.type] || '';

  const api = { SKILLS, next, shown, about };
  if (typeof module !== 'undefined') module.exports = api; else root.Guide = api;
})(this);
