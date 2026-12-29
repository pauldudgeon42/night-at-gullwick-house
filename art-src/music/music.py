"""Writes the game's music and plays it with sampled instruments.
Needs: pip install mido numpy; fluidsynth, ffmpeg and the MuseScore General sound font (MIT licence; apt install musescore-general-soundfont).
Run: python3 music.py <output folder>            makes one MP3 a section, and prints anything in the tunes that rubs against its chord."""
import sys, os, random, subprocess, mido
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/sounds/sf3/MuseScore_General.sf3'
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def pitch(s):
    n = NAMES[s[0]]; i = 1
    while s[i] in '#b': n += 1 if s[i] == '#' else -1; i += 1
    return n + 12 * (int(s[i:]) + 1)
KINDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'dim': (0, 3, 6), 'm7b5': (0, 3, 6, 10), 'm6': (0, 3, 7, 9), 'dim7': (0, 3, 6, 9), 'sus4': (0, 5, 7)}
def chord(c):      # 'Am7/G' -> set of notes, bass
    c, _, low = c.partition('/'); i = 2 if len(c) > 1 and c[1] in '#b' else 1; root = pitch(c[:i] + '0') % 12
    return [(root + k) % 12 for k in KINDS[c[i:]]], (pitch(low + '0') % 12 if low else root)
PROG = dict(piano=0, celesta=8, glock=9, box=10, vibes=11, bells=14, organ=19, bass=32, violin=40, cello=42, tremolo=44, pizz=45, harp=46, timpani=47, strings=48, slow=49, choir=52, horns=60, bassoon=70, clarinet=71, flute=73)
PAN = dict(piano=54, celesta=84, glock=88, box=74, vibes=44, bells=64, organ=64, bass=60, violin=46, cello=80, tremolo=50, pizz=78, harp=38, timpani=70, strings=64, slow=64, choir=64, horns=40, bassoon=78, clarinet=50, flute=56)
WET = dict(bells=110, organ=95, choir=105, strings=90, slow=95, horns=90, tremolo=85, box=80, celesta=90, harp=80, timpani=90)

PIECES = {}
class Piece:
    def __init__(s, name, bpm, beats, chords, seed=1):
        s.name, s.bpm, s.beats, s.chords, s.ev, s.r = name, bpm, beats, chords, [], random.Random(seed); PIECES[name] = s; s.set = [[chord(c) for c in b.split()] for b in chords]
    def at(s, bar, beat=0): c = s.set[bar]; return c[min(len(c) - 1, int(beat / s.beats * len(c)))]
    def note(s, who, bar, beat, n, long, vol, loose=.012):
        t = (bar * s.beats + beat) + s.r.gauss(0, loose) * s.bpm / 60; s.ev.append((who, max(0, t), long, n, max(1, min(127, round(vol + s.r.gauss(0, 3)))))) 
    def tune(s, who, start, text, vol, shift=0, held=.96, shape=6):
        """'A4:1 C5:.5 -:1 | ...' one bar between each |. Swells towards the middle of each four bars."""
        for i, bar in enumerate(text.split('|')):
            beat = 0
            for tok in bar.split():
                n, _, d = tok.partition(':'); d = float(d or 1)
                if n != '-':
                    p = pitch(n) + shift; pcs = s.at(start + i, beat)[0]
                    if beat in (0, 2 if s.beats == 4 else 0) and p % 12 not in pcs: print(f'   {s.name} bar {start+i+1} beat {beat+1:g}: {n} over {s.chords[start+i]}')
                    s.note(who, start + i, beat, p, d * held, vol + shape * (1 - abs((i % 4) - 1.6) / 1.6) + (4 if beat == 0 else 0))
                beat += d
            if abs(beat - s.beats) > 1e-6: print(f'   {s.name} bar {start+i+1} has {beat} beats')
    def low(s, bar, lo=33): b = s.at(bar)[1]; return next(n for n in range(lo, lo + 12) if n % 12 == b)
    def close(s, pcs, prev, lo, hi):      # the nearest way to play this chord from the last one
        best = None
        for base in range(lo, hi - 6):
            v = [n for n in range(base, hi + 1) if n % 12 in pcs][:3]
            if len(v) == 3 and v[0] == base and v[-1] <= hi:
                cost = sum(abs(a - b) for a, b in zip(v, prev)) if prev else abs(sum(v) / 3 - (lo + hi) / 2)
                if best is None or cost < best[0]: best = (cost, v)
        return best[1]
    def pad(s, who, bars, vol, lo=52, hi=69, swell=0):
        prev = None
        for k, b in enumerate(bars):
            for j, (pcs, _) in enumerate(s.set[b]):
                part = s.beats / len(s.set[b]); use = pcs if len(pcs) == 3 else ([pcs[0]] + pcs[1:2] + pcs[3:]); prev = s.close(use, prev, lo, hi)
                for n in prev: s.note(who, b, j * part, n, part * 1.04, vol + swell * k / max(1, len(bars) - 1), .02)
    def waltz(s, bars, vol, who='piano', bass='bass', thin=0, lo=50, hi=67):
        prev = None
        for b in bars:
            if bass: s.note(bass, b, 0, s.low(b), 1.5 if bass == 'bass' else .8, vol + 14)
            pcs = s.at(b)[0]; prev = s.close(pcs if len(pcs) == 3 else [pcs[0], pcs[1], pcs[3]], prev, lo, hi)
            for beat in (1, 2):
                if beat == 2 and s.r.random() < thin: continue
                for n in prev[1:] if beat == 2 and s.r.random() < .5 else prev: s.note(who, b, beat, n, .7, vol - (4 if beat == 2 else 0))
    def ripple(s, who, bars, vol, lo=57, count=3, step=1, up=True):
        for b in bars:
            pcs = s.at(b)[0]; line = [n for n in range(lo, lo + 30) if n % 12 in pcs][:count]
            for i, n in enumerate(line if up or b % 2 else line[::-1]): s.note(who, b, i * step, n, min(2.4, s.beats - i * step), vol - i, .015)      # damped when the chord changes
    def save(s, tail=5.0, gain=.9, levels={}, room=.72, wet=.6):
        mid = mido.MidiFile(ticks_per_beat=480); head = mido.MidiTrack(); mid.tracks.append(head); head.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for c, who in enumerate(sorted({e[0] for e in s.ev})):
            ch = c if c < 9 else c + 1; tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.Message('program_change', channel=ch, program=PROG[who]))
            for cc, v in ((7, levels.get(who, 100)), (10, PAN[who]), (91, WET.get(who, 60)), (93, 0)): tr.append(mido.Message('control_change', channel=ch, control=cc, value=v))
            ev = []
            for w, t, d, n, v in s.ev:
                if w == who: ev += [(round(t * 480), 1, n, v), (round((t + d) * 480), 0, n, 0)]
            now = 0
            for t, on, n, v in sorted(ev): tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=n, velocity=v, time=t - now)); now = t
            tr.append(mido.MetaMessage('end_of_track', time=int(tail * s.bpm / 60 * 480)))
        m = f'{OUT}/{s.name}.mid'; w = f'{OUT}/{s.name}.wav'; mid.save(m); length = len(s.chords) * s.beats * 60 / s.bpm
        subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-r', '44100', '-o', 'synth.reverb.active=1', '-o', f'synth.reverb.room-size={room}', '-o', 'synth.reverb.damp=.35', '-o', 'synth.reverb.width=.8', '-o', f'synth.reverb.level={wet}', '-F', w, FONT, m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print(f'{s.name}: {length:.2f} s of music, and {tail:g} s to die away'); return length

# ---- the house: a waltz in A minor, in five sections that can follow one another in any sensible order ----
THEME_CH = 'Am|Am7/G|F|E7|Am|Dm|Bm7b5|E7|Am|C|F|Dm|Am/E|E7|Am|Am'.split('|')
THEME = 'A4:1 C5:1 E5:1|E5:2 D#5:.5 E5:.5|A5:1.5 G5:.5 F5:1|E5:2 -:1|C5:1 E5:1 A5:1|A5:1 F5:1 D5:1|D5:1.5 C5:.5 B4:1|G#4:2 -:1|A4:1 C5:1 E5:1|G5:2 E5:1|F5:1.5 E5:.5 C5:1|D5:1 F5:1 A5:1|C6:1 A5:1 E5:1|D5:1 B4:1 G#4:1|A4:3|-:3'
def house():
    a = Piece('house-a', 96, 3, THEME_CH, 3)                       # the theme on a music box, over a quiet piano
    a.tune('box', 0, THEME, 100); a.tune('celesta', 0, THEME, 40); a.waltz(range(16), 40, thin=.25); a.pad('slow', range(8, 16), 34); a.tune('harp', 15, 'A3:1 E4:1 A4:1', 44)
    b = Piece('house-b', 96, 3, 'F|C/E|Dm|Am|Bb|F/A|Bm7b5|E7|F|G|C|Am|Dm|Bdim|E7|E7'.split('|'), 5)       # warmer: a clarinet
    b.tune('clarinet', 0, 'C5:1.5 D5:.5 C5:1|G4:2 -:1|A4:1 D5:1 F5:1|E5:2.5 -:.5|D5:1.5 E5:.5 F5:1|C5:2 A4:1|B4:1 D5:1 F5:1|E5:2 -:1|A5:1.5 G5:.5 F5:1|D5:2 G5:1|E5:1.5 D5:.5 C5:1|A4:2 -:1|F5:1 E5:1 D5:1|D5:1 B4:1 F4:1|E4:2 G#4:1|B4:2 -:1', 58)
    b.waltz(range(16), 40, thin=.4); b.pad('slow', range(16), 36); b.tune('celesta', 1, '-:1 E5:1 G5:1', 42); b.tune('celesta', 7, '-:1 G#5:1 B5:1', 42); b.tune('celesta', 11, '-:1 C6:1 E6:1', 40)
    c = Piece('house-c', 92, 3, 'Am|Am|F|F|Dm|Dm|E7|E7|Am|Am|Bb|Bb|E7|E7|Am|Am'.split('|'), 7)                   # nearly empty: harp and a cello
    c.tune('cello', 0, 'A3:3|E3:3|F3:3|C4:2 A3:1|A3:3|D3:3|E3:3|G#3:3|A3:3|C4:3|Bb3:3|D4:2 Bb3:1|G#3:3|B3:3|A3:3|A3:2.5 -:.5', 60, held=1.02); c.ripple('harp', range(0, 15), 46, lo=57, up=False)
    c.tune('celesta', 1, '-:1 E6:1 C6:1', 40); c.tune('celesta', 3, '-:1 C6:1 A5:1', 40); c.tune('celesta', 7, '-:1 D6:1 B5:1', 42); c.tune('celesta', 11, '-:1 F6:1 D6:1', 42); c.tune('box', 14, 'A4:1 C5:1 E5:1|E5:2 -:1', 84); c.pad('slow', range(8, 16), 28)
    d = Piece('house-d', 100, 3, 'Am|E7/G#|Am|E7|Dm|Am|B7|E7|Am|E7/G#|Am7/G|F|Dm/F|E7|Am|Am'.split('|'), 9)      # tiptoe: bassoon and plucked strings
    d.tune('bassoon', 0, 'A3:.5 -:.5 B3:.5 -:.5 C4:.5 -:.5|B3:1 G#3:1 E3:1|A3:.5 -:.5 C4:.5 -:.5 E4:.5 -:.5|D4:1 B3:1 -:1|F4:1 E4:1 D4:1|C4:2 A3:1|D#4:1 B3:1 F#3:1|E3:2 -:1|A3:.5 -:.5 B3:.5 -:.5 C4:.5 -:.5|B3:1 G#3:1 E3:1|C4:1 E4:1 G4:1|F4:2 C4:1|D4:1 F4:1 A4:1|G#4:1 E4:1 D4:1|C4:1 B3:1 A3:1|A3:1 -:2', 60, held=.85)
    d.waltz(range(15), 46, who='pizz', bass='bass', thin=.3, lo=55, hi=72); d.tune('vibes', 3, '-:2 G#5:1', 60); d.tune('vibes', 7, '-:1 B5:1 G#5:1', 60); d.tune('vibes', 11, '-:1 A5:1 F5:1', 58); d.tune('vibes', 15, '-:1 E5:1 A5:1', 60)
    e = Piece('house-e', 96, 3, THEME_CH, 11)                      # the theme again, fuller: flute and strings, the music box answering
    e.tune('flute', 0, THEME, 58); e.waltz(range(16), 40, thin=.2); e.pad('slow', range(16), 40); e.ripple('harp', [2, 5, 10, 12], 38, lo=57, count=6, step=.5)
    for bar, t in ((3, '-:1 B5:1 G#5:1'), (7, '-:1 D6:1 B5:1'), (14, '-:1 E6:1 C6:1'), (15, 'A5:2 -:1')): e.tune('box', bar, t, 84)
    e.tune('cello', 8, 'A3:3|G3:3|A3:3|F3:2 A3:1|A3:3|G#3:3|A3:3|A3:2 -:1', 46, held=1.0)
    L = dict(box=127, bass=88, piano=112, slow=74, clarinet=88, bassoon=80, flute=74, pizz=104, vibes=127, celesta=112)
    return [p.save(levels=dict(L, **more)) for p, more in ((a, {}), (b, {}), (c, dict(cello=66)), (d, {}), (e, dict(cello=62)))]

# ---- the title: the same tune, grown up: bells, then strings, then the whole organ and choir ----
def title():
    ch = 'Am|Am|F|E7|Am|F|Dm|E7|Am|F|C|E7|Am|Dm|Bb|E7|Am|F|Am|Am'.split('|'); t = Piece('title', 66, 4, ch, 21)
    for b, n, v in ((0, 'A3', 84), (1, 'E4', 66), (3, 'E4', 60), (8, 'A3', 96), (12, 'A3', 92), (16, 'A3', 100), (18, 'A3', 70), (19, 'A3', 96)): t.note('bells', b, 0, pitch(n), 4, v)
    t.pad('tremolo', range(0, 8), 34, 45, 62, 26); t.tune('box', 1, 'A4:1 C5:1 E5:2|F5:1.5 E5:.5 C5:2|B4:3 -:1', 108); t.tune('celesta', 1, 'A4:1 C5:1 E5:2|F5:1.5 E5:.5 C5:2|B4:3 -:1', 74)
    t.tune('cello', 4, 'A3:1 C4:1 E4:2|F4:1.5 E4:.5 C4:2|D4:1 F4:1 A4:2|G#4:3 -:1', 84); t.tune('strings', 4, 'A3:1 C4:1 E4:2|F4:1.5 E4:.5 C4:2|D4:1 F4:1 A4:2|G#4:4', 66, shift=12)
    for b in range(0, 20): t.note('organ', b, 0, t.low(b, 33), 4.02, 50 if b < 4 else 64 if b < 8 else 92 if b < 17 else 60, 0)
    t.pad('choir', range(2, 8), 48, 53, 70, 26); t.pad('choir', range(8, 17), 92, 57, 76); t.pad('choir', range(17, 20), 56, 53, 70)
    t.pad('organ', range(8, 17), 82, 57, 76); t.pad('strings', range(8, 17), 78, 52, 70); t.pad('slow', range(17, 20), 46, 50, 66)
    big = 'A4:1 C5:1 E5:2|F5:1.5 E5:.5 C5:2|G5:1.5 F5:.5 E5:2|E5:1 D5:1 B4:2|A4:1 C5:1 E5:1 A5:1|A5:1.5 G5:.5 F5:2|F5:1 D5:1 Bb4:2|B4:2 G#4:2|A4:4'
    t.tune('horns', 8, big, 100, shift=-12); t.tune('violin', 8, big, 86, shift=12); t.tune('strings', 8, big, 92, shift=0)
    for b in range(4, 8):
        for i in range(8): t.note('harp', b, i * .5, [n for n in range(52, 90) if n % 12 in t.at(b)[0]][i], min(2, 4 - i * .5), 46 + b)
    for b in (8, 10, 12, 14, 16): t.note('timpani', b, 0, 45 if 9 in t.at(b)[0] else 40, 2, 104)
    for b, a, z in ((7, 30, 100), (15, 44, 108)):
        for i in range(32): t.note('timpani', b, i / 8, 40, .2, a + (z - a) * i / 31, .003)
    t.tune('box', 17, 'A5:1 G5:.5 F5:.5 C5:2|A4:1 C5:1 E5:2|A5:3 -:1', 104); t.tune('celesta', 17, 'A5:1 G5:.5 F5:.5 C5:2|A4:1 C5:1 E5:2|A5:3 -:1', 66)
    t.save(tail=6, gain=.8, room=.9, wet=.95, levels=dict(violin=100, strings=92, choir=102, organ=102, cello=96, tremolo=84, timpani=94, bells=127, horns=92, slow=78, harp=127, box=127, celesta=110))
house(); title()
# ---- pack them for the game: each section at one loudness, as MP3 text the game can read from a double-clicked file ----
import base64, re
def pack(js, names, lufs, rate):
    out = []
    for n in names:
        w = f'{OUT}/{n}.wav'; got = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', w, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
        long = len(PIECES[n].chords) * PIECES[n].beats * 60 / PIECES[n].bpm; tail = 6 if n == 'title' else 4
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-t', str(long + tail), '-af', f'volume={lufs - got}dB,afade=t=out:st={long + tail - 2}:d=2', '-c:a', 'libmp3lame', '-b:a', rate, f'{OUT}/{n}.mp3'], check=True)
        out.append(f"  {{ name: '{n}', long: {long:.3f}, mp3: '{base64.b64encode(open(f'{OUT}/{n}.mp3', 'rb').read()).decode()}' }},")
    open(f'{OUT}/{js}.js', 'w').write("/* Music for the game, written for it and played by art-src/music/music.py with the MuseScore General sound font (MIT licence). */\n(window.MUSIC ||= {})['" + js.split('-')[1] + "'] = [\n" + '\n'.join(out) + '\n];\n')
pack('music-title', ['title'], -17, '96k'); pack('music-house', [f'house-{c}' for c in 'abcde'], -27, '80k')
