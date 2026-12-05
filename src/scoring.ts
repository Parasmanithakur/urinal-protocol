// One scoring function grades every urinal, so levels never need a hand-written answer key.
// Tune the weights here and every level re-balances.
export const RULES = {
  base: 100,
  neighbour: 30, // per occupied urinal right next to you
  dirtPerLevel: 15, // dirty1 = -15, dirty2 = -30 (same as a neighbour), dirty3 = -45
  endBonus: 10, // a wall on one side
  nearDoor: 10, // the spot everyone walks past
};

export type UrinalState = 'clean' | 'dirty1' | 'dirty2' | 'dirty3' | 'occupied' | 'broken';

export interface Urinal {
  x: number;
  y: number;
  state: UrinalState;
}

export interface Level {
  id: string;
  title: string;
  hint: string;
  door: 'left' | 'right';
  urinals: Urinal[];
}

export interface Reason {
  label: string;
  delta: number;
}

export interface Scored {
  pickable: boolean;
  score: number;
  pct: number; // 0..100, relative to the best urinal in the room
  reasons: Reason[];
}

const dirtLevel = (s: UrinalState) => (s === 'dirty1' ? 1 : s === 'dirty2' ? 2 : s === 'dirty3' ? 3 : 0);

export function scoreRoom(level: Level): Scored[] {
  const us = level.urinals;
  const at = (x: number, y: number) => us.find((u) => u.x === x && u.y === y);
  const rowXs = (y: number) => us.filter((u) => u.y === y).map((u) => u.x);

  const raw = us.map((u): Scored => {
    if (u.state === 'occupied' || u.state === 'broken') return { pickable: false, score: 0, pct: 0, reasons: [] };
    const reasons: Reason[] = [];
    const n = us.filter((o) => o !== u && o.state === 'occupied' && Math.max(Math.abs(o.x - u.x), Math.abs(o.y - u.y)) === 1).length;
    if (n) reasons.push({ label: n > 1 ? `Sandwiched (${n} neighbours)` : 'Next to someone', delta: -RULES.neighbour * n });
    const d = dirtLevel(u.state);
    if (d) reasons.push({ label: ['', 'A bit dirty', 'Pretty dirty', 'Biohazard'][d], delta: -RULES.dirtPerLevel * d });
    const isEnd = !at(u.x - 1, u.y) || !at(u.x + 1, u.y);
    if (isEnd) reasons.push({ label: 'End spot, wall on one side', delta: RULES.endBonus });
    const xs = rowXs(u.y);
    const doorEnd = level.door === 'left' ? Math.min(...xs) : Math.max(...xs);
    if (u.x === doorEnd) reasons.push({ label: 'Right by the door', delta: -RULES.nearDoor });
    const score = RULES.base + reasons.reduce((a, r) => a + r.delta, 0);
    return { pickable: true, score, pct: 0, reasons };
  });

  const best = Math.max(...raw.filter((r) => r.pickable).map((r) => r.score));
  for (const r of raw) if (r.pickable) r.pct = best > 0 ? Math.max(0, Math.round((r.score / best) * 100)) : 0;
  return raw;
}

export interface Grade {
  name: string;
  stars: number;
  color: number;
  css: string;
}

export function grade(pct: number): Grade {
  if (pct >= 95) return { name: 'PERFECT', stars: 3, color: 0x3fbf5f, css: '#3fbf5f' };
  if (pct >= 70) return { name: 'GOOD', stars: 2, color: 0xd9c23f, css: '#d9c23f' };
  if (pct >= 40) return { name: 'AWKWARD', stars: 1, color: 0xe0802e, css: '#e0802e' };
  return { name: 'DISASTER', stars: 0, color: 0xd94040, css: '#d94040' };
}

export const CAPTIONS: Record<string, string[]> = {
  PERFECT: ['Textbook. The council approves.', 'Maximum personal space achieved.', 'A true gentleman of the porcelain.'],
  GOOD: ["Acceptable. Nobody's writing about this.", 'Not perfect, but you kept your dignity.', 'Solid choice. Slightly sus.'],
  AWKWARD: ["He's going to remember your face.", 'Bro chose closeness.', 'That was a choice. A weird one.'],
  DISASTER: ['Violation of the unwritten rules.', 'This is how you end up in a group chat.', 'Bro chose violence.'],
};
