/* All the sound is made on the spot with Web Audio: each room's own rain, thunder, a music box and small effects. */
(function () {
  let ctx, master, musicBus, rainBus, storm, echo, where = 'title', falling = null, timer = null, next = 0, step = 0;
  const on = { sound: true, music: true };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function noise(sec) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } return b; }
  function start() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = on.music ? .5 : 0; musicBus.connect(master);
      const d = ctx.createDelay(1), f = ctx.createGain(); d.delayTime.value = .38; f.gain.value = .32; musicBus.connect(d); d.connect(f); f.connect(d); f.connect(master);
      rainBus = ctx.createGain(); rainBus.gain.value = on.sound ? 1 : 0; rainBus.connect(master);
      storm = ctx.createGain(); storm.gain.value = .5; const cap = ctx.createDynamicsCompressor(); cap.threshold.value = -12; cap.knee.value = 6; cap.ratio.value = 14; cap.attack.value = .003; cap.release.value = .3; storm.connect(cap); cap.connect(master);      // thunder is big, but never bigger than the speakers
      echo = ctx.createConvolver(); echo.buffer = emptyRoom(); echo.connect(rainBus); rainIn(where, .01);
      next = ctx.currentTime + .4; timer = setInterval(tick, 120);
    } catch (err) { ctx = null; }
  }

  /* The rain. It is never one steady hiss: it's thousands of separate drops, each landing on whatever that room has over it or at its window,
     with the far-off rain on the garden very low behind them. Each room has two loops of different lengths, so the pattern doesn't come round.
     A surface is [ring in Hz, how loud, how long it rings in seconds]..., plus the knock of the drop itself (tap) and how dull the knock is (soft: 0 to 1). */
  const ON = {
    glass: { tap: .55, len: .0022, soft: .15, ring: [[2350, .34, .011], [3720, .26, .007], [5350, .12, .004]] },
    pane: { tap: .6, len: .003, soft: .45, ring: [[1450, .30, .010], [2500, .14, .006]] },
    tin: { tap: .35, len: .003, soft: .3, ring: [[560, .30, .050], [1130, .34, .060], [1910, .24, .042], [2870, .13, .026]] },
    slate: { tap: .8, len: .006, soft: .72, ring: [[310, .42, .016], [640, .22, .009]] },
    stone: { tap: .9, len: .004, soft: .6, ring: [[900, .10, .005]] },
    grass: { tap: .9, len: .006, soft: .8, ring: [] },
    garden: { tap: 1, len: .012, soft: .9, ring: [] },
    water: { tap: .15, len: .002, soft: .5, ring: [[820, .5, .020]], rise: 1.5 },
  };
  /* on: what the drops land on, how many a second, how loud. lid: how much the walls muffle it, in Hz. gust: how far the wind swells it. */
  const RAIN = {
    title: { on: [['garden', 420, .10], ['grass', 90, .16], ['stone', 26, .20]], lid: 5200, echo: 0, gust: .30, vol: .50 },                         // out on the path
    hall: { on: [['garden', 260, .07], ['stone', 14, .13], ['pane', 16, .20]], lid: 2100, echo: .55, gust: .30, vol: .70 },                          // the front door and the fanlight, in a big stone hall
    gallery: { on: [['garden', 240, .06], ['pane', 24, .24]], lid: 1900, echo: .22, gust: .35, vol: .70 },                                            // one tall window, behind heavy curtains
    kitchen: { on: [['garden', 220, .06], ['pane', 13, .22], ['water', 5, .20]], lid: 2300, echo: .16, gust: .25, vol: .70 },                         // a small window in a thick wall, and a gutter outside it
    library: { on: [['garden', 220, .06], ['pane', 9, .20]], lid: 1300, echo: .06, gust: .35, vol: .70 },                                             // the quietest room: books all round
    study: { on: [['garden', 200, .05], ['pane', 34, .26]], lid: 2600, echo: .10, gust: .50, vol: .70 },                                              // the big round window, high up in the wind
    attic: { on: [['garden', 160, .05], ['slate', 70, .27], ['pane', 10, .14]], lid: 3000, echo: .14, gust: .40, vol: .55 },                          // right under the slates
    conservatory: { on: [['garden', 160, .04], ['glass', 80, .30], ['pane', 40, .22]], lid: 8500, echo: .20, gust: .40, vol: .55 },                   // glass on every side
    boathouse: { on: [['garden', 160, .05], ['tin', 40, .22], ['water', 22, .14]], lid: 6500, echo: .14, gust: .35, vol: .55 },                       // a tin roof, with the sea at the door
  };
  const RATE = 24000, loops = {};
  /* A dozen or so slightly different drops for one surface. Building these once and scattering them is what keeps this quick. */
  function drops(k) {
    const m = ON[k];
    return Array.from({ length: 18 }, () => {
      const pitch = .82 + Math.random() * .42, long = Math.max(m.len * 6, ...m.ring.map(r => r[2] * 3.6)), d = new Float32Array(Math.ceil(long * RATE)); let low = 0;
      for (let i = 0; i < d.length; i++) { const t = i / RATE; low += (Math.random() * 2 - 1 - low) * (1 - m.soft); d[i] = m.tap * low / Math.sqrt(1 - m.soft * .9) * Math.exp(-t / m.len) * Math.min(1, t / .0004); }
      for (const [f, v, len] of m.ring) { const p = Math.random() * 6.28, a = v * (.5 + Math.random()); for (let i = 0; i < d.length; i++) { const t = i / RATE; d[i] += (1 - i / d.length) * a * Math.sin(p + 6.2832 * f * pitch * t * (1 + (m.rise || 0) * t * 12)) * Math.exp(-t / len) * Math.min(1, t / .0008); } }
      return d;
    });
  }
  function rainLoop(id, sec) {
    const b = ctx.createBuffer(2, RATE * sec, RATE), L = b.getChannelData(0), R = b.getChannelData(1), n = L.length;
    for (const [k, many, vol] of RAIN[id].on) {
      const set = drops(k);
      for (let j = many * sec / 2; j > 0; j--) {      // half the drops in each of the two loops
        const d = set[Math.floor(Math.random() * set.length)], pan = Math.random(), v = vol * (.12 + 1.3 * Math.pow(Math.random(), 3.2)), l = v * Math.cos(pan * 1.57), r = v * Math.sin(pan * 1.57); let at = Math.floor(Math.random() * n);
        for (let i = 0; i < d.length; i++) { L[at] += d[i] * l; R[at] += d[i] * r; if (++at === n) at = 0; }      // a drop at the very end carries on at the start, so the join can't be heard
      }
    }
    return b;
  }
  function emptyRoom() { const b = ctx.createBuffer(2, ctx.sampleRate * .9, ctx.sampleRate); for (const c of [0, 1]) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (Math.random() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / ctx.sampleRate / .19); } } return b; }
  /* Fades one room's rain out and the next one's in. */
  function rainIn(id, fade = 1.1) {
    if (falling && falling.id === id) return; const t = ctx.currentTime, W = RAIN[id], old = falling; if (!W) return;
    if (old) { old.out.gain.setTargetAtTime(0, t, fade / 3); old.src.forEach(s => s.stop(t + fade * 2)); }
    const out = ctx.createGain(), lid = ctx.createBiquadFilter(), wind = ctx.createGain(), wet = ctx.createGain(), src = [];
    out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(W.vol, t, fade / 3); lid.type = 'lowpass'; lid.frequency.value = W.lid; lid.Q.value = .4; wet.gain.value = W.echo; wind.gain.value = 1 - W.gust * .5;
    [[.071, .30], [.113, .20]].forEach(([f, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = W.gust * v; o.connect(g); g.connect(wind.gain); o.start(t); src.push(o); });      // slow gusts that never line up
    lid.connect(wind); wind.connect(out); out.connect(rainBus); out.connect(wet); wet.connect(echo); const me = falling = { id, out, src }, made = loops[id] = loops[id] || [];
    [13, 9.7].forEach((sec, i) => setTimeout(() => {      // made one at a time, so opening a door never sticks
      if (falling !== me) return; const b = made[i] = made[i] || rainLoop(id, sec), s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(lid); s.start(ctx.currentTime, Math.random() * b.duration); src.push(s);
    }, i * 90));
  }
  function tone(f, t, len, vol, type = 'sine', bus = master) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .05); }
  const box = (n, t, v) => { tone(hz(n), t, 1.6, v, 'sine', musicBus); tone(hz(n + 12), t, .7, v * .35, 'sine', musicBus); tone(hz(n + 24), t, .25, v * .12, 'triangle', musicBus); };
  /* A slow waltz in A minor that never quite repeats. */
  const BARS = [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64], [45, 60, 64, 69], [43, 55, 59, 62], [41, 57, 60, 65], [40, 56, 62, 64]];
  function tick() {
    if (!ctx || !on.music) { if (ctx) next = Math.max(next, ctx.currentTime + .2); return; }
    while (next < ctx.currentTime + .5) {
      const bar = BARS[Math.floor(step / 3) % BARS.length], beat = step % 3;
      if (beat === 0) tone(hz(bar[0]), next, 2.2, .16, 'triangle', musicBus); else { box(bar[1], next, .045); box(bar[2], next, .045); }
      if (Math.random() < (beat === 0 ? .75 : .4)) { const n = bar[1 + Math.floor(Math.random() * 3)] + 12; box(n, next, .13); if (Math.random() < .25) box(n + (Math.random() < .5 ? 3 : -2), next + .29, .08); }
      next += .58; step++;
    }
  }
  function burst(len, freq, vol, type = 'bandpass', q = 1, bus = master) { if (!ctx || !on.sound) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = noise(len + .1); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(bus); s.start(); }
  function roll(at, len, freq, vol) { if (!ctx || !on.sound) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noise(len + .1); f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(storm); s.start(t); }      // a swell with no start to it
  const seq = (notes, gap, vol = .16, type = 'sine', len = .7) => { if (!ctx || !on.sound) return; notes.forEach((n, i) => { tone(hz(n), ctx.currentTime + i * gap, len, vol, type); tone(hz(n + 12), ctx.currentTime + i * gap, len * .5, vol * .3, type); }); };
  const fx = {
    paper: () => { burst(.16, 2600, 1.4); },
    step: () => { burst(.09, 220, 2.2, 'lowpass'); setTimeout(() => burst(.09, 180, 1.8, 'lowpass'), 260); },
    clue: () => seq([76, 81, 88], .09),
    dud: () => seq([57, 55], .1, .08, 'triangle', .3),
    pin: () => { burst(.05, 900, 3, 'bandpass', 3); seq([69, 76], .07, .12); },
    nope: () => seq([52, 49], .12, .12, 'triangle', .3),
    unlock: () => { burst(.06, 1800, 3, 'bandpass', 4); setTimeout(() => seq([72, 76, 79, 84], .08), 120); },
    ratchet: () => { burst(.018, 3400, 2.2, 'bandpass', 6); burst(.03, 900, 1.2, 'bandpass', 4); },
    rattle: () => [0, 70, 130, 210].forEach((d, i) => setTimeout(() => burst(.04, 1500 - i * 180, 2.4 - i * .4, 'bandpass', 5), d)),
    latch: () => { burst(.05, 2400, 2.6, 'bandpass', 5); setTimeout(() => burst(.07, 700, 3.2, 'bandpass', 3), 190); },
    drawer: () => { burst(.85, 340, 2.6, 'lowpass'); burst(.7, 1300, .5, 'bandpass', 2); setTimeout(() => burst(.12, 150, 4, 'lowpass'), 780); },
    rotary: () => { burst(.03, 1500, 2.6, 'bandpass', 5); setTimeout(() => burst(.04, 620, 3, 'bandpass', 4), 130); },
    spark: () => { burst(.05, 5200, .9, 'bandpass', 2); setTimeout(() => burst(.04, 6400, .6, 'bandpass', 2), 60); },
    lever: () => { burst(.05, 420, 3.6, 'lowpass'); setTimeout(() => burst(.06, 1900, 1.8, 'bandpass', 4), 60); },
    hum: () => { if (!ctx || !on.sound) return; const t = ctx.currentTime; [[60, .10], [120, .07], [180, .03]].forEach(([f, v]) => tone(f, t, 2.6, v, 'sawtooth')); [0, 110, 260, 430].forEach(d => setTimeout(() => burst(.04, 5600, .8, 'bandpass', 2), d)); },
    hatch: () => { burst(.55, 900, 1.3, 'bandpass', 2); setTimeout(() => burst(.09, 260, 4, 'lowpass'), 560); },
    click: () => burst(.03, 2200, 2, 'bandpass', 5),
    win: () => seq([69, 73, 76, 81, 85, 88], .13, .16, 'sine', 1.4),
    lose: () => seq([64, 60, 57, 52], .24, .16, 'triangle', 1.2),
    bark: () => { if (!ctx || !on.sound) return; [0, .22].forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(240, t + .12); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g); g.connect(master); o.start(t); o.stop(t + .16); }); },
    /* near runs from 0 (miles out to sea) to 1 (overhead). Close thunder cracks and then rolls; far thunder only rolls. Out in the glass and the tin you hear more of the top of it. */
    thunder: (near = .8) => {
      const open = ['conservatory', 'boathouse', 'title'].includes(where) ? 1.5 : 1;
      if (near > .5) { burst(.38, 620 * open, 1.5 * near, 'lowpass', 1, storm); burst(2.6, 110 * open, 5 * near, 'lowpass', 1, storm); setTimeout(() => burst(1.6, 80 * open, 4 * near, 'lowpass', 1, storm), 500); }
      for (let i = 0, at = near > .5 ? .9 : 0; i < 4; i++) { roll(at, 1.5 + Math.random() * 1.2, (62 + 40 * Math.random()) * open, (.6 + 3.2 * near) * (1 - i * .19)); at += .45 + Math.random() * .7; }
    },
    /* A leak, heard as the drop you can see lands. Quiet, and never twice the same. */
    drip: () => { if (!ctx || !on.sound) return; const t = ctx.currentTime, v = .010 + Math.random() * .014, f = (where === 'attic' ? 520 : 760) * (.92 + Math.random() * .16), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g); g.connect(rainBus); g.connect(echo); o.start(t); o.stop(t + .1); if (where === 'attic') tone(212, t, .6, v * .7, 'sine', rainBus); if (where === 'hall') tone(1240, t, .22, v * .35, 'sine', rainBus); },
    note: n => { if (!ctx || !on.sound) return; const t = ctx.currentTime, k = Math.pow(2, (60 - n) / 24); tone(hz(n), t, 1.5 * k, .22, 'triangle'); tone(hz(n + 12), t, .7 * k, .07); tone(hz(n + 19), t, .35 * k, .025); burst(.02, 900, 1.1, 'bandpass', 3); },
    lean: () => { burst(.30, 520, .8, 'lowpass'); burst(.22, 1700, .22, 'bandpass', 1); },
    pencil: () => [0, 90, 150, 260, 330, 470, 540, 640, 760].forEach((d, i) => setTimeout(() => burst(.05 + (i % 3) * .025, 3100 + (i % 4) * 420, .5, 'bandpass', 2.5), d)),
    stow: () => { burst(.10, 1500, 1.1, 'bandpass', 1); setTimeout(() => burst(.06, 240, 2.6, 'lowpass'), 70); },
    lift: () => burst(.07, 3200, .8, 'bandpass', 1),
  };
  /* Nothing plays while the window is hidden. */
  document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  window.Sound = { start, on, set(k, v) { on[k] = v; if (!ctx) return; if (k === 'music') musicBus.gain.setTargetAtTime(v ? .5 : 0, ctx.currentTime, .2); else rainBus.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .2); },
    /* Which room's rain to hear. Before the first click there is no sound yet, so it's only remembered. */
    room(id) { where = id; try { if (ctx) rainIn(id); } catch (err) { /* as below */ } }, get raining() { return falling && falling.id; }, play: (k, a) => { try { if (ctx) fx[k](a); } catch (err) { /* sound is never worth stopping the game for */ } } };
})();
