/* The game itself: what's on screen, what you've found, the clock, the notebook and the accusation. */
(function () {
  const $ = id => document.getElementById(id);
  const SAVE = 'gullwick.run4', BOOK = 'gullwick.casebook', PREFS = 'gullwick.prefs';
  /* Where the browser won't let anything be saved (a private window), the game is kept in memory for as long as the window is open. */
  const kept = {}, store = { ok: true, get(k, d) { try { return JSON.parse(store.ok ? localStorage.getItem(k) : kept[k] || null) || d; } catch (err) { return d; } }, set(k, v) { kept[k] = JSON.stringify(v); try { localStorage.setItem(k, kept[k]); } catch (err) { store.ok = false; } }, del(k) { delete kept[k]; try { localStorage.removeItem(k); } catch (err) { store.ok = false; } } };
  try { localStorage.setItem('gullwick.try', '1'); localStorage.removeItem('gullwick.try'); } catch (err) { store.ok = false; }
  const prefs = Object.assign({ sound: true, music: true, notes: true, learnt: null }, store.get(PREFS, {}));
  Object.assign(Sound.on, { sound: prefs.sound, music: prefs.music });
  const book = Object.assign({ runs: 0, wins: 0, solved: 0, caught: {}, magpies: {}, endings: {}, log: [] }, store.get(BOOK, {}));
  if (!prefs.learnt) prefs.learnt = book.solved ? Object.fromEntries(Guide.SKILLS.map(k => [k, 1])) : {};      // somebody who has caught a thief before doesn't need telling
  const { COST, NIGHTS, START, list, cap } = Case;
  let S = null, C = null, sheet = null, talk = null, paused = null, pick = {};

  const has = id => S.known.includes(id), gear = g => S.gadgets.includes(g), clue = id => C.clue[id];
  const nm = s => D.SUSPECTS[s].name, T = () => D.TREASURES[C.treasure].name;
  const clock = m => { const t = START + m, h = Math.floor(t / 60) % 24, mm = String(t % 60).padStart(2, '0'); return `${(h + 11) % 12 + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`; };
  /* Three ways to play the same five nights: against the clock, against a kinder clock, or with no clock at all. The mystery is the same in all of them. */
  const MODES = { timed: { name: 'Against the clock', text: 'Every look and every question takes minutes, and the ferry won’t wait. Three candles.', candles: 3, more: 0 }, gentle: { name: 'A gentler clock', text: 'The ferry goes an hour later every night, and you get five candles.', candles: 5, more: 60 }, calm: { name: 'No clock', text: 'Take all the time you like. A wrong guess costs nothing.', candles: 3, more: 0 } };
  const timed = () => S.mode !== 'calm', budget = () => C.minutes + MODES[S.mode].more + (gear('cocoa') ? 30 : 0);
  const twists = () => C.twists.filter(t => t !== 'ferry' || timed());      // an early ferry means nothing without a clock
  const now = () => timed() ? Math.min(S.used, budget()) : S.used;      // no clock in the house goes past the ferry
  const cost = k => k === 'move' && gear('shoes') ? 2 : k === 'search' && gear('torch') ? 8 : k === 'ask' && gear('charm') ? 2 : COST[k];
  const mins = k => timed() ? `<small>${cost(k)} min</small>` : '';
  /* Where everybody is. A guest who is talking to you stays until you've finished, even on a restless night, and only then goes after the others. */
  const homes = () => { const at = C.homes(C.twists.includes('restless') ? Math.floor(S.used / 30) : 0), h = talk || paused && paused.who, r = S.room; if (h && at[r] !== h) { const to = Object.keys(at).find(q => at[q] === h); if (to) { if (at[r]) at[to] = at[r]; else delete at[to]; at[r] = h; } } return at; };
  const fill = (t, o = {}) => t.replace(/\{(in|doing|ohe)\}/g, (m, k, i, s) => { const v = k === 'in' ? D.ROOMS[o.room]?.in : k === 'doing' ? o.doing || '' : o.other && (D.SUSPECTS[o.other].they === 'he' ? 'he' : 'she'); return v && (i === 0 || /[.!?…] $/.test(s.slice(0, i))) ? cap(v) : v; }).replace(/\{true\}/g, D.ROOMS[C.truth]?.in).replace(/\{other\}|\{x\}/g, o.other ? nm(o.other) : '').replace(/\{t\}/g, (m, i, s) => i === 0 || /[.!?…“] ?$/.test(s.slice(0, i).slice(-2)) ? cap(T()) : T()).replace(/\{near\}/g, o.near || '').replace(/\{(oHe|ohe|ohim)\}/g, (m, k) => { const he = o.other && D.SUSPECTS[o.other].they === 'he'; return { oHe: he ? 'He' : 'She', ohe: he ? 'he' : 'she', ohim: he ? 'him' : 'her' }[k]; });
  const about = (t, who) => { const V = D.SUSPECTS[who], m = V.they === 'he' ? ['he', 'him', 'his'] : ['she', 'her', 'her']; return t.replace(/\{name\}/g, V.name).replace(/\{Name\}/g, V.name).replace(/\{they\}/g, m[0]).replace(/\{They\}/g, cap(m[0])).replace(/\{them\}/g, m[1]).replace(/\{their\}/g, m[2]); };
  const why = (y, who) => about(reasons()[y].a, who);
  const reasons = () => Case.reasons(C);
  let elsewhere = false; const save = () => { if (S && !elsewhere) store.set(SAVE, S); };

  /* ---------- what each clue says ---------- */
  /* The first wording, or another one if this has come up already this week. */
  const phrase = (k, first, more) => { const n = more ? (k.turn || 0) % (more.length + 1) : 0; return n ? more[n - 1] : first; };
  const reword = (k, set, kind) => { const w = phrase(k, null, D.AGAIN[kind][k.value]); return w ? { ...set[k.value], ...(w.text ? w : { text: w }) } : set[k.value]; };
  const speech = (k, key) => phrase(k, D.SUSPECTS[k.who][key], D.MORE[k.who][key]);
  const orders = k => k.type === 'metal' && C.last ? D.METAL_LAST[k.value] : reword(k, { size: D.SIZE, metal: D.METAL, tone: D.TONE }[k.type], k.type);
  const nextTip = (k, t) => ({ title: `${nm(k.by)}’s tip`, text: `There was a second letter on the back of ${nm(k.by)}’s, half rubbed out and meant for tonight’s thief. “${t[k.value].next}”`, short: t[k.value].short });
  const signSaid = k => { const tip = S.facts.map(f => f.split(':')).find(f => f[0] === 'sign' && f[1] === k.trait); return tip && (k.night !== S.night || !S.solved.wires) ? tip : null; };       // a sign heard from a thief, and not found on a timer
  function describe(k) {
    const V = k.who && D.SUSPECTS[k.who];
    switch (k.type) {
      case 'trait': { const t = D.TRAITS[k.trait]; return { title: t.title[k.value], text: fill(phrase(k, t.text, D.AGAIN.trait[k.trait])(k.value), k), short: t.list(k.value) }; }
      case 'touch': return reword(k, D.TOUCH, 'touch');
      case 'level': return k.from ? nextTip(k, D.LEVELS) : reword(k, D.LEVELS, 'level');
      case 'mark': return reword(k, D.MARKS, 'mark');
      case 'size': return k.from ? nextTip(k, D.SIZE) : orders(k);
      case 'metal': return k.from ? nextTip(k, D.METAL) : orders(k);
      case 'state': return { title: `${D.ROOMS[k.room].name} at nine`, text: phrase(k, D.STATES[k.room][k.two ? 'pair' : k.value], D.AGAIN.state[k.room][k.two ? 'pair' : k.value]), short: { empty: 'Nobody was here at nine', occupied: k.two ? 'Two people were here at nine' : 'Somebody was here at nine', unclear: 'No way to tell who was here', passed: 'Somebody was in and out after nine' }[k.value] };
      case 'tool': return { title: D.TOOLS[k.tool].name, text: phrase(k, D.TOOLS[k.tool][k.value], D.AGAIN.tool[k.tool][k.value]), short: k.value === 'there' ? 'Hasn’t been moved tonight' : 'Missing from its place' };
      case 'secret': return { title: 'An odd thing to find', text: `Hidden ${k.near}: ${V.item}. It has nothing to do with the theft, but somebody will be blushing.`, short: `${V.name} was here at nine` };
      case 'item': return k.item === 'key' ? { title: 'A spare door key', text: `A brass key, found ${k.near}. The tag says “${D.ROOMS[k.opens].name}”.`, short: `Opens the ${D.ROOMS[k.opens].name.toLowerCase()}` }
        : k.item === 'code' ? { title: 'A reminder', text: `A note, found ${k.near}: “Drawer, in case I forget. ${k.rooms.map((q, i) => ['First', 'then', 'then'][i] + ' the number of ' + D.COUNTS[q].what).join(', ')}.”`, short: 'Three numbers for a locked drawer' }
        : { title: 'A page of music', text: `Six notes on a torn page, found ${k.near}. “For the piano. Play it right and she opens up.”`, short: 'A tune for the piano' };
      case 'alibi': return { title: `${V.name}’s story`, text: `“${fill(speech(k, k.with ? 'pair' : 'alone'), { room: k.room, other: k.with, doing: V.doing[k.room] })}”`, short: `Says: ${D.ROOMS[k.room].in}${k.with ? `, with ${nm(k.with)}` : ', alone'}` };
      case 'noise': return { title: `What ${V.name} heard`, text: `“${speech(k, k.value)}”`, short: k.value === 'loud' ? 'The theft was noisy' : 'The theft was silent' };
      case 'way': return { title: `What ${V.name} noticed`, text: `“${speech(k, k.value)}”`, short: { up: 'The thief went upstairs', ground: 'In the dark, the thief kept to the ground floor', out: 'The thief went outside' }[k.value] };
      case 'gossip': return { title: `${V.name}’s gossip`, text: `“${fill(speech(k, 'gossip'), { other: k.about })}”`, short: `Points at ${nm(k.about)}` };
      case 'watch': return { title: `${V.name}, looked over`, text: `${V.name} is ${k.height}, with ${k.hair} hair. Reaches for things with the ${k.hand} hand, is wearing ${D.TRAITS.shoes.say[k.shoes]} and smells of ${k.scent}.`, short: `${cap(k.hand)}-handed, ${D.TRAITS.shoes.say[k.shoes]}, ${k.scent}` };
      case 'worry': return { title: `${V.name}’s worry`, text: `“${V.worry[k.value]}”`, short: cap(D.TOPIC[k.value].mind) };
      case 'topic': return { ...D.TOPIC[k.value], text: fill(reword(k, D.TOPIC, 'topic').text, k) };
      case 'tone': return orders(k);
      case 'fate': { if (k.from) return { title: 'A page of the catalogue', text: `From your notes on night 4. ${D.WEDGE[k.value].text}`, short: D.WEDGE[k.value].short }; const f = D.FATE[k.value], t = clue(k.sign); return { ...f, text: `${f.text} Wired to the fuses is one last timer, still warm. ${D.TIMER[t.trait].text(t.value)}` }; }
      case 'grudge': return k.from ? { title: `${nm(k.by)}’s tip`, text: `${nm(k.by)} once wrote back, and asked what the Magpie had against Lady Gullwick. The answer: “${D.GRUDGE[k.value].said}”`, short: D.GRUDGE[k.value].short } : D.GRUDGE[k.value];
      case 'mag': {
        const t = D.TIMER[k.trait], old = k.night !== S.night, said = signSaid(k), tip = said;
        if (said) return { title: `${nm(tip[2])}’s tip`, text: `“${D.SIGN[k.trait](k.value, D.SUSPECTS[tip[2]].place === 'staff')}”`, short: t.short(k.value) };
        return { title: old ? `The timer from night ${k.night}` : C.last ? 'The last timer' : 'A clockwork timer', text: `${old ? `From your notes on night ${k.night}.` : C.last ? 'Wired to the fuses, and still warm.' : k.night === 1 ? (C.week.rules > 3 ? D.TIMER.first : D.TIMER.text) : D.TIMER.more[k.night - 2]} ${t.text(k.value)}${k.wedge && !old ? ` ${D.WEDGE[k.wedge].text}` : ''}`, short: t.short(k.value) }; }
      case 'absent': return { title: `${V.name} was away`, text: `${V.name} wasn’t in the house on night ${k.night}. Somebody wound the timer in the boathouse that evening, so it wasn’t ${V.name}.`, short: 'Can’t be the Magpie' };
      case 'not': return { title: `${nm(k.by)}’s tip`, text: `${nm(k.by)} and ${V.name} were hanging up their coats together when the Magpie’s letter turned up. So it isn’t ${V.name}.`, short: `Clears ${V.name}` };
      case 'pointed': return { title: `${V.name} pointed the right way`, text: `On night ${pointedOn(k.who)} ${V.name} dropped a hint about ${nm(C.week.thieves[pointedOn(k.who) - 1])}, who turned out to be the thief. The Magpie would never give away a thief who could talk.`, short: 'Can’t be the Magpie' };
      case 'firm': return { title: `${V.name} won’t budge`, text: `“${V.firm}”`, short: 'Sticks to the same story' };
      case 'confession': return { title: `${V.name}’s secret`, text: `“${fill(V.secret)}”`, short: `Really was ${D.ROOMS[k.truth].in}` };
      case 'caught': return { title: C.last ? `${V.name} slips up` : `${V.name} won’t explain`, text: `“${C.last ? V.slip : V.caught}”`, short: C.last ? 'Knows a little too much' : 'Lied, and won’t say why' };
    }
  }
  const pointedOn = s => [1, 2, 3, 4].find(n => S.facts.includes(`pointed:${s}:${n}`));
  const icon = k => k.type === 'mag' && signSaid(k) || !k.from && !C.last && ['size', 'metal', 'tone'].includes(k.type) && phrase(k, null, D.AGAIN[k.type][k.value]) ? Art.icon('letter') : Art.clueIcon(k, C.last);
  const kindOf = k => ['alibi', 'noise', 'way', 'gossip', 'confession', 'caught', 'firm', 'worry', 'not', 'pointed'].includes(k.type) || k.from === 'tip' ? 'said' : k.type === 'watch' ? 'people' : k.type === 'tool' ? 'tools' : k.type === 'item' ? 'items' : 'found';

  /* ---------- saving and starting ---------- */
  function newRun(mode, seed) {
    S = { v: 3, rules: Case.RULES, seed: seed || Case.newSeed(), mode, night: 1, candles: MODES[mode].candles, gadgets: [], solvedCount: 0, facts: [], met: [], told: [], pacts: [], spoken: {}, sealed: null };
    book.runs++; store.set(BOOK, book); startNight(1);
  }
  function startNight(n) {
    drop(); Lights.reset();
    Object.assign(S, { night: n, used: 0, room: 'gallery', known: [], done: {}, solved: {}, searched: {}, pins: {}, lies: {}, talks: {}, visits: {}, marks: {}, when: {}, proof: {}, tried: {}, prog: {}, tinkered: {}, wrong: [], late: false, spent: {}, phase: 'intro' });
    C = Case.make(S.seed, n, S.rules || 3); pick = {}; nb = nbNew(); mend();
    if (S.facts.includes(`next:${n}`)) S.known.push('tip:next');
    if (S.night > 1 && !C.last) for (const s of S.told) if (C.cast.includes(s)) S.known.push(`worry:${s}`);   // you remember what they told you
    if (C.last) for (const id of Object.keys(C.clue)) if (S.facts.includes(id) || id.startsWith('absent:') || (id.startsWith('pointed:') && pointedOn(C.clue[id].who))) { S.known.push(id); if (/^(absent|not|pointed):/.test(id)) mark('who', C.clue[id].who, 'x', { by: 'clue', id }); } agree();
    save(); render(); intro();
  }
  /* A saved game this version can't read (damaged, or from a version whose cases came out differently) says so, and nothing else is touched. */
  const sound = s => s && (s.v || 3) === 3 && [3, Case.RULES].includes(s.rules || 3) && s.seed && s.night >= 1 && s.night <= NIGHTS && MODES[s.mode] && D.ROOMS[s.room] && ['known', 'facts', 'met', 'told', 'pacts', 'gadgets', 'wrong'].every(k => Array.isArray(s[k])) && ['done', 'solved', 'searched', 'pins', 'marks', 'spent', 'lies'].every(k => s[k] && typeof s[k] === 'object');
  function resume() {
    try { const s = store.get(SAVE, null); if (!sound(s)) throw 0; const c = Case.make(s.seed, s.night, s.rules || 3); if (!s.known.every(k => c.clue[k])) throw 0; }
    catch (err) { S = null; return openSheet('broken', `<div class="paper small"><h2>This page won’t open</h2><p>The game you were in the middle of can’t be read. It may come from an older version. Your casebook is safe, but this week has to be started again.</p><button class="btn main" data-a="new">New run</button><button class="btn" data-a="title">Back to the title</button></div>`, 'dim'); }
    carryOn();
  }
  function carryOn() { drop(); S = store.get(SAVE, null); if (!S) return title(); C = Case.make(S.seed, S.night, S.rules || 3); pick = {}; nb = nbNew(); mend(); render(); if (S.phase === 'intro') intro(); else if (S.unread && ['gadget', 'choice'].includes(S.phase)) winPage(); else if (S.phase === 'gadget') gadgets(); else if (S.phase === 'dealt') S.deal ? dealPage() : startNight(S.night + 1); else if (S.phase === 'choice') choice(); else if (S.phase === 'over' || S.phase === 'won') finale(); else if (S.late) lateSheet(); else { closeSheet(); arrive(); House.enter($('stage'), D.ROOMS[S.room].name, D.ROOMS[S.room].level, ready); say(null, S.searched[C.hide] ? `Back to it. ${cap(T())} is safe where you found it. Now for the thief.` : `Back to it. ${cap(T())} is still missing.`); } }

  let lateT;
  function spend(k) {
    if (S.used === undefined) return; const before = Math.floor(S.used / 30); S.used += cost(k);
    if (C.twists.includes('restless') && Math.floor(S.used / 30) !== before) { toast('You hear doors. The guests are on the move.'); guest(); }
    hud(); if (timed() && !S.late && S.used >= budget()) { S.late = true; save(); clearTimeout(lateT); lateT = setTimeout(() => { if (!talk && !sheet && !$('say').hidden) lateT = setTimeout(lateSheet, 4500); else lateSheet(); }, talk ? 7000 : 1500); }
  }
  function learn(id) { if (has(id)) return false; S.known.push(id); S.when[id] = { t: S.used, r: S.room }; const k = clue(id); if (k.type === 'tool' && k.value === 'there') mark('how', k.tool, 'x', { by: 'clue', id }); if (k.type === 'mag') for (const f of [id, ...(k.wedge ? ['hint:fate'] : [])]) if (!S.facts.includes(f)) { S.facts.push(f); S.noted[f] = { n: S.night, t: S.used }; } if (k.sign) learn(k.sign); if (k.type === 'watch' && !S.met.includes(k.who)) S.met.push(k.who); if (k.type === 'worry' && !S.told.includes(k.who)) S.told.push(k.who); agree(); hud(true); return true; }
  /* On the last night the Magpie's page and the list of possibilities are about the same person, so what rules a guest out on one rules them out on the other. */
  function agree() { if (C.last) for (const [s, o] of Object.entries(Case.magpieBoard(C, S.facts, S.met).out)) if (o.why === 'mark' && C.cast.includes(s) && !S.proof[`who.${s}`]?.magpie) mark('who', s, 'x', { by: 'clue', id: `mag:${o.trait}`, magpie: 1 }); }
  /* A mark made by the evidence remembers why. The player's own marks don't have a reason, so the notebook can tell them apart. */
  function mark(col, id, m, why) { const v = `${col}.${id}`; S.marks[v] = m; if (why && !(S.proof[v] && S.proof[v].m === m)) S.proof[v] = { m, ...why }; }

  /* ---------- the scene ---------- */
  /* What this room looks like tonight, and which of its doors and drawers have been opened. */
  const OPENS = { kitchen: ['sink'], study: ['cabinet', 'desk'], attic: ['trunk'] };
  const isOpen = (r, id) => { const s = D.SPOTS[r][id]; return s.kind === 'puzzle' && C.puzzles[s.puzzle] ? !!S.solved[s.puzzle] : !!S.done[`${r}.${id}`]; };
  const variant = r => ({ n: C.counts[r] || 5, gone: Object.values(D.SPOTS[r]).some(s => s.tool && C.missing.includes(s.tool)), mark: r === 'gallery' && C.clue.mark.value, state: C.clue[`state:${r}`] && (C.clue[`state:${r}`].two ? 'pair' : C.clue[`state:${r}`].value), level: r === 'hall' && C.clue.level.value, open: (OPENS[r] || []).filter(id => isOpen(r, id)) });
  const standing = r => homes()[r] ? [`guests/${r}-${homes()[r]}`] : [];      // the picture of whoever is in there
  let drawn = null, inRoom = null, ready = Promise.resolve();
  /* The guest and the spots belong to the picture. Until the new room's picture is on the screen, they stay out of sight. */
  function scene(id) {
    const v = id === 'title' ? null : variant(id), html = Scenes.html(id, v); if (drawn === html) return; drawn = html; $('stage').classList.toggle('turning', id !== inRoom);
    ready = Scenes.load(id, v, id === 'title' ? [] : standing(id)).then(() => {
      if (drawn !== html) return; const box = $('scene'), t = document.createElement('div'), moved = id !== inRoom && id !== 'title'; t.className = 'layer'; t.innerHTML = html; if (moved) { t.className = 'layer in cut'; box.innerHTML = ''; } box.append(t); Lights.show(id, t, Scenes.pics[id], id !== 'title' && C.twists.includes('blackout')); Sound.room(id); inRoom = id; $('stage').classList.remove('turning');
      /* The picture underneath stays until this one has quite faded in. */
      requestAnimationFrame(() => t.classList.add('in')); const under = () => { while (t.isConnected && box.firstElementChild !== t) box.firstElementChild.remove(); }; t.addEventListener('transitionend', ev => { if (ev.target === t) under(); }); setTimeout(under, 2500); $('stage').classList.add('ready'); if (id !== 'title') ahead();
    });
  }
  /* Once this room is up, the pictures for the others are fetched one at a time, so the next door opens at once. */
  let aheadOf = ''; function ahead() { const key = `${S && S.seed}.${S && S.night}`; if (!S || !C || S.phase === 'over' || aheadOf === key) return; aheadOf = key; const all = Object.keys(D.ROOMS).filter(r => r !== S.room).flatMap(r => [...Scenes.files(r, variant(r)), ...standing(r)]); Scenes.fetch(all, () => aheadOf === key); }
  function render() {
    const play = S && S.phase !== undefined; document.body.classList.toggle('playing', !!play); $('hud').hidden = !play; if (!play) return;
    for (const q of Object.values(D.SPOTS[S.room])) if (q.puzzle && C.puzzles[q.puzzle] && !S.solved[q.puzzle]) Puzzles.preload(q.puzzle);
    scene(S.room); guest(); spots(); hud(); $('torch').hidden = !C.twists.includes('blackout');
  }
  /* Drawn again, with the keyboard still where it was. */
  function put(box, html) { const e = document.activeElement, q = box.contains(e) && e.dataset.a && `[data-a="${e.dataset.a}"]${e.dataset.v ? `[data-v="${e.dataset.v}"]` : ''}`; box.innerHTML = html; const to = q && box.querySelector(q); if (to) to.focus({ preventScroll: true }); }
  function guest() {
    const who = homes()[S.room], [x, y, h] = D.STAND[S.room], w = h * .38;
    put($('guest'), who ? `<button data-a="talk" data-v="${who}" style="left:${(x - w / 2) / 16}%;top:${(y - h) / 9}%;width:${w / 16}%;height:${h / 9}%" aria-label="Talk to ${nm(who)}">${Art.inroom(who, S.room)}<span class="tag">${nm(who)}</span></button>` : ''); nudge(); tally();
  }
  const place = ([x, y, w, h]) => `left:${x / 16}%;top:${y / 9}%;width:${w / 16}%;height:${h / 9}%`;
  /* Things that are only there to be poked at: looking is free, and a lamp can be switched on and off. */
  function poke(id) {
    const s = D.POKES[S.room][id], dark = s.lamp && C.twists.includes('blackout'), lit = s.lamp && !dark && Lights.toggle(s.lamp); Sound.play(s.lamp ? 'click' : 'paper');
    say(null, `<h3>${s.label}</h3><p>${dark ? 'Click. Nothing. Click, click. Still nothing. It’s torchlight or nothing tonight.' : s.lamp ? lit ? s.on : s.out : s.text}</p>`);
  }
  const spotClue = (r, id) => { const s = D.SPOTS[r][id]; return s.kind === 'state' ? `state:${r}` : s.kind === 'tool' ? `tool:${s.tool}` : s.kind === 'mark' || s.kind === 'level' ? s.kind : s.kind === 'slot' ? C.slotClue[`${r}.${id}`] : s.kind === 'puzzle' ? C.puzzles[s.puzzle] : null; };
  const left = r => Object.keys(D.SPOTS[r]).filter(id => { const k = spotClue(r, id); return k && !has(k); }).length;
  /* Clues and ordinary things feel the same to the pointer. The smaller ones go on top, and whatever a guest is standing in front of is out of reach. */
  /* The close-ups for this room are fetched while the player looks round, so they open at once. */
  let fetching; const fetchCloseups = r => { clearTimeout(fetching); fetching = setTimeout(() => { if (S && S.room === r && S.phase === 'play') for (const id of Object.keys(D.SPOTS[r])) { const k = spotClue(r, id), V = k && examined(clue(k)); if (V) Examine.pictures(V).forEach(Closeup.load); } }, 900); };
  const looked = (r, id, s) => s.kind === 'puzzle' && C.puzzles[s.puzzle] ? !!S.solved[s.puzzle] : !!S.done[`${r}.${id}`];
  function spots() {
    fetchCloseups(S.room);
    const g = homes()[S.room] && D.STAND[S.room], gw = g && g[2] * .38, hid = ([x, y, w, h]) => g && Math.abs(x + w / 2 - g[0]) < gw / 2 && y + h / 2 > g[1] - g[2] && y + h / 2 < g[1];
    const all = [...Object.entries(D.POKES[S.room]).filter(([, s]) => !hid(s.box)).map(([id, s]) => [id, s, 'poke']), ...Object.entries(D.SPOTS[S.room]).map(([id, s]) => [id, s, looked(S.room, id, s) ? 'seen' : ''])].sort((a, b) => b[1].box[2] * b[1].box[3] - a[1].box[2] * a[1].box[3]);
    put($('spots'), all.map(([id, s, c]) => `<button class="${c}" data-a="${c === 'poke' ? 'poke' : 'look'}" data-v="${id}" style="${place(s.box)}" aria-label="${s.label}${c === 'seen' ? ', looked at' : ''}"${s.kind === 'count' ? ' data-low' : ''}><span class="tag">${s.label}</span>${c === 'poke' ? '' : '<i></i>'}</button>`).join('')); nudge(); tally();
  }
  function hud(pop) {
    const t = START + S.used, ha = (t % 720) / 2, ma = (t % 60) * 6, end = budget();
    const hand = (deg, d, w) => `<path d="${d}" stroke-width="${w}" transform="rotate(${deg} 50 50)"/>`;
    const face = `<div class="watch">${Art.thing('watch', '')}<svg viewBox="0 0 100 100" aria-hidden="true">${hand(ha, 'M50 56V27', 7)}${hand(ma, 'M50 58V15', 4)}<circle cx="50" cy="50" r="5" fill="#7d2f3b"/></svg></div>`;
    const n = S.known.length, tool = (a, pic, label, extra = '', more = '') => `<button class="hb h-${a}${a === 'book' && pop ? ' pop' : ''}" data-a="${a}"${more}>${pic}<span>${label}</span>${extra}</button>`;
    const cog = '<svg class="ico" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 12H32M8 20H32M8 28H32"/><circle cx="25" cy="12" r="3.4"/><circle cx="14" cy="20" r="3.4"/><circle cx="22" cy="28" r="3.4"/></svg>';
    put($('hud'), `<div class="shelf"><div class="tell"><div class="time">${face}<div><b>${clock(now())}</b><small>${timed() ? `Ferry ${clock(end)}` : 'No rush tonight'}</small></div></div>${timed() ? `<div class="candles${S.candles === 1 ? ' last' : ''}" title="A wrong accusation puts one out"><span aria-hidden="true">${Array.from({ length: Math.max(MODES[S.mode].candles, S.candles) }, (_, i) => `<i class="${i < S.candles ? '' : 'out'}">${Art.icon('candle')}</i>`).join('')}</span><small>${S.candles} candle${S.candles === 1 ? '' : 's'}<u> left</u></small></div>` : ''}</div>
      <div class="where"><b>${D.ROOMS[S.room].name}</b><small>Night ${S.night} of ${NIGHTS}${gear('glass') ? `<s> · </s><span>${left(S.room)} clue${left(S.room) === 1 ? '' : 's'}<u> left here</u></span>` : ''}</small></div></div>
      <nav aria-label="Tess’s things">${tool('map', Art.thing('map'), 'House')}${tool('book', Art.thing('notebook'), 'Notebook', `<em aria-label="${n} clue${n === 1 ? '' : 's'}">${n}</em>`)}${tool('accuse', Art.thing('seal'), 'Accuse')}${tool('menu', cog, 'Menu')}</nav>`); nudge();
  }

  /* ---------- the caption bar ---------- */
  let sayT;
  function say(ic, text, more = '') {
    part(); const b = $('say'); b.hidden = false; delete b.dataset.by; b.className = ''; nudge(); clearTimeout(sayT);
    b.innerHTML = `${ic ? `<div class="pic">${ic}</div>` : ''}<div class="txt">${text}${more}</div><button class="x" data-a="hush" aria-label="Close">×</button>`;
    dodge(b); void b.offsetWidth; b.className += ' in'; const pic = b.querySelector('.pic img'); if (pic && !pic.complete) pic.onload = () => { if (!b.hidden) dodge(b); };   // it grows when its picture arrives
  }
  /* The slip goes along the bottom of the room, unless that would lie over something still to be looked at. Then it tries the top, and then a corner. */
  function dodge(b) {
    const was = b.classList.contains('in') ? ' in' : '', spots = [...$('spots').querySelectorAll('[data-a=look]:not(.seen)')].map(q => { const o = q.getBoundingClientRect(); return [o.x + o.width / 2, o.y + o.height / 2]; });
    const over = () => { const r = b.getBoundingClientRect(); return spots.filter(([x, y]) => x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8).length; };
    let best = '', least = Infinity; b.style.cssText = 'transition: none; transform: translate(-50%, 0)';
    for (const c of ['', 'high', 'left', 'right', 'high left', 'high right']) { b.className = c; const n = over(); if (n < least) { best = c; least = n; } if (!n) break; }
    b.className = best + was; b.style.cssText = '';
  }
  /* A find worth a proper look opens as the thing itself. Anything smaller is told in the caption bar. */
  function examined(k) { const v = Examine.views({ ...k, ...(k.type === 'item' && k.item === 'sheet' ? { tune: C.tune } : {}), ...(k.sign && clue(k.sign) ? { timer: `${clue(k.sign).trait}_${clue(k.sign).value}` } : {}) }, describe(k)); return k.type === 'mag' && (signSaid(k) || k.night !== S.night) ? null : v; }
  function examine(id, { fresh, box, after } = {}) {
    const k = clue(id), V = examined(k); if (!V) return false; hush(); quiet();
    const st = $('stage').getBoundingClientRect(), d = describe(k), tag = (a, l, v = '') => `<button class="cu-tag" data-a="${a}"${v && ` data-v="${v}"`}>${l}</button>`;
    openSheet('close', `<div class="cu-box" aria-label="${d.title}"><div id="ex"></div><nav class="cu-tags">${tag('close', after ? 'Back to the notebook' : fresh ? 'Got it' : 'Step back')}</nav></div>`);
    Examine.open($('ex'), Closeup.begin({ keep() {}, done() {} }), { views: V, d, fresh, noted: noted(k), after, where: source(id), here: !after && foundIn(id) === S.room, stage: st, spot: box && { x: st.left + (box[0] + box[2] / 2) * st.width / 1600, y: st.top + (box[1] + box[3] / 2) * st.height / 900 } }); return true;
  }
  const noted = k => { const a = Guide.about(k); return `Added to your notebook${a ? `: a clue to <b>${a}</b>` : ''}`; };
  function showClue(k, fresh, box) { if (examine(k.id, { fresh, box })) return; if (fresh) Sound.play('clue'); const d = describe(k); say(icon(k), `<h3>${d.title}</h3><p>${d.text}</p>`, fresh ? `<p class="new">${noted(k)}</p>` : ''); }
  function hush() { $('say').hidden = true; delete $('say').dataset.by; nudge(); if (talk) part(); }
  /* The end of a conversation, however it ends. Whoever was only waiting for you to finish goes after the others now. */
  function part(keep) { if (!talk) return; const who = talk, near = $('talk').contains(document.activeElement); paused = keep ? { who, view } : null; talk = null; Talk.close(); guest(); spots(); const g = $('guest').firstElementChild; if (near && g) g.focus({ preventScroll: true }); if (!paused && homes()[S.room] !== who) toast(`${nm(who)} goes after the others.`); }
  const leave = () => { if (paused) { paused = null; guest(); spots(); } };
  const drop = () => { clearTimeout(lateT); talk = paused = null; Talk.close(); };
  /* Back from the notebook, to the same person and the same line. */
  function pickUp() { if (!paused || sheet || !S || S.phase !== 'play') return; const p = paused; if (S.late) return leave(); paused = null; talk = p.who; openTalk(p.who, { ...p.view, again: 1 }); }
  const quiet = () => { clearTimeout(toastT); $('toast').className = ''; };
  let toastT; function toast(t) { const b = $('toast'); b.textContent = t; b.className = 'in'; clearTimeout(toastT); toastT = setTimeout(() => { b.className = ''; }, 3200); }

  function look(id) {
    const s = D.SPOTS[S.room][id], key = `${S.room}.${id}`, first = !S.done[key];
    if (s.kind === 'count') { S.done[key] = 1; save(); spots(); return say(near(s.box), `<h3>${s.label}</h3><p>${s.text}</p>`, S.known.includes('item:code') && C.codeRooms.includes(S.room) && C.puzzles.code ? '<p class="new">This is one of the numbers for the drawer. Count carefully.</p>' : ''); }
    if (s.kind === 'hide') return hideSpot(id);
    if (s.kind === 'puzzle' && C.puzzles[s.puzzle]) return S.solved[s.puzzle] ? showClue(clue(C.puzzles[s.puzzle]), false, s.box) : puzzle(s.puzzle);
    const k = spotClue(S.room, id); S.done[key] = 1;
    if (first) spend('look');
    if (k) { const fresh = learn(k); showClue(clue(k), fresh, s.box); if (fresh && clue(k).type === 'tool' && clue(k).value === 'there') toast(`Crossed off: ${D.TOOLS[clue(k).tool].a}`); }
    else { if (first) Sound.play('dud'); say(null, `<h3>${s.label}</h3><p>${s.dud}</p>`); }
    save(); spots(); hud(); scene(S.room);
  }
  /* Things to be counted come up close: the same room, the same picture, only nearer, with every lamp in it steady. */
  const near = ([x, y, w, h]) => { const r = S.room, p = w * .04, q = h * .06 + 4, W = w + 2 * p, H = h + 2 * q, X = Math.max(0, Math.min(1600 - W, x - p)), Y = Math.max(0, Math.min(900 - H, y - q)); return `<div class="near${W < H ? ' slim' : ''}" style="aspect-ratio:${W.toFixed(1)}/${H.toFixed(1)};--k:${(W / H).toFixed(3)}" role="img" aria-label="A closer look"><div style="left:${-X / W * 100}%;top:${-Y / H * 100}%;width:${1600 / W * 100}%;height:${900 / H * 100}%">${Scenes.html(r, variant(r))}</div></div>`; };
  function hideSpot(id) {
    const h = D.HIDES[id];
    if (S.searched[id]) return say(Art.icon(id), `<h3>${h.name}</h3><p>${id === C.hide ? `${cap(T())} is in here! You leave it where it is, so the thief won’t know that you know.` : 'You’ve searched every inch. Nothing.'}</p>`);
    if (S.searched[C.hide]) return say(Art.icon(id), `<h3>${h.name}</h3><p>${h.look} No need to search it. You know where ${T()} is.</p>`);
    const late = timed() && !S.late && S.used + cost('search') >= budget();
    say(Art.icon(id), `<h3>${h.name}</h3><p>${h.look} ${cap(T())} could be inside${timed() ? ', but it would take time to find out' : ''}.${late ? ' <b>The ferry leaves before you’d be done, so this would be the last thing you do.</b>' : ''}</p>`, `<p><button class="btn" data-a="search" data-v="${id}">Search it properly ${mins('search')}</button></p>`);
  }
  function search(id) {
    if (S.searched[id]) return; S.searched[id] = 1; S.done[`${S.room}.${id}`] = 1; const h = D.HIDES[id];
    if (id === C.hide) { for (const x of Object.keys(D.HIDES)) mark('where', x, x === id ? 'ok' : 'x', { by: 'search', id }); Sound.play('win'); say(Art.icon(C.treasure), `<h3>Found it!</h3><p>${cap(T())}, tucked inside ${h.a}. You put it back and say nothing. Now for the thief.</p>`); }
    else { mark('where', id, 'x', { by: 'search', id }); Sound.play('dud'); say(Art.icon(id), `<h3>${h.name}</h3><p>You search every inch of it. Nothing but disappointment. You cross it off.</p>`); }
    spend('search'); save(); spots();
  }

  /* ---------- talking ---------- */
  /* The conversation itself is drawn by js/talk.js. What can be asked, what it costs and what is learned are all decided here. */
  const ASK = { alibi: ['Where were you at nine?', 'ask'], heard: ['Did you notice anything?', 'ask'], watch: ['Look them over', 'watch'], worry: ['What’s on your mind?', 'watch'], confront: ['That wasn’t true, was it?', 'ask'] }, WEIGHTY = ['alibi', 'confession', 'caught', 'firm'];
  /* `branch`: which part of the conversation is open: the main questions, or one of the three lists js/dialogue.js draws up. */
  let view = null, branch = '';
  const greeting = who => { const g = Dialogue.greet(C, S, who, !S.visits[who]); S.visits[who] = (S.visits[who] || 0) + 1; return { line: `“${g.line}”`, mood: g.mood || Cast.mood(who, g.key) }; };
  /* Where you are and who's here, for a screen reader. It's emptied first, so coming back to the same room is said again, and it waits until the map has closed. */
  /* Told to a screen reader, and always true: the whole room on walking in, then only what changes while you're there. Nothing is said behind a page or a
     conversation. Whatever changed in the meantime is said when it closes. */
  let liveT, aloud = {}; const things = n => n ? `${many(n, 'thing')} left to look at` : 'Nothing left to look at';
  const around = () => S && S.phase === 'play' && document.body.classList.contains('playing') ? { r: S.room, who: homes()[S.room], n: $('spots').querySelectorAll('[data-a=look]:not([data-low]):not(.seen)').length } : null;
  function arrive() { $('live').textContent = ''; aloud = {}; tally(); }
  function tally() {
    clearTimeout(liveT); liveT = setTimeout(() => {
      const el = $('live'), a = around(), b = aloud, put = t => { el.textContent = t; }; if (!a) { aloud = {}; return put(''); }
      if (a.r === b.r && a.who === b.who && a.n === b.n) return; if (sheet || talk) return put('');
      aloud = a; if (a.r !== b.r) return put(`You’re ${D.ROOMS[a.r].in}. ${a.who ? `${nm(a.who)} is here.` : 'Nobody else is here.'} ${things(a.n)}.`);
      put([a.who !== b.who && b.who && `${nm(b.who)} has gone.`, a.who !== b.who && a.who && `${nm(a.who)} is here now.`, a.n !== b.n && `${things(a.n)} ${D.ROOMS[a.r].in}.`].filter(Boolean).join(' '));
    }, 250);
  }
  const BRANCH = { clues: ['Show them a clue', 'chat'], talk: ['Just talk', 'chat'], put: ['Put something to them', 'put'] };
  const theirs = (t, who) => t.replace('them', him(who));
  function openTalk(who, o) {
    const V = D.SUSPECTS[who], [x, y, h] = D.STAND[S.room]; closeSheet(); $('say').hidden = true; delete $('say').dataset.by; if (talk !== who && !o) branch = ''; talk = who; S.hi = S.hi || {}; view = o || greeting(who); S.hi[who] = S.hi[who] || S.night;
    const m = Dialogue.menu(C, S, who), price = k => { const t = mins(k); return t && t.replace('<small>', '<small class="cost">'); }, hearing = '<small>asked<i>, hear again</i></small>', B = (a, v, label, cls, side = '') => `<button class="${cls}" data-a="${a}" data-v="${v}"><span>${label}</span>${side}</button>`;
    const q = id => { const got = has(`${id}:${who}`); return B('ask', id, ASK[id][0], got ? 'got' : 'new', got ? hearing : price(ASK[id][1])); };
    const item = x => B('bring', x.id, x.label, x.hot ? 'new hot' : 'new', price(x.id === 'confront' ? 'ask' : x.id.startsWith('put:') ? 'put' : 'chat')), old = k => m.said.filter(e => e.id.startsWith({ clues: 'clue:', talk: 'talk:', put: 'put:' }[k])).map(e => B('bring', e.id, e.label, 'got', hearing)).join('');
    if (branch && !m[branch].length && !old(branch)) branch = '';
    const door = k => m[k].length || old(k) ? B('branch', k, theirs(BRANCH[k][0], who), `${m[k].length ? 'new' : 'got'} door`, `<small>${m[k].length || 'all said'}</small>`) : '', why = m.held || (has(`alibi:${who}`) && !m.put.length && !old('put') && !has(`confront:${who}`) ? `To challenge ${him(who)} or clear ${him(who)}, connect two clues about ${him(who)} in your notebook first.` : '');
    const main = () => `${m.put.length === 1 ? item({ ...m.put[0], hot: true }) : m.put.length ? B('branch', 'put', theirs(BRANCH.put[0], who), 'new hot', `<small>${m.put.length}</small>`) : ''}${q('alibi')}${q('heard')}${q('watch')}${C.last ? '' : q('worry')}${door('clues')}${door('talk')}${old('put') && !m.put.length ? door('put') : ''}${has(`confront:${who}`) ? q('confront') : ''}${gear('handbook') && !S.spent.handbook && has(`alibi:${who}`) ? '<button class="new" data-a="guide"><span>Check the Lie-Spotter’s Guide</span></button>' : ''}${why ? `<p class="tk-why">${why}</p>` : ''}`;
    const asks = S.late ? '<p class="tk-late">Outside, the ferry sounds its whistle. There’s no time for another question.</p>' : branch ? m[branch].map(item).join('') + old(branch) + (branch === 'clues' && why ? `<p class="tk-why">${why}</p>` : '') : main();
    const foot = `${branch && !S.late ? '<button data-a="branch" data-v="">Ask something else</button>' : heard(who).length ? `<button data-a="history" data-v="${who}">What’s been said</button>` : ''}<button data-a="hush">${S.late ? 'Hurry to the door' : 'Leave them to it'}</button>`;
    Talk.open({ who, name: V.name, role: V.role, from: [x / 16, (y - h * .8) / 9], asks, foot, cls: branch && !S.late ? 'list' : '', asked: branch ? theirs(BRANCH[branch][0], who) : '', ...view, ...(view.again ? { press: null, note: '' } : {}) }); $('guest').innerHTML = ''; save(); nudge();
  }
  /* Something from one of the lists. The first time tonight it takes a minute or two. After that it's only hearing it again. */
  function bring(id) {
    const who = talk; if (S.late) return; if (id === 'confront') { branch = ''; return ask('confront'); }
    let e = Dialogue.said(S, who).find(x => x.id === id); const first = !e, before = C.twists.includes('restless') && Math.floor(S.used / 30);
    if (first) {
      if (!Dialogue.menu(C, S, who)[id.startsWith('clue:') ? 'clues' : id.startsWith('talk:') ? 'talk' : 'put'].some(x => x.id === id)) return; spend(id.startsWith('put:') ? 'put' : 'chat');
      e = Dialogue.answer(C, S, who, id, Object.keys(D.ROOMS).filter(r => r !== S.room && left(r) && !(C.locked === r && !has('item:key')))); e.t = S.used; e.r = S.room; if (e.learn) learn(e.learn); Sound.play('paper'); if (id.startsWith('put:')) branch = ''; save();
    }
    const waits = first && before !== false && Math.floor(S.used / 30) !== before && C.homes(Math.floor(S.used / 30))[S.room] !== who, k = first && e.learn && clue(e.learn), d = k && describe(k);
    openTalk(who, { line: `“${e.text}”`, mood: e.mood, q: e.q, beat: waits ? `Doors open and close along the passage. ${nm(who)} stays to finish what ${D.SUSPECTS[who].they} was saying.` : '', more: e.also ? `${e.also.beat ? `<p class="tk-q">${e.also.beat}</p>` : ''}<p class="line also">“${e.also.text}”</p>` : '',
      note: d ? `${Art.thing('notebook')}<span><i>Added to your notebook: </i><b>${d.title}</b></span>` : '', major: first && id.startsWith('put:'), after: d ? () => Sound.play('pencil') : null });
  }
  const quote = id => ({ alibi: `“${ASK.alibi[0]}”`, heard: `“${ASK.heard[0]}”`, worry: `“${ASK.worry[0]}”`, confront: `“${ASK.confront[0]}”`, watch: 'You take a good look.' })[id];
  /* What gave them away: the other half of the pair of clues that caught them out. */
  const against = who => { for (const p of Object.values(S.pins)) { const r = Case.relate(C, p.a, p.b); if (r && ([].concat(r.lie || []).includes(who) || Dialogue.bears(C, { ...S, known: S.known.filter(k => k !== `confront:${who}`) }, who, r) === 'secret')) { const d = describe(clue([p.a, p.b].find(id => id !== `alibi:${who}`))); return `<b>${d.title}.</b> ${d.short}.`; } } return ''; };
  function ask(id) {
    const key = `${id}:${talk}`, who = talk, k = clue(key), V = D.SUSPECTS[who]; if (!k || S.late) return; const first = !has(key), before = C.twists.includes('restless') && Math.floor(S.used / 30);
    if (first) { spend(ASK[id][1]); learn(key); Sound.play('paper'); if (k.type === 'confession') mark('who', who, 'x', { by: 'clue', id: key }); if (k.type === 'caught') mark('who', who, '?', { by: 'clue', id: key }); save(); }
    const d = describe(k), waits = first && before !== false && Math.floor(S.used / 30) !== before && C.homes(Math.floor(S.used / 30))[S.room] !== who;
    openTalk(who, { line: d.text, mood: Cast.mood(who, Cast.line(k)), q: quote(id), beat: !first && id !== 'watch' ? V.again : waits ? `Doors open and close along the passage. ${nm(who)} stays to finish what ${V.they === 'he' ? 'he' : 'she'} was saying.` : '',
      note: first ? `${Art.thing('notebook')}<span><i>${WEIGHTY.includes(k.type) ? 'Straight into your notebook' : 'Added to your notebook'}: </i><b>${d.short}</b>${k.type === 'confession' ? `. ${nm(who)} is cleared` : ''}</span>` : '', major: first && WEIGHTY.includes(k.type), after: first ? () => { Sound.play('pencil'); if (k.type === 'firm') toast(`${nm(who)} looks you straight in the eye.`); } : null,
      press: first && id === 'confront' ? { told: describe(clue(`alibi:${who}`)).text, but: against(who), beat: V.press, mood: Cast.mood(who, 'press'), sound: () => Sound.play('lean') } : null });
  }
  function guide() {
    const who = talk; S.spent.handbook = 1; const lie = !!C.alibi[who].lie; Sound.play('paper');
    if (lie) S.lies[who] = 1; else mark('who', who, 'x', { by: 'guide' }); save();
    openTalk(who, { mood: 'thoughtful', q: 'You look it up under the table.', line: lie ? `The Guide is clear. Shifty eyes, twitching thumb: ${nm(who)} is lying about where ${D.SUSPECTS[who].they} was.` : `The Guide is clear. Steady hands, steady voice: ${nm(who)} is telling the truth. You cross ${him(who)} off.` });
  }

  /* Everything anybody has told you, in the order they said it. Reading it back never takes any time. */
  const heard = who => [...facts(who).map(f => ({ ...f, q: quote(f.q), text: describe(clue(f.id)).text })), ...Dialogue.said(S, who).map((e, i) => ({ i: 9 + i, w: { t: e.t, r: e.r }, q: e.q, text: `“${e.text}”${e.also ? ` ${e.also.beat ? `<i>${e.also.beat}</i> ` : ''}“${e.also.text}”` : ''}` }))].sort((a, b) => (a.w ? a.w.t : -1) - (b.w ? b.w.t : -1) || a.i - b.i);
  const facts = who => ['alibi', 'heard', 'watch', 'worry', 'confront'].filter(q => has(`${q}:${who}`)).map((q, i) => ({ q, i, id: `${q}:${who}`, w: S.when[`${q}:${who}`] }));
  let fromBook = false;
  function history(v) {
    if (sheet !== 'history') fromBook = sheet === 'book';
    const all = C.cast.filter(s => heard(s).length), who = all.includes(v) ? v : all[0], V = D.SUSPECTS[who]; if (talk) part(true);
    if (!who) return; openSheet('history', `<div class="paper wide hist">${shut}<h2>What’s been said</h2><p class="kick">Reading this back takes no time at all</p><div class="hist-in">
      <nav aria-label="Guests you have spoken to">${all.map(s => `<button class="${s === who ? 'on' : ''}" data-a="history" data-v="${s}" ${s === who ? 'aria-current="true"' : ''}><span class="ph">${Art.por(s)}</span><span>${nm(s)}</span></button>`).join('')}</nav>
      <section tabindex="0" aria-label="Your conversation with ${V.name}"><h3>${V.name} <small>${V.role}</small></h3><ol>${heard(who).map(({ q, text, w }) => `<li><time>${w ? `${clock(w.t)}, ${D.ROOMS[w.r].in}` : 'On an earlier night'}</time><p class="you">${q}</p><p class="them">${text}</p></li>`).join('')}</ol></section></div>
      <button class="btn main" data-a="close">${fromBook ? 'Back to the notebook' : paused ? `Back to ${nm(paused.who)}` : 'Close'}</button></div>`, 'dim');
  }

  /* ---------- sheets: everything that covers the scene ---------- */
  let back = null; const behind = on => { $('hud').inert = $('play').inert = on; };      // the room behind an open page is out of reach, for the keyboard as well
  /* What a screen reader calls the page that's open. */
  const NAMES = { title: 'Night at Gullwick House', map: 'House map', wrong: 'Not this time', win: 'Case solved', gadgets: 'A small reward', choice: 'The last decision', broken: 'This page won’t open' };
  const called = (name, b) => { const cu = b.querySelector('.cu-box'), h = b.querySelector('h1, h2'), text = h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; return name === 'book' ? `Notebook, ${TABS[nb.tab][0]}` : cu ? cu.getAttribute('aria-label') : name === 'intro' ? `Night ${S.night}: ${text}` : name === 'win' ? `${NAMES.win}: ${text}` : NAMES[name] || text; };
  function openSheet(name, html, cls = '', first) { Closeup.end(); Examine.drop(); if (!sheet) back = document.activeElement; const still = sheet === name, was = document.activeElement, near = still && was && was.dataset.a && `[data-a="${was.dataset.a}"]${was.dataset.v ? `[data-v="${was.dataset.v}"]` : ''}`; sheet = name; const b = $('sheet'); b.hidden = false; b.className = `${cls} s-${name}${still ? ' still' : ''}`; b.innerHTML = html; b.setAttribute('aria-label', called(name, b)); b.scrollTop = 0; b.tabIndex = -1; const same = near && b.querySelector(near); (same && !same.disabled ? same : first && matchMedia('(hover: hover)').matches && b.querySelector(first) || b).focus({ preventScroll: true }); behind(true); nudge(); tally(); }
  function closeSheet() { const stow = Examine.leave(); Closeup.end(); sheet = null; $('sheet').hidden = true; $('sheet').innerHTML = ''; behind(false); const to = back && (back.isConnected ? back : back.dataset.a && document.querySelector(`#play [data-a="${back.dataset.a}"][data-v="${back.dataset.v}"], #hud [data-a="${back.dataset.a}"]`)); if (to) to.focus({ preventScroll: true }); back = null; if (stow) stow(); nudge(); tally(); }
  const shut = '<button class="x" data-a="close" aria-label="Close">×</button>';

  function title() {
    drop(); quiet();     S = store.get(SAVE, null); document.body.classList.remove('playing'); $('hud').hidden = true; $('say').hidden = true; $('guest').innerHTML = $('spots').innerHTML = ''; $('torch').hidden = true; scene('title');
    const go = S && !['over', 'won'].includes(S.phase);
    openSheet('title', `<div class="cover"><h1>Night at <br>Gullwick House</h1><p>A storm, a stolen treasure and a house full of suspects. The answer is different every night.</p>
      <div class="menu">${go ? `<button class="btn main" data-a="resume">Continue: ${S.phase === 'choice' ? 'the last decision' : S.phase === 'gadget' ? `night ${S.night}, solved` : `night ${S.phase === 'dealt' ? S.night + 1 : S.night || 1}`}</button>` : ''}
      <button class="btn ${go ? '' : 'main'}" data-a="new">New run<small>Five nights, four thieves and one Magpie</small></button></div>
      <div class="row"><button class="link" data-a="how">How to play</button><button class="link" data-a="casebook">Casebook</button><button class="link" data-a="seed">Enter a case number</button><button class="link" data-a="prefs">Sound</button></div></div>`);
  }
  /* A new week takes the place of the one you're in the middle of, so say so first. */
  const half = () => { const s = store.get(SAVE, null); return s && !['over', 'won'].includes(s.phase) ? `<p class="warn">You’re in the middle of a week, on night ${s.night}. A new one will take its place.</p>` : ''; };
  const modes = (a, extra = '') => `<div class="modes">${Object.entries(MODES).map(([m, x]) => `<button ${extra} data-${a}="${m}"${a === 'v' ? ' data-a="new"' : ''}><b>${x.name}</b><span>${x.text}</span>${m === 'gentle' && !book.solved ? '<em>Good for a first week</em>' : ''}</button>`).join('')}</div>`;
  const startSheet = () => openSheet('start', `<div class="paper wide">${shut}<h2>How would you like to play?</h2>${half()}${modes('v')}<button class="link" data-a="tessnotes">Tess’s notes are ${prefs.notes ? 'on: a line of help while you’re finding your feet' : 'off'}. ${prefs.notes ? 'Turn them off' : 'Turn them on'}</button></div>`, 'dim');
  /* The pictures here are the ones on the shelf, so you can find the thing each rule is about. */
  const RULES = [['lens', 'Search the rooms', 'Look hard at the pictures, and press anything that catches your eye. Nothing is marked for you. Once you’ve looked at something it gets a tick.'], ['map', 'Find your way', 'The house map shows every room and who is in it. A padlock means you’ll need a key. When you’re playing against the clock, each room says how long the walk is before you set off.'], [() => Art.icon('speech'), 'Question the guests', 'Everyone tells the truth about what they saw and heard. The thief lies about where they were, and might even name a companion. Somebody else may lie too, to hide something silly.'], ['notebook', 'Pin clues together', 'In the notebook, press the pins on two clues to put them side by side, then connect them. If one proves or disproves the other, you’ll find out, and the names cross themselves off.'], ['nb-pin', 'Put it to them', 'You can ask anybody what they make of a clue. But to challenge a story, or to clear one, you need two clues that you’ve connected. Then go and put it to them. Somebody you’ve proved right may have something for you.'], ['seal', 'Make your accusation', 'Name the thief, the tool, the hiding place and, from the second night, the reason. Get it wrong and you lose a candle, but you’ll hear how many answers were right.'], ['watch', 'Mind the clock', 'Looking, asking, walking and searching all use up minutes. When the ferry leaves, the searching stops, so choose what matters.'], [() => Art.icon('mag', ''), 'Unmask the Magpie', 'Somebody is putting the thieves up to it. The fuse box in the boathouse gives away one thing about them each night, and you’ll need it on the last. Listen to the gossip, too. Now and then somebody points at the real thief, and that’s something the Magpie would never do.'], [() => Art.icon('envelope'), 'Collect your reward', 'After each solved case you can take a gadget, or let the thief talk and hear what they know.']];
  const how = () => openSheet('how', `<div class="paper wide">${shut}<h2>How to play</h2><div class="rules">${RULES.map(([p, h, t]) => `<div>${typeof p === 'string' ? Art.thing(p) : p()}<div><h3>${h}</h3><p>${t}</p></div></div>`).join('')}</div><p><b>Keys:</b> N notebook, H house, 1 to 9 ask a question, Tab to move from one thing to the next, Esc close.</p><button class="btn main" data-a="close">Got it</button></div>`);
  const seedSheet = err => openSheet('seed', `<div class="paper wide">${shut}<h2>Enter a case number</h2><p>Every run has a case number. Type a friend’s to play exactly the same five nights.</p>${half()}<form id="seedform"><input id="seedbox" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Case number" placeholder="For example GULL42">${err ? `<p class="err">${err}</p>` : ''}${modes('m')}</form></div>`, 'dim', '#seedbox');
  const prefSheet = () => openSheet('prefs', `<div class="paper small">${shut}<h2>${S && C && document.body.classList.contains('playing') ? 'Menu' : 'Sound'}</h2>${S && C && document.body.classList.contains('playing') ? `<p>Case number <b class="seed">${S.seed}</b>, night ${S.night}. ${store.ok ? 'Your game saves itself as you go.' : 'This window can’t save your game, so keep it open until you’ve finished.'}</p>` : ''}<div class="stack"><button class="btn" data-a="toggle" data-v="sound">Sound effects: ${prefs.sound ? 'on' : 'off'}</button><button class="btn" data-a="toggle" data-v="music">Music: ${prefs.music ? 'on' : 'off'}</button>${S && C && S.mode === 'timed' && document.body.classList.contains('playing') ? '<button class="btn" data-a="ease">Give me more time<small>For the rest of the week the ferry goes an hour later, and you get two more candles</small></button>' : ''}<button class="btn" data-a="tessnotes">Tess’s notes: ${prefs.notes ? 'on' : 'off'}<small>A line of help while you’re finding your feet</small></button>${document.fullscreenEnabled ? '<button class="btn" data-a="full">Full screen</button>' : ''}<button class="btn" data-a="how">How to play</button>${document.body.classList.contains('playing') ? '<button class="btn" data-a="title">Save and go to the title</button>' : ''}</div></div>`);

  function intro() {
    const tw = twists().map(t => `<li><b>${D.TWISTS[t].name}.</b> ${D.TWISTS[t].text}${t === 'ferry' && S.mode === 'gentle' ? ' Your gentler clock still gives you the extra hour on top of that.' : ''}</li>`).join('');
    const was = S.night > 1 && C.week.thieves[S.night - 2];
    const gone = was && (S.pacts.includes(was) ? `${nm(was)} ${[`has gone home with a flea in ${D.SUSPECTS[was].they === 'he' ? 'his' : 'her'} ear and a promise to behave`, 'has gone home, very quietly, and has promised to behave', `has gone home. ${cap(D.SUSPECTS[was].they)} shook your hand twice and promised to behave`][S.pacts.indexOf(was) % 3]}.` : `${nm(was)} has gone across on the ferry with the constable, still talking about a letter with a magpie’s feather on it.`);
    const t1 = [`On Saturday Lady Gullwick is selling her treasures. Until then she’s showing them to her friends, one a night, for five stormy nights. On the first night, at nine on the dot, every light in the house goes out. When they come back on, a glass case is empty.`,
      `${gone} Lady Gullwick won’t hear of cancelling. “I will not be frightened out of my own music room,” she says. “And whoever stays away tomorrow will look very guilty indeed.” So nobody dares to. The constable looks over the fuse box at seven, and finds nothing wrong with it. At nine, out go the lights.`,
      `${gone} That’s two thieves, both put up to it by somebody who signs with a magpie’s feather, and that somebody is still in the house. Lady Gullwick sits beside the case herself, until a note calls her upstairs at five to nine. Nobody will admit to writing it. The constable has nailed the fuse box shut. By nine the nails are in a neat row on the workbench, and it all goes dark.`,
      `${gone} The faces round the table keep changing, and nobody will sit with their back to a door. The constable stands guard over the fourth treasure, until his helmet goes missing. He finds it in the rain barrel, twenty minutes too late. At nine the music room goes black.`,
      `${gone} Only four guests are left. By now everybody has heard about the letters, and nobody will fall for one. If the Magpie wants the last treasure, the Magpie will have to come and take it. Lady Gullwick asks who’ll sit up with the case. All four put a hand up, so nobody trusts anybody, and nobody sits. At nine the lights go out.`][S.night - 1];
    const task = C.last ? `Tonight the thief <b>is the Magpie</b>. Find out <b>who</b>, with <b>what tool</b>, <b>where</b> it’s hidden, and <b>why</b> the Magpie did it all` : `Find out <b>who</b> took it, <b>what tool</b> they used${reasons() ? ', <b>where</b> it’s hidden and <b>why</b> they did it' : ' and <b>where</b> it’s hidden'}`;
    openSheet('intro', `<div class="paper wide"><div class="stolen">${Art.icon(C.treasure)}<small>Stolen at nine o’clock</small></div><div><p class="kick">Night ${S.night} of ${NIGHTS}</p><h2>The case of ${T()}</h2><p>${t1} Gone: ${T()}, ${D.TREASURES[C.treasure].blurb}.</p><p>${task}${timed() ? `, before the ferry leaves at <b>${clock(budget())}</b>` : ''}.</p>${tw ? `<ul class="tw">${tw}</ul>` : ''}<div class="lineup">${C.cast.map(s => `<figure><span class="ph">${Art.por(s)}</span><figcaption>${nm(s)}</figcaption></figure>`).join('')}</div><div class="go-bar"><button class="btn main" data-a="begin">Start in the music room</button></div></div></div>`);
  }
  function begin() { S.phase = 'play'; save(); closeSheet(); render(); ready.then(() => Lights.strike()); arrive(); say(Art.bust('tess'), `<h3>Tess Arkwright</h3><p>${S.night === 1 ? 'Right. The display case first. Then the rug in the hall, and then I start asking awkward questions.' : C.last ? 'Just you and me tonight, Magpie. Let’s see what my notes say about you.' : ['Here we go again. Display case first, then questions. And I want a look at that fuse box.', 'Third time. Somebody here is getting good at this, so I’d better be better.', 'Four nights, four empty cases. Fuse box, notebook, questions. In that order, if I can manage it.'][S.night - 2]}</p>`); $('say').dataset.by = 'tess'; }

  /* The house, cut open like a doll's house. js/house.js draws it. What a gadget would tell you only goes in once you own the gadget. */
  function map(dog) {
    const at = homes(), walk = timed() ? cost('move') : 0, lock = r => C.locked === r && !has('item:key'), ask = gear('biscuit') && !S.spent.biscuit && Object.keys(D.ROOMS).some(r => !lock(r) && left(r));
    const rooms = Object.keys(D.ROOMS).map(id => { const here = id === S.room, locked = lock(id); return { id, name: D.ROOMS[id].name, level: D.ROOMS[id].level, pic: Scenes.img(id), here, locked, who: at[id] && { name: nm(at[id]), pic: Art.por(at[id]) }, left: gear('glass') ? left(id) : undefined, cost: here || locked ? 0 : walk, seen: Object.entries(D.SPOTS[id]).every(([k, q]) => looked(id, k, q)), dog: dog === id }; });
    const last = walk && S.used + walk >= budget();
    openSheet('map', House.html({ rooms, close: shut, note: !walk ? 'Where next?' : last ? `<b>Walking anywhere takes ${walk}&nbsp;minutes, and the ferry leaves first.</b>` : `<span class="hm-when">It’s ${clock(now())}. </span>Walking to another room takes ${walk}&nbsp;minutes.`, count: gear('glass'), dog: ask ? `<button class="btn dog" data-a="biscuit">${Art.icon('biscuit')} Ask Biscuit where to look</button>` : '' }), 'dim');
  }
  /* From a connection in the notebook straight to the person it's about, wherever they are. */
  function seek(who) {
    const r = Object.keys(homes()).find(q => homes()[q] === who); if (!r) return toast(`${nm(who)} could be anywhere. Try the map.`); if (r === S.room) { closeSheet(); return act.talk(who); }
    go(r, () => { if (S.room !== r || sheet || talk || S.late) return; homes()[r] === who ? openTalk(who) : toast(`${nm(who)} has just gone.`); });
  }
  function go(r, then) {
    if (r === S.room) return closeSheet();
    if (C.locked === r && !has('item:key')) { Sound.play('nope'); return toast('Locked. The key must be somewhere in the house.'); }
    S.room = r; hush(); closeSheet(); Sound.play('step'); spend('move'); save(); render(); House.enter($('stage'), D.ROOMS[r].name, D.ROOMS[r].level, ready); arrive(); if (then) { const wait = () => $('stage').classList.contains('turning') ? setTimeout(wait, 80) : then(); ready.then(wait); }
  }
  function biscuit() {
    const worth = (r, id) => { const k = spotClue(r, id); return k && !has(k) ? { trait: 5, touch: 4, topic: 4, item: 4, secret: 4, mag: 3, fate: 4, grudge: 3, tone: 3, level: 3, mark: 3, size: 2, metal: 2 }[clue(k).type] || 1 : 0; }, all = r => Object.keys(D.SPOTS[r]), rank = r => all(r).reduce((n, id) => n + worth(r, id), 0);
    const best = Object.keys(D.ROOMS).filter(r => C.locked !== r || has('item:key')).sort((a, b) => rank(b) - rank(a))[0]; if (!rank(best)) return;
    const what = D.SPOTS[best][all(best).sort((a, b) => worth(best, b) - worth(best, a))[0]].label.toLowerCase();      // the best thing in the room, so he's still some use to somebody with a magnifying glass
    S.spent.biscuit = 1; save(); Sound.play('bark'); map(best); toast(best === S.room ? `Biscuit won’t budge. He’s sniffing at something right here: ${what}.` : `Biscuit pulls towards the ${D.ROOMS[best].name.toLowerCase()}. He’s after something there: ${what}.`);
  }

  /* ---------- the notebook ----------
     Six sections. The paper of a clue opens it to read; its pin puts it on the table, ready to connect with another.
     Nothing in here uses up time except thinking it over. */
  const TABS = { case: ['Case overview', 'Case'], suspects: ['Suspects', 'Suspects'], evidence: ['Evidence', 'Evidence'], links: ['Connections', 'Links'], grid: ['Possibilities', 'Options'], magpie: ['The Magpie', 'Magpie'] };
  const nbNew = () => ({ tab: 'case', a: null, b: null, res: null, who: null, read: null, sort: 'room', tray: 'all', note: null });
  let nb = nbNew();
  const wide = () => innerWidth >= 900;
  const ui = (n, cls = '') => Art.thing('nb-' + n, cls), plain = t => t.replace(/<[^>]+>/g, '').replace(/"/g, '&quot;');
  const at = t => t === undefined ? '' : clock(t), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
  const word = { '': 'Not marked', '?': 'Suspicious', x: 'Ruled out', ok: 'Confirmed' }, sign = { '': '', '?': '?', x: '✗', ok: '✓' };
  const said = k => kindOf(k) === 'said' && k.who && !['not', 'pointed'].includes(k.type);
  const proved = v => { const p = S.proof[v]; return p && p.m === (S.marks[v] || '') ? p : null; };      // marked by the evidence, and not changed since
  const option = v => { const [c, i] = v.split('.'); return c === 'who' ? { pic: Art.por(i), name: nm(i), sub: dossier(i) } : c === 'how' ? { pic: Art.icon(i), name: D.TOOLS[i].name, sub: toolSays(D.TOOLS[i]) } : c === 'where' ? { pic: Art.icon(i), name: D.HIDES[i].name, sub: cap(D.ROOMS[D.HIDES[i].room].in) } : { pic: Art.icon('why', i), name: reasons()[i].name, sub: '' }; };
  const columns = () => [['who', C.cast, C.last ? 'Who is the Magpie?' : 'Who took it?'], ['how', Object.keys(D.TOOLS), 'What did they use?'], ['where', Object.keys(D.HIDES), 'Where is it hidden?'], ...(reasons() ? [['why', Object.keys(reasons()), C.last ? 'Why did the Magpie do it?' : 'Why did they do it?']] : [])];
  function dossier(s) { const w = has(`watch:${s}`), m = w || S.met.includes(s), t = C.traits[s]; return `${cap(t.height)}, ${t.hair} hair${m ? `, ${t.hand}-handed, ${t.scent}` : ''}${w ? `, ${D.TRAITS.shoes.say[t.shoes]}` : ''}`; }
  const toolSays = v => `${v.noise === 'loud' ? 'Noisy' : 'Quiet'}, ${v.size === 'small' ? 'fits a pocket' : 'too long for a pocket'}`;

  /* Older saved games don't say when a clue was found or why a name was crossed off. Work out what can be worked out, and leave the rest blank. */
  function mend() {
    for (const k of ['when', 'proof', 'tried', 'tale', 'noted', 'prog', 'talks', 'visits', 'spoken']) S[k] = S[k] || {};
    const set = (v, m, how) => { if (!S.proof[v] && S.marks[v] === m) S.proof[v] = { m, ...how }; }, hits = {};
    for (const [id, p] of Object.entries(S.pins)) {
      const r = Case.relate(C, p.a, p.b); if (!r) continue; r.cross.forEach(c => set(c.join('.'), 'x', { by: 'link', id })); [].concat(r.lie || []).forEach(s => set(`who.${s}`, '?', { by: 'link', id }));
      if (r.strike) { if (hits[r.strike] && !S.proof[`who.${r.strike}`] && S.marks[`who.${r.strike}`] === 'x') { p.struck = 1; set(`who.${r.strike}`, 'x', { by: 'link', id }); } hits[r.strike] = 1; }
    }
    for (const id of S.known) { const k = clue(id); if (!k) continue; if (k.type === 'tool' && k.value === 'there') set(`how.${k.tool}`, 'x', { by: 'clue', id }); if (['confession', 'absent', 'not', 'pointed'].includes(k.type)) set(`who.${k.who}`, 'x', { by: 'clue', id }); if (k.type === 'caught') set(`who.${k.who}`, '?', { by: 'clue', id }); }
    for (const h of Object.keys(S.searched)) if (h === C.hide) for (const x of Object.keys(D.HIDES)) set(`where.${x}`, x === h ? 'ok' : 'x', { by: 'search', id: h }); else set(`where.${h}`, 'x', { by: 'search', id: h });
  }

  /* A connection you've made: what it means, and what it rules out. Worked out afresh each time, so it reads the same however long ago it was made. */
  /* Somebody whose story has been proved isn't the one who's lying, whatever anybody else says. */
  const truthful = s => Object.values(S.pins).some(p => { const r = Case.relate(C, p.a, p.b), t = r && r.clear && [clue(p.a).type, clue(p.b).type]; return t && t.every(q => q === 'alibi' || q === 'state') && r.cross.some(c => c[1] === s); });
  const twice = s => ` That’s two for ${nm(s)}. It wasn’t ${him(s)}.`;
  function linkOf(id) {
    const p = S.pins[id], r = p && Case.relate(C, p.a, p.b); if (!r) return null; const L = [].concat(r.lie || []), sure = L.length > 1 && L.filter(truthful), liar = sure && sure.length === 1 && L.find(s => s !== sure[0]);
    return { ...r, a: p.a, b: p.b, t: p.t, tess: p.tess, text: (liar ? r.text.replace(Case.EITHER, `${nm(sure[0])}’s story has been proved, so it’s ${nm(liar)} who’s lying. Ask ${him(liar)} about it.`) : r.text) + (p.struck ? twice(r.strike) : ''), out: [...r.cross.map(c => c.join('.')), ...(p.struck ? [`who.${r.strike}`] : [])], odd: L.filter(s => S.marks[`who.${s}`] !== 'x' && !(sure && sure.includes(s))).map(s => `who.${s}`) };
  }
  const links = () => Object.keys(S.pins).map(linkOf).filter(Boolean).reverse();
  const linked = id => links().filter(l => l.a === id || l.b === id);
  const aboutWho = (l, s) => l.out.includes(`who.${s}`) || l.odd.includes(`who.${s}`) || [l.a, l.b].some(i => clue(i).who === s);

  /* Where a clue came from, and when. */
  function source(id) {
    const k = clue(id), w = S.when[id], t = w ? ` at ${clock(w.t)}` : '';
    if (k.from === 'tip' || k.type === 'not') return `A tip from ${nm(k.by)}, kept from earlier in the week`;
    if (k.from === 'page' || (k.type === 'mag' && k.night !== S.night) || ['absent', 'pointed'].includes(k.type)) return `Kept from ${k.night && k.type !== 'pointed' ? `night ${k.night}` : 'earlier in the week'}`;
    if (k.type === 'watch') return `What you noticed${t}`;
    if (said(k)) return w ? `${nm(k.who)} told you${t}` : k.type === 'worry' && S.told.includes(k.who) ? `${nm(k.who)} told you, on an earlier night or tonight` : `${nm(k.who)} told you`;
    const r = foundIn(id); return r ? `Found ${D.ROOMS[r].in}${t}` : `Found${t || ' tonight'}`;
  }
  const foundIn = id => { const k = clue(id); return said(k) || k.type === 'watch' || k.from ? null : k.type === 'mag' && k.night !== S.night ? null : k.room || (S.when[id] || {}).r || null; };
  const GROUPS = [['The thief’s marks', ['trait', 'touch']], ['How it was done', ['mark', 'size']], ['Where it went', ['level', 'metal']], ['Letters and reasons', ['topic', 'tone', 'fate', 'grudge']], ['Rooms at nine o’clock', ['state']], ['Tools', ['tool']], ['Odd things', ['secret']], ['The Magpie', ['mag', 'absent', 'not', 'pointed']], ['In your pocket', ['item']]];
  const LABEL = { trait: 'A mark', touch: 'A mark', mark: 'The display case', size: 'Orders', metal: 'Orders', level: 'A trail', topic: 'A letter', tone: 'A letter', fate: 'A letter', grudge: 'A letter', state: 'A room', tool: 'A tool', secret: 'An odd thing', mag: 'The timer', absent: 'From your notes', not: 'From your notes', pointed: 'From your notes', item: 'In your pocket', watch: 'A guest, looked over', alibi: 'Statement', noise: 'Statement', way: 'Statement', gossip: 'Gossip', worry: 'Statement', confession: 'Statement', caught: 'Statement', firm: 'Statement' };

  /* ----- the pieces the pages are made of ----- */
  const onTable = id => nb.a === id ? 1 : nb.b === id ? 2 : 0;
  const pinBtn = (id, big) => { const n = onTable(id), t = plain(describe(clue(id)).title); return `<button class="pinit ${n ? 'on' : ''} ${big ? 'btn' : ''}" data-a="pin" data-v="${id}" aria-pressed="${!!n}" aria-label="${n ? `Take “${t}” off the table` : `Put “${t}” on the table`}" title="${n ? 'Take it off the table' : 'Put it on the table'}">${ui('pin')}${big ? `<span>${n ? 'Take it off the table' : 'Put it on the table'}</span>` : ''}</button>`; };
  const card = (id, small) => { const k = clue(id), d = describe(k), n = onTable(id), c = linked(id).length; return `<li class="clip k-${kindOf(k)} ${n ? 'on' : ''} ${small ? 'sm' : ''}">${n ? `<em class="nth">${n === 1 ? 'First clue' : 'Second clue'}</em>` : ''}<button class="rd ${nb.tab === 'evidence' && nb.read === id ? 'open' : ''}" data-a="read" data-v="${id}"><span class="ci">${icon(k)}</span><span class="ct"><b>${d.title}</b><small>${d.short}</small>${c ? `<i class="knots">${many(c, 'connection')}</i>` : ''}</span></button>${pinBtn(id)}</li>`; };
  const chip = v => { const o = option(v), m = S.marks[v] || ''; return `<button class="chip" data-a="why" data-v="${v}"><span class="cp">${o.pic}</span><span>${o.name}</span></button>`; };
  const stamp = v => { const m = S.marks[v] || ''; return !m ? '' : proved(v) ? `<span class="stamp s-${{ x: 'x', '?': 'q', ok: 'ok' }[m]}">${m === '?' ? 'Told a lie' : m === 'ok' ? v.startsWith('where') ? 'Found' : 'Proved' : v.startsWith('who') ? 'Cleared' : 'Ruled out'}</span>` : `<span class="pencil p-${{ x: 'x', '?': 'q', ok: 'ok' }[m]}">${m === '?' ? 'suspicious?' : m === 'ok' ? 'sure of it!' : 'not this one'}</span>`; };
  /* Four plain choices, for the player's own opinion. */
  const marker = v => `<div class="marker" role="group" aria-label="Your own mark">${['', '?', 'x', 'ok'].map(m => `<button class="${(S.marks[v] || '') === m ? 'on' : ''}" data-a="set" data-v="${v}.${m}" aria-pressed="${(S.marks[v] || '') === m}"><i>${sign[m] || '–'}</i>${word[m]}</button>`).join('')}</div>`;
  /* Why something is marked the way it is. */
  function because(v) {
    const m = S.marks[v] || '', p = S.proof[v], o = option(v), [col, id] = v.split('.'); if (!p) return m ? `<p>That’s your own pencil mark. Nothing you’ve found proves it yet.</p>` : '<p>Nothing you’ve found settles this one yet.</p>';
    const off = p.m !== m ? `<p class="tip">You’ve changed this mark yourself. The evidence said “${word[p.m].toLowerCase()}”.</p>` : '';
    if (p.by === 'link') { const l = linkOf(p.id); return l ? `<div class="reason"><b>${l.title}</b><p>${l.text}</p><button class="link" data-a="link" data-v="${p.id}">See the two clues</button></div>${off}` : off; }
    if (p.by === 'clue') { const d = describe(clue(p.id)); return `<div class="reason"><b>${d.title}</b><p>${d.text}</p><button class="link" data-a="read" data-v="${p.id}">Read the clue</button></div>${off}`; }
    if (p.by === 'tried') return `<p>You said so in front of everybody, and none of it was right.</p>${off}`;
    if (p.by === 'search') return `<p>${m === 'ok' ? `You looked inside and there it was: ${T()}.` : p.id === id ? 'You searched every inch of it and found nothing.' : `You found ${T()} somewhere else.`}</p>${off}`;
    return `<p>The Lie-Spotter’s Guide says ${nm(id)} was telling the truth.</p>${off}`;
  }
  /* One clue, full size. */
  function detail(id) {
    const k = clue(id), d = describe(k), L = linked(id), other = l => l.a === id ? l.b : l.a, near = foundIn(id), tied = new Set(L.map(other));
    const kin = S.known.filter(i => i !== id && !tied.has(i) && (k.who ? clue(i).who === k.who : near && foundIn(i) === near)).slice(0, 5);
    return `<article class="full"><p class="exhibit"><span>${LABEL[k.type]}</span><span>No. ${S.known.indexOf(id) + 1}</span></p><div class="shot ${/por/.test(icon(k)) ? 'face' : ''}">${icon(k)}${ui('tape', 'tape')}</div><h2>${d.title}</h2><p class="src">${source(id)}</p><p class="${said(k) ? 'typed' : 'body'}">${d.text}</p><p class="margin">${d.short}</p>${pinBtn(id, 1)}${examined(k) ? `<button class="again" data-a="examine" data-v="${id}">Look at it again</button>` : ''}
      ${L.length ? `<h3>Connected to</h3><ul class="rel">${L.map(l => `<li><button data-a="link" data-v="${l.id}"><span class="cp">${icon(clue(other(l)))}</span><span><b>${describe(clue(other(l))).title}</b><small>${l.title}</small></span></button></li>`).join('')}</ul>` : ''}
      ${kin.length ? `<h3>${k.who ? `Also about ${nm(k.who)}` : 'From the same room'}</h3><ul class="rel">${kin.map(i => `<li><button data-a="read" data-v="${i}"><span class="cp">${icon(clue(i))}</span><span><b>${describe(clue(i)).title}</b><small>${describe(clue(i)).short}</small></span></button></li>`).join('')}</ul>` : ''}</article>`;
  }

  /* ----- the six sections: each gives a left page and a right page ----- */
  /* Loose ends, using only what's already in the notebook. */
  function questions() {
    const q = [], add = (t, a, v) => q.push(`<li><button data-a="${a}" data-v="${v}">${t}</button></li>`), L = links(), out = s => S.marks[`who.${s}`] === 'x', inn = r => D.ROOMS[r].in, the = r => D.ROOMS[r].the, open = id => !has(`confront:${id}`), pairs = L.filter(l => l.odd.length === 2);
    for (const l of pairs) { const [x, y] = l.odd.map(v => v.slice(4)); if (open(x) && open(y)) add(`${nm(x)} and ${nm(y)} can’t both be right. Which of them is lying?`, 'link', l.id); }
    for (const s of C.cast) { if (S.lies[s] && open(s) && !out(s) && !pairs.some(l => l.odd.includes(`who.${s}`))) add(`Why did ${nm(s)} lie about where ${D.SUSPECTS[s].they} was?`, 'suspect', s); if (has(`confront:${s}`) && clue(`confront:${s}`).type === 'caught') add(`What is ${nm(s)} hiding?`, 'suspect', s); }
    for (const s of C.cast) { const p = Dialogue.menu(C, S, s).put.find(x => x.link); if (p && q.length < 4) add(p.kind === 'holds' || p.kind === 'notme' ? `What will ${nm(s)} tell you, now that you’ve proved ${D.SUSPECTS[s].they === 'he' ? 'his' : 'her'} innocence?` : `What does ${nm(s)} say to what you’ve pieced together?`, 'link', p.link); }
    if (has('item:code') && !S.solved.code) add('Which three numbers open the locked drawer?', 'read', 'item:code'); if (C.puzzles.piano && S.tinkered && S.tinkered.piano && !has('item:sheet') && !S.solved.piano) add('Where’s the page of music that belongs on the piano?', 'tab', 'evidence'); if (has('item:sheet') && !S.solved.piano) add('What happens when somebody plays that page of music?', 'read', 'item:sheet');
    if (C.locked) { if (!has('item:key')) add(`${cap(the(C.locked))} is locked. Where’s the key?`, 'tab', 'evidence'); else if (!S.known.some(i => S.when[i] && S.when[i].r === C.locked)) add(`What’s behind the locked door of ${the(C.locked)}?`, 'read', 'item:key'); }
    if (!has('mark')) add('How did the thief open the display case?', 'tab', 'evidence'); if (!has('level')) add('Which way did the thief run?', 'tab', 'evidence');
    for (const i of S.known) if (clue(i).type === 'state' && clue(i).value === 'passed' && !linked(i).length) add(`Who was in and out of ${the(clue(i).room)} soon after nine?`, 'read', i);
    if (!S.solved.wires) add('What’s been done to the fuse box in the boathouse?', 'tab', 'magpie');
    const quiet = C.cast.filter(s => !has(`alibi:${s}`)); if (quiet.length) add(quiet.length === C.cast.length ? 'Where was everybody at nine o’clock?' : `Where ${quiet.length === 1 ? 'was' : 'were'} ${quiet.length > 3 ? `the other ${quiet.length} guests` : list(quiet.map(nm), 'and')} at nine o’clock?`, 'suspect', quiet[0]);
    const gone = S.known.filter(i => clue(i).type === 'tool' && clue(i).value === 'gone' && S.marks[`how.${clue(i).tool}`] !== 'x'); if (gone.length) add(`Who has ${list(gone.map(i => D.TOOLS[clue(i).tool].a.replace(/^an? /, 'the ')), 'and')}?`, 'read', gone[0]);
    return q.slice(0, 7);
  }
  function pageCase() {
    const t = D.TREASURES[C.treasure], late = S.known.filter(i => S.when[i]).slice(-3).reverse(), n = links().length, clear = C.cast.filter(s => S.marks[`who.${s}`] === 'x').length, q = questions();
    const goal = ([c, ids, ask]) => { const sure = ids.find(i => S.marks[`${c}.${i}`] === 'ok'), left = ids.filter(i => S.marks[`${c}.${i}`] !== 'x'), one = sure || (left.length === 1 && left[0]); return `<li class="${one ? 'done' : ''}"><button data-a="tab" data-v="grid"><b>${ask}</b><small>${one ? `${sure ? 'You’re sure of this one' : 'Only one left'}: ${option(`${c}.${one}`).name}` : left.length ? `${left.length} of ${ids.length} still possible` : 'You’ve crossed off everything. Something must be wrong.'}</small><span class="tally" aria-hidden="true">${ids.map(i => `<i class="${{ x: 't-x', ok: 't-ok', '?': 't-q' }[S.marks[`${c}.${i}`]] || ''}"></i>`).join('')}</span></button></li>`; };
    return [`<p class="kick">Night ${S.night} of ${NIGHTS}</p><h2>The case of ${T()}</h2><div class="stolenpic"><div class="shot">${Art.icon(C.treasure)}${ui('tape', 'tape')}</div><div><p class="typed">${cap(T())}, ${t.blurb}. Stolen from the display case in the music room at nine o’clock.</p><span class="stamp ${S.searched[C.hide] ? 's-ok' : 's-x'}">${S.searched[C.hide] ? 'Found' : 'Missing'}</span></div></div>
      ${twists().length ? `<h3>Tonight</h3>${twists().map(x => `<p class="body"><b>${D.TWISTS[x].name}.</b> ${D.TWISTS[x].text}</p>`).join('')}` : ''}
      <h3>So far</h3><p class="body">${many(S.known.length, 'clue')}, ${many(n, 'connection')} and ${many(clear, 'guest')} ruled out. It’s ${clock(now())}${timed() ? S.late ? ', and the ferry is leaving' : `, and the ferry leaves at ${clock(budget())}` : ''}.</p>
      ${S.gadgets.length ? `<h3>In your pockets</h3><ul class="pockets">${S.gadgets.filter(g => !D.GADGETS[g].once).map(g => `<li>${Art.icon({ shoes: 'quiet' }[g] || g)}<span><b>${D.GADGETS[g].name}</b><small>${S.spent[g] ? 'Used tonight' : D.GADGETS[g].text}</small></span></li>`).join('')}</ul>` : ''}
      ${late.length ? `<h3>Latest finds</h3><ul class="clips">${late.map(i => card(i, 1)).join('')}</ul>` : ''}`,
    `<h2>What you need to find out</h2><ul class="goals">${columns().map(goal).join('')}</ul><h3>Still puzzling you</h3>${q.length ? `<ul class="asking">${q.join('')}</ul>` : '<p class="body">Nothing. Every loose end is tied up. It might be time to accuse somebody.</p>'}${ui('flower', 'flower')}`];
  }
  function pageSuspects() {
    const s = C.cast.includes(nb.who) ? nb.who : C.cast[0], V = D.SUSPECTS[s], t = C.traits[s], w = has(`watch:${s}`), m = w || S.met.includes(s), v = `who.${s}`, q = '<i class="unk">Not known yet</i>', L = links().filter(l => aboutWho(l, s)), says = ['alibi', 'heard', 'worry', 'confront'].map(x => `${x}:${s}`).filter(has), head = { alibi: 'Where they were at nine', heard: 'What they noticed', worry: 'What’s on their mind', confront: 'When you asked again' };
    const hintAt = S.known.filter(i => clue(i).type === 'gossip' && clue(i).about === s && clue(i).who !== s);
    const row = (a, b) => `<tr><th>${a}</th><td>${b || q}</td></tr>`;
    return [`<h2>The guests</h2><ul class="faces">${C.cast.map(x => `<li class="${x === s ? 'on' : ''} ${S.marks[`who.${x}`] === 'x' ? 'out' : ''}"><button data-a="suspect" data-v="${x}" aria-pressed="${x === s}"><span class="photo">${Art.por(x)}</span><b>${nm(x)}</b><small>${D.SUSPECTS[x].role}</small>${stamp(`who.${x}`)}</button></li>`).join('')}</ul>`,
    `<article class="dossier"><div class="top"><span class="photo big">${Art.bust(s)}${ui('clip', 'paperclip')}</span><div><p class="kick">${V.role}</p><h2>${V.name}</h2>${stamp(v)}<table>${row('Height', cap(t.height))}${row('Hair', cap(t.hair))}${row('Hand', m && cap(`${t.hand}-handed`))}${row('Smells of', m && cap(t.scent))}${row('Shoes', w && cap(D.TRAITS.shoes.say[t.shoes]))}</table></div></div>
      <h3>Statements</h3>${says.length ? `<ul class="slips">${says.map(i => `<li><button class="rd" data-a="read" data-v="${i}"><small>${head[i.split(':')[0]]}${S.when[i] ? ` <i>told you at ${clock(S.when[i].t)}</i>` : ''}</small><span class="typed">${describe(clue(i)).text}</span></button>${pinBtn(i)}</li>`).join('')}</ul>` : `<p class="body">${V.name} hasn’t told you anything yet.</p>`}${heard(s).length ? `<button class="again" data-a="history" data-v="${s}">Read the conversation from the start</button>` : ''}
      ${w ? '' : `<p class="margin">Look ${him(s)} over: hands, shoes, scent</p>`}${w ? `<ul class="clips one">${card(`watch:${s}`, 1)}</ul>` : ''}
      ${hintAt.length ? `<p class="body">${list(hintAt.map(i => nm(clue(i).who)), 'and')} pointed a finger at ${him(s)}.</p>` : ''}
      <h3>Is it ${him(s)}?</h3>${because(v)}${marker(v)}
      ${L.length ? `<h3>What you’ve worked out</h3><ul class="made">${L.map(made).join('')}</ul>` : ''}</article>`];
  }
  const made = l => `<li><button data-a="link" data-v="${l.id}"><span class="two"><span class="cp">${icon(clue(l.a))}</span><span class="cp">${icon(clue(l.b))}</span></span><span><b>${l.title}</b><small>${describe(clue(l.a)).title} + ${describe(clue(l.b)).title}${l.out.length ? `. Rules out ${list([...l.out.slice(0, 3).map(v => option(v).name), ...(l.out.length > 3 ? [`${l.out.length - 3} more`] : [])], 'and')}` : ''}</small></span></button></li>`;
  function pageEvidence() {
    const ids = S.known.filter(i => ['found', 'tools', 'items'].includes(kindOf(clue(i))) || ['not', 'pointed'].includes(clue(i).type) || clue(i).from), rooms = [...Object.keys(D.ROOMS).map(r => [D.ROOMS[r].name, ids.filter(i => foundIn(i) === r)]), ['Kept from earlier nights', ids.filter(i => !foundIn(i))]], kinds = GROUPS.map(([n, t]) => [n, ids.filter(i => t.includes(clue(i).type))]);
    const got = (nb.sort === 'room' ? rooms : kinds).filter(g => g[1].length); if (!ids.includes(nb.read)) nb.read = ids.length ? ids[ids.length - 1] : null;
    return [`<div class="bar"><h2>Evidence</h2><div class="pick" role="group" aria-label="Sort the evidence">${[['room', 'By room'], ['kind', 'By kind']].map(([k, n]) => `<button class="${nb.sort === k ? 'on' : ''}" data-a="sort" data-v="${k}" aria-pressed="${nb.sort === k}">${n}</button>`).join('')}</div></div>${got.length ? got.map(([n, L]) => `<h3>${n}</h3><ul class="clips">${L.map(i => card(i)).join('')}</ul>`).join('') : '<p class="empty">Nothing here yet. Go and be nosy.</p>'}`,
      nb.read ? detail(nb.read) : '<p class="empty">The things you find go here, with where and when you found them.</p>'];
  }
  /* The table: two clues side by side, the string between them, and everything worked out so far. */
  const slot = n => { const id = n === 1 ? nb.a : nb.b, k = id && clue(id), d = k && describe(k); return k ? `<div class="slot full${n}"><em class="nth">${n === 1 ? 'First clue' : 'Second clue'}</em>${ui('pin', 'pp')}<button class="off" data-a="pin" data-v="${id}" aria-label="Take “${plain(d.title)}” off the table">×</button><span class="ci">${icon(k)}</span><b>${d.title}</b><small>${source(id)}</small><p class="${said(k) ? 'typed' : 'body'}">${d.text}</p></div>` : `<div class="slot none"><em class="nth">${n === 1 ? 'First clue' : 'Second clue'}</em><p>${n === 1 ? 'Press the pin on any clue to put it here.' : nb.a ? 'Now pin the clue you want to compare it with.' : ''}</p></div>`; };
  const pairId = () => nb.a && nb.b ? [nb.a, nb.b].sort().join('+') : null;
  /* Why two clues that sound as if they belong together don't. A sensible try deserves a reason, and the reason says what would work. */
  function almost(a, b) {
    const two = (x, y) => a.type === x && b.type === y ? [a, b] : a.type === y && b.type === x ? [b, a] : null, letter = k => ['tone', 'fate', 'grudge'].includes(k.type), the = r => D.ROOMS[r].the; let p;
    if ((p = two('alibi', 'state'))) return `${nm(p[0].who)} says ${D.SUSPECTS[p[0].who].they} was ${D.ROOMS[p[0].room].in}, but this is about ${the(p[1].room)}. To test a story, find out what ${the(p[0].room)} was like at nine.`;
    if (a.type === 'alibi' && b.type === 'alibi') return `${nm(a.who)} and ${nm(b.who)} don’t mention each other, so one story can’t test the other. A room can, though.`;
    if ((p = letter(a) ? [a, b] : letter(b) ? [b, a] : null) && p[1].type === 'worry') return `This only says how the Magpie went about it, not what ${nm(p[1].who)} was afraid of or hoping for. A worry needs a clue with a feather pinned to it: a bill, a photograph or a date.`;
    if ((p = two('alibi', 'trait')) || (p = two('alibi', 'watch'))) return p[1].type === 'watch' && p[1].who !== p[0].who ? 'These are about two different guests.' : 'What somebody looks like doesn’t show where they were. Test a story against its room, and a mark against a guest you’ve looked over.';
    if ((p = two('trait', 'worry'))) return `A mark goes with what a guest looks like, not with what’s on their mind. Look ${nm(p[1].who)} over, and compare it with that.`;
    if (a.type === 'watch' && b.type === 'watch') return 'That’s what two guests look like. Now you need something the thief left behind to compare them with.';
    if (a.type === 'worry' && b.type === 'worry') return 'Two worries, and either would do. You need a clue that says which kind of trouble the thief was in.';
    if (a.type === 'state' && b.type === 'state') return 'Two rooms at nine o’clock. Somebody has to say they were in one of them before it proves anything.';
    if (a.type === 'tool' && b.type === 'tool') return 'Two tools, but nothing about how the glass was cut. Compare each of them with the display case.';
    if ((p = two('alibi', 'noise') || two('alibi', 'way'))) return `What ${nm(p[1].who)} heard can only test ${nm(p[1].who)}’s own story.`;
    if ((p = a.type === 'gossip' ? [a, b] : b.type === 'gossip' ? [b, a] : null)) return `That’s ${nm(p[0].who)} talking about ${nm(p[0].about)}. Talk only goes with something about one of those two, and even then it isn’t proof.`;
    const on = k => ({ alibi: 'where a guest was', watch: 'what a guest looks like', worry: 'what’s on a guest’s mind' })[k.type] || Guide.about(k), x = on(a), y = on(b); return x && y && x !== y ? `One tells you about ${x}, the other about ${y}. Clues fit together when they answer the same question.` : 'Not yet, anyway. Try swapping one of them.';
  }
  const ready2 = () => pairId() && !linkOf(pairId()) && !S.tried[pairId()];      // two clues on the table, and nothing tried yet: the button to join them is in the bar, where it can't scroll away
  /* Who this ought to be put to. A connection is only half of it: the other half is what they say. */
  const putTo = id => { const L = C.cast.filter(s => { const k = Dialogue.bears(C, S, s, linkOf(id)), p = Dialogue.menu(C, S, s).put; return k && (p.some(x => x.link === id) || ['confront', 'secret'].includes(k) && p.some(x => x.id === 'confront')); }); return L.length && !S.late ? `<div class="hit put"><b>Put it to them:</b>${L.map(s => { const r = Object.keys(homes()).find(q => homes()[q] === s); return `<button class="goto" data-a="seek" data-v="${s}"><span class="cp">${Art.por(s)}</span><span>${nm(s)}<i>${r === S.room ? 'right here' : r ? D.ROOMS[r].in.replace(/^./, c => c.toLowerCase()) : 'somewhere in the house'}</i></span>${r === S.room ? '' : mins('move')}</button>`; }).join('')}</div>` : ''; };
  function table() {
    const id = pairId(), l = id && linkOf(id), f = nb.res, bad = id && !l && S.tried[id], fresh = f && f.fresh;
    const seen = v => v.map(chip).join('');
    const verdict = l ? `<div class="verdict yes ${fresh ? 'fresh' : ''}" role="status"><p class="kick">${fresh ? l.tess && fresh === 2 ? 'Tess spots it' : l.lie || /^(Not |They can’t)|doesn’t match$/.test(l.title) ? 'They don’t agree' : l.out.length || / fits$/.test(l.title) ? 'They fit together' : 'You put them side by side' : `You connected these${l.t === undefined ? ' earlier' : ` at ${clock(l.t)}`}`}</p><h3>${l.title}</h3><p>${l.text}</p>${l.out.length ? `<div class="hit"><b>Ruled out:</b>${seen(l.out)}</div>` : ''}${l.odd.length ? `<div class="hit odd"><b>Now suspicious:</b>${seen(l.odd)}</div>` : ''}${putTo(id)}${l.out.length + l.odd.length ? '' : '<p class="tip">This doesn’t cross anything off by itself.</p>'}<button class="btn" data-a="clear">Clear the table</button></div>`
      : bad ? `<div class="verdict no ${fresh ? 'fresh' : ''}" role="status"><h3>${fresh ? 'Nothing there' : 'You’ve tried these two'}</h3><p>${fresh ? `You can’t see how “${describe(clue(nb.a)).title}” and “${describe(clue(nb.b)).title}” fit together. ` : 'Nothing came of it. '}${almost(clue(nb.a), clue(nb.b))}</p><button class="btn" data-a="clear">Clear the table</button></div>`
      : id ? '<div class="verdict ask"><p>Does one of these prove the other, or prove it wrong?</p><button class="btn" data-a="clear">Clear the table</button></div>'
      : f && f.title ? `<div class="verdict no" role="status"><h3>${f.title}</h3><p>${f.text}</p></div>` : '<p class="tip">A story and a room, a mark and a guest you’ve looked over, a worry and a clue with a feather pinned to it: put two together and see if one settles the other. Trying costs no time.</p>';
    const str = l ? `<svg class="yarn ${fresh ? 'draw' : ''}" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path class="sh" pathLength="1" d="M25 5Q50 22 75 5"/><path pathLength="1" d="M25 4Q50 20 75 4"/></svg>` : bad && fresh ? '<svg class="yarn snap" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M25 4Q50 20 75 4"/></svg>' : '';
    return `<div class="table ${l ? 'tied' : ''}">${slot(1)}${slot(2)}${str}</div>${verdict}`;
  }
  const TRAY = { all: 'Everything', found: 'Found', said: 'Statements', people: 'Guests', tools: 'Tools' };
  function pageLinks() {
    const show = S.known.filter(i => kindOf(clue(i)) !== 'items' && (nb.tray === 'all' || kindOf(clue(i)) === nb.tray)).reverse(), rank = i => ({ gossip: 2, tool: 1 }[clue(i).type] || 0); show.sort((x, y) => rank(x) - rank(y)); const L = links();
    return [`<h2>Your clues</h2><div class="pick" role="group" aria-label="Which clues to show">${Object.entries(TRAY).map(([k, n]) => `<button class="${nb.tray === k ? 'on' : ''}" data-a="tray" data-v="${k}" aria-pressed="${nb.tray === k}">${n}</button>`).join('')}</div><ul class="clips">${show.map(i => card(i, 1)).join('') || '<li class="empty">Nothing here yet. Go and be nosy.</li>'}</ul>`,
      `<h2>On the table</h2>${table()}<h3>Worked out so far</h3>${L.length ? `<ul class="made">${L.map(made).join('')}</ul>` : '<p class="body">Nothing yet. Every connection you make is written down here, so you can come back and see why a name was crossed off.</p>'}`];
  }
  /* Half a reason. Say what the other half would look like. */
  const halfway = () => { const t = x => S.known.some(i => clue(i).type === x); if (!reasons() || C.last || t('tone') === t('topic')) return ''; const k = S.known.map(clue).find(x => ['tone', 'topic'].includes(x.type)); return `<p class="tip">${k.type === 'tone' ? `You know the thief was ${k.value === 'threat' ? 'threatened' : 'promised something'}, but not what it was about. Look for a bill, a photograph or a date with a feather pinned to it.` : `You know ${D.TOPIC[k.value].list.replace('The thief', 'the thief')}, but not whether it was a threat or a promise. Look for the Magpie’s letter.`}</p>`; };
  function pageGrid() {
    const cell = v => { const o = option(v), m = S.marks[v] || '', p = proved(v); return `<li class="m-${{ '': 'none', x: 'x', '?': 'q', ok: 'ok' }[m]} ${p ? 'ink' : 'own'}"><button class="body" data-a="why" data-v="${v}"><span class="cp">${o.pic}</span><span><b>${o.name}</b>${o.sub ? `<small>${o.sub}</small>` : ''}${stamp(v)}</span></button><button class="box" data-a="mark" data-v="${v}" aria-label="${o.name}: ${word[m].toLowerCase()}${p ? ', by the evidence. See why' : '. Change your mark'}">${sign[m]}</button></li>`; };
    const [who, how, where, y] = columns(), group = g => g ? `<h3>${g[2]}</h3><ul class="grid g-${g[0]}">${g[1].map(i => cell(`${g[0]}.${i}`)).join('')}</ul>` : '';
    return [`<h2>Possibilities</h2><div class="legend"><p><span class="stamp s-x">Ruled out</span> in ink: the evidence proves it</p><p><span class="pencil p-q">suspicious?</span> in pencil: your own idea</p></div>${group(who)}${group(how)}`, `${group(where)}${group(y)}${halfway()}${y ? '' : '<p class="tip">Nobody needs to know why on the first night.</p>'}<p class="body">Press a name to see why it’s marked. Press its box to change your own mark.</p>${S.phase === 'play' ? '<button class="btn main" data-a="accuse">Make your accusation</button>' : ''}`];
  }
  /* What the week has turned up about whoever is behind it all. */
  function pageMagpie() {
    const w = C.week, b = Case.magpieBoard(C, S.facts, S.met), says = { caught: o => `Caught on night ${o.night}. Took orders, didn’t give them.`, away: (o, s) => `${w.who[s].place === 'staff' ? `Had night ${o.night} off` : `Wasn’t here on night ${o.night}`}, so couldn’t have wound the timer.`, word: () => 'Cleared by a thief who talked.', pointed: o => `Pointed at the real thief on night ${o.night}. The Magpie would never do that.`, mark: o => `Doesn’t match: ${D.TIMER[o.trait].short(w.who[w.magpie][o.trait]).replace('The Magpie', 'the Magpie')}.` };
    const fact = (ic, top, text, cls = '') => `<li class="${cls}"><span class="cp">${ic}</span><span><b>${text}</b><small>${top}</small></span></li>`, stampAt = f => S.noted[f] && S.noted[f].t !== undefined ? `, ${clock(S.noted[f].t)}` : '';
    const isTip = (a, n) => n > S.night || (S.facts.some(f => f.startsWith(`sign:${a}:`)) && !(S.night === 5 && n === 5 && S.solved.wires));
    const got = w.timers.map((a, i) => { const v = w.who[w.magpie][a], n = i + 1, tip = isTip(a, n); return S.facts.includes('mag:' + a) ? fact(tip ? Art.icon('letter') : Art.icon('timer_' + a, v), tip ? 'A tip from a thief' : `The timer from night ${n}${stampAt('mag:' + a)}`, D.TIMER[a].short(v)) : ''; }).join('');
    const G = D.GRAND[w.grand], more = (S.facts.includes('hint:fate') ? fact(Art.icon('wedge', G.fate), 'Folded under the timer on night 4', D.WEDGE[G.fate].short) : '') + (S.facts.includes('tip:grudge') ? fact(Art.icon('letter'), 'A tip from a thief', D.GRUDGE[G.grudge].short) : '');
    const night = n => {
      if (n > S.night) return `<li class="later"><b class="nn">Night ${n}</b></li>`;
      const c = w.nights[n], past = n < S.night || ['gadget', 'dealt', 'choice', 'won'].includes(S.phase), th = past && (n < 5 ? w.thieves[n - 1] : w.magpie), a = w.timers[n - 1], f = 'mag:' + a, tale = S.tale[n], L = [];
      if (S.facts.includes(f) && !isTip(a, n)) L.push(`The timer in the fuse box: ${D.TIMER[a].short(w.who[w.magpie][a]).replace('The Magpie', 'the Magpie')}${stampAt(f)}.`); else L.push(n === S.night && !past ? 'You haven’t opened the fuse box yet.' : 'You never opened the fuse box.');
      if (th && S.pacts.includes(th)) { const x = w.talk[n], sg = S.facts.find(q => q.startsWith('sign:') && q.endsWith(':' + th)); L.push(`${nm(th)} talked. ${sg ? `${D.TIMER[sg.split(':')[1]].short(w.who[w.magpie][sg.split(':')[1]])}.` : x && x.not ? `It isn’t ${nm(x.not)}.` : x && x.grudge ? 'You know what the Magpie has against Lady Gullwick.' : `${cap(D.SUSPECTS[th].they)} knew something about the next theft.`}`); }
      for (const s of Object.keys(D.SUSPECTS)) if (S.facts.includes(`pointed:${s}:${n}`)) L.push(`${nm(s)} dropped a hint about ${nm(th)}, and it was right.`);
      if (S.sealed && S.sealed.night === n) L.push('You sealed a name in an envelope.');
      return `<li><b class="nn">Night ${n}</b><span class="cp">${Art.icon(c.treasure)}</span><div><b>${cap(D.TREASURES[c.treasure].name)}</b><p>${th ? `Stolen by ${nm(th)}, and found again${tale ? ` after ${many(tale.clues, 'clue')} and ${many(tale.links, 'connection')}` : ''}.` : S.searched[C.hide] && n === S.night ? 'You’ve found it. Now for the thief.' : 'Still missing.'}</p>${L.map(x => `<p>${x}</p>`).join('')}</div>${th ? `<span class="photo">${Art.por(th)}</span>` : ''}</li>`;
    };
    const seal = S.sealed ? `<div class="sealed">${Art.icon('envelope')}<p><b>Sealed on night ${S.sealed.night}</b>There’s a name inside. You’ll open it when it’s all over.</p></div>`
      : S.night < 3 || C.last ? `<div class="sealed none">${Art.icon('envelope')}<p><b>An empty envelope</b>${C.last ? 'You never wrote a name down, and it’s too late to be clever now.' : 'From the third night you can write down who you think the Magpie is, and seal it.'}</p></div>` : `<div class="sealed none">${Art.icon('envelope')}<p><b>${nb.hunch ? `Seal ${nm(nb.hunch)}’s name in the envelope?` : 'Got a hunch?'}</b>${nb.hunch ? 'Once it’s sealed you can’t change your mind.' : `Write down a name, seal it in the envelope, and open it when it’s all over. You only get one${S.night === 4 ? ', and tonight is your last chance' : ''}.`}</p></div><div class="hunch">${nb.hunch ? `<button data-a="seal" data-v="${nb.hunch}">Seal it</button><button data-a="hunch" data-v="">Not yet</button>` : b.left.map(s => `<button data-a="hunch" data-v="${s}">${nm(s)}</button>`).join('')}</div>`;
    const board = Object.keys(D.SUSPECTS).sort((x, y) => !!b.out[x] - !!b.out[y]);
    return [`${ui('feather', 'feather')}<h2>The Magpie</h2><p class="body">Somebody in this house slips a letter into a coat pocket, wires a timer to the fuse box and lets another guest take the blame. They sign with a magpie’s feather.</p><h3>The week so far</h3><ol class="week">${[1, 2, 3, 4, 5].map(night).join('')}</ol><h3>Your prediction</h3>${seal}`,
      `<h2>What you know</h2>${got || more ? `<ul class="facts">${got}${more}</ul>` : '<p class="body">Nothing yet. The fuse box in the boathouse gives away one thing about the Magpie every night.</p>'}<h3>Who could it be?</h3><ul class="board">${board.map(s => { const o = b.out[s]; return `<li class="${o ? 'no' : ''}"><span class="photo">${Art.por(s)}</span><span><b>${nm(s)}</b><small>${o ? says[o.why](o, s) : S.met.includes(s) ? `${D.SUSPECTS[s].role}. ${cap(w.who[s].height)}, ${w.who[s].hair} hair, ${w.who[s].hand}-handed, ${w.who[s].scent}` : `${D.SUSPECTS[s].role}. You haven’t looked them over yet.`}</small></span></li>`; }).join('')}</ul>`];
  }
  function seal(s) { if (S.sealed || S.night < 3 || C.last) return; S.sealed = { who: s, night: S.night }; Sound.play('paper'); save(); notebook(); toast('Sealed. No peeking.'); }

  /* ----- putting the book together ----- */
  const PAGES = { case: pageCase, suspects: pageSuspects, evidence: pageEvidence, links: pageLinks, grid: pageGrid, magpie: pageMagpie };
  let shown = {};
  function notebook(o = {}) {
    const el = document.activeElement, key = el && el.dataset && el.dataset.a && el.closest('#sheet') ? [el.dataset.a, el.dataset.v || ''] : null, was = shown, tops = {}, hit = [press.b, el].find(e => e && e.isConnected && e.dataset && e.dataset.a === 'pin' && e.closest('.clip')), held = hit && [hit.dataset.v, hit.getBoundingClientRect().top]; document.querySelectorAll('.nb [data-keep]').forEach(e => { tops[e.dataset.keep] = e.scrollTop; });
    for (const k of ['a', 'b', 'read']) if (nb[k] && !has(nb[k])) nb[k] = null; if (!nb.a && nb.b) { nb.a = nb.b; nb.b = null; }
    const [L, R] = PAGES[nb.tab](), turn = sheet === 'book' && was.tab !== nb.tab, mini = (id, n) => id ? `<button class="mini on" data-a="read" data-v="${id}" aria-label="${n === 1 ? 'First' : 'Second'} clue: ${plain(describe(clue(id)).title)}. Read it">${ui('pin', 'pp')}<span class="cp">${icon(clue(id))}</span><span><i>${n === 1 ? 'First clue' : 'Second clue'}</i><b>${describe(clue(id)).title}</b></span></button><button class="off" data-a="pin" data-v="${id}" aria-label="Take it off the table">×</button>` : '';
    const note = nb.note && (nb.note.clue ? detail(nb.note.clue) : (() => { const v = nb.note.cell, q = option(v); return `<article class="full"><div class="cellhead"><span class="cp">${q.pic}</span><div><h2>${q.name}</h2>${q.sub ? `<p class="src">${q.sub}</p>` : ''}${stamp(v)}</div></div>${because(v)}<h3>Your own mark</h3>${marker(v)}</article>`; })());
    openSheet('book', `<div class="nb t-${nb.tab} ${turn ? 'turn' : ''}"><nav class="index" aria-label="Notebook sections">${Object.entries(TABS).map(([k, [n, s]]) => `<button class="i-${k} ${nb.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}" aria-label="${n}" ${nb.tab === k ? 'aria-current="page"' : ''}><span class="ln">${n}</span><span class="sn">${s}</span></button>`).join('')}</nav>${shut}
      <div class="leather"><div class="pages" data-keep="p"><section class="pg l" data-keep="l"><div class="in">${L}</div></section><section class="pg r" data-keep="r"><div class="in">${R}</div></section></div></div>
      <p class="tess-in" role="status" hidden></p>
      <div class="desk ${nb.a ? 'has' : ''}"><div class="held">${nb.a ? mini(nb.a, 1) + (nb.b ? mini(nb.b, 2) : '<span class="wait">Pin a second clue to compare them.</span>') + (nb.tab !== 'links' ? '<button class="btn main" data-a="compare">Compare</button>' : ready2() ? '<button class="btn main" data-a="connect">Connect these two</button>' : '') : `<span class="wait">${ui('pin', 'pp')} Press the pin on a clue to put it on the table.</span>`}</div>${S.late ? '' : `<button class="btn think" data-a="think">Think it over ${mins('think')}</button>`}</div>
      ${note ? `<div class="over" data-a="unread"></div><div class="overpage" role="dialog" aria-label="${nb.note.clue ? plain(describe(clue(nb.note.clue)).title) : 'Your reasons'}"><button class="x" data-a="unread" aria-label="Close">×</button><div class="in" data-keep="n${nb.note.clue || nb.note.cell}">${note}</div></div>` : ''}</div>`, 'dim');
    if (!turn) document.querySelectorAll('.nb [data-keep]').forEach(e => { const k = e.dataset.keep; if (k in tops && !(k === 'r' && (was.read !== nb.read || was.who !== nb.who))) e.scrollTop = tops[k]; });
    shown = { tab: nb.tab, read: nb.read, who: nb.who, note: !!nb.note };
    const to = o.to && document.querySelector(o.to); if (to && !(wide() && o.narrow)) to.scrollIntoView({ block: o.near ? 'nearest' : 'start' });
    const f = nb.note && !was.note ? document.querySelector('.overpage .x') : key && [...document.querySelectorAll('#sheet [data-a]')].find(e => e.dataset.a === key[0] && (e.dataset.v || '') === key[1]); if (f) f.focus({ preventScroll: true });
    if (held && !to && !turn && !nb.note) { const now = document.querySelector(`.nb .clip [data-a=pin][data-v="${held[0]}"]`), box = now && [...document.querySelectorAll('.nb .pages, .nb .pg')].find(e => e.contains(now) && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (box) box.scrollTop += now.getBoundingClientRect().top - held[1]; }      // the clue just pinned stays under the finger, whatever has opened above it
  }
  const turnTo = (tab, o = {}) => { Object.assign(nb, { note: null }, o, { tab }); Sound.play('paper'); notebook(); };
  /* Reading never touches what's on the table. */
  function read(id) { const page = nb.tab === 'evidence' && wide() && !nb.note && !said(clue(id)) && clue(id).type !== 'watch'; if (page) nb.read = id; else nb.note = { clue: id }; Sound.play('paper'); notebook(); }
  function unread() { nb.note = null; notebook(); }
  function pin(id) {
    if (nb.a === id) { nb.a = nb.b; nb.b = null; } else if (nb.b === id) nb.b = null; else if (!nb.a) nb.a = id; else nb.b = id;
    nb.res = null; nb.note = null; Sound.play(nb.a === id || nb.b === id ? 'click' : 'paper'); notebook(nb.tab === 'links' && nb.b === id ? { to: '.pg.r', narrow: 1 } : {});
  }
  function apply(r, tess) {
    const p = S.pins[r.id] = S.pins[r.id] || { a: r.a, b: r.b, t: S.used }, by = { by: 'link', id: r.id }; if (tess) p.tess = 1;
    for (const who of [].concat(r.lie || [])) { if (truthful(who)) { delete S.lies[who]; continue; } S.lies[who] = 1; if (!['x', 'ok'].includes(S.marks[`who.${who}`])) mark('who', who, '?', by); }
    r.cross.forEach(([c, i]) => mark(c, i, 'x', by));
    if (r.strike) { const n = Object.values(S.pins).filter(p => { const q = Case.relate(C, p.a, p.b); return q && q.strike === r.strike; }).length; if (n >= 2) { p.struck = 1; mark('who', r.strike, 'x', by); } }
    Sound.play('pin'); save(); return r;
  }
  function connect() {
    if (!nb.a || !nb.b) return; const r = Case.relate(C, nb.a, nb.b); nb.res = { fresh: 1 };
    if (r) apply(r); else { S.tried[pairId()] = 1; Sound.play('nope'); save(); } notebook({ to: '.verdict', near: 1 });
  }
  function showLink(id) { const p = S.pins[id]; if (p) turnTo('links', { a: p.a, b: p.b, res: null }); if (!wide()) notebook({ to: '.pg.r' }); }
  function think() {
    const h = Case.hint(C, new Set(S.known), S.pins, S.marks); spend('think'); save(); nb.note = null; nb.tab = 'links';
    if (h) { apply(h, 1); Object.assign(nb, { a: h.a, b: h.b, res: { fresh: 2 } }); return notebook({ to: '.verdict', near: 1 }); }
    const f = Case.infer(C, new Set(S.known), S.searched).left, need = [f.who.length > 1 && 'the thief', f.how.length > 1 && 'the tool', f.where.length > 1 && 'the hiding place', f.why.length > 1 && 'the reason'].filter(Boolean);
    const unseen = C.cast.filter(s => !has(`alibi:${s}`) || !has(`watch:${s}`) || (reasons() && !C.last && !has(`worry:${s}`))), rooms = Object.keys(D.ROOMS).filter(r => left(r));
    Object.assign(nb, { a: null, b: null, res: { title: 'Tess chews her pencil', text: need.length ? `You’ve squeezed these clues dry. You still need to pin down ${list(need, 'and')}. ${unseen.length ? `Have you questioned ${list(unseen.slice(0, 2).map(nm), 'and')} properly?` : rooms.length ? `There’s more to find in ${list(rooms.slice(0, 2).map(r => 'the ' + D.ROOMS[r].name.toLowerCase()), 'and')}.` : 'Try a search.'}` : 'You have everything you need. It’s time to accuse somebody.' } }); notebook({ to: '.table' });
  }
  function setMark(v) { const i = v.lastIndexOf('.'), key = v.slice(0, i); S.marks[key] = v.slice(i + 1); Sound.play('click'); save(); notebook(); }
  function cycle(v) { if (proved(v)) { nb.note = { cell: v }; Sound.play('paper'); return notebook(); } const o = ['', '?', 'x', 'ok']; setMark(`${v}.${o[(o.indexOf(S.marks[v] || '') + 1) % 4]}`); }

  /* ---------- puzzles ---------- */
  function puzzle(kind) {
    const h = Puzzles.TITLES[kind], k = clue(C.puzzles[kind]), lines = (k.type === 'grudge' ? D.GRUDGE[k.value] : ['size', 'tone'].includes(k.type) || k.type === 'metal' && !C.last ? orders(k) : k.type === 'metal' ? D.METAL[k.value] : { lines: ['', ''] }).lines;
    (S.tinkered = S.tinkered || {})[kind] = 1; save();
    const picks = gear('picks') && !S.spent.picks, o = { keep: v => { if (v) S.prog[kind] = v; else delete S.prog[kind]; save(); }, done: paid => solved(kind, paid && paid()), won: me => unlocked(kind, me) };
    const id = Object.keys(D.SPOTS[S.room]).find(i => D.SPOTS[S.room][i].puzzle === kind), q = id && D.SPOTS[S.room][id].box, st = $('stage').getBoundingClientRect(), tag = (a, l, v = '') => `<button class="cu-tag" data-a="${a}"${v && ` data-v="${v}"`}>${l}</button>`;
    openSheet('close', `<div class="cu-box" aria-label="${h}"><div id="puz"></div><nav class="cu-tags">${tag('close', 'Step back')}${kind === 'wires' ? '' : tag('again', 'Start again')}${picks ? tag('pick', 'Use the lock picks') : ''}${tag('force', `Force it ${mins('force')}`, kind)}</nav></div>`);
    const me = Closeup.begin(o); if (q) { const px = (q[0] + q[2] / 2) / 16, py = (q[1] + q[3] / 2) / 9; me.from = { px, py, x: st.left + st.width * px / 100, y: st.top + st.height * py / 100 }; }
    me.text = (describe(k).text.match(/“([^”]*)”/) || [])[1] || ''; me.own = k.type === 'grudge'; Puzzles.open[kind]($('puz'), C, has, me, lines, S.prog[kind]);
  }
  /* It's done. Say what has happened, and leave one thing to press: whatever was inside. */
  const OPENED = { code: ['The drawer slides open. There’s something inside.', 'Look inside'], letter: ['Every piece fits.', 'Read it'], cipher: ['It makes sense now. There’s more of it in plain words, underneath.', 'Read the rest'], piano: ['A panel drops open. There’s something behind it.', 'Look inside'], wires: ['The bulb lights and the hatch drops open. There’s something in there.', 'Look inside'] };
  function unlocked(kind, me) {
    const [text, label] = OPENED[kind], nav = document.querySelector('.cu-tags'), tag = (a, l) => `<button class="cu-tag${a === 'inside' ? ' take' : ''}" data-a="${a}">${l}</button>`;
    nav.classList.add('won'); nav.innerHTML = (me.paid ? tag('close', 'Step back') : '') + tag('inside', label); nav.querySelector('.take').focus({ preventScroll: true }); if (me.mutter) me.mutter(me.paid && kind === 'wires' ? 'The hatch gives way. There’s something in there.' : text, true);
  }
  function solved(kind, forced) { if (S.solved[kind]) return; S.solved[kind] = 1; delete S.prog[kind]; S.done[`${Case.roomOf(kind)}.${kind}`] = 1; if (!forced) spend('look'); closeSheet(); Sound.play('unlock'); const id = C.puzzles[kind]; learn(id); save(); spots(); scene(S.room); showClue(clue(id), true, Object.values(D.SPOTS[S.room]).find(s => s.puzzle === kind)?.box); }

  /* ---------- accusing ---------- */
  const gap = (t, k) => t ? `<b>${t}</b>` : `<i class="gap">${k}?</i>`;
  function accuse() {
    const opt = (col, id, pic, name) => { const m = S.marks[`${col}.${id}`]; return `<button class="opt ${pick[col] === id ? 'on' : ''} ${m === 'x' ? 'no' : ''}" data-a="choose" data-v="${col}.${id}" aria-pressed="${pick[col] === id}">${pic}<b>${name}</b>${m === 'x' ? '<span class="sr">, crossed off</span>' : ''}</button>`; };
    const y = $('sheet').scrollTop, Y = reasons(), ready = pick.who && pick.how && pick.where && (!Y || pick.why), again = ready && S.wrong.some(w => w.who === pick.who && w.how === pick.how && w.where === pick.where && w.why === pick.why), need = [!pick.who && 'a name', !pick.how && 'a tool', !pick.where && 'a hiding place', Y && !pick.why && 'a reason'].filter(Boolean);
    openSheet('accuse', `<div class="paper wide acc">${S.late ? '' : shut}<p class="kick">The accusation</p><h2>Everybody into the music room</h2><p>Name the ${C.last ? 'Magpie' : 'thief'}, the tool${Y ? ', the hiding place and the reason' : ' and the hiding place'}. The ones you’ve crossed off are greyed out.</p>
      <h3>Who?</h3><div class="opts suspects">${C.cast.map(s => opt('who', s, Art.por(s), nm(s))).join('')}</div><h3>With what?</h3><div class="opts">${Object.entries(D.TOOLS).map(([t, v]) => opt('how', t, Art.icon(t), v.name)).join('')}</div><h3>Hidden where?</h3><div class="opts">${Object.entries(D.HIDES).map(([t, v]) => opt('where', t, Art.icon(t), v.name)).join('')}</div>${Y ? `<h3>Why?</h3><div class="opts">${Object.entries(Y).map(([t, v]) => opt('why', t, Art.icon('why', t), v.name)).join('')}</div>` : ''}
      ${S.wrong.length ? `<div class="tries"><b>Already tried:</b> ${S.wrong.map(w => `${nm(w.who)}, ${D.TOOLS[w.how].name.toLowerCase()}, ${D.HIDES[w.where].name.toLowerCase()}${w.why ? `, ${Y[w.why].name.toLowerCase()}` : ''} (${w.n} right)`).join(' · ')}</div>` : ''}
      <div class="acc-bar"><p class="acc-say">“It was ${gap(pick.who && nm(pick.who), 'who')}, using ${gap(pick.how && D.TOOLS[pick.how].a, 'what')}, and ${T()} is in ${gap(pick.where && D.HIDES[pick.where].a, 'where')}.${Y ? ` ${pick.who ? cap(D.SUSPECTS[pick.who].they) : 'They'} did it ${gap(pick.why && pick.who && why(pick.why, pick.who), 'why')}.` : ''}”</p><button class="btn main" data-a="point" ${ready && !again ? '' : 'disabled aria-describedby="need"'}>Make the accusation</button>${again ? '<p class="tip" id="need">You’ve already said exactly that, and it wasn’t right. Change at least one answer.</p>' : ready ? '' : `<p class="tip" id="need">You still need ${list(need, 'and')}.</p>`}${S.late ? '<button class="btn" data-a="lastlook">Look in the notebook</button>' : ''}${timed() && ready && !again ? `<p class="tip">${S.candles === 1 ? 'This is your last candle. Get this wrong and the run is over.' : `A wrong accusation costs a candle${S.late ? '' : ` and ${COST.wrong} minutes`}. You have ${S.candles}.`}</p>` : ''}</div></div>`, 'dim'); $('sheet').scrollTop = y;
  }
  function point() {
    if (S.phase !== 'play') return;
    const Y = reasons(), of = Y ? 4 : 3, n = (pick.who === C.culprit) + (pick.how === C.tool) + (pick.where === C.hide) + (Y && pick.why === C.why ? 1 : 0);
    if (n === of) return win();
    S.wrong.push({ ...pick, n }); if (timed()) S.candles--; Sound.play('lose');
    if (!n) for (const c of ['who', 'how', 'where', ...(Y ? ['why'] : [])]) mark(c, pick[c], 'x', { by: 'tried' });      // all wrong at once: that much is certain
    const said = pick; if (!n) pick = {};
    const body = n === 0 ? `None of it is right.${S.candles > 0 || !timed() ? ' At least you can cross all of that off.' : ''}` : `${['', 'One', 'Two', 'Three'][n]} of your ${of === 4 ? 'four' : 'three'} answers ${n === 1 ? 'is' : 'are'} right, but you can’t tell which.`;
    if (timed() && S.candles <= 0) { S.phase = 'over'; log(false); save(); return finale(body); }
    const half = timed() && !S.late; if (half) spend('wrong'); clearTimeout(lateT); save(); hud();
    openSheet('wrong', `<div class="paper small"><p class="kick">Not this time</p><h2>The room goes quiet</h2><p>${nm(said.who)} looks at you for a long moment. “Prove it.” You can’t.</p><p class="big">${body}</p>${timed() ? `<div class="snuff">${Art.icon('candle')}<span>A candle goes out. ${S.candles} left.${half ? ` And that took half an hour. It’s ${clock(S.used)}${S.late ? ', and there goes the ferry’s whistle. No more searching' : ''}.` : ''}</span></div>` : ''}<button class="btn main" data-a="${S.late ? 'accuse' : 'close'}">${S.late ? 'Think again' : 'Back to work'}</button></div>`, 'dim');
  }
  /* A clue won with the last minutes is seen first. */
  function lateSheet() { clearTimeout(lateT); if (!S || S.phase !== 'play' || ['late', 'accuse', 'wrong'].includes(sheet) || Examine.live) return; if (Closeup.live && Closeup.live.won) { lateT = setTimeout(lateSheet, 400); return; } if (talk) part(); leave(); $('say').hidden = true; Lights.strike(); openSheet('late', `<div class="paper small"><p class="kick">Out of time</p><h2>The ferry’s whistle blows</h2><p>It’s ${clock(budget())}. The guests are putting on their coats, and one of them is about to get away with ${T()}.</p><p>No more searching. You’ll have to accuse someone with what you’ve got.</p><button class="btn main" data-a="accuse">Stop them at the door</button><button class="btn" data-a="lastlook">Check the notebook first</button></div>`, 'dim'); }

  function log(ok) { book.log.unshift({ seed: S.seed, night: S.night, treasure: C.treasure, who: C.culprit, how: C.tool, where: C.hide, why: C.why, ok, mode: S.mode, day: new Date().toLocaleDateString() }); book.log.length = Math.min(book.log.length, 40); if (ok) { book.solved++; book.caught[C.culprit] = (book.caught[C.culprit] || 0) + 1; } store.set(BOOK, book); }
  /* How it was done, step by step, with the clues that proved each step. */
  const steps = () => `<ol class="steps">${Case.timeline(C).map(e => { const p = e.proof.filter(has), got = e.found && S.searched[C.hide]; return `<li><b>${e.at}</b><div><p>${e.text}</p>${e.proof.length ? `<div class="proof ${got || p.length ? '' : 'none'}">${got || p.length ? `${got ? `<span class="got" title="You found ${T()} yourself">${Art.icon(C.treasure)}</span>` : ''}${p.map(id => `<span title="${describe(clue(id)).title}">${icon(clue(id))}</span>`).join('')}` : 'You never found proof of this.'}</div>` : ''}</div></li>`; }).join('')}</ol>`;
  function motive(lost) {
    const V = D.SUSPECTS[C.culprit], worry = C.traits[C.culprit].worry;
    if (C.last) return `<p>${about(D.GRAND[C.why].story, C.culprit)}</p>`;
    const letter = S.night !== 1 ? '' : lost ? 'There had been a letter in a coat pocket, with a feather drawn on it, black and white. ' : `“There was a letter,” says ${V.name}. “In my coat pocket. It had a feather drawn on it, black and white.” `;
    return `<p>${letter}${lost ? '' : `“${V.own[worry]}” `}It was all about ${V.thing[worry]}. ${D.WHYS[C.why].did}</p>`;
  }
  /* What the case leaves behind: the treasure, a word from Lady Gullwick, and anybody who pointed the right way. */
  const loot = () => { const H = D.HIDES[C.hide], t = D.TREASURES[C.treasure]; return `<p>${cap(t.name)} is just where you said, in ${H.a}. ${t.found}</p>`; };
  const pointers = () => C.cast.filter(s => has(`heard:${s}`) && Case.toldOn(C, s) && s !== C.culprit);
  const told = () => { const p = C.last ? [] : pointers(); return p.length ? `<p>${list(p.map(nm), 'and')} dropped a hint about ${nm(C.culprit)}, and it was right. ${Case.magpieBoard(C, S.facts.filter(f => f !== `pointed:${p[0]}:${S.night}`), S.met).out[p[0]] ? (p[0] === C.liar ? `One fib and one true word, and the true word was the one that mattered.` : `One more reason to trust ${him(p[0])}.`) : `The Magpie would never give away a thief who could talk, so you cross ${nm(p[0])} off the Magpie’s page.`}</p>` : ''; };
  const opened = () => !C.last || !S.sealed ? '' : S.sealed.who === C.culprit ? `<p class="sealed">${Art.icon('envelope')}<span>You open the envelope you sealed on night ${S.sealed.night}. It says “${nm(S.sealed.who)}”. You ${S.phase === 'over' ? 'were right, and it’s no comfort at all' : 'knew all along'}.</span></p>` : `<p class="sealed">${Art.icon('envelope')}<span>You open the envelope you sealed on night ${S.sealed.night}. It says “${nm(S.sealed.who)}”. You put it on the fire, and nobody needs to know.</span></p>`;
  const him = s => D.SUSPECTS[s].they === 'he' ? 'him' : 'her';
  const fibber = () => C.liar ? `<p>And ${nm(C.liar)}${has(`alibi:${C.liar}`) ? `, who lied to you as well` : `, who would have lied to you if you’d asked`}? ${cap(D.ROOMS[C.truth].in)}, all along, with ${D.SUSPECTS[C.liar].item}.</p>` : '';
  function win() {
    S.solvedCount++; S.tale[S.night] = { clues: S.known.length, links: Object.keys(S.pins).length, used: S.used, wrong: S.wrong.length }; log(true); S.phase = C.last ? 'choice' : 'gadget'; if (C.last) { book.wins++; book.magpies[C.culprit] = (book.magpies[C.culprit] || 0) + 1; store.set(BOOK, book); } else for (const s of pointers()) S.facts.push(`pointed:${s}:${S.night}`); S.unread = 1; save(); hush(); quiet(); Sound.play('win'); winPage();
  }
  function winPage() {
    openSheet('win', `<div class="paper wide reveal"><div class="caught">${Art.fig(C.culprit)}<span class="loot">${Art.icon(C.treasure)}</span></div><div><p class="kick">Case solved${timed() && !S.late ? ` at ${clock(S.used)}` : ''}</p><h2>${C.last ? `${nm(C.culprit)} is the Magpie!` : `It was ${nm(C.culprit)}!`}</h2><p class="line">“${C.last ? D.SUSPECTS[C.culprit].mask : D.SUSPECTS[C.culprit].confess}”</p>${motive()}${loot()}${fibber()}${told()}${opened()}${C.last ? '' : `<p>${D.LADY[S.night - 1]}</p>`}<h3 class="how">How it was done</h3>${steps()}<div class="go-bar"><button class="btn main" data-a="after">${C.last ? 'Decide what happens next' : 'Go on'}</button></div></div></div>`, 'dim');
  }
  /* The last word is the player's. */
  function choice() {
    openSheet('choice', `<div class="paper wide reveal"><div class="caught">${Art.fig(C.culprit)}</div><div><p class="kick">The last ferry is waiting</p><h2>What happens to ${nm(C.culprit)}?</h2><p>Lady Gullwick looks at you. So does the constable. “You found the truth, Miss Arkwright. What should we do with it?”</p><div class="stack go-bar"><button class="btn main" data-a="fate" data-v="law">Hand ${him(C.culprit)} to the constable</button><button class="btn" data-a="fate" data-v="mercy">Speak up for ${him(C.culprit)}</button></div></div></div>`, 'dim');
  }
  function decide(v) { if (S.phase !== 'choice') return; S.ending = v; S.phase = 'won'; book.endings[`${C.why}.${v}`] = 1; store.set(BOOK, book); save(); finale(); }
  function gadgets() {
    const open = Object.keys(D.GADGETS).filter(g => (!gear(g) || D.GADGETS[g].once) && (D.GADGETS[g].unlock || 0) <= book.solved && (timed() || !['cocoa', 'shoes', 'candle', 'torch', 'charm', 'picks'].includes(g)));
    const three = Case.rng(`${S.seed}/${S.night}/gear`).shuffle(open).slice(0, 3);
    const fresh = open.filter(g => D.GADGETS[g].unlock === book.solved), nextUp = Object.entries(D.GADGETS).filter(([, g]) => g.unlock > book.solved).sort((a, b) => a[1].unlock - b[1].unlock)[0];
    openSheet('gadgets', `<div class="paper wide center"><p class="kick">A small reward</p><h2>Lady Gullwick is grateful</h2><p>${three.length ? `Take one thing with you for the rest of the week, or let ${nm(C.culprit)} talk.` : `You’ve already had everything useful in the house. But you could still let ${nm(C.culprit)} talk.`}</p><div class="gears">${three.map(g => `<button data-a="take" data-v="${g}">${Art.icon({ shoes: 'quiet' }[g] || g)}<b>${D.GADGETS[g].name}</b><span>${D.GADGETS[g].text}</span></button>`).join('')}</div><button class="btn deal" data-a="deal">${Art.icon('mag')}<span>Let ${nm(C.culprit)} talk<small>No gadget. Lady Gullwick goes easy on ${him(C.culprit)}, and ${D.SUSPECTS[C.culprit].they} tells you something useful.</small></span></button>${three.length ? '' : '<button class="btn" data-a="take" data-v="">No, off to bed</button>'}${fresh.length ? `<p class="tip"><b>New in the cupboard:</b> ${fresh.map(g => `${D.GADGETS[g].name}. ${D.GADGETS[g].text}`).join(' ')}${fresh.some(g => three.includes(g)) ? '' : ' It may be on offer after a later case.'}</p>` : ''}${nextUp ? `<p class="tip">You’ve solved ${many(book.solved, 'case')}. “${nextUp[1].name}” joins the cupboard after ${nextUp[1].unlock}.</p>` : ''}</div>`, 'dim');
  }
  function take(g) { if (S.phase !== 'gadget') return; if (g === 'candle') S.candles++; if (g && !gear(g)) S.gadgets.push(g); Sound.play('unlock'); startNight(S.night + 1); }
  function deal() {
    if (S.phase !== 'gadget') return; const w = C.week, add = f => S.facts.includes(f) || S.facts.push(f);
    // If you never opened one of the fuse boxes, the thief can fill that gap. Otherwise it's whatever they know.
    const missed = S.night < 4 && w.timers.slice(0, S.night).find(a => !S.facts.includes(`mag:${a}`)), t = missed ? { sign: missed } : w.talk[S.night];
    if (t.not) add(`not:${t.not}`); else if (t.sign) { add(`mag:${t.sign}`); add(`sign:${t.sign}:${C.culprit}`); } else add(t.next ? `next:${S.night + 1}` : 'tip:grudge');
    S.pacts.push(C.culprit); S.phase = 'dealt'; S.deal = t; save(); Sound.play('paper'); dealPage();
  }
  function dealPage() {
    const t = S.deal, w = C.week, says = t.not && [1, 2, 3].some(k => k < S.night && w.talk[k].not) ? `I never saw who it was. But it wasn’t ${nm(t.not)}. My pocket was empty when the two of us sat down to cards. Neither of us left the table, and when I went for my coat, there was the letter.` : t.not ? `I never saw who it was. But it wasn’t ${nm(t.not)}. We were hanging up our coats together when I found the letter, and ${nm(t.not)} was as surprised as I was.` : t.sign ? D.SIGN[t.sign](w.who[w.magpie][t.sign], D.SUSPECTS[C.culprit].place === 'staff') : t.next ? `${['There’s another letter on the back of mine, half rubbed out. It isn’t for me. It’s for whoever’s next.', 'The Magpie is careful with paper. Hold my letter up to the lamp, and you can read what was written on the back and rubbed out. I think it’s for tomorrow.', 'Here’s my letter. I turned it over to see if there was a name. There wasn’t, but there were some rubbed-out words, and they weren’t meant for me.'][S.night - 1]} ‘${(t.next === 'size' ? D.SIZE : D.METAL)[Case.make(S.seed, S.night + 1, S.rules || 3).clue['tip:next'].value].next}’` : `I wrote back once, and asked what they had against Lady Gullwick. The answer was in my pocket the next time I looked. ‘${D.GRUDGE[t.grudge].said}’`;
    openSheet('deal', `<div class="paper wide reveal"><div class="caught">${Art.fig(C.culprit)}</div><div><p class="kick">In the study, with the door shut</p><h2>${nm(C.culprit)} talks</h2><p class="line">“${says}”</p><p>${t.next ? 'You copy it into the notebook, ready for tomorrow.' : 'You write it down on the Magpie’s page.'} The constable puts his handcuffs away.</p><div class="go-bar"><button class="btn main" data-a="next">On to night ${S.night + 1}</button></div></div></div>`, 'dim');
  }
  function finale(body) {
    const won = S.phase === 'won'; hush();
    const rank = ['Hopeful beginner', 'Promising snoop', 'Sharp-eyed sleuth', 'Village detective', 'Scourge of the guilty', S.sealed && S.sealed.who === C.culprit ? 'Detective of the first rank, who knew all along' : 'Detective of the first rank'][S.solvedCount];
    const G = won && D.GRAND[C.why], n = Object.keys(book.endings).length, let_go = S.pacts;
    const rest = C.week.thieves.filter(s => !let_go.includes(s)), after = `<p>As for the four who were pushed into it${let_go.length ? ':' : ', they each pay a fine and go home the long way round.'}</p>${let_go.length ? `<ul class="after">${let_go.map(s => `<li><span class="ph">${Art.por(s)}</span><span><b>${nm(s)}</b> ${D.SUSPECTS[s].after[C.week.who[s].worry]}</span></li>`).join('')}</ul>${rest.length ? `<p>${list(rest.map(nm), 'and')} ${rest.length === 1 ? 'pays a fine and goes' : 'each pay a fine and go'} home the long way round.</p>` : ''}` : ''}`;
    openSheet('end', `<div class="paper wide reveal"><div class="caught">${won ? Art.fig('tess') : Art.fig(C.culprit)}<span class="loot">${Art.icon(won ? 'biscuit' : C.treasure)}</span></div><div><p class="kick">${won ? 'The end of the week' : `The run ends on night ${S.night}`}</p><h2>${won ? 'The Magpie is caught' : C.last ? 'The Magpie slips away' : `${nm(C.culprit)} slips away`}</h2>${won ? `<p>${about(G[S.ending], C.culprit)}</p>${after}<p class="tip">Endings seen: ${n} of 8.</p>` : `<p>${body || 'The last candle is out.'} The ferry pulls away into the dark. A week later a letter arrives with no name on it, only a black and white feather, and it explains everything.${C.last ? ` It was ${nm(C.culprit)} all along.` : ''}</p>${motive(true)}${opened()}${steps()}`}<p class="big">${rank}</p><p>${S.solvedCount} case${S.solvedCount === 1 ? '' : 's'} solved. Case number <b class="seed">${S.seed}</b>.</p><div class="row"><button class="btn main" data-a="new" data-v="${S.mode}">New run</button><button class="btn" data-a="endtitle">Back to the title</button></div></div></div>`, 'dim');
  }
  function casebook() {
    const total = Object.keys(D.SUSPECTS).length, got = Object.keys(book.caught).length;
    openSheet('cases', `<div class="paper wide">${shut}<h2>Tess’s casebook</h2><p>${book.solved} case${book.solved === 1 ? '' : 's'} solved in ${book.runs} run${book.runs === 1 ? '' : 's'}, with ${book.wins} full week${book.wins === 1 ? '' : 's'}. Thieves caught: ${got} of ${total}. Endings seen: ${Object.keys(book.endings).length} of 8.</p><div class="lineup rogues">${Object.keys(D.SUSPECTS).map(s => `<figure class="${book.caught[s] ? '' : 'not'}"><span class="ph">${Art.por(s)}</span><figcaption>${nm(s)}<small>${book.caught[s] ? `caught ${book.caught[s]}×${book.magpies[s] ? ', and was the Magpie' : ''}` : 'not caught yet'}</small></figcaption></figure>`).join('')}</div><ul class="log">${book.log.slice(0, 12).map(g => `<li class="${g.ok ? '' : 'lost'}"><b>${cap(D.TREASURES[g.treasure].name)}</b><span>${g.ok ? '' : 'Got away: '}${nm(g.who)}, ${D.TOOLS[g.how].a}, ${D.HIDES[g.where].a}</span><small>${g.seed}, night ${g.night}</small></li>`).join('') || '<li>No cases yet. The pages are very clean.</li>'}</ul></div>`);
  }

  /* ---------- Tess's notes ----------
     A line of help at a time while somebody is new, and something lit up to go with it. js/guide.js decides what they say. They're worked out again after anything changes. */
  let tired, due = false, cheer = false, litAt = null; const nudge = () => { if (due) return; due = true; queueMicrotask(() => { due = false; notes(); }); };
  function notes() {
    const box = $('tess'), on = prefs.notes && S && C && S.phase === 'play' && !S.late && document.body.classList.contains('playing'), before = prefs.learnt.compare;
    document.querySelectorAll('.tip-on').forEach(e => e.classList.remove('tip-on')); if (S && C && S.known) { const now = Guide.shown(C, S), more = Object.keys(now).filter(k => !prefs.learnt[k]); if (more.length) { for (const k of more) prefs.learnt[k] = 1; store.set(PREFS, prefs); } }
    if (!before && prefs.learnt.compare && sheet === 'book') cheer = true; if (sheet !== 'book' || !nb.res) cheer = false;
    const n = on && Guide.next({ C, S, at: homes(), learnt: prefs.learnt, locked: C.locked && !has('item:key') ? [C.locked] : [], tab: nb.tab, a: nb.a, b: nb.b });
    const text = !n ? '' : n.say, inBook = cheer ? 'One name gone, and I can prove it. Stories and rooms, tools and hiding places: they all work the same way.' : n ? n.book || '' : '';
    /* in the room, but not over somebody's shoulder on a small screen, and not while she's saying it out loud */
    const was = box.dataset.id, show = !!text && !sheet && $('say').dataset.by !== 'tess'; if (show && box.dataset.id !== n.id + text) { box.dataset.id = n.id + text; box.querySelector('p').textContent = text; box.classList.remove('in'); void box.offsetWidth; } box.hidden = !show; if (show && box.dataset.id !== was) { clearTimeout(tired); box.classList.remove('tired'); tired = setTimeout(() => box.classList.add('tired'), 16000); } if (show) box.classList.add('in'); else delete box.dataset.id;
    const inn = document.querySelector('#sheet .tess-in'); if (inn) { const t = sheet === 'book' ? inBook : text; inn.hidden = !t; if (inn.textContent !== t) inn.textContent = t; const nb = inn.closest('.nb'); if (nb) nb.classList.toggle('noted', !!t); }
    if (n) for (const q of n.at) for (const e of document.querySelectorAll(q)) if (!sheet || $('sheet').contains(e)) e.classList.add('tip-on');
    const lit = sheet === 'book' && document.querySelector('.pages .tip-on'), key = lit && `${lit.dataset.a}.${lit.dataset.v}`; if (lit && key !== litAt && (r => r.top < 60 || r.bottom > innerHeight - 130)(lit.getBoundingClientRect())) lit.scrollIntoView({ block: 'center' }); litAt = key;      // on a small screen the pin may be further down the page
  }

  /* ---------- lamps and weather ---------- */
  let last = 0; if (/Electron/.test(navigator.userAgent)) Sound.start();      // the Mac app may play at once; a browser waits for the first click
  Lights.thunder = k => setTimeout(() => Sound.play('thunder', k), k > .5 ? 1400 - 1000 * k : 3600 - 2600 * k);      // count the seconds: the further off, the longer you wait
  function frame(t) { requestAnimationFrame(frame); if (t - last < 30 || document.hidden) return; last = t; Lights.tick(t); }

  /* ---------- clicks and keys ---------- */
  const busy = () => S && (S.phase !== 'play' || S.late);
  const act = {
    look: v => busy() || look(v), examine: v => examine(v, { after: () => notebook() }), poke: v => busy() || poke(v), search: v => busy() || search(v), talk: v => { if (busy()) return; Sound.play('paper'); branch = ''; openTalk(v); }, ask: v => busy() || !talk || ask(v), guide: () => busy() || !talk || guide(), bring: v => busy() || !talk || bring(v), branch: v => { if (busy() || !talk) return; branch = v; Sound.play('paper'); openTalk(talk, { ...view, again: 1 }); }, goon: () => Talk.goon(), away: () => act.hush(), history: v => { Sound.play('paper'); history(v); }, hush: () => { hush(); if (S && S.late && S.phase === 'play' && !sheet) lateSheet(); },
    map: () => busy() || (leave(), hush(), Sound.play('paper'), map()), go: v => busy() || go(v), seek: v => busy() || seek(v), biscuit: () => busy() || biscuit(),
    book: () => { if (talk) part(true); hush(); nb.note = nb.res = null; Sound.play('paper'); notebook(); }, tab: v => turnTo(v), read, unread, pin, connect, link: showLink, compare: () => turnTo('links'), clear: () => { nb.a = nb.b = nb.res = null; notebook(); },
    suspect: v => { nb.who = v; nb.tab === 'suspects' && !nb.note ? (Sound.play('paper'), notebook({ to: '.pg.r', narrow: 1 })) : turnTo('suspects', { who: v }); }, why: v => { nb.note = { cell: v }; Sound.play('paper'); notebook(); }, set: setMark, sort: v => { nb.sort = v; notebook(); }, tray: v => { nb.tray = v; notebook(); },
    think: () => S.late || think(), mark: cycle,
    accuse: () => { if (S.phase !== 'play') return; leave(); if (talk) part(); hush(); Sound.play('paper'); accuse(); }, choose: v => { const [c, i] = v.split('.'); pick[c] = i; Sound.play('click'); accuse(); }, point, lastlook: () => { hush(); notebook(); },
    pick: () => Closeup.give(() => { S.spent.picks = 1; }), force: () => Closeup.give(() => { spend('force'); return true; }), again: () => Closeup.again(), inside: () => Closeup.inside(),
    close: () => { if (Closeup.hurry()) return; if (Examine.live && Examine.live.after) return closeSheet(); if (Examine.live && S.late) { closeSheet(); return lateSheet(); } if (sheet === 'history' && fromBook) return notebook(); if (S && S.late && S.phase === 'play') return accuse(); if (document.body.classList.contains('playing')) { if (S.phase === 'intro') return intro(); closeSheet(); pickUp(); } else title(); },
    begin, take, seal, hunch: v => { nb.hunch = v; Sound.play('paper'); notebook(); }, after: () => { delete S.unread; save(); S.phase === 'choice' ? choice() : gadgets(); }, reload: () => location.reload(), fate: decide, deal, next: () => { if (S.phase !== 'dealt') return; delete S.deal; startNight(S.night + 1); }, endtitle: () => { store.del(SAVE); S = null; title(); },
    new: v => { Sound.start(); v ? newRun(v) : startSheet(); }, resume, title: () => { save(); title(); }, how, casebook, seed: () => seedSheet(), prefs: prefSheet, menu: () => { if (talk) part(true); hush(); prefSheet(); },
    tessnotes: v => { prefs.notes = !prefs.notes; if (prefs.notes) prefs.learnt = {}; store.set(PREFS, prefs); Sound.play('paper'); if (sheet === 'start') startSheet(); else if (v === 'away') { nudge(); toast('Put away. They’re in the menu if you want them back.'); } else prefSheet(); },
    toggle: v => { prefs[v] = !prefs[v]; Sound.set(v, prefs[v]); store.set(PREFS, prefs); prefSheet(); }, full: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('Full screen isn’t available here.')); },
    ease: () => { if (S.mode !== 'timed') return; S.mode = 'gentle'; S.candles += MODES.gentle.candles - MODES.timed.candles; save(); hud(); Sound.play('paper'); prefSheet(); toast(`The ferry leaves at ${clock(budget())} now.`); },
  };
  /* The second half of a double press lands on whatever has just appeared under the finger. It mustn't choose anything there, or pay for the same thing twice. */
  let press = { t: -1e4 }; const PAID = ['think', 'search', 'ask', 'bring', 'go', 'seek', 'point', 'force'];
  function again(ev, b) {
    if (!ev.detail) return false; const p = press, a = b && b.dataset.a;      // Enter and the space bar have no place on the screen
    if (ev.timeStamp - p.t < 500 && Math.hypot(ev.clientX - p.x, ev.clientY - p.y) < 16 && b !== p.b && (a !== p.a || PAID.includes(a))) return true;
    press = { t: ev.timeStamp, x: ev.clientX, y: ev.clientY, b, a }; return false;
  }
  document.addEventListener('click', ev => { Sound.start(); const b = ev.target.closest('[data-a]'); if (again(ev, b) || elsewhere && (!b || b.dataset.a !== 'reload')) return; if (b && !b.disabled) return act[b.dataset.a](b.dataset.v); if (ev.target.id === 'sheet' && ['map', 'book', 'puzzle', 'accuse', 'prefs', 'how', 'history'].includes(sheet) && !S?.late) act.close(); });
  /* The same week open in two windows would undo itself. The one that's behind stops. */
  window.addEventListener('storage', ev => { if (ev.key !== SAVE || !ev.newValue || elsewhere || !S || !document.body.classList.contains('playing')) return; elsewhere = true; clearTimeout(lateT); closeSheet(); if (talk) part(); openSheet('elsewhere', '<div class="paper small"><h2>Open somewhere else</h2><p>You’re playing this week in another window, and it’s further on than this one. Close one of them, and carry on with the other.</p><button class="btn main" data-a="reload">Carry on here</button></div>', 'dim'); });
  /* A tap on the slip, or on a bare bit of the room, puts the slip away. */
  /* A finger is wider than a hatpin. A tap that lands just beside something counts as touching it. */
  $('play').addEventListener('click', ev => {
    if (matchMedia('(hover: none)').matches && ev.detail && $('say').hidden && !talk && !sheet && !ev.target.closest('button') && $('stage').contains(ev.target)) {
      const d = b => { const r = b.getBoundingClientRect(); return Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom)); }, near = [...$('spots').querySelectorAll('[data-a=look]')].sort((a, b) => d(a) - d(b))[0]; if (near && d(near) < 16) return near.click(); }
    if (!$('say').hidden && !talk && !sheet && !ev.target.closest('button')) act.hush(); });
  document.addEventListener('input', ev => { if (ev.target.id === 'seedbox') { const e = ev.target, t = e.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (t !== e.value) e.value = t; } });      // what you see is the number you'll play
  document.addEventListener('submit', ev => { ev.preventDefault(); if (ev.target.id !== 'seedform') return; const v = $('seedbox').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length < 3) return seedSheet('A case number has at least three letters or numbers.'); newRun(ev.submitter?.dataset.m || 'timed', v); });
  document.addEventListener('keydown', ev => {
    if (ev.target.tagName === 'INPUT' && ev.key !== 'Escape' || ev.metaKey || ev.ctrlKey || ev.altKey) return; const k = ev.key.toLowerCase();
    if (k === 'escape') { if (sheet === 'book' && nb.note) return unread(); if (sheet && !['title', 'intro', 'gadgets', 'win', 'end', 'wrong', 'late', 'choice', 'deal', 'broken', 'elsewhere'].includes(sheet)) act.close(); else if (!sheet) act.hush(); return; }
    if (!S || !document.body.classList.contains('playing') || S.phase !== 'play') return;
    if (sheet && !{ n: 'book', h: 'map' }[k]) return; if (sheet && sheet !== { n: 'book', h: 'map' }[k]) return;
    if (talk && /^[1-9]$/.test(k)) { const b = $('talk').querySelectorAll('.asks button')[k - 1]; if (b) b.click(); return; } if (talk && Talk.waiting && k === 'enter' && ev.target.dataset.a !== 'goon') return Talk.goon(); if (k === 'n') sheet ? act.close() : act.book(); if (k === 'h') sheet ? act.close() : act.map();
  });
  for (const e of ['pointermove', 'pointerdown']) $('stage').addEventListener(e, ev => { const b = $('stage').getBoundingClientRect(), t = $('torch'); if (t.hidden) return; t.style.setProperty('--x', (ev.clientX - b.left) / b.width * 100 + '%'); t.style.setProperty('--y', (ev.clientY - b.top) / b.height * 100 + '%'); });
  $('spots').addEventListener('focusin', ev => { const t = $('torch'), s = ev.target.style; if (!t.hidden && s.left) { t.style.setProperty('--x', parseFloat(s.left) + parseFloat(s.width) / 2 + '%'); t.style.setProperty('--y', parseFloat(s.top) + parseFloat(s.height) / 2 + '%'); } });

  window.Game = { get S() { return S; }, get C() { return C; }, get at() { return homes(); }, get talk() { return talk; }, load: carryOn, tell: id => describe(clue(id)) };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ playing: document.body.classList.contains('playing') }));
  title(); if (hot && hot.ready) hot.ready(d => { if (d && d.playing && store.get(SAVE, null)) resume(); });
  requestAnimationFrame(frame); setTimeout(Art.preload, 600); setTimeout(House.preload, 1500);
})();
