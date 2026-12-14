// One scoring function grades every urinal, so levels never need a hand-written answer key.
// Tune the weights here and every level re-balances.
export const RULES = {
  base: 100,
  neighbour: 30, // per occupied urinal right next to you (same wall)
  diagonal: 15, // occupied urinal diagonally adjacent (e.g. around an L corner)
  facing: 20, // someone directly across the room on the opposite wall
  facingDiag: 10, // someone across the room, one slot over
  dirtPerLevel: 15, // dirty1 = -15, dirty2 = -30 (same as a neighbour), dirty3 = -45
  endBonus: 10, // wall / nothing on one side
};

export type UrinalState = 'clean' | 'dirty1' | 'dirty2' | 'dirty3' | 'occupied' | 'broken';
/** Which way the urinal faces, i.e. which wall it is mounted on: 'down' = top wall, 'up' = bottom wall, 'right' = left wall. */
export type Face = 'down' | 'up' | 'left' | 'right';

/** Special occupants. A plain occupied urinal has no `who`. */
export type Who = 'talker' | 'splasher' | 'phone' | 'boss' | 'sleeper';

interface Effect {
  delta: number;
  label: string;
}
/** Extra points on top of the normal rules: next to you, two spots away, or directly across. */
export const TRAITS: Record<Who, { name: string; tip: string; near?: Effect; far?: Effect; facing?: Effect }> = {
  talker: { name: 'TALKER', tip: 'TALKER: stay 2+ spots away', near: { delta: -10, label: 'He wants to chat' }, far: { delta: -20, label: 'Talker within earshot' } },
  splasher: { name: 'SPLASHER', tip: 'SPLASHER: never stand beside', near: { delta: -25, label: 'Splash zone' } },
  phone: { name: 'PHONE', tip: 'PHONE GUY: barely notices you', near: { delta: 15, label: "He's glued to his phone" } },
  boss: {
    name: 'BOSS',
    tip: 'BOSS: keep your distance',
    near: { delta: -20, label: "That's your boss" },
    far: { delta: -20, label: 'Your boss can see you' },
    facing: { delta: -20, label: 'Eye contact with the boss' },
  },
  sleeper: {
    name: 'SLEEPER',
    tip: 'SLEEPER: the safest company',
    near: { delta: 20, label: "He's asleep" },
    facing: { delta: 20, label: 'His eyes are closed' },
  },
};

export interface Urinal {
  who?: Who;
  x: number;
  y: number;
  state: UrinalState;
  face?: Face; // default 'down'
}

export interface Level {
  id: string;
  title: string;
  hint: string;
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
const faceOf = (u: Urinal): Face => u.face ?? 'down';
const OPP: Record<Face, Face> = { down: 'up', up: 'down', left: 'right', right: 'left' };
/** Position along the wall: x for top/bottom walls, y for side walls. */
const lane = (u: Urinal) => (faceOf(u) === 'down' || faceOf(u) === 'up' ? u.x : u.y);

export function scoreRoom(level: Level): Scored[] {
  const us = level.urinals;

  const raw = us.map((u): Scored => {
    if (u.state === 'occupied' || u.state === 'broken') return { pickable: false, score: 0, pct: 0, reasons: [] };
    const reasons: Reason[] = [];
    const occ = us.filter((o) => o !== u && o.state === 'occupied');
    const dist = (o: Urinal) => [Math.abs(o.x - u.x), Math.abs(o.y - u.y)];

    const next = occ.filter((o) => dist(o)[0] + dist(o)[1] === 1).length;
    if (next) reasons.push({ label: next > 1 ? `Sandwiched (${next} neighbours)` : 'Next to someone', delta: -RULES.neighbour * next });

    const diag = occ.filter((o) => dist(o)[0] === 1 && dist(o)[1] === 1).length;
    if (diag) reasons.push({ label: 'Too close diagonally', delta: -RULES.diagonal * diag });

    const across = occ.filter((o) => faceOf(o) === OPP[faceOf(u)]);
    const facing = across.filter((o) => lane(o) === lane(u)).length;
    if (facing) reasons.push({ label: 'Someone facing you', delta: -RULES.facing * facing });
    const facingDiag = across.filter((o) => Math.abs(lane(o) - lane(u)) === 1).length;
    if (facingDiag) reasons.push({ label: 'Eye contact across the room', delta: -RULES.facingDiag * facingDiag });

    for (const o of occ) {
      if (!o.who) continue;
      const t = TRAITS[o.who];
      const [dx, dy] = dist(o);
      const sameWall = faceOf(o) === faceOf(u) && (dx === 0 || dy === 0);
      const hit = sameWall && dx + dy === 1 ? t.near : sameWall && dx + dy === 2 ? t.far : faceOf(o) === OPP[faceOf(u)] && lane(o) === lane(u) ? t.facing : undefined;
      if (hit) reasons.push({ ...hit });
    }

    const d = dirtLevel(u.state);
    if (d) reasons.push({ label: ['', 'A bit dirty', 'Pretty dirty', 'Biohazard'][d], delta: -RULES.dirtPerLevel * d });

    const wallMates = us.filter((o) => o !== u && faceOf(o) === faceOf(u) && Math.abs(o.x - u.x) + Math.abs(o.y - u.y) === 1).length;
    if (wallMates < 2) reasons.push({ label: 'End spot, open on one side', delta: RULES.endBonus });

    const score = RULES.base + reasons.reduce((a, r) => a + r.delta, 0);
    return { pickable: true, score, pct: 0, reasons };
  });

  const best = Math.max(...raw.filter((r) => r.pickable).map((r) => r.score));
  // In a really grim room, lift every score so the least bad spot still counts as the right answer.
  const lift = Math.max(0, 50 - best);
  for (const r of raw) if (r.pickable) r.pct = Math.max(0, Math.round(((r.score + lift) / (best + lift)) * 100));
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
  'TIME UP': ['You froze. It happens to the best of us.', 'Overthinking is the enemy.', 'Too slow. Someone else took it.'],
};
