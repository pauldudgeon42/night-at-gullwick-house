"""The eight rooms and the title. Each takes v: n (how many of the counted thing), gone (is the tool missing), mark (how the case was opened),
   state (what the room says about nine o'clock), level (where the tracks go), open (a door or drawer you have opened)."""
from things import *
def V(**k): return {**dict(n=5, gone=False, mark='picked', state='occupied', level='up', open=''), **k}
ROOMS = {}
import things, library, hall, music, kitchen, study, attic, conservatory, boathouse
ROOMS['kitchen'] = kitchen.kitchen
ROOMS['hall'] = hall.hall
ROOMS['gallery'] = music.gallery
ROOMS['library'] = library.library
ROOMS['study'] = study.study
ROOMS['attic'] = attic.attic
ROOMS['conservatory'] = conservatory.conservatory
ROOMS['boathouse'] = boathouse.boathouse
ROOMS['title'] = things.title
