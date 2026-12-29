/* The sound, nearly all of it made on the spot with Web Audio: rain (with a few real recordings, in rain.js), thunder and small effects. The music is played from recordings made by art-src/music/music.py. */
(function () {
  let ctx, master, musicBus, rainBus, storm, where = 'title', falling = null, band = null, busy = false;
  const on = { sound: true, music: true };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function noise(sec) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } return b; }
  function start() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = on.music ? 1 : 0; musicBus.connect(master);
      rainBus = ctx.createGain(); rainBus.gain.value = on.sound ? 1 : 0; rainBus.connect(master);
      storm = ctx.createGain(); storm.gain.value = .5; const cap = ctx.createDynamicsCompressor(); cap.threshold.value = -12; cap.knee.value = 6; cap.ratio.value = 14; cap.attack.value = .003; cap.release.value = .3; storm.connect(cap); cap.connect(master);      // thunder is big, but never bigger than the speakers
      rainIn(where, .01);
      strikeUp(); setInterval(tick, 700);
    } catch (err) { ctx = null; }
  }

  /* The rain. Inside the house it's one soft wash, turned down behind the walls. Under glass and under tin it's a recording of real rain on a window.
     colour is a list of [filter, Hz, dB, Q]. */
  const RAIN = {
    title: { vol: .15 }, hall: { vol: .08 }, gallery: { vol: .07 }, kitchen: { vol: .07 }, library: { vol: .05 }, study: { vol: .07 }, attic: { vol: .10 },
    conservatory: { real: true, vol: .27, colour: [['highshelf', 3200, 6]] },                                                                             // nearer and brighter: glass on every side
    boathouse: { real: true, vol: .22, sea: 2.8, colour: [['peaking', 470, 7, 5], ['peaking', 1180, 11, 6], ['peaking', 2140, 11, 7], ['peaking', 3350, 9, 7]] },      // a tin roof hums a little under steady rain
  };
  let wash = null, glass = null, sea = null;
  const decode = text => new Promise((ok, no) => ctx.decodeAudioData(Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer, ok, no));
  /* The recording, with its end faded into its start so the join can't be heard, and the two ears half a loop apart. Always the same loudness as the wash. */
  function onGlass() {
    return glass = glass || decode(window.RAIN_ON_GLASS).then(a => {
      const d = a.getChannelData(0).subarray(Math.round(a.sampleRate * .15), -Math.round(a.sampleRate * .15)), x = a.sampleRate, n = d.length - x, one = new Float32Array(n), b = ctx.createBuffer(2, n, a.sampleRate); let sum = 0;
      for (let i = 0; i < n; i++) { one[i] = i < x ? d[i] * Math.sqrt(i / x) + d[n + i] * Math.sqrt(1 - i / x) : d[i]; sum += one[i] * one[i]; }
      const k = .07 / Math.sqrt(sum / n); for (const c of [0, 1]) { const o = b.getChannelData(c); for (let i = 0; i < n; i++) o[i] = k * one[(i + c * (n >> 1)) % n]; } return b;
    });
  }
  /* Three-quarters of a minute of sea: real waves, slowed so they're bigger and further off, breaking at uneven gaps, some nearer than others. New every game. */
  function breakers() {
    return sea = sea || Promise.all(window.WAVES.map(decode)).then(W => {
      const rate = 22050, n = rate * 46, b = ctx.createBuffer(2, n, rate), L = b.getChannelData(0), R = b.getChannelData(1); let at = 0, was = -1;
      while (at < 41) {
        let k; do k = Math.floor(Math.random() * W.length); while (k === was); was = k; const d = W[k].getChannelData(0), slow = .55 + Math.random() * .2, step = W[k].sampleRate / rate * slow, len = Math.floor((d.length - 2) / step), edge = rate * .5, pan = .25 + Math.random() * .5; let top = 0, sum = 0;
        for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; if (i % 4410 === 4409) { top = Math.max(top, sum / 4410); sum = 0; } }      // the loudest tenth of a second, so that every wave is set by its crash
        const v = .07 / Math.sqrt(top) * (.55 + Math.random() * .6);
        for (let i = 0; i < len; i++) { const p = i * step, j = Math.floor(p), x = v * (d[j] + (d[j + 1] - d[j]) * (p - j)) * Math.min(1, i / edge, (len - i) / edge), q = (Math.floor(at * rate) + i) % n; L[q] += x * Math.cos(pan * 1.57); R[q] += x * Math.sin(pan * 1.57); }
        at += len / rate * .8 + .6 + Math.random() * 3.2;
      }
      return b;
    });
  }
  /* Fades one room's rain out and the next one's in. Rooms that share the same wash only change how loud it is. */
  function rainIn(id, fade = 1.1) {
    const W = RAIN[id], t = ctx.currentTime, old = falling; if (!W || old && old.id === id) return;
    if (old && !old.real && !W.real) { old.id = id; old.out.gain.setTargetAtTime(W.vol, t, fade / 3); return; }
    if (old) { old.out.gain.setTargetAtTime(0, t, fade / 3); old.src.forEach(s => s.stop(t + fade * 2)); }
    const out = ctx.createGain(), me = falling = { id, out, real: !!W.real, src: [] }; out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(W.vol, t, fade / 3); out.connect(rainBus);
    const play = (buffer, colour, loud = 1) => { if (falling !== me) return; const s = ctx.createBufferSource(); me.src.push(s); s.buffer = buffer; s.loop = true; let last = s; for (const [type, hz, dB, q] of colour) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.gain.value = dB; if (q) f.Q.value = q; last.connect(f); last = f; } const g = ctx.createGain(); g.gain.value = loud; last.connect(g); g.connect(out); s.start(); };
    const plain = () => play(wash = wash || noise(12), [['highpass', 500, 0]]);
    if (W.real) onGlass().then(b => play(b, W.colour)).catch(plain); else plain();
    if (W.sea) breakers().then(b => play(b, [['lowpass', 1500, 0], ['peaking', 260, 4, .7]], W.sea)).catch(() => {});      // no sea is better than no rain
  }
  function tone(f, t, len, vol, type = 'sine', bus = master) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .05); }
  /* The music: one grand piece for the title, and for the house a waltz in five sections, taken in a different order each time, with a rest now and then
     when there's only the rain. The recordings are fetched when they're first wanted, and only the section playing and the next one are ever unpacked. */
  const TUNES = { title: { vol: .5, first: ['title'], rest: [5, 5] }, house: { vol: .6, first: ['house-a', 'house-b', 'house-e', 'house-d', 'house-c'], rest: [6, 11] } }, fetched = {};
  const fetchTune = k => fetched[k] = fetched[k] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/music-${k}.js`; s.onload = () => ok(window.MUSIC[k]); s.onerror = () => { delete fetched[k]; no(new Error('no music')); }; document.head.append(s); });
  function strikeUp() {
    const k = where === 'title' ? 'title' : 'house'; if (!ctx || !on.music || band && band.k === k) return; const t = ctx.currentTime, old = band;
    if (old) { old.out.gain.cancelScheduledValues(t); old.out.gain.setTargetAtTime(0, t, .8); old.src.forEach(s => { try { s.stop(t + 5); } catch (err) { /* already finished */ } }); }
    const out = ctx.createGain(); out.gain.value = TUNES[k].vol; out.connect(musicBus); band = { k, out, src: [], at: t + (old ? 2.2 : .3), queue: TUNES[k].first.slice(), last: null }; tick();
  }
  const after = (T, last) => { const all = T.first.filter(n => n !== last || T.first.length === 1), home = last === 'house-b' ? ['house-a', 'house-e'] : all; return home[Math.floor(Math.random() * home.length)]; };      // section b ends on a question, so the tune itself has to answer it
  function tick() {
    const me = band; if (!ctx || !me || !on.music || busy || me.at > ctx.currentTime + 6) return; busy = true; const T = TUNES[me.k], name = me.queue.shift() || after(T, me.last);
    fetchTune(me.k).then(all => { const p = all.find(x => x.name === name); return decode(p.mp3).then(b => {
      if (band !== me) return; const s = ctx.createBufferSource(), t = Math.max(me.at, ctx.currentTime + .05); s.buffer = b; s.connect(me.out); s.start(t); me.src = [...me.src.slice(-1), s]; me.last = name;
      me.at = t + p.long + (me.k === 'title' || name !== 'house-b' && !me.queue.length && Math.random() < .35 ? T.rest[0] + Math.random() * (T.rest[1] - T.rest[0]) : 0);
    }); }).catch(() => { me.at = ctx.currentTime + 30; }).then(() => { busy = false; if (band !== me) tick(); });      // no music is no reason to stop the game: try again later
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
    note: n => { if (!ctx || !on.sound) return; const t = ctx.currentTime, k = Math.pow(2, (60 - n) / 24); tone(hz(n), t, 1.5 * k, .22, 'triangle'); tone(hz(n + 12), t, .7 * k, .07); tone(hz(n + 19), t, .35 * k, .025); burst(.02, 900, 1.1, 'bandpass', 3); },
    lean: () => { burst(.30, 520, .8, 'lowpass'); burst(.22, 1700, .22, 'bandpass', 1); },
    pencil: () => [0, 90, 150, 260, 330, 470, 540, 640, 760].forEach((d, i) => setTimeout(() => burst(.05 + (i % 3) * .025, 3100 + (i % 4) * 420, .5, 'bandpass', 2.5), d)),
    stow: () => { burst(.10, 1500, 1.1, 'bandpass', 1); setTimeout(() => burst(.06, 240, 2.6, 'lowpass'), 70); },
    lift: () => burst(.07, 3200, .8, 'bandpass', 1),
  };
  /* Nothing plays while the window is hidden. */
  document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  window.Sound = { start, on, set(k, v) { on[k] = v; if (!ctx) return; if (k === 'music') { musicBus.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .2); strikeUp(); } else rainBus.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .2); },
    /* Which room's rain to hear. Before the first click there is no sound yet, so it's only remembered. */
    room(id) { where = id; try { if (ctx) { rainIn(id); strikeUp(); } } catch (err) { /* as below */ } }, get raining() { return falling && falling.id; }, get tune() { return band && { kind: band.k, now: band.last, busy }; }, play: (k, a) => { try { if (ctx) fx[k](a); } catch (err) { /* sound is never worth stopping the game for */ } } };
})();
