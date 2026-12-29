/* Looking at evidence properly. Every important find opens here as the thing itself: a corner of the real room seen through a long lens, an object that can
   be turned in the hand, or a paper with its own words on it. Which picture is shown comes from the clue, and from nothing else, so it can't disagree with the case.
   Built on closeup.js, so whatever is still moving stops when Tess steps away. */
(function () {
  const { clamp, ease } = Closeup, WIN = window.EVIDENCE, quote = t => (t.match(/“([^”]+)”/) || [])[1] || '', words = t => t.replace(/\s+/g, ' ');

  /* What there is to notice: [across, down, size] as parts of the picture, then Tess's few words, and `above` if they go over the ring instead of under it.
     The first one is what the lens goes to. Everything said here has to be plain to see in that picture, and no more than the clue itself says. */
  const NOTES = {
    'mark-picked': [[.475, .48, .09, 'Fresh scratches, all the way round']], 'mark-clean': [[.475, .48, .09, 'Not a mark on it']],
    'mark-prised': [[.525, .69, .095, 'Bent out. Something dug in here', 'above'], [.295, .77, .055, 'The lock is untouched']],
    'level-ground': [[.58, .73, .12, 'Up and down the rug, and back into the house']], 'level-up': [[.60, .545, .08, 'Only the toes, and off to the stairs', 'above']], 'level-out': [[.47, .57, .075, 'Straight to the front door', 'above'], [.31, .57, .06, 'Rain blown in']],
    'poker-there': [[.776, .462, .064, 'The poker, grey with cold ash']], 'poker-gone': [[.756, .167, .058, 'No poker on this arm'], [.590, .462, .077, 'Tongs'], [.737, .808, .077, 'Brush']],
    'palette-there': [[.40, .48, .09, 'Stuck fast with dried paint'], [.60, .47, .06, 'The palette knife', 'above']], 'palette-gone': [[.45, .505, .12, 'An empty groove, just the shape of a knife']],
    'icepick-there': [[.455, .64, .05, 'Frozen in solid'], [.50, .37, .08, 'The ice pick', 'above']], 'icepick-gone': [[.49, .74, .06, 'One neat, deep hole']],
    'hatpin-there': [[.12, .53, .055, 'The hatpin, right through the hat']], 'hatpin-gone': [[.375, .575, .032, 'One hole', 'above'], [.512, .575, .032, 'And another']],
    'key-there': [[.455, .47, .07, 'The knot hasn’t been touched']], 'key-gone': [[.455, .42, .05, 'A bare hook', 'above'], [.455, .635, .08, 'Skeleton key']],
    'magnet-there': [[.535, .15, .06, 'Still padlocked'], [.525, .72, .09, 'The salvage magnet', 'above']], 'magnet-gone': [[.49, .28, .07, 'The padlock hangs open'], [.54, .66, .09, 'Nothing here but the wall']],
    'library-empty': [[.475, .50, .09, 'Stone cold, and full of oil']], 'library-occupied': [[.30, .71, .055, 'Burned down an hour, mark by mark']], 'library-pair': [[.30, .71, .055, 'Burned down an hour'], [.48, .68, .055, 'And so has this one', 'above']], 'library-unclear': [[.335, .74, .065, 'Cold. It could be from any time']], 'library-passed': [[.31, .62, .09, 'Hardly burned at all', 'above']],
    'attic-empty': [[.46, .54, .11, 'Not a crease in it'], [.05, .50, .07, 'Never lit']], 'attic-occupied': [[.44, .505, .09, 'Sat on'], [.05, .565, .045, 'Past the nine o’clock notch']], 'attic-pair': [[.31, .50, .085, 'One dent'], [.58, .50, .085, 'And another'], [.05, .565, .045, 'Past the nine o’clock notch']], 'attic-unclear': [[.60, .42, .12, 'The cat got here first']], 'attic-passed': [[.22, .68, .14, 'Fresh footprints, in and out'], [.355, .735, .07, 'Candle wax, and still soft'], [.62, .37, .10, 'Smooth as you like', 'above']],
    'boathouse-empty': [[.39, .67, .11, 'Under water up to here'], [.655, .56, .06, 'A foot over the boards', 'above']], 'boathouse-occupied': [[.415, .61, .04, 'Half past eight to half past nine']], 'boathouse-pair': [[.42, .61, .04, 'Half past eight to half past nine'], [.565, .595, .04, 'The same']], 'boathouse-unclear': [[.415, .61, .04, 'The meter has jammed']], 'boathouse-passed': [[.415, .61, .04, 'Two minutes, and no more']],
    hair_dark: [[.53, .41, .17, 'One dark hair']], hair_red: [[.53, .41, .17, 'One red hair']], hair_silver: [[.53, .41, .17, 'One silver hair']],
    height_tall: [[.70, .37, .08, 'This hung nine feet up', 'above']], height_short: [[.50, .55, .16, 'Two shoe marks']], hand_left: [[.50, .48, .14, 'Wound the left-handed way']], hand_right: [[.50, .48, .14, 'Wound the right-handed way']],
    shoes_hobnail: [[.36, .46, .21, 'Little dents, in rows']], shoes_smooth: [[.38, .46, .21, 'One long smear, and no tread at all']], shoes_rubber: [[.36, .46, .21, 'A crisp criss-cross']],
    'scent_pipe-smoke': [[.50, .32, .16, 'Pipe smoke, and plenty of it']], scent_lavender: [[.50, .32, .16, 'Lavender, and plenty of it']], scent_peppermint: [[.50, .32, .16, 'Peppermint, and plenty of it']],
    glove_dusty: [[.58, .29, .19, 'Old, dry dust']], glove_oily: [[.62, .24, .17, 'Machine oil']], glove_damp: [[.57, .70, .14, 'Soaked to the wrist']],
    topic_money: [[.36, .35, .15, 'The name, cut right out'], [.55, .73, .17, 'Final demand']], topic_past: [[.48, .60, .09, 'One face, cut out'], [.70, .30, .14, 'A magpie’s feather', 'above']], topic_future: [[.69, .49, .08, 'One day this week', 'above'], [.50, .63, .11, 'A magpie’s feather', 'above']],
    timer_hair_dark: [[.71, .62, .14, 'One dark hair, caught in the cogs', 'above']], timer_hair_red: [[.71, .62, .14, 'One red hair, caught in the cogs', 'above']], timer_hair_silver: [[.71, .62, .14, 'One silver hair, caught in the cogs', 'above']],
    timer_hand_left: [[.24, .55, .10, 'Scratched by a left hand']], timer_hand_right: [[.60, .53, .10, 'Scratched by a right hand']], timer_height_short: [[.30, .37, .12, 'Two scuff marks', 'above']], timer_height_tall: [[.34, .47, .08, 'A beam eight feet up', 'above']],
    timer_place_staff: [[.44, .61, .13, 'The green cord the staff wear']], timer_place_guest: [[.44, .81, .15, 'A clipped ferry ticket']], 'timer_scent_pipe-smoke': [[.29, .71, .08, 'The rag smells of pipe smoke']], timer_scent_lavender: [[.29, .71, .08, 'The rag smells of lavender']], timer_scent_peppermint: [[.29, .71, .08, 'The rag smells of peppermint']],
    wedge_sold: [[.74, .60, .17, 'A price beside every one']], wedge_kept: [[.46, .26, .15, 'Scratched right through', 'above']], fate_sold: [[.62, .58, .17, 'Five labels, all for Vienna']], fate_kept: [[.52, .66, .19, 'Not for sale, under every one']],
    'kitchen-empty': [[.47, .75, .12, 'Not one footprint in the suds', 'above'], [.06, .45, .055, 'Mopped at ten to nine']], 'kitchen-occupied': [[.36, .40, .15, 'One cocoa, at nine'], [.575, .50, .06, 'Still faintly warm']], 'kitchen-pair': [[.36, .40, .15, 'Two cocoas, at nine'], [.565, .48, .09, 'Both still faintly warm']], 'kitchen-unclear': [[.36, .40, .15, 'Wiped clean']], 'kitchen-passed': [[.55, .72, .11, 'In through the suds, and straight out'], [.06, .45, .055, 'Mopped at ten to nine']],
    'conservatory-empty': [[.40, .55, .19, 'Pollen from end to end']], 'conservatory-occupied': [[.385, .545, .10, 'One clean patch, just the shape of a person']], 'conservatory-pair': [[.255, .545, .085, 'One clean patch'], [.475, .545, .085, 'And another']], 'conservatory-unclear': [[.40, .55, .19, 'Swept clean by the draught']], 'conservatory-passed': [[.38, .75, .13, 'In from the door, and straight out again'], [.55, .36, .13, 'Nobody sat down', 'above']],
    study: [[.56, .73, .15, 'It writes down every sound, for as long as the wax lasts']], hall: [[.47, .68, .11, 'The operator is still on the line']],
  };

  /* ----- papers, with the clue's own words on them ----- */
  const feather = '<img class="quill" src="img/ui/nb-feather.webp" alt="">';
  const PAPER = {
    order: d => `<div class="ex-doc order"><p>${quote(d.text)}</p>${feather}</div>`,
    letter: d => `<div class="ex-doc letter"><p>${words(quote(d.text)).replace(/^(Dear Lady Gullwick,) (\w)/, (m, a, b) => `${a}</p><p>${b.toUpperCase()}`)}</p>${feather}</div>`,
    code: d => `<div class="ex-doc memo"><p>${quote(d.text).replace(/(in case I forget\.) /, '$1</p><p>').replace(/, then /g, ',<br>then ')}</p></div>`,
    sheet: (d, k) => `<div class="ex-doc music"><p>For the piano</p><svg class="tune" viewBox="0 0 500 226" role="img" aria-label="Six notes on a stave">${Puzzles.staff(k.tune)}</svg><p>Play it right and she opens up.</p></div>`,
    back: () => '<div class="ex-doc verso"><p>I KNOW WHAT HAPPENED</p></div>',
  };

  /* What to show for a clue: a list of things to look at, the main one first. Null means the caption bar is enough. */
  function views(k, d) {
    const room = n => ({ kind: 'room', name: n }), thing = (n, turns = true) => ({ kind: 'thing', name: n.replace(/ /g, '-'), turns }), paper = (p, extra) => ({ kind: 'paper', html: PAPER[p](d, k), name: p, ...extra });
    if (k.from) return null;
    switch (k.type) {
      case 'mark': return [room(`mark-${k.value}`)];
      case 'level': return [room(`level-${k.value}`)];
      case 'tool': return [room(`${k.tool}-${k.value}`)];
      case 'state': return [room(['hall', 'study'].includes(k.room) ? k.room : `${k.room}-${k.two ? 'pair' : k.value}`)];
      case 'trait': return [thing(`${k.trait}_${k.value}`)];
      case 'touch': return [thing(`glove_${k.value}`)];
      case 'topic': return [{ ...thing(`topic_${k.value}`, false), over: k.value === 'past' ? PAPER.back() : '' }];
      case 'metal': case 'size': case 'tone': return [paper('order', { magpie: 1 })];
      case 'grudge': return [paper('letter', { magpie: 1 })];
      case 'item': return k.item === 'code' ? [paper('code')] : k.item === 'sheet' ? [paper('sheet')] : null;
      case 'mag': return [{ ...thing(`timer_${k.trait}_${k.value}`), magpie: 1, label: 'The timer' }, ...(k.wedge ? [{ ...thing(`wedge_${k.wedge}`, false), magpie: 1, label: 'The catalogue page' }] : [])];
      case 'fate': return [{ ...thing(`fate_${k.value}`), magpie: 1, label: 'The nest' }, ...(k.timer ? [{ ...thing(`timer_${k.timer}`), magpie: 1, label: 'The last timer' }] : [])];
    }
    return null;
  }
  const FRAMES = [-42, -28, -14, 0, 14, 28, 42], REST = 3, src = v => `img/evidence/${v.name}.webp`, turns = v => `img/evidence/${v.name}-turn.webp`;
  const pictures = V => V.flatMap(v => v.kind === 'paper' ? [] : v.turns ? [src(v), turns(v)] : [src(v)]);
  const size = v => v.kind === 'room' ? [1500, Math.round(1500 * WIN[v.name][5] / WIN[v.name][4])] : v.kind === 'thing' ? [1200, 1200] : v.name === 'order' ? [1360, 892] : v.name === 'sheet' ? [1200, 760] : [1100, 900];

  let live = null;
  /* open(box, me, o). o.views from views(); o.d the clue's own title and text; o.where a line saying where and when; o.fresh if it's new; o.stage the room's place on the screen; o.spot where Tess pointed. */
  function open(box, me, o) {
    const V = o.views; let left = false, v, W, H, tall, area, base, w, h, frame, over = false, z = 1, cx = .5, cy = .5, at = null;
    box.innerHTML = `<div class="ex ${o.fresh ? 'fresh' : ''}"><div class="ex-tray"></div><div class="ex-pic"></div><div class="ex-lamp"></div><div class="shade"></div>
      <aside class="ex-slip"><div class="in"><p class="src">${o.where}</p><h3>${o.d.title}</h3><p class="ex-text">${o.d.text}</p><p class="ex-noted" ${o.fresh ? '' : 'data-old'}>${o.fresh ? o.noted || 'Added to your notebook' : 'Already in your notebook'}</p></div></aside>
      ${V.length > 1 ? `<div class="ex-leaves">${V.map((q, i) => `<button data-leaf="${i}"><img src="${src(q)}" alt=""><span>${q.label}</span></button>`).join('')}</div>` : ''}
      <div class="ex-tools"><button class="ex-turn" data-turn="-1" aria-label="Turn it to the left"><svg viewBox="0 0 40 40"><path d="M12 8 4 17l12 4M5 17c9-3 22 0 29 13"/></svg></button><button class="ex-turn" data-turn="1" aria-label="Turn it to the right"><svg viewBox="0 0 40 40"><path d="m28 8 8 9-12 4M35 17C26 14 13 17 6 30"/></svg></button><button class="ex-over">Turn it over</button><button class="ex-lens" aria-label="Look closer"><img src="img/ui/lens.webp" alt=""></button></div><p class="sr" aria-live="polite"></p></div>`;
    const ex = box.firstElementChild, $ = q => ex.querySelector(q), pic = $('.ex-pic'), slip = $('.ex-slip'), lens = $('.ex-lens'), say = t => { ex.querySelector('.sr').textContent = t; };

    /* ----- where the picture sits. z is how close Tess leans, cx and cy the part of it she's looking at. ----- */
    const spotAt = () => {
      const s = base * z, X = area.x + area.w / 2, Y = area.y + area.h / 2; let x = X - cx * w * s, y = Y - cy * h * s;
      if (v.kind === 'room') { x = clamp(x, area.R - w * s, area.L); y = clamp(y, area.B - h * s, area.T); }
      return { x, y, s };
    };
    const put = t => { pic.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.s})`; pic.style.setProperty('--k', 1 / t.s); };
    /* a note keeps clear of the edges and of Tess's page, goes to the other side of its ring if there's no room, and hides if what it points to is out of sight */
    const tuck = () => { const taken = []; pic.querySelectorAll('.ex-note').forEach(n => {
      const q = notes()[+n.dataset.note], X = at.x + q[0] * w * at.s, Y = at.y + q[1] * h * at.s, r = q[2] * w * at.s, t = n.firstElementChild, e = t.offsetWidth / 2 + 8, th = t.offsetHeight + 16, R = tall || left ? W : area.x + area.w + 14, Lx = left ? area.x : 0, up = n.classList.contains('above'), room = [Y - r - th > 0, Y + r + th < area.B], turn = up ? !room[0] && room[1] : !room[1] && room[0];
      /* two notes never lie on top of each other: the later one moves down, or up, until it's clear */
      const cxn = clamp(X, Lx + e, Math.max(Lx + e, R - e)), hw = t.offsetWidth / 2 + 4, hh = t.offsetHeight, above = turn ? !up : up; let top = above ? Y - r - hh - 9 : Y + r + 9, off = 0; const hit = () => taken.find(b => Math.abs(b.x - cxn) < b.w + hw && top + off < b.y + b.h + 5 && top + off + hh + 5 > b.y);
      for (let i = 0, b; i < 4 && (b = hit()); i++) off = (above ? b.y - hh - 6 : b.y + b.h + 6) - top; if (top + off < 0 || top + off + hh > area.B) { off = 0; for (let i = 0, b; i < 4 && (b = hit()); i++) off = (above ? b.y + b.h + 6 : b.y - hh - 6) - top; }
      const gone = X < 0 || X > R || Y < 0 || Y > area.B; if (!gone) taken.push({ x: cxn, w: hw, y: top + off, h: hh });
      n.classList.toggle('off', X < 0 || X > R || Y < 0 || Y > area.B); n.style.setProperty('--dx', clamp(X, Lx + e, Math.max(Lx + e, R - e)) - X + 'px'); n.style.setProperty('--dy', turn ? (up ? 1 : -1) * (2 * r + t.offsetHeight + 18) + off + 'px' : off + 'px');
    }); };
    const draw = () => { at = spotAt(); put(at); tuck(); ex.classList.toggle('near', z > 1.05); lens.setAttribute('aria-label', z > 1.05 ? 'Stand back' : 'Look closer'); };
    const glide = (nz, nx, ny, ms = 420) => { const f = [Math.log(z), cx, cy], g = [Math.log(nz), nx, ny]; me.run(ms, t => { const e = ease(t), m = f.map((a, i) => a + (g[i] - a) * e); z = Math.exp(m[0]); cx = m[1]; cy = m[2]; draw(); }); };
    const fit = () => {
      W = ex.clientWidth; H = ex.clientHeight; tall = W < H * 1.05 || W < 640; ex.classList.toggle('tall', tall); [w, h] = size(v);
      left = !tall && v.kind === 'room' && notes().length > 0 && Math.max(...notes().map(n => n[0] + n[2])) > .74 && Math.min(...notes().map(n => n[0] - n[2])) > .45; ex.classList.toggle('left', left);      // what matters is on the right of the picture, so her page goes on the left
      const sw = tall ? 0 : slip.offsetWidth + 34, sh = tall ? slip.offsetHeight + 74 : 0; area = { x: tall ? 0 : left ? sw : 20, y: tall ? 0 : 0, w: W - sw - (tall ? 0 : 20), h: H - sh, L: 0, T: 0, R: W, B: tall ? H - sh + 24 : H };
      base = v.kind === 'room' ? Math.max((area.R - area.L) / w, (area.B - area.T) / h, tall ? 0 : area.w / w) : Math.min((area.w - (tall ? 24 : 70)) / w, (area.h - (tall ? 40 : 90)) / h, 1.1);
      pic.style.width = w + 'px'; pic.style.height = h + 'px';
    };

    /* ----- the picture itself, with the pencil rings round what matters ----- */
    const ring = ([x, y, r, t, side], i) => { const X = x * w, Y = y * h, R = r * w, p = `M${X - R * .96} ${Y + R * .12}C${X - R * 1.06} ${Y - R * .72} ${X - R * .3} ${Y - R * 1.08} ${X + R * .18} ${Y - R * .98}C${X + R * .86} ${Y - R * .84} ${X + R * 1.1} ${Y - R * .1} ${X + R * .92} ${Y + R * .42}C${X + R * .66} ${Y + R * 1.06} ${X - R * .34} ${Y + R * 1.1} ${X - R * .8} ${Y + R * .6}C${X - R * 1.02} ${Y + R * .3} ${X - R * 1.02} ${Y - R * .16} ${X - R * .84} ${Y - R * .46}`;
      return { path: `<path d="${p}" pathLength="1" style="animation-delay:${.35 + i * .55}s"/>`, tag: `<button class="ex-note ${side || 'below'}" data-note="${i}" style="left:${X}px;top:${Y + (side === 'above' ? -R : R)}px;animation-delay:${.65 + i * .55}s"><span>${t}</span></button>` }; };
    const notes = () => (NOTES[v.name] || []);
    const show = i => {
      v = V[i]; z = 1; over = false; frame = REST; fit(); const N = notes(), R = N.map(ring); cx = v.kind === 'room' && tall && N[0] ? N[0][0] : .5; cy = .5;
      ex.className = `ex k-${v.kind} ${o.fresh ? 'fresh' : ''} ${v.magpie ? 'magpie' : ''} ${v.turns ? 'turns' : ''} ${v.over ? 'overs' : ''} ${tall ? 'tall' : ''} ${ex.classList.contains('in') ? 'in' : ''}`;
      pic.innerHTML = (v.kind === 'paper' ? v.html : `<div class="face"><img class="rest" src="${src(v)}" alt="" draggable="false">${v.turns ? `<i class="turned" style="background-image:url(${turns(v)})" hidden></i>` : ''}</div>${v.over || ''}`) + (R.length ? `<div class="ex-marks"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${R.map(r => r.path).join('')}</svg>${R.map(r => r.tag).join('')}</div>` : '');
      ex.querySelectorAll('[data-leaf]').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); draw();
    };
    const face = f => { f = clamp(f, 0, FRAMES.length - 1); if (f === frame) return; frame = f; ex.classList.toggle('aside', f !== REST); pic.querySelector('.rest').hidden = f !== REST; const t = pic.querySelector('.turned'), n = f < REST ? f : f - 1; t.hidden = f === REST; if (f !== REST) { t.dataset.f = f; t.style.backgroundPosition = `${n % 3 * 50}% ${n > 2 ? 100 : 0}%`; } Sound.play('lift'); };
    const flip = () => { over = !over; ex.classList.toggle('flipped', over); $('.ex-over').textContent = over ? 'Turn it back' : 'Turn it over'; Sound.play('paper'); if (over) say('On the back, in capitals: I KNOW WHAT HAPPENED.'); };
    const lean = () => { if (z > 1.05) return glide(1, tall && notes()[0] && v.kind === 'room' ? notes()[0][0] : .5, .5); const n = notes()[0]; if (frame !== REST) face(REST); glide(2.2, n ? n[0] : .5, n ? n[1] : .5); };
    const near = i => { const n = notes()[i], q = clamp(.26 / n[2], 1.5, 3.4); if (Math.abs(z - q) < .1 && Math.abs(cx - n[0]) < .03) return glide(1, .5, .5); glide(q, n[0], n[1]); };

    /* ----- hands: drag to turn or to move about, wheel and pinch to lean in, and a key for everything ----- */
    const touch = new Map(); let pinch = null, drag = null, moved = 0;
    const from = (x, y) => { const b = ex.getBoundingClientRect(); return [(x - b.left - at.x) / (w * at.s), (y - b.top - at.y) / (h * at.s)]; };
    const zoomAt = (nz, x, y) => { nz = clamp(nz, 1, 4); const [px, py] = from(x, y), k = z / nz; cx = clamp(px + (cx - px) * k); cy = clamp(py + (cy - py) * k); z = nz; if (z === 1 && v.kind !== 'room') cx = cy = .5; draw(); };
    me.listen(ex, 'wheel', e => { if (e.target.closest('.ex-slip')) return; e.preventDefault(); zoomAt(z * Math.exp(-clamp(e.deltaY, -120, 120) / 420), e.clientX, e.clientY); }, { passive: false });
    me.listen(ex, 'pointerdown', e => { moved = 0; if (e.target.closest('.ex-slip, .ex-tools, .ex-leaves') || e.button) return; touch.set(e.pointerId, e); if (touch.size === 2) { const [a, b] = [...touch.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z }; drag = null; } else drag = { x: e.clientX, y: e.clientY, cx, cy, f: frame }; });
    me.listen(window, 'pointermove', e => {
      const b = ex.getBoundingClientRect(); ex.style.setProperty('--lx', e.clientX - b.left + 'px'); ex.style.setProperty('--ly', e.clientY - b.top + 'px'); if (!touch.has(e.pointerId)) return; touch.set(e.pointerId, e);
      if (pinch && touch.size === 2) { const [a, c] = [...touch.values()]; moved = 99; zoomAt(pinch.z * Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY) / pinch.d, (a.clientX + c.clientX) / 2, (a.clientY + c.clientY) / 2); return; }
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved < 6) return;
      if (v.turns && z <= 1.05) return face(drag.f + Math.round(dx / 64)); cx = clamp(drag.cx - dx / (w * at.s)); cy = clamp(drag.cy - dy / (h * at.s)); draw(); if (v.kind === 'room') { cx = (area.x + area.w / 2 - at.x) / (w * at.s); cy = (area.y + area.h / 2 - at.y) / (h * at.s); }
    });
    const lift = e => { touch.delete(e.pointerId); if (touch.size < 2) pinch = null; if (!touch.size) drag = null; }; me.listen(window, 'pointerup', lift); me.listen(window, 'pointercancel', lift);
    me.listen(ex, 'click', e => {
      if (e.detail && moved > 6) return; const b = e.target.closest('button'); if (!b) return; if (b.dataset.note) near(+b.dataset.note); else if (b.dataset.turn) face(frame + +b.dataset.turn); else if (b.dataset.leaf) { Sound.play('paper'); show(+b.dataset.leaf); } else if (b === lens) lean(); else if (b.classList.contains('ex-over')) flip();
    });
    me.listen(ex, 'dblclick', e => { if (!e.target.closest('button, .ex-slip')) z > 1.05 ? glide(1, .5, .5) : zoomAt(2.4, e.clientX, e.clientY); });
    me.listen(document, 'keydown', e => {
      const k = e.key, s = .12 / z; if (e.metaKey || e.ctrlKey || e.altKey) return; const go = (dx, dy) => { cx = clamp(cx + dx * s); cy = clamp(cy + dy * s); draw(); };
      if (k === '+' || k === '=') glide(clamp(z * 1.5, 1, 4), cx, cy, 200); else if (k === '-' || k === '_') glide(clamp(z / 1.5, 1, 4), z / 1.5 <= 1 ? .5 : cx, z / 1.5 <= 1 ? .5 : cy, 200); else if (k === '0') glide(1, .5, .5);
      else if (z > 1.05 && /^Arrow/.test(k)) { e.preventDefault(); k === 'ArrowLeft' ? go(-1, 0) : k === 'ArrowRight' ? go(1, 0) : k === 'ArrowUp' ? go(0, -1) : go(0, 1); } else if (v.turns && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); face(frame + (k === 'ArrowLeft' ? -1 : 1)); }
    });
    me.listen(window, 'resize', () => { fit(); draw(); }); if (document.fonts) document.fonts.ready.then(() => { if (ex.isConnected) { fit(); draw(); Fade.watch(ex.querySelector('.ex-slip .in')); } });      // the notes are measured, so wait for her handwriting

    /* ----- walking up to it. A corner of the room grows out of the room itself; anything small is lifted out of the place it was found. ----- */
    show(0); const first = V[0]; ex.classList.add('wait');
    const wait = Promise.race([Promise.all([...pic.querySelectorAll('.rest')].map(m => Closeup.load(m.getAttribute('src')))), new Promise(k => setTimeout(k, 1500))]);
    wait.then(() => {
      if (!me.on()) return; fit(); draw(); ex.classList.remove('wait'); ex.classList.add('in'); const b = ex.getBoundingClientRect(), g = o.stage, end = spotAt(); let a;
      if (first.kind === 'room' && o.here) { const q = WIN[first.name]; a = { x: g.left - b.left + q[0] * g.width / 1600, y: g.top - b.top + q[1] * g.height / 900, s: q[2] * g.width / 1600 / w }; }
      else { const p = o.spot || { x: b.left + W / 2, y: b.top + H * .62 }, s = end.s * .22; a = { x: p.x - b.left - w * s / 2, y: p.y - b.top - h * s / 2, s }; }
      Sound.play(first.kind === 'room' ? 'lean' : first.kind === 'paper' ? 'paper' : 'lift');
      me.run(first.kind === 'room' ? 640 : 520, t => { const e = 1 - Math.pow(1 - t, 3), s = a.s * Math.pow(end.s / a.s, e), k = Math.abs(end.s - a.s) < 1e-6 ? e : (s - a.s) / (end.s - a.s); put({ x: a.x + (end.x - a.x) * k, y: a.y + (end.y - a.y) * k, s }); }, () => {
        draw(); ex.classList.add('seen'); say(notes().map(n => n[3]).join('. ')); if (o.fresh) { me.later(260, () => Sound.play('pencil')); me.later(me.calm ? 60 : 1150, () => { ex.classList.add('noted'); Sound.play('clue'); }); } else ex.classList.add('noted');
      });
    });
    live = { me, slip, fresh: o.fresh, after: o.after }; return ex;
  }

  /* Tess steps back. The note she has just written goes into the notebook, and the game carries on without waiting for it. */
  function leave() {
    if (!live) return null; const L = live; live = null; let ghost = null, a = null;
    if (L.fresh && !Closeup.calm && L.slip.isConnected) { a = L.slip.getBoundingClientRect(); ghost = L.slip.cloneNode(true); }
    return () => {
      if (L.after) L.after(); if (!ghost || document.hidden) return; const b = document.querySelector('#hud [data-a=book]'); if (!b) return; const q = b.getBoundingClientRect(); ghost.className = 'ex-slip ex-ghost'; ghost.setAttribute('aria-hidden', 'true'); Object.assign(ghost.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(ghost);
      const dx = q.left + q.width / 2 - a.left - a.width / 2, dy = q.top + q.height * .4 - a.top - a.height / 2, m = ghost.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35}px, ${dy * .2 - 30}px) scale(.62) rotate(-5deg)`, opacity: 1, offset: .4 }, { transform: `translate(${dx}px, ${dy}px) scale(.09) rotate(8deg)`, opacity: .5 }], { duration: 620, easing: 'cubic-bezier(.4, 0, .5, 1)' });
      m.onfinish = m.oncancel = () => { ghost.remove(); const n = document.querySelector('#hud [data-a=book]'); if (n && m.playState === 'finished') { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); Sound.play('stow'); } };
    };
  }
  window.Examine = { views, pictures, open, leave, drop() { live = null; }, NOTES, FRAMES, REST, get live() { return live; } };
})();
