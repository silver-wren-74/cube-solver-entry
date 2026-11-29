// Cubie model of the 3x3x3 cube in the competition's own conventions:
// facelet strings are Kociemba order (faces U, R, F, D, L, B, nine facelets
// each), corners are numbered URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB and
// edges UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR.
// A move is a number 0..17: face * 3 + power, where power 0 is a clockwise
// quarter turn, 1 a half turn and 2 a counter-clockwise quarter turn
// (the half-turn metric: every move counts once).

export const FACES = 'URFDLB';

export interface Cubie {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export function solvedCubie(): Cubie {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function cloneCubie(c: Cubie): Cubie {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}

// The six clockwise face turns as cubie permutations and orientation deltas.
const BASIC: Cubie[] = [
  // U
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // R
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // F
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  // D
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // L
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // B
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

/** c := c * m (the cubie product: m applied after c). */
export function multiplyInPlace(c: Cubie, m: Cubie): void {
  const cp = new Array<number>(8);
  const co = new Array<number>(8);
  for (let to = 0; to < 8; to++) {
    const from = m.cp[to];
    cp[to] = c.cp[from];
    co[to] = (c.co[from] + m.co[to]) % 3;
  }
  const ep = new Array<number>(12);
  const eo = new Array<number>(12);
  for (let to = 0; to < 12; to++) {
    const from = m.ep[to];
    ep[to] = c.ep[from];
    eo[to] = (c.eo[from] + m.eo[to]) % 2;
  }
  c.cp = cp;
  c.co = co;
  c.ep = ep;
  c.eo = eo;
}

/** All 18 moves as cubie cubes, in move-number order. */
export const MOVES: Cubie[] = (() => {
  const out: Cubie[] = [];
  for (let face = 0; face < 6; face++) {
    const once = BASIC[face];
    const twice = cloneCubie(once);
    multiplyInPlace(twice, once);
    const thrice = cloneCubie(twice);
    multiplyInPlace(thrice, once);
    out.push(once, twice, thrice);
  }
  return out;
})();

export function applyMoveInPlace(c: Cubie, move: number): void {
  multiplyInPlace(c, MOVES[move]);
}

export function isSolved(c: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

/** The inverse cube: applying it after c (or c after it) gives the solved cube. */
export function inverseCubie(c: Cubie): Cubie {
  const inv = solvedCubie();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

// ---------------------------------------------------------------------------
// Facelets
// ---------------------------------------------------------------------------

const CORNER_FACELET: number[][] = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET: number[][] = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/** The cubie cube a 54-letter facelet string names, or null if it names none. */
export function fromFacelets(s: string): Cubie | null {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = solvedCubie();
  const seenC = new Set<number>();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[CORNER_FACELET[i][ori]];
    const b = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const d = s[CORNER_FACELET[i][(ori + 2) % 3]];
    let j = -1;
    for (let k = 0; k < 8; k++) {
      if (CORNER_COLOR[k][0] === a && CORNER_COLOR[k][1] === b && CORNER_COLOR[k][2] === d) { j = k; break; }
    }
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let j = -1;
    let o = 0;
    for (let k = 0; k < 12; k++) if (EDGE_COLOR[k][0] === a && EDGE_COLOR[k][1] === b) { j = k; break; }
    if (j < 0) {
      for (let k = 0; k < 12; k++) if (EDGE_COLOR[k][0] === b && EDGE_COLOR[k][1] === a) { j = k; break; }
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  return c;
}

/** The facelet string of a cubie cube (the inverse of fromFacelets). */
export function toFacelets(c: Cubie): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) {
    for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + c.co[i]) % 3]] = CORNER_COLOR[c.cp[i]][n];
  }
  for (let i = 0; i < 12; i++) {
    for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + c.eo[i]) % 2]] = EDGE_COLOR[c.ep[i]][n];
  }
  return out.join('');
}

/** The printed name of a move number: U, U2, U', R, ... */
export function moveName(m: number): string {
  return FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
}

// ---------------------------------------------------------------------------
// Coordinates (the two-phase solver's state compression)
// ---------------------------------------------------------------------------

/** Corner twist: base-3 number of the first seven corner orientations, 0..2186. */
export function twistCoord(c: Cubie): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + c.co[i];
  return t;
}

/** Edge flip: binary number of the first eleven edge orientations, 0..2047. */
export function flipCoord(c: Cubie): number {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + c.eo[i];
  return f;
}

const BINOM: number[][] = (() => {
  const t: number[][] = [];
  for (let n = 0; n <= 12; n++) {
    const row = new Array<number>(13).fill(0);
    row[0] = 1;
    for (let k = 1; k <= n; k++) row[k] = t[n - 1][k - 1] + t[n - 1][k];
    t.push(row);
  }
  return t;
})();

export function binom(n: number, k: number): number {
  if (n < 0 || k < 0 || k > n) return 0;
  return BINOM[n][k];
}

/**
 * Slice coordinate: combinadic rank of the set of positions holding the four
 * slice edges (FR, FL, BL, BR), 0..494. The solved cube, whose slice edges sit
 * on positions 8..11, has slice coordinate 494 (SLICE_GOAL).
 */
export function sliceCoord(c: Cubie): number {
  let s = 0;
  let found = 0;
  for (let p = 0; p < 12; p++) {
    if (c.ep[p] >= 8) {
      found++;
      s += binom(p, found);
    }
  }
  return s;
}

export const SLICE_GOAL = 494;

/** The four slice-edge positions (ascending) of a slice coordinate. */
export function slicePositions(s: number): number[] {
  const q = [0, 0, 0, 0];
  let rem = s;
  for (let j = 4; j >= 1; j--) {
    let p = 11;
    while (binom(p, j) > rem) p--;
    q[j - 1] = p;
    rem -= binom(p, j);
  }
  return q;
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

/** Factorial (Lehmer) rank of a permutation of distinct values, 0..n!-1. */
export function permCoord(p: number[]): number {
  const n = p.length;
  let r = 0;
  for (let i = 0; i < n; i++) {
    let cnt = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) cnt++;
    r += cnt * FACT[n - 1 - i];
  }
  return r;
}

/** The permutation of `values` (given ascending) with the given Lehmer rank. */
export function permSet(coord: number, values: number[]): number[] {
  const n = values.length;
  const pool = values.slice();
  const out = new Array<number>(n);
  let rem = coord;
  for (let i = 0; i < n; i++) {
    const f = FACT[n - 1 - i];
    const idx = Math.floor(rem / f);
    rem -= idx * f;
    out[i] = pool.splice(idx, 1)[0];
  }
  return out;
}

/** Corner permutation coordinate, 0..40319 (phase 2). */
export function cornerPermCoord(c: Cubie): number {
  return permCoord(c.cp);
}

/** Permutation coordinate of the eight U/D edges on positions 0..7, 0..40319 (phase 2). */
export function udEdgePermCoord(c: Cubie): number {
  return permCoord(c.ep.slice(0, 8));
}

/** Permutation coordinate of the four slice edges inside the slice, 0..23 (phase 2). */
export function slicePermCoord(c: Cubie): number {
  return permCoord([c.ep[8] - 8, c.ep[9] - 8, c.ep[10] - 8, c.ep[11] - 8]);
}

// Representative cubes for single coordinates, used to build the move tables.
// Only the named coordinate is meaningful in each representative; the rest is
// filled in as simply as possible.

export function cubieWithTwist(t: number): Cubie {
  const c = solvedCubie();
  let sum = 0;
  let v = t;
  for (let i = 6; i >= 0; i--) {
    c.co[i] = v % 3;
    sum += c.co[i];
    v = (v / 3) | 0;
  }
  c.co[7] = (3 - (sum % 3)) % 3;
  return c;
}

export function cubieWithFlip(f: number): Cubie {
  const c = solvedCubie();
  let sum = 0;
  let v = f;
  for (let i = 10; i >= 0; i--) {
    c.eo[i] = v & 1;
    sum += c.eo[i];
    v >>= 1;
  }
  c.eo[11] = sum % 2;
  return c;
}

export function cubieWithSlice(s: number): Cubie {
  const c = solvedCubie();
  const q = slicePositions(s);
  const isSlicePos = new Array<boolean>(12).fill(false);
  for (const p of q) isSlicePos[p] = true;
  let se = 8;
  let ue = 0;
  for (let p = 0; p < 12; p++) c.ep[p] = isSlicePos[p] ? se++ : ue++;
  return c;
}

export function cubieWithCornerPerm(p: number): Cubie {
  const c = solvedCubie();
  c.cp = permSet(p, [0, 1, 2, 3, 4, 5, 6, 7]);
  return c;
}

export function cubieWithUdEdgePerm(p: number): Cubie {
  const c = solvedCubie();
  const perm = permSet(p, [0, 1, 2, 3, 4, 5, 6, 7]);
  for (let i = 0; i < 8; i++) c.ep[i] = perm[i];
  return c;
}

export function cubieWithSlicePerm(p: number): Cubie {
  const c = solvedCubie();
  const perm = permSet(p, [8, 9, 10, 11]);
  for (let i = 0; i < 4; i++) c.ep[8 + i] = perm[i];
  return c;
}
