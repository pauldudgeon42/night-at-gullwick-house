/* A conversation, as you see it: the guest standing in the room, their face changing, and the panel with what's been said.
   This file only shows things. js/game.js decides what can be asked, what it costs and what is learned. */
(function () {
  const $ = id => document.getElementById(id), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { MOODS, EYES, MANNER } = Cast, ROW = 1200 / 1404 * 100, LID = 396 / 2574 * 100;      // one picture holds all six faces, three by two, with a strip of closed eyes underneath
  let who = null, now = '', later = [], blinkT = 0, swapT = 0, go = null;
  const wait = (f, ms) => { const t = setTimeout(f, ms); later.push(t); return t; };
  const still = () => { later.forEach(clearTimeout); later = []; };

  /* ---------- the face ---------- */
  const at = m => { const i = MOODS.indexOf(m); return `${i % 3 * 50}% ${Math.floor(i / 3) * ROW}%`; };
  function face(m, quick) {
    if (m === now || !who) return; now = m; const box = $('cameo').querySelector('.cm-set'), old = [...box.querySelectorAll('.cm-face')], el = document.createElement('div'), e = (EYES[who] || {})[m], ms = quick || calm() ? 0 : MANNER[who].swap;
    el.className = 'cm-face'; el.dataset.mood = m; el.style.cssText = `background-image:url(img/people/${who}-talk.webp);background-position:${at(m)}`;
    if (e) el.innerHTML = `<i style="left:${e[0] * 100}%;top:${e[1] * 100}%;background-image:url(img/people/${who}-talk.webp);background-position:${MOODS.indexOf(m) * LID}% 100%"></i>`;
    box.append(el); if (ms) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); if (old.length) shut(el, 130); }
    clearTimeout(swapT); const clear = () => box.querySelectorAll('.cm-face').forEach(x => x !== box.lastElementChild && x.remove()); ms ? swapT = setTimeout(clear, ms + 40) : clear();
  }
  const shut = (el, ms) => { el.classList.add('shut'); setTimeout(() => el.classList.remove('shut'), ms); };
  function blink() {
    clearTimeout(blinkT); if (!who || calm()) return; const [a, b] = MANNER[who].blink;
    blinkT = setTimeout(() => { const el = $('cameo').querySelector('.cm-face:last-child'); if (el && !document.hidden) { shut(el, 120); if (Math.random() < .16) setTimeout(() => el.isConnected && shut(el, 100), 260); } blink(); }, (a + Math.random() * (b - a)) * 1000);
  }
  /* One small movement with each new line, and then they keep still. */
  function lean(k = 1) { if (calm()) return; const [x, y, r, ms] = MANNER[who].lean; $('cameo').querySelector('.cm-set').animate([{ transform: 'none' }, { transform: `translate(${x * k / 10}%, ${y * k / 10}%) rotate(${r * k}deg)`, offset: .4 }, { transform: 'none' }], { duration: ms * 1.6, easing: 'ease-in-out' }); }
  /* 'a>b': the second face arrives about when the second half of the line is being read. */
  function play(moods, text = '') { const [a, b] = moods.split('>'); face(a); if (b) wait(() => face(b), Math.min(Math.max(text.length * 21, 900), 3200)); }

  /* ---------- the panel ---------- */
  const plain = h => h.replace(/<[^>]*>/g, '');
  function open(o) {
    const fresh = who !== o.who, panel = $('talk'), was = document.activeElement && panel.contains(document.activeElement) && document.activeElement.dataset.v; still(); go = null;
    if (fresh) { who = o.who; now = ''; $('cameo').hidden = false; $('cameo').innerHTML = `<div class="cm-room" data-a="away"></div><div class="cm-who"><div class="cm-set"></div></div><i class="cm-bar"></i><i class="cm-bar low"></i>`; $('cameo').style.setProperty('--ox', o.from[0] + '%'); $('cameo').style.setProperty('--oy', o.from[1] + '%'); face((o.press ? Cast.mood(who, 'watch') : o.mood).split('>')[0], true); blink(); }
    document.body.classList.add('talking'); panel.hidden = false; panel.setAttribute('aria-label', `Talking to ${o.name}`);
    const shell = `<header><h2>${o.name}</h2><p>${o.role}</p></header><div class="tk-said" aria-live="polite"></div>`;
    const answer = () => {
      go = null; $('cameo').classList.remove('press'); panel.className = `in ${o.major ? 'major' : ''}`;
      panel.innerHTML = `${shell}<div class="asks ${o.cls || ''}" role="group" aria-label="${o.asked || 'What to ask'}">${o.asks}</div><footer>${o.foot}</footer>`;
      panel.querySelector('.tk-said').innerHTML = `${o.q ? `<p class="tk-q">${o.q}</p>` : ''}${o.beat ? `<p class="tk-beat">${o.beat}</p>` : ''}<p class="line">${o.line}</p>${o.more || ''}${o.note ? `<p class="tk-note">${o.note}</p>` : ''}`;
      const f = (was && [...panel.querySelectorAll('.asks button')].find(b => b.dataset.v === was)) || panel; f.focus({ preventScroll: true }); panel.scrollTop = 0; play(o.mood, plain(o.line)); if (!fresh || o.press) lean(); if (o.after) o.after(); panel.querySelectorAll('.tk-said, .asks').forEach(Fade.watch);
    };
    if (!o.press) return answer();
    /* A confrontation: the room falls away, what they told you is put in front of them, and nobody says anything for a moment. */
    $('cameo').classList.add('press'); panel.className = 'in pressing'; panel.innerHTML = `${shell}<footer><button class="tk-go" data-a="goon">Go on</button></footer>`;
    panel.querySelector('.tk-said').innerHTML = `<p class="tk-q">${o.q}</p><blockquote><small>What you were told</small>${o.press.told}</blockquote>${o.press.but ? `<blockquote class="but"><small>What you know</small>${o.press.but}</blockquote>` : ''}<p class="tk-beat">${o.press.beat}</p>`;
    panel.querySelector('.tk-go').focus({ preventScroll: true }); panel.scrollTop = 0; go = answer; lean(-1.4); play(o.press.mood, ' '.repeat(50)); o.beat = o.press.beat; if (o.press.sound) o.press.sound(); if (!calm()) wait(() => go && go(), Math.min(3600 + Math.max(0, plain(o.press.told + (o.press.but || '')).length - 120) * 22, 7000));   // longer quotes, longer pause
  }
  function close() { if (!who) return; still(); clearTimeout(blinkT); clearTimeout(swapT); who = null; now = ''; go = null; document.body.classList.remove('talking'); $('talk').hidden = true; $('talk').innerHTML = $('cameo').innerHTML = ''; $('cameo').hidden = true; $('cameo').classList.remove('press'); }
  /* Anything that scrolls fades out at the bottom while there's more of it to read. */
  window.Fade = { watch(el) { if (!el) return; const set = () => el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 6); el.addEventListener('scroll', set, { passive: true }); set(); } };
  window.Talk = { open, close, goon: () => go && go(), get who() { return who; }, get mood() { return now; }, get waiting() { return !!go; } };
})();
