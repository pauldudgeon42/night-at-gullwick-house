/* The house map: Gullwick House with its front taken off.
   The house itself is a photograph of a model (art-src/rooms/house.py) with a hole where each room goes. Behind every hole is the game's own small picture of
   that room, as a button. This file only draws what it's given. js/game.js decides what the player is allowed to know. */
(() => {
  'use strict';
  /* Where the holes are, in hundredths of the picture. Written by house.py. */
  const P = /* PLACES */ {"wide":{"size":[1600,900],"rooms":{"kitchen":{"cut":[24.38,61.21,16.8,16.99],"pic":[25.09,60.97,16.34,16.52]},"hall":{"cut":[42.17,61.21,16.8,16.99],"pic":[42.39,60.97,16.34,16.52]},"gallery":{"cut":[59.97,61.21,16.8,16.99],"pic":[59.69,60.97,16.34,16.52]},"library":{"cut":[24.38,41.88,20.86,17.57],"pic":[25.09,42.17,20.28,17.09]},"study":{"cut":[55.91,41.88,20.86,17.57],"pic":[55.75,42.17,20.28,17.09]},"attic":{"cut":[38.22,22.55,24.71,17.57],"pic":[38.55,23.37,24.03,17.09]},"conservatory":{"cut":[81.22,61.21,16.47,16.99],"pic":[80.36,60.97,16.02,16.52]},"boathouse":{"cut":[2.64,76.44,16.8,16.69],"pic":[3.94,75.78,16.34,16.23]}}},"tall":{"size":[1000,1500],"rooms":{"kitchen":{"cut":[5.59,46.93,28.49,14.9],"pic":[6.81,46.99,27.71,14.49]},"hall":{"cut":[35.75,46.93,28.49,14.9],"pic":[36.15,46.99,27.71,14.49]},"gallery":{"cut":[65.92,46.93,28.49,14.9],"pic":[65.48,46.99,27.71,14.49]},"library":{"cut":[5.59,30.91,36.48,14.9],"pic":[6.81,31.42,35.48,14.49]},"study":{"cut":[57.93,30.91,36.48,14.9],"pic":[57.71,31.42,35.48,14.49]},"attic":{"cut":[25.98,15.64,48.04,14.15],"pic":[26.64,16.57,46.72,13.76]},"conservatory":{"cut":[54.19,72.81,40.22,14.34],"pic":[54.07,72.16,39.12,13.94]},"boathouse":{"cut":[5.59,78.96,38.27,14.53],"pic":[6.81,78.14,37.21,14.12]}}}} /* END */;
  const ORDER = ['attic', 'library', 'study', 'kitchen', 'hall', 'gallery', 'conservatory', 'boathouse'], LEVEL = { up: 'Upstairs', ground: 'Ground floor', out: 'Outside' };
  const spot = r => ['wide', 'tall'].map(n => P[n].rooms[r].cut.map((v, i) => `--${n[0]}${'xywh'[i]}:${v}%`).join(';')).join(';');
  const esc = t => t.replace(/"/g, '&quot;');
  /* o: { id, name, level, pic, here, who: { name, pic }, locked, left, cost, seen, dog } */
  function room(o) {
    const says = [o.name + (o.here ? ', you are here' : ''), LEVEL[o.level].toLowerCase(), o.who && `${o.who.name} is here`, o.locked && 'locked', o.left !== undefined && !o.locked && `${o.left} clue${o.left === 1 ? '' : 's'} left`, o.seen && 'looked over', o.cost && `${o.cost} minutes to walk there`, o.dog && 'Biscuit is pulling this way'].filter(Boolean).join(', ');
    return `<button class="cell c-${o.id}${o.here ? ' here' : ''}${o.locked ? ' shut' : ''}${o.seen ? ' seen' : ''}${o.dog ? ' sniff' : ''}" data-a="go" data-v="${o.id}" style="${spot(o.id)}" aria-label="${esc(says)}"${o.here ? ' aria-current="location"' : ''}>${o.pic}<span class="hm-veil"></span><span class="hm-ring"></span>
      ${o.locked ? `<span class="hm-lock">${Art.icon('lock')}<em>Locked</em></span>` : ''}${o.here ? `<span class="hm-me">${Art.por('tess')}</span>` : ''}${o.who ? `<span class="hm-who">${o.who.pic}<em>${o.who.name}</em></span>` : ''}${o.dog ? `<span class="hm-paw">${Art.icon('biscuit')}</span>` : ''}
      <span class="hm-lbl"><b>${o.name}</b><small>${o.here ? 'You are here' : LEVEL[o.level]}</small><span class="hm-bits">${o.left !== undefined && !o.locked ? `<i class="left">${o.left}<u> clue${o.left === 1 ? '' : 's'}</u></i>` : ''}${o.seen ? '<i class="done" title="Looked over"></i>' : ''}${o.here ? '<i class="now">Here</i>' : ''}${o.cost ? `<i class="cost">${o.cost} min</i>` : ''}</span></span></button>`;
  }
  const html = ({ rooms, note, close, dog, count }) => `<div class="house${dog ? ' withdog' : ''}">
    <div class="model"><picture><source media="(max-aspect-ratio: 1/1)" srcset="img/ui/house-tall.webp"><img class="shell" src="img/ui/house-wide.webp" alt="" draggable="false"></picture>${ORDER.map(id => room(rooms.find(o => o.id === id))).join('')}</div>
    <header><h2>Gullwick House</h2><p>${note}${count ? '<span class="hm-key"> Red numbers are clues still to find.</span>' : ''}</p><p class="tess-in" role="status" hidden></p></header>${dog ? `<footer>${dog}</footer>` : ''}${close}</div>`;
  /* Two doors, already shut when you see them, swing open on the new room as soon as its picture is `ready`. They never stop a click. */
  function enter(stage, name, level, ready) {
    stage.querySelectorAll('.pass').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'pass wait'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<i></i><i></i><b>${name}<small>${LEVEL[level]}</small></b>`; stage.append(d); ready.then(() => { d.classList.remove('wait'); setTimeout(() => d.remove(), 1100); });
  }
  const preload = () => { new Image().src = `img/ui/house-${innerWidth <= innerHeight ? 'tall' : 'wide'}.webp`; };
  window.House = { html, enter, preload, ORDER, LEVEL, places: P };
})();
