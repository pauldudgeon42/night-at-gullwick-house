/* Leaning in to look at something closely. One stage for all the puzzles: it fits the scene to the screen, keeps the clockwork that belongs to
   the open puzzle, and stops all of it the moment the player steps away. Nothing started here can go off later in another room. */
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
  let live = null; const seen = {};
  const load = src => seen[src] = seen[src] || new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; }).then(() => {});

  /* Each open puzzle gets one of these. Everything it does later goes through later() or run(), which do nothing once it's over. */
  function session(o) {
    const me = { over: false, won: false, calm, timers: new Set(), frames: new Set(), undo: [] }, on = () => live === me && !me.over;
    return Object.assign(me, {
      on,
      keep: v => { if (on() && !me.won) o.keep(v); },
      later(ms, f) { const t = setTimeout(() => { me.timers.delete(t); if (on()) f(); }, ms); me.timers.add(t); },
      /* step(0..1) for ms, then then(). With reduced motion it goes straight to the end. */
      run(ms, step, then) {
        if (calm) { step(1); return me.later(260, () => then && then()); }
        const t0 = performance.now(); let id; const go = t => { me.frames.delete(id); if (!on()) return; const k = clamp((t - t0) / ms); step(k); if (k < 1) { id = requestAnimationFrame(go); me.frames.add(id); } else if (then) then(); }; id = requestAnimationFrame(go); me.frames.add(id);
      },
      listen(el, ev, f, opt) { const g = e => on() && f(e); el.addEventListener(ev, g, opt); me.undo.push(() => el.removeEventListener(ev, g, opt)); },
      /* The puzzle is solved: play its ending once, then hand over what was inside once. A press anywhere hurries it along, except on a tag, which does
         what it says. hurry() before the ending has properly started is remembered. */
      win(paid) {
        if (!on() || me.won) return; me.won = true; me.paid = !!paid; let given = false, ready = false, asked = false;
        const give = () => { if (given || !on()) return; given = true; o.done(paid); }, tag = e => e.target.closest && e.target.closest('.cu-tag');
        me.hurry = () => { if (ready) give(); else asked = true; }; if (!me.ending) return give();
        me.later(700, () => { ready = true; if (asked) return give(); me.listen(document, 'pointerdown', e => tag(e) || give()); me.listen(document, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !tag(e)) { e.preventDefault(); give(); } }); });
        if (o.won) o.won(me); me.ending(give);
      },
    });
  }
  function end() {
    if (!live) return; const me = live; live = null; me.over = true; me.timers.forEach(clearTimeout); me.frames.forEach(cancelAnimationFrame); me.undo.forEach(f => f());
    const st = document.getElementById('stage'); if (st) st.classList.remove('lean');
  }
  /* begin(o): o.keep(progress), o.done(paid). Returns the session the puzzle builds on. */
  const begin = o => { end(); live = session(o); return live; };
  const give = paid => live && live.win(paid), again = () => live && !live.won && live.reset && live.reset();

  /* clear: things can be dropped anywhere in the safe part, so the buttons have to keep right out of it. On a phone held sideways they stand in a column beside it. */
  /* Build the scene. safe: the part [x, y, w, h] that must always be in sight, in scene units measured from the middle of the picture. */
  function stage(me, box, { safe, art, world, note = '', tall = [96, 128], side = 0, share = .30, foot = 10, max = 1.4, clear = false }) {
    box.innerHTML = `<div class="cu"><div class="world">${art.map(([n, x, y, w, h]) => `<img class="plate" src="img/puzzles/${n}.webp" alt="" draggable="false" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`).join('')}${world}</div><div class="shade"></div>${note}<p class="mutter" aria-live="polite"></p></div>`;
    const cu = box.firstElementChild, w = cu.querySelector('.world'), n = cu.querySelector('.cu-note');
    const fit = () => {
      const W = cu.clientWidth, H = cu.clientHeight, up = W < H * 1.05, low = !up && clear && H < 480; cu.classList.toggle('tall', up); cu.classList.toggle('low', low); let l = 0, t = 10, r = 0, b = 10;
      if (up) { t = tall[0] - 40; b = tall[1]; if (n) t = n.offsetTop + n.offsetHeight + 6; } else if (n) l = Math.min(side, W * share); if (!up) b = clear && !low ? 78 : foot; if (low) r = 172;
      const s = Math.min((W - l - r - 12) / safe[2], (H - t - b) / safe[3], max); me.scale = s; w.style.transform = `translate(${l + (W - l - r) / 2}px, ${t + (H - t - b) / 2}px) scale(${s}) translate(${-(safe[0] + safe[2] / 2)}px, ${-(safe[1] + safe[3] / 2)}px)`; w.style.setProperty('--s', s);
    };
    fit(); me.listen(window, 'resize', fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => me.on() && fit());
    /* Walk over and lean in: the room swells towards the thing while the close-up comes out of it. */
    const spot = me.from; if (spot) { const b = cu.getBoundingClientRect(); cu.style.transformOrigin = `${spot.x - b.left}px ${spot.y - b.top}px`; const st = document.getElementById('stage'); st.style.setProperty('--lx', spot.px + '%'); st.style.setProperty('--ly', spot.py + '%'); st.classList.add('lean'); }
    Promise.race([Promise.all([...cu.querySelectorAll('.plate')].map(i => load(i.getAttribute('src')))), new Promise(k => setTimeout(k, 1500))]).then(() => me.on() && cu.classList.add('in'));
    me.mutter = (t, stay) => { const p = cu.querySelector('.mutter'); p.textContent = ''; p.classList.remove('in'); p.classList.toggle('stay', !!stay); void p.offsetWidth; p.textContent = t; p.classList.add('in'); };
    return cu;
  }
  /* Solved, and on its way open. Something they paid to force can still be walked away from, and then it costs nothing. */
  const hurry = () => !!(live && live.won && !live.paid && live.hurry) && (live.hurry(), true), inside = () => live && live.won && live.hurry && live.hurry();
  window.Closeup = { begin, end, give, again, hurry, inside, stage, load, calm, clamp, ease, get live() { return live; } };
})();
