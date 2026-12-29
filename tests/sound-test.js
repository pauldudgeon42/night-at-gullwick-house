/* Listens to the rain in every room through the real sound code: a steady wash with nothing knocking in it, turned down in the closed rooms,
   stronger under glass and tin, one room at a time, silent when sound is off or the window is hidden. Also that thunder follows its lightning.
   Needs Playwright. Run: node tests/sound-test.js */
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), PAGE = 'file://' + path.resolve(__dirname, '..') + '/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(), errors = [], open = async (o = {}) => { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => errors.push(e.stack)); return p; }, R = {};
  for (const r of ['hall', 'gallery', 'kitchen', 'library', 'study', 'attic', 'conservatory', 'boathouse', 'title']) {
    const pg = await open(); await pg.addInitScript(() => { window.AudioContext = function () { return window.tape = new OfflineAudioContext(2, 44100 * 32, 44100); }; }); await pg.goto(PAGE); await pg.waitForSelector('#stage.ready');
    R[r] = await pg.evaluate(async r => {
      Lights.tick = () => {}; Sound.on.music = false; Sound.room(r); Sound.start(); await new Promise(f => setTimeout(f, 700)); const a = await tape.startRendering(), x = a.getChannelData(0), from = 44100 * 4, e = []; let m2 = 0, m4 = 0, n = 0, peak = 0, bass = 0, top = 0, low = 0;
      for (let i = from; i < x.length; i++) { const d = x[i] - x[i - 1]; m2 += d * d; m4 += d * d * d * d; n++; peak = Math.max(peak, Math.abs(x[i])); low += (x[i] - low) * .19; bass += low * low; top += (x[i] - low) ** 2; }
      return { loud: 10 * Math.log10((bass + top) / n), spiky: m4 / n / (m2 / n) ** 2, peak, bright: top / bass };
    }, r); await pg.close();
  }
  const say = r => `${r} ${R[r].loud.toFixed(1)} dB, spikiness ${R[r].spiky.toFixed(0)}`;
  for (const r in R) { assert(R[r].spiky < 7, `${say(r)}: something is knocking`); assert(R[r].peak < .35, `${r} is too loud`); assert(R[r].loud < -30 && R[r].loud > -62, say(r)); }
  const house = ['hall', 'gallery', 'kitchen', 'library', 'study']; for (const h of house) { for (const o of ['attic', 'conservatory', 'boathouse']) assert(R[h].loud < R[o].loud - 1.5, `${say(h)} should be softer than ${say(o)}`); assert(R[h].loud < R.title.loud - 4, `${say(h)} should be well below ${say('title')}`); if (h !== 'library') assert(R.library.loud < R[h].loud, `${say('library')} should be the quietest, but ${say(h)}`); }
  assert(R.boathouse.loud >= Math.max(...house.map(h => R[h].loud)) + 4, 'the boathouse is the loud one'); for (const r in R) if (r !== 'conservatory') assert(R.conservatory.bright > R[r].bright, `glass should be brighter than ${r}`);
  /* the real thing: walking about, the switch, the hidden window, and thunder after lightning */
  const pg = await open(); await pg.addInitScript(() => { const A = window.AudioContext; window.AudioContext = function () { return window.tape = new A(); }; window.heard = []; }); await pg.goto(PAGE); await pg.waitForSelector('#stage.ready');
  await pg.evaluate(() => { const p = Sound.play; Sound.play = (k, a) => { heard.push([k, a, performance.now()]); p(k, a); }; });
  await pg.click('[data-a=seed]'); await pg.fill('#seedbox', 'RAINY'); await pg.click('[data-m=calm]'); await pg.click('[data-a=begin]'); await pg.waitForFunction(() => heard.some(h => h[0] === 'thunder'), null, { timeout: 15000 });
  for (const r of ['conservatory', 'library', 'conservatory']) { if (await pg.evaluate(r => Game.C.locked === r, r)) continue; await pg.evaluate(() => document.querySelector('#say [data-a=hush]')?.click()); await pg.click('[data-a=map]'); await pg.click(`[data-a=go][data-v=${r}]`); await pg.waitForFunction(r => Sound.raining === r, r); await wait(700); }
  const gap = await pg.evaluate(async () => { const out = []; for (const k of [1, .1]) { heard.length = 0; Lights.strike(k); const t = performance.now(); while (!heard.some(h => h[0] === 'thunder')) await new Promise(r => setTimeout(r, 15)); out.push([heard.find(h => h[0] === 'thunder')[2] - t]); await new Promise(r => setTimeout(r, 2500)); } return out; });
  const real = await pg.evaluate(() => { const T = Lights.tick, out = []; let ms = performance.now() + 1e5; Lights.tick = () => {}; for (let i = 0; i < 90; i++) T(ms += 33); for (const k of [1, .1]) { let lit = 0; Lights.strike(k); for (let i = 0; i < 90; i++) { T(ms += 33); lit = Math.max(lit, Lights.levels.bolt); } out.push(lit); } Lights.tick = T; return out; }); real.forEach((l, i) => gap[i].push(l));
  assert(gap[0][0] < 1500 && gap[1][0] > 2400, `thunder came after ${gap.map(g => Math.round(g[0]))} ms`); assert(gap[0][1] > .7 && gap[1][1] > .25 && gap[1][1] < .65, `flashes ${gap.map(g => g[1])}`);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await pg.waitForFunction(() => tape.state === 'suspended');
  await pg.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await pg.waitForFunction(() => tape.state === 'running');
  /* sound switched off: nothing at all */
  const off = await open(); await off.addInitScript(() => { window.AudioContext = function () { return window.tape = new OfflineAudioContext(2, 44100 * 6, 44100); }; }); await off.goto(PAGE); await off.waitForSelector('#stage.ready');
  assert.strictEqual(await off.evaluate(async () => { Sound.on.music = Sound.on.sound = false; Sound.start(); await new Promise(f => setTimeout(f, 500)); return (await tape.startRendering()).getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0); }), 0, 'silent when off');
  /* thunder never overloads the speakers, and near is louder than far */
  const clap = []; for (const k of [1, .1]) for (const w of ['library', 'boathouse']) { const p = await open(); await p.addInitScript(() => { window.AudioContext = function () { return window.tape = new OfflineAudioContext(1, 44100 * 6, 44100); }; }); await p.goto(PAGE); await p.waitForSelector('#stage.ready'); clap.push(await p.evaluate(async ([k, w]) => { Lights.tick = () => {}; Sound.on.music = false; Sound.room(w); Sound.start(); Sound.play('thunder', k); await new Promise(f => setTimeout(f, 700)); return (await tape.startRendering()).getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0); }, [k, w])); await p.close(); }
  assert(clap.every(c => c < .95 && c > .05), `thunder peaks ${clap.map(c => c.toFixed(2))}`); assert(Math.min(clap[0], clap[1]) > Math.max(clap[2], clap[3]), `near thunder should be the louder: ${clap.map(c => c.toFixed(2))}`);
  /* less motion: no flash, but the thunder still comes */
  const still = await open({ reducedMotion: 'reduce' }); await still.goto(PAGE); await still.waitForSelector('#stage.ready'); assert(await still.evaluate(async () => { let n = 0; Sound.play = k => { n += k === 'thunder'; }; Lights.strike(1); await new Promise(r => setTimeout(r, 1500)); return n === 1 && +getComputedStyle(document.querySelector('.lay-bolt')).opacity === 0; }), 'thunder without a flash');
  assert.deepStrictEqual(errors, []); await b.close(); console.log(`ok   sound: ${Object.keys(R).map(say).join('; ')}; thunder ${Math.round(gap[0][0])} ms after a near flash and ${Math.round(gap[1][0])} ms after a far one`);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
