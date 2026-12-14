import { scoreRoom, TRAITS, type Level, type Urinal, type UrinalState, type Who } from './scoring';
import { line, facing, ell } from './levels';

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const clean = (n: number): UrinalState[] => Array<UrinalState>(n).fill('clean');
const DIRT: UrinalState[] = ['dirty1', 'dirty2', 'dirty3'];

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function build(round: number): Level {
  // Bigger, busier and dirtier rooms the further you get.
  const kinds = round < 3 ? ['line'] : round < 6 ? ['line', 'facing'] : ['line', 'facing', 'ell'];
  const kind = kinds[rnd(0, kinds.length - 1)];
  const cap = Math.min(5, 3 + Math.floor(round / 3));

  let urinals: Urinal[];
  if (kind === 'line') urinals = line(...clean(rnd(3, cap)));
  else if (kind === 'facing') urinals = facing(clean(rnd(2, Math.min(4, cap))), clean(rnd(2, Math.min(4, cap))));
  else urinals = ell(clean(rnd(2, Math.min(4, cap))), clean(rnd(2, 3)));

  const n = urinals.length;
  // Never more than half the room is taken, so there are usually several real options.
  const taken = Math.max(1, Math.min(n - 2, Math.floor(n / 2), 1 + Math.floor(round / 3) + rnd(0, 1)));
  const order = shuffle([...Array(n).keys()]);
  // Characters start showing up from round 5.
  const people = Object.keys(TRAITS) as Who[];
  const charChance = round < 5 ? 0 : Math.min(0.25 + (round - 5) * 0.03, 0.6);
  order.slice(0, taken).forEach((i) => {
    urinals[i].state = 'occupied';
    if (Math.random() < charChance) urinals[i].who = people[rnd(0, people.length - 1)];
  });

  const dirtChance = Math.min(0.12 + round * 0.04, 0.5);
  const maxDirt = Math.min(2, 1 + Math.floor(round / 5));
  order.slice(taken).forEach((i) => {
    if (Math.random() < dirtChance) urinals[i].state = DIRT[rnd(0, maxDirt)];
  });

  return { id: `r${round}`, title: `Round ${round}`, hint: '', urinals };
}

/** Random room for Rush / Endless. Always has at least two free urinals to choose between. */
export function randomLevel(round: number): Level {
  let lv = build(round);
  for (let t = 0; t < 30 && scoreRoom(lv).filter((s) => s.pickable).length < 2; t++) lv = build(round);
  return lv;
}
