"""Six faces for everybody who talks, and a pair of closed lids to blink with.
   Like the replacement heads of a stop-motion puppet: the clothes, hair and hands stay exactly where they are, and only the face and the set of the head change.
   A face says how a line is spoken. It never says who did it: everyone has the same six, and js/cast.js picks one from the words alone."""
NAMES = ('neutral', 'talking', 'thoughtful', 'amused', 'irritated', 'surprised')
# What each number does: turn, nod (down is more), tilt move the head. gaze moves the eyes as well, otherwise they stay on you. lid and low close the eye from above and below.
# smile lifts the corners, smirk lifts one of them, mouth is how wide (a share), open drops the lower lip, teeth shows the upper ones.
# lift raises the brows, knit pulls their inner ends down (or up, below nothing), cock raises one of them.
ALL = dict(neutral={},
    talking=dict(open=1.1, lift=.05, lid=-.03, nod=-2, turn=-2, cock=.02),
    thoughtful=dict(gaze=(9, 15), lid=.02, tilt=5, nod=-3, lift=.05, cock=.05, smile=-.05, mouth=.86, smirk=.025),
    amused=dict(smile=.13, low=.14, lid=.05, mouth=1.14, lift=.06, nod=-2, tilt=-3, blush=.12),
    irritated=dict(lift=-.07, knit=.11, lid=.11, low=.08, slant=-.20, smile=-.11, mouth=.90, nod=4),
    surprised=dict(lift=.15, knit=-.03, lid=-.16, low=-.10, open=1.7, mouth=.78, smile=-.03, nod=-4))
# The same six, played by nine different people. size is how much of the shared face they let you see.
OWN = dict(
    tess=dict(thoughtful=dict(tilt=8, gaze=(-12, 16), smirk=.05), amused=dict(teeth=1, open=.8, smile=.15), irritated=dict(nod=6, smile=-.05, smirk=.03), surprised=dict(open=2.)),
    brine=dict(talking=dict(open=1.8, cock=.06, lift=.09), thoughtful=dict(gaze=(14, 14), tilt=5, turn=6, lift=.03, cock=.09), amused=dict(nod=-5, low=.42, lid=.12, lift=.13, smile=.15), irritated=dict(lift=-.13, knit=.17, nod=6, lid=.14, smile=-.16), surprised=dict(lift=.21, open=2.6, lid=-.22, low=-.18)),
    odette=dict(talking=dict(nod=-4, tilt=-3, open=1.4), thoughtful=dict(gaze=(10, 22), tilt=-4, nod=-7, lid=-.04), amused=dict(teeth=1, open=1.1, smile=.16, nod=-5, lid=.02), irritated=dict(nod=-7, lift=.03, cock=.09, lid=.10, slant=-.05, smile=-.13), surprised=dict(open=2.3, lift=.19, lid=-.24, tilt=-4)),
    quill=dict(talking=dict(nod=2, open=1.2), thoughtful=dict(gaze=(-14, 18), tilt=9, cock=-.06), amused=dict(smirk=.05, smile=.10, tilt=6), irritated=dict(lift=.0, knit=.08, tilt=7, slant=-.08, smile=-.08, lid=.04), surprised=dict(lift=.11, open=1.9, nod=5, lid=-.18)),
    pottle=dict(talking=dict(tilt=3, smile=.03), thoughtful=dict(smirk=-.07, gaze=(-10, 14)), amused=dict(teeth=1, open=1.0, smile=.13, low=.10, nod=-3, mouth=1.18), irritated=dict(nod=8, smile=-.17, lift=-.05), surprised=dict(open=1.9, mouth=.70)),
    crane=dict(neutral=dict(lift=-.07), talking=dict(lift=-.05, smirk=.03, turn=5, open=1.2), thoughtful=dict(lift=-.05, cock=.04, tilt=6, smirk=.04), amused=dict(lift=-.03, teeth=1, open=1.2, smile=.14, smirk=.05, turn=4, mouth=1.2), irritated=dict(lift=-.10, turn=6, smile=-.13), surprised=dict(cock=.03, lift=-.01, lid=-.2, open=1.4)),
    sable=dict(size=.55, talking=dict(open=1.3, nod=-1), thoughtful=dict(gaze=(8, 12), lid=.04, smirk=.03), amused=dict(smirk=.075, smile=.07, cock=.05, lid=.08), irritated=dict(nod=-6, lid=.15, knit=.04, cock=.03, lift=-.02), surprised=dict(cock=.13, lift=.10, open=1.6, lid=-.22)),
    rory=dict(talking=dict(knit=-.07, open=1.4), thoughtful=dict(tilt=8, knit=-.05, gaze=(12, 16)), amused=dict(teeth=1, open=1.1, smile=.13, mouth=1.1), irritated=dict(knit=-.12, lift=.02, slant=.10, lid=.02, smile=-.19, nod=3, low=.12), surprised=dict(open=2.2, lift=.20, knit=-.06)),
    thrupp=dict(size=.5, talking=dict(open=1.5), thoughtful=dict(gaze=(5, 16), lid=.0, tilt=5), amused=dict(smirk=.05, smile=.13, low=.10, cock=.07, nod=1), irritated=dict(nod=-3, lid=.14, lift=.06, smile=-.12), surprised=dict(nod=1, lift=.26, lid=-.38, open=1.7)))
NOW = dict(who=None, mood='neutral', shut=False)
SOFT = ('lift', 'cock', 'smile', 'smirk', 'open', 'lid', 'low', 'nod', 'tilt', 'turn', 'knit', 'slant', 'blush')
def face():
    m = dict(ALL[NOW['mood']]); own = OWN.get(NOW['who'], {}); z = own.get('size', 1) if NOW['mood'] != 'neutral' else 1; mine = own.get(NOW['mood'], {}); m = {k: v * z if k in SOFT else v for k, v in m.items()}; m.update(mine); return m
def head(K, turn_, nod, tilt):
    """The face the puppet was given, moved into the mood of the moment."""
    m = face(); K = dict(K); dt, dn = m.get('turn', 0), m.get('nod', 0); g = K['gaze']; e = m.get('gaze', (0, 0)); K['gaze'] = (g[0] - dt + e[0], g[1] + dn + e[1])
    for k in ('smile', 'smirk', 'open', 'low', 'slant', 'blush'): K[k] = K[k] + m.get(k, 0)
    K['low'] = max(K['low'], .02); K['lid'] = min(max(K['lid'] + m.get('lid', 0), .05), .62); K['mouth'] *= m.get('mouth', 1); K['teeth'] = m.get('teeth', 0)
    if NOW['shut']: K['lid'], K['slant'] = 1.10, K['slant'] * .4
    return K, turn_ + dt, nod + dn, tilt + m.get('tilt', 0)
def brows(lift, tilt, cock): m = face(); return lift + m.get('lift', 0), tilt + m.get('knit', 0), cock + m.get('cock', 0)
