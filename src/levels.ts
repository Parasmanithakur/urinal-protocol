import type { Level, UrinalState } from './scoring';

// Shorthand for a single line of urinals: line('occupied', 'clean', ...) → x = 0, 1, 2 ... on row 0.
const line = (...states: UrinalState[]) => states.map((state, x) => ({ x, y: 0, state }));

// Phase 1 test levels. Later phases add parallel rows and L-shapes using the same x/y format.
export const LEVELS: Level[] = [
  {
    id: 'classic',
    title: 'The Classic',
    hint: 'Someone is already here. Pick the best urinal.',
    door: 'left',
    urinals: line('occupied', 'clean', 'clean'),
  },
  {
    id: 'empty',
    title: 'Empty Room',
    hint: 'Nobody here. Where do you go?',
    door: 'right',
    urinals: line('clean', 'clean', 'clean', 'clean'),
  },
  {
    id: 'dilemma',
    title: 'Dirty Dilemma',
    hint: 'Dirty or next to someone? Choose wisely.',
    door: 'left',
    urinals: line('dirty3', 'occupied', 'clean', 'dirty1', 'occupied'),
  },
];
