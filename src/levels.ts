import type { Face, Level, Urinal, UrinalState } from './scoring';

type S = UrinalState;

const CODE: Record<string, S> = { c: 'clean', d1: 'dirty1', d2: 'dirty2', d3: 'dirty3', o: 'occupied', x: 'broken' };
/** 'o c d2' → ['occupied', 'clean', 'dirty2'] — keeps level data short and readable. */
const p = (s: string): S[] => s.split(' ').map((t) => CODE[t]);

const row = (states: S[], x0: number, y: number, face: Face): Urinal[] => states.map((state, i) => ({ x: x0 + i, y, state, face }));

// Layout builders. Every layout is just urinals on a grid, so new shapes need no new code.
/** One row on the top wall. */
export const line = (...states: S[]): Urinal[] => row(states, 0, 0, 'down');
/** Two rows on opposite walls, facing each other. */
export const facing = (top: S[], bottom: S[]): Urinal[] => [...row(top, 0, 0, 'down'), ...row(bottom, 0, 3, 'up')];
/** L-shape: a row on the top wall plus a column down the left wall. */
export const ell = (top: S[], side: S[]): Urinal[] => [
  ...row(top, 1, 0, 'down'),
  ...side.map((state, i): Urinal => ({ x: 0, y: 1 + i, state, face: 'right' })),
];

export const WORLDS = ['1  BASICS', '2  DIRTY', '3  FACE-OFF', '4  CORNERS', '5  CHAOS'];

// Three levels per world. Add more by appending to this list (keep it a multiple of 3 for the grid).
export const LEVELS: Level[] = [
  { id: 'classic', title: 'The Classic', hint: 'Someone is already here.', urinals: line(...p('o c c')) },
  { id: 'empty', title: 'Empty Room', hint: 'Nobody here. Where do you go?', urinals: line(...p('c c c c')) },
  { id: 'gap-year', title: 'Gap Year', hint: 'Both ends are taken.', urinals: line(...p('o c c c o')) },

  { id: 'dilemma', title: 'Dirty Dilemma', hint: 'Dirty or next to someone?', urinals: line(...p('d3 o c d1 o')) },
  { id: 'dirty-is-fine', title: 'Dirty Is Fine', hint: 'Everything costs something.', urinals: line(...p('o c d1 c o')) },
  { id: 'spectrum', title: 'The Spectrum', hint: 'Two good answers. One is better.', urinals: line(...p('d3 d3 c o')) },

  { id: 'face-off', title: 'Face Off', hint: 'Mind the wall across the room.', urinals: facing(p('o c c'), p('c c c')) },
  { id: 'crossfire', title: 'Crossfire', hint: 'Eyes up. Or rather, do not.', urinals: facing(p('c o c c'), p('c c c o')) },
  { id: 'staring', title: 'Staring Contest', hint: 'Both rows are watching.', urinals: facing(p('o c o'), p('c c c')) },

  { id: 'corner-case', title: 'Corner Case', hint: 'The wall turns a corner.', urinals: ell(p('c c c'), p('o c c')) },
  { id: 'tight-corner', title: 'Tight Corner', hint: 'A bit of everything.', urinals: ell(p('o c d1'), p('c d2 o')) },
  { id: 'elbow-room', title: 'Elbow Room', hint: 'Find the quiet spot.', urinals: ell(p('c o c c'), p('o c c')) },

  { id: 'rush-hour', title: 'Rush Hour', hint: 'Half the room is taken.', urinals: facing(p('o c o c'), p('c o c o')) },
  { id: 'dirty-corner', title: 'Dirty Corner', hint: 'Nothing here is clean.', urinals: ell(p('d1 o c'), p('d2 c o')) },
  { id: 'final-exam', title: 'Final Exam', hint: 'Everything you learned.', urinals: facing(p('o d1 c d3'), p('d2 c o c')) },
];
