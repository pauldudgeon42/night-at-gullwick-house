/* The five locks: a drawer, a torn note, a cipher wheel, a piano and a fuse box. Each is a close-up of the real thing, built on closeup.js.
   A puzzle draws itself, keeps its progress with me.keep(), says it's solved with me.win(), and leaves its ending in me.ending and its fresh start in me.reset. */
(function () {
  const { rep, rnd } = Art;
  const TITLES = { code: 'The locked drawer', letter: 'Torn to pieces', cipher: 'The scrambled note', piano: 'The singing lock', wires: 'The fuse box' };

  /* A picture of a moving part: `n` pictures across the sheet, each w x h, and this shows number f. */
  const cel = (f, n, w, h) => `${-(f % n) * w}px ${-Math.floor(f / n) * h}px`, mod = (a, n) => ((a % n) + n) % n;

  /* The drawer in the study desk. Three bone wheels, a latch to try, and whatever slides out. */
  function code(box, C, has, me, lines, saved) {
    const n = Array.isArray(saved) && saved.length === 3 ? saved.map(v => mod(v | 0, 10)) : [0, 0, 0], at = [...n], X = [-172, -46, 80], W = 116, H = 158, OUT = 219;
    const note = has('item:code') ? `<h3>The note says</h3><ol>${C.codeRooms.map(k => `<li>${D.COUNTS[k].what}</li>`).join('')}</ol><p>So: how many of each? Go and count them.</p>` : '<h3>No numbers yet</h3><p>Somebody must have written down a reminder. Look around the house for it.</p>';
    const cu = Closeup.stage(me, box, {
      safe: [-345, -250, 690, 625], side: 330, max: 1.16, art: [['drawer-back', -1100, -1100, 2200, 2200], ['drawer-mid', -520, -420, 1040, 920]], note: `<aside class="cu-note">${note}</aside>`,
      world: `<div class="under"></div><div class="mouth"><div class="slide"><img class="plate" src="img/puzzles/drawer-front.webp" alt="" draggable="false" style="left:-350px;top:-420px;width:700px;height:562px"><i class="gloom"></i>${X.map((x, i) => `<div class="wheel" role="spinbutton" tabindex="0" data-w="${i}" aria-label="Number ${i + 1}" aria-valuemin="0" aria-valuemax="9" style="left:${x - W / 2}px;top:${4 - H / 2}px;width:${W}px;height:${H}px"><i></i><button tabindex="-1" data-d="${i}" data-s="1" aria-label="Number ${i + 1} up"></button><button tabindex="-1" data-d="${i}" data-s="-1" aria-label="Number ${i + 1} down"></button></div>`).join('')}<button class="latch" id="tryit" aria-label="Slide the latch open"><img src="img/puzzles/drawer-latch.webp" alt="" draggable="false"></button></div></div>` });
    const wheels = [...cu.querySelectorAll('.wheel')], latch = cu.querySelector('#tryit'), slide = cu.querySelector('.slide'), under = cu.querySelector('.under'); let turning = false, drag = null, skip = false;
    const show = i => { const f = Math.round(mod(at[i], 10) * 6) % 60; wheels[i].firstElementChild.style.backgroundPosition = cel(Math.floor(f / 6) + f % 6 * 10, 10, W, H); };
    const label = i => { wheels[i].setAttribute('aria-valuenow', mod(n[i], 10)); };
    const roll = () => {    // every wheel runs on towards its number, with a click for each one it passes
      if (turning) return; turning = true; let last = performance.now();
      const step = t => { if (!me.on()) return; const dt = Math.min(140, t - last); last = t; let busy = false; n.forEach((v, i) => { if (drag && drag.i === i) return; const d = v - at[i]; if (!d) return; const was = Math.round(at[i]), go = Math.max(.35, Math.min(1.6, Math.abs(d))) * dt / 95; at[i] = me.calm || Math.abs(d) <= go ? v : at[i] + Math.sign(d) * go; if (Math.round(at[i]) !== was) Sound.play('ratchet'); if (at[i] !== v) busy = true; show(i); }); if (busy) me.frames.add(requestAnimationFrame(step)); else turning = false; };
      me.calm ? step(last) : me.frames.add(requestAnimationFrame(step));
    };
    const set = (i, v) => { if (me.won) return; n[i] = v; label(i); me.keep(n.map(q => mod(q, 10))); roll(); };
    wheels.forEach((w, i) => {
      show(i); label(i);
      w.querySelectorAll('button').forEach(b => b.onclick = () => { if (skip) { skip = false; return; } set(i, n[i] + +b.dataset.s); w.focus({ preventScroll: true }); });
      w.onkeydown = e => { const k = e.key; if (k === 'ArrowUp') set(i, n[i] + 1); else if (k === 'ArrowDown') set(i, n[i] - 1); else if (/^\d$/.test(k)) { let d = +k - mod(n[i], 10); if (d > 5) d -= 10; if (d < -5) d += 10; set(i, n[i] + d); if (wheels[i + 1]) wheels[i + 1].focus(); else latch.focus(); } else if (k === 'ArrowLeft') (wheels[i - 1] || w).focus(); else if (k === 'ArrowRight') (wheels[i + 1] || latch).focus(); else if (k === 'Enter') latch.click(); else return; e.preventDefault(); };
      w.onpointerdown = e => { if (me.won) return; skip = false; drag = { i, y: e.clientY, from: at[i], moved: false }; };
      w.onwheel = e => { e.preventDefault(); if (!w.spin || e.timeStamp - w.spin > 90) { w.spin = e.timeStamp; set(i, n[i] + (e.deltaY < 0 ? 1 : -1)); } };
    });
    me.listen(window, 'pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY) / (68 * me.scale); if (Math.abs(drag.y - e.clientY) > 7) drag.moved = true; if (drag.moved) { const was = Math.round(at[drag.i]); at[drag.i] = drag.from + d; if (Math.round(at[drag.i]) !== was) Sound.play('ratchet'); show(drag.i); } });
    const drop = () => { if (!drag) return; const { i, moved } = drag; drag = null; if (moved) { skip = true; me.later(60, () => { skip = false; }); set(i, Math.round(at[i])); } else roll(); }; me.listen(window, 'pointerup', drop); me.listen(window, 'pointercancel', drop);
    const slip = x => { latch.style.transform = `translateX(${x}px)`; };
    latch.onclick = () => {
      if (me.won || me.trying) return; if (n.every((v, i) => mod(v, 10) === C.code[i])) return me.win(); me.trying = true; Sound.play('rattle'); me.mutter('The latch moves a hair and stops. Not those numbers.');
      me.run(420, t => slip(me.calm ? 0 : 13 * Math.sin(t * Math.PI) * Math.abs(Math.cos(t * 9))), () => { slip(0); me.trying = false; });
    };
    latch.onkeydown = e => { if (e.key === 'ArrowLeft') wheels[2].focus(); };
    me.reset = () => { n.forEach((v, i) => { n[i] = v - mod(v, 10); label(i); }); me.keep([0, 0, 0]); roll(); };
    me.ending = give => {
      cu.classList.add('done'); Sound.play('latch');
      me.run(260, t => slip(64 * Closeup.ease(t)), () => { Sound.play('drawer'); me.run(900, t => { const k = 1 - Math.pow(1 - t, 3); slide.style.transform = `translateY(${OUT * k}px)`; under.style.opacity = k; under.style.transform = `translateY(${OUT * k}px)`; }, () => { Sound.play('unlock'); me.later(2200, give); }); });
    };
  }

  /* The note from the waste basket. Nine torn pieces on the library writing table. Neighbouring pieces share one tear, so the edges only meet when it's right. */
  function letter(box, C, has, me, lines, saved) {
    const R = rnd(C.tear % 1e6 + 1); let order; const W = 660, H = 426, w = W / 3, h = H / 3, GAP = 17, M = 26, Q = 2;
    do { order = [...Array(9).keys()]; for (let i = 8; i > 0; i--) { const j = Math.floor(R() * (i + 1));[order[i], order[j]] = [order[j], order[i]]; } } while (order.filter((v, i) => v === i).length > 2);
    const first = [...order]; if (Array.isArray(saved) && [...saved].sort().join() === '0,1,2,3,4,5,6,7,8') order = [...saved];
    const right = () => order.every((v, k) => v === k), at = i => [(i % 3 - 1) * (w + GAP), (Math.floor(i / 3) - 1) * (h + GAP)], slot = v => order.indexOf(v);
    const cu = Closeup.stage(me, box, { safe: [-372, -262, 744, 524], clear: true, art: [['letter-back', -1100, -1100, 2200, 2200], ['letter-mid', -680, -520, 1360, 1040]], world: `<div class="bits">${rep(9, v => `<button class="bit" data-p="${v}" style="width:${w}px;height:${h}px"><canvas width="${(w + 2 * M) * Q}" height="${(h + 2 * M) * Q}" style="left:${-M}px;top:${-M}px;width:${w + 2 * M}px;height:${h + 2 * M}px"></canvas></button>`)}</div><p class="sr" aria-live="polite"></p>` });
    const bits = [...cu.querySelectorAll('.bit')], say = cu.querySelector('.sr'); let pick = null, drag = null, skip = false, top = 1;

    /* Tears: every inside corner is nudged a little, and every edge between two corners is one ragged line that both pieces use. */
    const T = rnd(C.tear % 9999 + 7), n = a => (T() - .5) * 2 * a, corner = [...Array(4)].map((_, y) => [...Array(4)].map((_, x) => [x * w + (x % 3 ? n(11) : 0), y * h + (y % 3 ? n(9) : 0)]));
    const tear = (a, b) => { const N = 26, out = []; let d = 0, drift = n(1); for (let k = 0; k <= N; k++) { const t = k / N, soft = Math.sin(t * Math.PI) ** .5; d = d * .72 + n(3.4); const o = (d + drift * 7 * Math.sin(t * 5 + drift * 4)) * soft, L = Math.hypot(b[0] - a[0], b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * o, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * o]); } return out; };
    const across = corner.map((r, y) => [0, 1, 2].map(x => y % 3 ? tear(r[x], r[x + 1]) : [r[x], r[x + 1]])), down = [0, 1, 2].map(y => corner[y].map((q, x) => x % 3 ? tear(q, corner[y + 1][x]) : [q, corner[y + 1][x]]));
    const edges = v => { const x = v % 3, y = Math.floor(v / 3); return [[across[y][x], y > 0], [down[y][x + 1], x < 2], [[...across[y + 1][x]].reverse(), y < 2], [[...down[y][x]].reverse(), x > 0]]; };
    const words = [...Array(9)].map(() => []);
    const page = pic => {     // the whole note, written out once
      const c = document.createElement('canvas'); c.width = W * Q; c.height = H * Q; const g = c.getContext('2d'); g.scale(Q, Q); g.fillStyle = '#e9d9b0'; g.fillRect(0, 0, W, H); if (pic && !me.own) g.drawImage(pic, -10, -10, 680, 446); g.globalCompositeOperation = 'multiply'; g.textBaseline = 'alphabetic';
      /* The same words, in the same hand, as the letter that goes into the notebook. The Magpie's own letter is in a better hand. No line sits on a tear, and the last one leaves room for the feather. */
      const face = n => me.own ? `italic ${n}px Fell, serif` : `${n}px Gochi, cursive`, L = [], room = () => L.length < 4 ? 540 : me.own ? 430 : 360; let size = 50; g.fillStyle = me.own ? '#4a2430' : '#26324d';
      const paras = me.own ? me.text.replace(/^(Dear Lady Gullwick,) (\w)/, (m, p, q) => `${p}\n${q.toUpperCase()}`).split('\n') : [me.text];
      for (; size > 20; size -= 2) { g.font = face(size); L.length = 0; for (const p of paras) { L.push(''); for (const q of p.split(' ')) { const z = L[L.length - 1], j = z ? z + ' ' + q : q; if (z && g.measureText(j).width > room()) L.push(q); else L[L.length - 1] = j; } } if (L.length < 5) break; }
      words.forEach(q => { q.length = 0; }); L.forEach((z, i) => { let x = me.own ? 60 : W / 2 - g.measureText(z).width / 2; const m = h * (i + 1.5) / 2, y = m + size * .3; for (const q of z.split(' ')) { const u = g.measureText(q).width; g.save(); g.translate(x + u / 2, y); g.rotate((q.length % 3 - 1) * .01); g.fillText(q, -u / 2, 0); g.restore(); words[Math.min(2, Math.max(0, Math.floor((x + u / 2) / w))) + 3 * Math.min(2, Math.floor(m / h))].push(q); x += u + g.measureText(' ').width; } });
      if (quill.naturalWidth) { const q = 122, r = q * quill.naturalWidth / quill.naturalHeight; g.save(); g.translate(W - 88, H - 88); g.rotate(-.42); g.filter = 'brightness(.32) contrast(1.3)'; g.drawImage(quill, -r / 2, -q / 2, r, q); g.restore(); } return c;
    };
    const cut = src => bits.forEach((b, v) => {
      const x0 = v % 3 * w - M, y0 = Math.floor(v / 3) * h - M, E = edges(v), all = E.flatMap(q => q[0]), path = g => { g.beginPath(); all.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x - x0, y - y0)); g.closePath(); }, S = Q;
      const o = document.createElement('canvas'), g = o.getContext('2d'); o.width = (w + 2 * M) * S; o.height = (h + 2 * M) * S; g.scale(S, S); g.save(); path(g); g.clip(); g.drawImage(src, -x0, -y0, W, H); g.restore();
      const Z = rnd(C.tear % 777 + v * 31 + 3); g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round'; for (const [pts, torn] of E) if (torn) for (let i = 1; i < pts.length; i++) { g.lineWidth = 2.2 + Z() * 6.5; g.beginPath(); g.moveTo(pts[i - 1][0] - x0, pts[i - 1][1] - y0); g.lineTo(pts[i][0] - x0, pts[i][1] - y0); g.stroke(); }
      const q = b.firstElementChild.getContext('2d'); q.setTransform(S, 0, 0, S, 0, 0); q.clearRect(0, 0, 999, 999); path(q); q.fillStyle = '#fbf3df'; q.fill(); q.save(); q.clip(); q.shadowColor = 'rgba(70, 48, 20, .55)'; q.shadowBlur = 3 * S; q.shadowOffsetY = 1; q.drawImage(o, 0, 0, w + 2 * M, h + 2 * M); q.restore(); path(q); q.strokeStyle = 'rgba(90, 66, 34, .45)'; q.lineWidth = .7; q.stroke();
    });
    const put = (v, x, y, turn = (v * 7 % 5 - 2) * .9) => { bits[v].style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${turn}deg)`; };
    const draw = () => { bits.forEach((b, v) => { const i = slot(v); b.dataset.i = i; b.tabIndex = i === (draw.at || 0) ? 0 : -1; b.classList.toggle('up', pick === i); b.setAttribute('aria-pressed', pick === i); b.setAttribute('aria-label', `Place ${i + 1}: ${words[v].length ? `a piece with “${words[v].join(' ')}”` : 'a blank piece'}`); if (!drag || drag.v !== v) put(v, ...at(i)); }); };
    const swap = (i, j) => { const a = order[i], b = order[j]; [order[i], order[j]] = [b, a]; pick = null; [a, b].forEach(v => { bits[v].style.zIndex = ++top; }); Sound.play('paper'); me.keep([...order]); draw(); if (right()) me.win(); };
    const focus = i => { draw.at = i; draw(); bits[order[i]].focus({ preventScroll: true }); };
    bits.forEach((b, v) => {
      b.onclick = () => { if (me.won) return; if (skip) { skip = false; return; } const i = slot(v); if (pick === null) { pick = i; b.style.zIndex = ++top; Sound.play('lift'); draw.at = i; draw(); say.textContent = 'Picked up.'; } else if (pick === i) { pick = null; draw(); say.textContent = 'Put down.'; } else { swap(pick, i); if (!me.won) focus(i); say.textContent = 'Swapped.'; } };
      b.onkeydown = e => { const d = { ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const i = slot(v), j = i + d; if (j < 0 || j > 8 || (Math.abs(d) === 1 && Math.floor(i / 3) !== Math.floor(j / 3))) return; focus(j); };
      b.onpointerdown = e => { if (me.won) return; skip = false; drag = { v, x: e.clientX, y: e.clientY, on: false }; };
    });
    const near = (x, y) => Math.min(2, Math.max(0, Math.round(x / (w + GAP)) + 1)) + 3 * Math.min(2, Math.max(0, Math.round(y / (h + GAP)) + 1));
    me.listen(window, 'pointermove', e => { if (!drag || me.won) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 8) return; drag.on = true; pick = null; draw(); const b = bits[drag.v]; b.style.zIndex = ++top; b.classList.add('up', 'held'); Sound.play('lift'); } const [x, y] = at(slot(drag.v)); drag.to = [x + dx / me.scale, y + dy / me.scale]; put(drag.v, ...drag.to, 1.5); });
    const drop = () => { if (!drag) return; const { v, on, to } = drag; drag = null; if (!on) return; bits[v].classList.remove('held'); skip = true; me.later(60, () => { skip = false; }); const i = slot(v), j = near(...to); if (i !== j) swap(i, j); else draw(); }; me.listen(window, 'pointerup', drop); me.listen(window, 'pointercancel', drop);
    me.reset = () => { order = [...first]; pick = null; me.keep(null); Sound.play('paper'); draw(); };
    me.ending = give => {
      cu.classList.add('done'); if (!right()) { order = [...Array(9).keys()]; pick = null; draw(); }
      me.later(me.calm ? 50 : 420, () => { cu.classList.add('whole'); Sound.play('paper'); bits.forEach((b, v) => put(v, (v % 3 - 1) * w, (Math.floor(v / 3) - 1) * h, 0)); me.later(2400, give); });
    };
    const pic = new Image(), quill = new Image(), go = () => { if (me.over) return; cut(page(pic.naturalWidth ? pic : null)); draw(); }; pic.onload = pic.onerror = quill.onload = go; pic.src = 'img/puzzles/letter-paper.webp'; quill.src = 'img/ui/nb-feather.webp'; if (document.fonts) document.fonts.load(me.own ? 'italic 58px Fell' : '58px Gochi').then(go, () => {}); draw(); if (right()) me.later(500, () => me.win());
  }

  /* The cipher wheel on the attic trunk. The paper ring holds the letters as they were written; the brass ring round it says what each one means. */
  function cipher(box, C, has, me, lines, saved) {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', STEP = 360 / 26, rot = [0, 0], ok = i => rot[i] === C.cipher[i]; let cur = 0;
    if (saved && Array.isArray(saved.r)) { saved.r.slice(0, 2).forEach((v, i) => { rot[i] = mod(v | 0, 26); }); cur = saved.l === 1 ? 1 : 0; }
    const enc = lines.map((t, i) => t.replace(/[A-Z]/g, ch => A[(A.indexOf(ch) + C.cipher[i]) % 26])), read = i => enc[i].replace(/[A-Z]/g, ch => A[(A.indexOf(ch) - rot[i] + 26) % 26]);
    const cu = Closeup.stage(me, box, {
      safe: [-362, -346, 724, 776], side: 620, share: .43, foot: 64, art: [['cipher-back', -1150, -1150, 2300, 2300], ['cipher-mid', -420, -420, 840, 880]],
      note: `<aside class="cu-note doc">${lines.map((_, i) => `<button class="cline" data-l="${i}">${enc[i].split(' ').map(q => `<span>${[...q].map(ch => `<i><b>${ch}</b><u></u></i>`).join('')}</span>`).join(' ')}</button>`).join('')}<p class="sr" aria-live="polite"></p></aside>`,
      world: `<div class="turner" role="slider" tabindex="0" aria-label="Cipher wheel" aria-valuemin="0" aria-valuemax="25"><img class="ring" src="img/puzzles/cipher-ring.webp" alt="" draggable="false"><img class="hub" src="img/puzzles/cipher-hub.webp" alt="" draggable="false"></div><button class="thumb" tabindex="-1" data-t="1" style="left:-272px" aria-label="Turn the wheel left"></button><button class="thumb" tabindex="-1" data-t="-1" style="left:132px" aria-label="Turn the wheel right"></button>` });
    const rows = [...cu.querySelectorAll('.cline')], ring = cu.querySelector('.ring'), wheel = cu.querySelector('.turner'), say = cu.querySelector('.sr'); let at = -rot[cur], to = at, turning = false, drag = null;
    const spin = () => { ring.style.transform = `rotate(${at * STEP}deg)`; };
    const draw = () => {
      rows.forEach((b, i) => { const t = read(i).replace(/ /g, ''), on = cur === i; b.querySelectorAll('u').forEach((u, k) => { u.textContent = t[k]; }); b.classList.toggle('on', on); b.classList.toggle('ok', ok(i)); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Line ${i + 1}${on ? ', on the wheel' : ''}: ${read(i)}`); });
      wheel.setAttribute('aria-valuenow', rot[cur]); wheel.setAttribute('aria-valuetext', `${A[rot[cur]]} means A. Line ${cur + 1} reads: ${read(cur)}`);
    };
    const roll = () => { if (turning) return; turning = true; let last = performance.now(); const go = t => { if (!me.on()) return; const dt = Math.min(140, t - last); last = t; if (drag) { turning = false; return; } const d = to - at, k = Math.max(1, Math.abs(d) * 1.2) * dt / 85, was = Math.round(at); if (me.calm || Math.abs(d) <= k) at = to; else at += Math.sign(d) * k; if (Math.round(at) !== was) Sound.play('ratchet'); spin(); if (at !== to) me.frames.add(requestAnimationFrame(go)); else turning = false; }; me.calm ? go(last) : me.frames.add(requestAnimationFrame(go)); };
    const aim = () => { let d = mod(-rot[cur] - to, 26); if (d > 13) d -= 26; to += d; roll(); }, keep = () => me.keep({ r: [...rot], l: cur });
    const line = i => { if (me.won) return; cur = i; keep(); draw(); aim(); };
    const check = () => { if (!ok(cur)) return; Sound.play('clue'); say.textContent = `Line ${cur + 1}: ${read(cur)}`; if (ok(1 - cur)) return me.win(); const was = cur; me.later(900, () => { if (cur === was && !me.won && !drag && ok(was)) line(1 - was); }); };
    const step = d => { if (me.won) return; rot[cur] = mod(rot[cur] + d, 26); to -= d; keep(); draw(); roll(); check(); };
    rows.forEach((b, i) => { b.onclick = () => line(i); }); cu.querySelectorAll('.thumb').forEach(b => { b.onclick = () => step(+b.dataset.t); });
    cu.addEventListener('keydown', e => { const k = e.key, d = { ArrowLeft: 1, ArrowRight: -1 }[k]; if (d) step(d); else if (k === 'ArrowUp' || k === 'ArrowDown') { line(k === 'ArrowUp' ? 0 : 1); if (rows.includes(document.activeElement)) rows[cur].focus(); } else return; e.preventDefault(); });
    wheel.onwheel = e => { e.preventDefault(); if (!wheel.spun || e.timeStamp - wheel.spun > 70) { wheel.spun = e.timeStamp; step(e.deltaY < 0 ? 1 : -1); } };
    const angle = e => { const b = wheel.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI / STEP; };
    wheel.onpointerdown = e => { if (me.won) return; drag = { a: angle(e), moved: false }; };
    me.listen(window, 'pointermove', e => { if (!drag || me.won) return; const a = angle(e); let d = a - drag.a; if (d > 13) d -= 26; if (d < -13) d += 26; drag.a = a; const was = Math.round(at); at += d; spin(); if (Math.round(at) !== was) { drag.moved = true; Sound.play('ratchet'); rot[cur] = mod(-Math.round(at), 26); draw(); } });
    const drop = () => { if (!drag) return; const { moved } = drag; drag = null; to = Math.round(at); rot[cur] = mod(-to, 26); keep(); draw(); roll(); if (moved) check(); }; me.listen(window, 'pointerup', drop); me.listen(window, 'pointercancel', drop);
    me.reset = () => { rot[0] = rot[1] = 0; cur = 0; me.keep(null); draw(); aim(); };
    me.ending = give => { cu.classList.add('done', 'read'); rot[0] = C.cipher[0]; rot[1] = C.cipher[1]; draw(); aim(); Sound.play('latch'); me.later(2600, give); };
    spin(); draw(); if (ok(0) && ok(1)) me.later(500, () => me.win());
  }

  /* The six notes on their stave, for the piano's music desk and for the page when it's found. */
  const NOTE = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], staff = tune => rep(5, i => `<path d="M24 ${88 + i * 16}H476"/>`) + '<text class="clef" x="26" y="152">𝄞</text>' + tune.map((n, i) => { const x = 122 + i * 62, y = 168 - n * 8; return (n === 0 ? `<path d="M${x - 18} 168H${x + 18}"/>` : '') + `<g class="nt" data-j="${i}"><ellipse cx="${x}" cy="${y}" rx="11" ry="8" transform="rotate(-18 ${x} ${y})"/><path class="stem" d="${n < 6 ? `M${x + 10} ${y - 2}V${y - 48}` : `M${x - 10} ${y + 2}V${y + 48}`}"/><text x="${x}" y="58">${NOTE[n]}${n === 7 ? '↑' : ''}</text></g>`; }).join('');

  /* The music room piano. Every key plays. The eight from C to C have their names painted on, and six brass pins rise as the tune comes right. */
  function piano(box, C, has, me, lines, saved) {
    const N = NOTE, sheet = has('item:sheet'), P = 92, X = i => (i - 9.5) * P, SEMI = [0, 2, 4, 5, 7, 9, 11], midi = i => 60 + 12 * Math.floor((i - 6) / 7) + SEMI[mod(i - 6, 7)], SHIFT = { 0: -.08, 1: .08, 3: -.10, 4: 0, 5: .10 };
    const blacks = [...Array(19).keys()].filter(i => mod(i - 6, 7) in SHIFT).map((i, q) => ({ i, q, x: X(i) + P / 2 + SHIFT[mod(i - 6, 7)] * P })), side = (i, s) => { const b = blacks.find(k => k.i === (s < 0 ? i - 1 : i)); return b ? b.x - s * 28.5 : X(i) + s * 45; };
    const photo = (n, l, t) => `<i class="dip" style="background-image:url(img/puzzles/piano-${n}.webp);background-position:${-930 - l}px ${-45 - t}px"></i>`;
    const white = i => { const l = X(i) - 46, a = side(i, -1) - l, b = side(i, 1) - l, k = i - 6; return `<button class="key" ${k >= 0 && k < 8 ? `data-k="${k}" aria-label="${k === 7 ? 'High C' : N[k]}"` : `aria-label="Another ${N[mod(k, 7)]}"`} tabindex="${k === 0 ? 0 : -1}" data-w="${i}" data-n="${midi(i)}" style="left:${l}px;top:0;width:92px;height:410px;clip-path:polygon(${a}px 0,${b}px 0,${b}px 238px,92px 238px,92px 410px,0 410px,0 238px,${a}px 238px)">${photo('w' + i % 3, l, 0)}${k >= 0 && k < 8 ? `<span>${N[k]}${k === 7 ? '<sup>↑</sup>' : ''}</span>` : ''}</button>`; };
    const black = ({ i, q, x }) => `<button class="key ebony" aria-label="${N[mod(i - 6, 7)]} sharp" tabindex="-1" data-w="${i}" data-n="${midi(i) + 1}" style="left:${x - 28}px;top:-36px;width:56px;height:298px">${photo('b' + q % 2, x - 28, -36)}</button>`;
    const cu = Closeup.stage(me, box, {
      safe: [-376, -545, 752, 960], foot: 60, art: [['piano-back', -1150, -1150, 2300, 2300], ['piano-mid', -700, -620, 1400, 1060]],
      world: `<img class="plate flame" src="img/puzzles/piano-flame.webp" alt="" draggable="false" style="left:-700px;top:-620px;width:1400px;height:1060px">${sheet ? `<img class="plate" src="img/puzzles/piano-sheet.webp" alt="" draggable="false" style="left:-280px;top:-530px;width:560px;height:300px"><svg class="tune" viewBox="0 0 500 226" role="img" aria-label="Sheet music: ${C.tune.map(n => n === 7 ? 'high C' : N[n]).join(', ')}">${staff(C.tune)}</svg>` : ''}<div class="fall"><img src="img/puzzles/piano-panel.webp" alt="" draggable="false"></div>${rep(6, i => `<i class="pin" style="left:${-180 + 60 * i}px;background-position:${-10 - 60 * i}px 0"></i>`)}<div class="keyboard">${rep(20, white)}${blacks.map(black).join('')}</div><p class="sr" aria-live="polite"></p>` });
    const keys = [...cu.querySelectorAll('.key')], pins = cu.querySelectorAll('.pin'), notes = cu.querySelectorAll('.nt'), whites = keys.filter(k => !k.matches('.ebony')), say = cu.querySelector('.sr'); let pos = 0, played = sheet && Array.isArray(saved) ? saved.slice(-6) : [];
    const count = () => { for (pos = played.length; pos && !played.slice(-pos).every((n, i) => n === C.tune[i]); pos--); }, draw = () => { pins.forEach((d, i) => d.classList.toggle('on', i < pos)); notes.forEach((d, i) => d.classList.toggle('on', i < pos)); };
    const press = b => {
      if (me.won) return; Sound.play('note', +b.dataset.n); b.classList.add('down'); const mark = b.mark = {}; me.later(170, () => { if (b.mark === mark && !b.held) b.classList.remove('down'); });
      if (!sheet) { me.mutter('A lovely sound, but it isn’t a tune. A page is missing from the music desk.'); return; }
      const was = pos; played = [...played, b.dataset.k === undefined ? -1 : +b.dataset.k].slice(-6); count(); draw(); me.keep([...played]); if (pos > was) Sound.play('ratchet'); say.textContent = `${pos} of 6.`; if (pos === 6) me.win();
    };
    const up = b => { b.held = false; me.later(60, () => { if (!b.held) b.classList.remove('down'); }); }; let hand = null;
    keys.forEach(b => {
      b.onpointerdown = e => { if (e.button) return; hand = b; b.held = true; b.hit = e.timeStamp; press(b); }; b.onclick = e => { if (b.hit && e.timeStamp - b.hit < 1500 && e.detail) { b.hit = 0; return; } press(b); };
      b.onkeydown = e => { const i = whites.indexOf(b), j = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key]; if (j === undefined || i < 0 || !whites[j]) return; e.preventDefault(); whites.forEach((k, q) => { k.tabIndex = q === j ? 0 : -1; }); whites[j].focus({ preventScroll: true }); };
    });
    const lift = () => { if (hand) { up(hand); hand = null; } }; me.listen(window, 'pointerup', lift); me.listen(window, 'pointercancel', lift);
    me.listen(document, 'keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = /^[1-8]$/.test(e.key) ? +e.key - 1 : 'cdefgab'.indexOf(e.key.toLowerCase()); if (k < 0) return; press(cu.querySelector(`[data-k="${k === 0 && e.key === 'C' && e.shiftKey ? 7 : k}"]`)); });
    me.reset = () => { played = []; pos = 0; me.keep(null); draw(); Sound.play('latch'); };
    me.ending = give => { cu.classList.add('done'); const p = cu.querySelector('.fall img'); me.later(me.calm ? 0 : 520, () => { Sound.play('hatch'); me.run(700, t => { p.style.transform = `translateY(${88 * Closeup.ease(t)}px)`; }, () => { Sound.play('unlock'); me.later(2200, give); }); }); };
    count(); draw(); if (!sheet) me.later(900, () => me.mutter('The music desk is empty. The page that belongs there must be somewhere in the house.')); else if (pos === 6) me.later(500, () => me.win());
  }

  /* The fuse box in the boathouse. Twenty porcelain rotaries carry the power from the fuse on the left to the fuse on the right, and so to the bulb. */
  function wires(box, C, has, me, lines, saved) {
    const W = 5, H = 4, R = rnd(C.wires % 1e6 + 7), DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // N E S W
    const T = { I: [0, 2], L: [0, 1], T: [0, 1, 2] };
    let path; const r0 = R.i(0, H - 1), r1 = R.i(0, H - 1);
    (function walk() { for (;;) { const seen = new Set([r0 * W]); let x = 0, y = r0; path = [[0, r0]]; for (let k = 0; k < 40; k++) { if (x === W - 1 && y === r1) return; const o = [0, 1, 2, 3].filter(d => { const a = x + DX[d], b = y + DY[d]; return a >= 0 && a < W && b >= 0 && b < H && !seen.has(b * W + a); }); if (!o.length) break; const d = R.of(o); x += DX[d]; y += DY[d]; seen.add(y * W + x); path.push([x, y]); } } })();
    const cell = {}; path.forEach(([x, y], i) => { const din = i ? dirTo(path[i], path[i - 1]) : 3, dout = i < path.length - 1 ? dirTo(path[i], path[i + 1]) : 1; cell[y * W + x] = { t: (din + 2) % 4 === dout ? 'I' : 'L' }; });
    function dirTo(a, b) { return [0, 1, 2, 3].find(d => a[0] + DX[d] === b[0] && a[1] + DY[d] === b[1]); }
    for (let i = 0; i < W * H; i++) { cell[i] = cell[i] || { t: R.of(['I', 'L', 'L', 'T']) }; cell[i].r = R.i(0, 3); }
    const ports = i => T[cell[i].t].map(d => (d + cell[i].r) % 4);
    const flow = () => { const lit = new Set(), q = []; if (ports(r0 * W).includes(3)) { lit.add(r0 * W); q.push(r0 * W); } while (q.length) { const i = q.pop(), x = i % W, y = Math.floor(i / W); for (const d of ports(i)) { const a = x + DX[d], b = y + DY[d], j = b * W + a; if (a >= 0 && a < W && b >= 0 && b < H && !lit.has(j) && ports(j).includes((d + 2) % 4)) { lit.add(j); q.push(j); } } } return lit; };
    if (flow().has(r1 * W + W - 1)) cell[r0 * W].r = (cell[r0 * W].r + 1) % 4;
    const first = cell_(), A = 124, S = 106, px = x => A * (x - 2), py = y => -176 + A * y, WAY = ['up', 'right', 'down', 'left'], END = r1 * W + W - 1; function cell_() { return Array.from({ length: W * H }, (_, i) => cell[i].r); }
    if (Array.isArray(saved) && saved.length === W * H) saved.forEach((r, i) => { cell[i].r = mod(r | 0, 4); });
    const link = (side, row) => `<div class="fuse-link" data-side="${side}" data-row="${row}" style="left:${side * 362.5 - 46}px;top:${py(row) - 20}px"><img src="img/puzzles/fuse-link.webp" alt="" draggable="false"><i></i></div>`;
    const cu = Closeup.stage(me, box, {
      safe: [-482, -505, 964, 990], tall: [56, 96], art: [['fuse-back', -1150, -1150, 2300, 2300], ['fuse-mid', -520, -540, 1040, 1060]],
      world: `${link(-1, r0)}${link(1, r1)}<svg class="run" viewBox="-520 -540 1040 1060" aria-hidden="true"></svg>${rep(W * H, i => `<button class="tile" data-i="${i}" style="left:${px(i % W) - A / 2}px;top:${py(Math.floor(i / W)) - A / 2}px"><i class="disc"></i><i class="fuse-live"></i><svg viewBox="-53 -53 106 106" aria-hidden="true"></svg></button>`)}
        <svg class="needles" viewBox="-520 -540 1040 1060" aria-hidden="true"><g id="volts" transform="translate(-235 -295)"><path d="M-1.6 6L0 -43L1.6 6Z"/><circle r="5"/></g><g id="amps" transform="translate(235 -295)"><path d="M-1.6 6L0 -43L1.6 6Z"/><circle r="5"/></g></svg>
        <div class="hole"><img class="hatch" src="img/puzzles/fuse-hatch.webp" alt="" draggable="false"></div><button class="lever" data-a="again" aria-label="Pull the lever to start again"><i></i></button>
        <img class="plate lamp" src="img/puzzles/fuse-back-lit.webp" alt="" draggable="false" style="left:-1150px;top:-1150px;width:2300px;height:2300px"><div class="halo"></div><p class="sr" aria-live="polite"></p>` });
    const tiles = [...cu.querySelectorAll('.tile')], run = cu.querySelector('.run'), say = cu.querySelector('.sr'), at = first.map((_, i) => cell[i].r), to = [...at], lever = cu.querySelector('.lever'), needle = { volts: 0, amps: 0 }, want = { volts: 0, amps: 0 }; let turning = false, was = -1;
    const base = i => ({ I: 0, L: 24, T: 48 }[cell[i].t]), disc = i => { tiles[i].children[0].style.backgroundPosition = cel(base(i) + Math.round(mod(at[i], 4) * 6) % 24, 12, S, S); };
    const pt = d => [DX[d] * 53, DY[d] * 53];
    /* Follow the power outwards from the fuse, so the little lights run the way it flows. */
    const trace = () => { const from = {}, q = []; if (ports(r0 * W).includes(3)) { from[r0 * W] = 3; q.push(r0 * W); } while (q.length) { const i = q.shift(), x = i % W, y = Math.floor(i / W); for (const d of ports(i)) { const a = x + DX[d], b = y + DY[d], j = b * W + a; if (a >= 0 && a < W && b >= 0 && b < H && from[j] === undefined && ports(j).includes((d + 2) % 4)) { from[j] = (d + 2) % 4; q.push(j); } } } return from; };
    const draw = quiet => {
      const lit = flow(), from = trace(), ok = lit.has(END) && ports(END).includes(1);
      tiles.forEach((b, i) => {
        const on = lit.has(i), p = ports(i); b.classList.toggle('lit', on); b.dataset.ports = p.join(); b.children[1].style.backgroundPosition = cel({ I: 0, L: 4, T: 8 }[cell[i].t] + cell[i].r, 12, S, S);
        b.children[2].innerHTML = on ? p.filter(d => d !== from[i]).map(d => { const [a, c] = pt(from[i]), [e_, f] = pt(d); return `<path d="M${a} ${c}L0 0L${e_} ${f}"/>`; }).join('') : '';
        b.setAttribute('aria-label', `Row ${Math.floor(i / W) + 1}, number ${i % W + 1}: joins ${p.map(d => WAY[d]).join(' and ')}${on ? ', live' : ''}`);
      });
      run.innerHTML = `<path d="M-417 ${py(r0)}H-300"/>` + (ok ? `<path d="M300 ${py(r1)}H417V-270L395 -318H300L95 -300L40 -315"/>` : ''); cu.querySelector('.fuse-link[data-side="1"]').classList.toggle('lit', ok);
      if (!quiet && lit.size !== was) { if (lit.size > was) Sound.play('spark'); say.textContent = ok ? 'The bulb lights.' : `${lit.size} of ${W * H} live.`; } was = lit.size; want.volts = lit.size / (W * H); want.amps = ok ? .78 : 0; move(); return ok;
    };
    const point = () => Object.keys(needle).forEach(k => cu.querySelector('#' + k).setAttribute('transform', `translate(${k === 'volts' ? -235 : 235} -295) rotate(${-50 + 100 * needle[k]})`));
    let swinging = false; const move = () => { if (me.calm) { Object.assign(needle, want); return point(); } if (swinging) return; swinging = true; const v = { volts: 0, amps: 0 }, go = () => { if (!me.on()) return; let busy = false; for (const k in needle) { v[k] = (v[k] + (want[k] - needle[k]) * .045) * .86; needle[k] = Closeup.clamp(needle[k] + v[k], -.04, 1.06); if (Math.abs(v[k]) + Math.abs(want[k] - needle[k]) > .002) busy = true; } point(); if (busy) me.frames.add(requestAnimationFrame(go)); else swinging = false; }; me.frames.add(requestAnimationFrame(go)); };
    const spin = () => {     // every rotary turns on towards where it should be, a quarter turn in about a sixth of a second
      if (me.calm) { to.forEach((v, i) => { at[i] = v; disc(i); tiles[i].classList.remove('turning'); }); return; } if (turning) return; turning = true; let last = performance.now();
      const go = t => { if (!me.on()) return; const dt = Math.min(140, t - last); last = t; let busy = false; to.forEach((v, i) => { const d = v - at[i]; if (!d) return; const k = Math.max(1, Math.abs(d)) * dt / 165; if (Math.abs(d) <= k) { at[i] = v; tiles[i].classList.remove('turning'); } else { at[i] += Math.sign(d) * k; busy = true; } disc(i); }); if (busy) me.frames.add(requestAnimationFrame(go)); else turning = false; }; me.frames.add(requestAnimationFrame(go));
    };
    tiles.forEach((b, i) => {
      disc(i);
      b.onclick = () => { if (me.won || me.busy) return; cell[i].r = (cell[i].r + 1) % 4; to[i]++; b.classList.add('turning'); Sound.play('rotary'); spin(); me.keep(cell_()); if (draw()) me.win(); };
      b.onkeydown = e => { const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (d === undefined) return; e.preventDefault(); const x = i % W + DX[d], y = Math.floor(i / W) + DY[d]; if (x >= 0 && x < W && y >= 0 && y < H) tiles[y * W + x].focus(); };
    });
    const throwIt = f => { lever.firstElementChild.style.backgroundPosition = `${-150 * Math.round(6 * f)}px 0`; };
    me.reset = () => { if (me.busy) return; me.busy = true; Sound.play('lever'); me.run(230, throwIt, () => { cu.classList.add('dead'); first.forEach((r, i) => { let d = r - mod(to[i], 4); if (d > 2) d -= 4; if (d < -2) d += 4; cell[i].r = r; to[i] += d; if (d) tiles[i].classList.add('turning'); }); me.keep(null); spin(); draw(true); me.run(420, () => {}, () => { Sound.play('lever'); me.run(200, t => throwIt(1 - t), () => { cu.classList.remove('dead'); me.busy = false; if (!me.calm) draw(); }); }); }); };
    me.ending = give => {
      const lamps = cu.querySelectorAll('.lamp, .halo'), glow = v => lamps.forEach(l => { l.style.opacity = v; }), hatch = cu.querySelector('.hatch'); const open = () => { Sound.play('hatch'); me.run(620, t => { hatch.style.transform = `translateY(${127 * Closeup.ease(t)}px)`; }, () => { Sound.play('unlock'); me.later(2200, give); }); };
      cu.classList.add('done'); if (!ports(END).includes(1) || !flow().has(END)) return open();      // forced: the hatch gives way, but nothing lights
      Sound.play('hum');
      const beat = [0, .5, .1, .75, .25, .95, .6, 1]; me.run(850, t => glow(me.calm ? 1 : beat[Math.min(7, Math.floor(t * 8))]), () => { glow(1); cu.classList.add('alight'); me.later(me.calm ? 0 : 350, open); });
    };
    if (draw(true)) me.later(300, () => me.win());      // it was finished last time, but nobody stayed to see
  }

  const ART = { code: ['drawer-back', 'drawer-mid', 'drawer-front', 'drawer-wheels', 'drawer-latch'], letter: ['letter-back', 'letter-mid', 'letter-paper'], cipher: ['cipher-back', 'cipher-mid', 'cipher-ring', 'cipher-hub'], piano: ['piano-back', 'piano-mid', 'piano-flame', 'piano-sheet', 'piano-panel', 'piano-pips', 'piano-w0', 'piano-w1', 'piano-w2', 'piano-b0', 'piano-b1'], wires: ['fuse-back', 'fuse-mid', 'fuse-tiles', 'fuse-live', 'fuse-hatch', 'fuse-lever', 'fuse-link', 'fuse-back-lit'] };
  window.Puzzles = { staff, TITLES, ART, open: { code, letter, cipher, piano, wires }, preload: k => (ART[k] || []).forEach(n => Closeup.load(`img/puzzles/${n}.webp`)) };
})();
