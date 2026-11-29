// Move tables and pruning tables for the two-phase search, all generated at
// run time from the cubie model (the repository ships no table data, which
// keeps it far below the size limit, and generation takes a few seconds).
//
// Phase 1 works on (twist, flip, slice); its pruning tables give exact
// distances in the (slice, flip) and (slice, twist) projections.
// Phase 2 works on (cornerPerm, udEdgePerm, slicePerm) under the ten moves
// that keep the slice edges in the slice; its pruning tables give exact
// distances in the (slicePerm, cornerPerm) and (slicePerm, udEdgePerm)
// projections.

import {
  applyMoveInPlace,
  cloneCubie,
  cornerPermCoord,
  cubieWithCornerPerm,
  cubieWithFlip,
  cubieWithSlice,
  cubieWithSlicePerm,
  cubieWithTwist,
  cubieWithUdEdgePerm,
  flipCoord,
  sliceCoord,
  slicePermCoord,
  twistCoord,
  udEdgePermCoord,
  SLICE_GOAL,
} from './cubie.ts';

export const TWIST_N = 2187;
export const FLIP_N = 2048;
export const SLICE_N = 495;
export const PERM_N = 40320;
export const SPERM_N = 24;

/** The ten phase-2 moves, as move numbers: U, U2, U', D, D2, D', R2, F2, L2, B2. */
export const P2_MOVES = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16];

export let twistMove = new Uint16Array(0);
export let flipMove = new Uint16Array(0);
export let sliceMove = new Uint16Array(0);
export let cornerPermMove = new Uint16Array(0);
export let udEdgeMove = new Uint16Array(0);
export let slicePermMove = new Uint16Array(0);

export let sliceFlipPrun = new Uint8Array(0);
export let sliceTwistPrun = new Uint8Array(0);
export let sliceCornerPrun = new Uint8Array(0);
export let sliceEdgePrun = new Uint8Array(0);

function buildPhase1MoveTables(): void {
  twistMove = new Uint16Array(TWIST_N * 18);
  for (let t = 0; t < TWIST_N; t++) {
    const rep = cubieWithTwist(t);
    for (let m = 0; m < 18; m++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, m);
      twistMove[t * 18 + m] = twistCoord(c);
    }
  }
  flipMove = new Uint16Array(FLIP_N * 18);
  for (let f = 0; f < FLIP_N; f++) {
    const rep = cubieWithFlip(f);
    for (let m = 0; m < 18; m++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, m);
      flipMove[f * 18 + m] = flipCoord(c);
    }
  }
  sliceMove = new Uint16Array(SLICE_N * 18);
  for (let s = 0; s < SLICE_N; s++) {
    const rep = cubieWithSlice(s);
    for (let m = 0; m < 18; m++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, m);
      sliceMove[s * 18 + m] = sliceCoord(c);
    }
  }
}

function buildPhase2MoveTables(): void {
  cornerPermMove = new Uint16Array(PERM_N * 10);
  for (let p = 0; p < PERM_N; p++) {
    const rep = cubieWithCornerPerm(p);
    for (let k = 0; k < 10; k++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, P2_MOVES[k]);
      cornerPermMove[p * 10 + k] = cornerPermCoord(c);
    }
  }
  udEdgeMove = new Uint16Array(PERM_N * 10);
  for (let p = 0; p < PERM_N; p++) {
    const rep = cubieWithUdEdgePerm(p);
    for (let k = 0; k < 10; k++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, P2_MOVES[k]);
      udEdgeMove[p * 10 + k] = udEdgePermCoord(c);
    }
  }
  slicePermMove = new Uint16Array(SPERM_N * 10);
  for (let p = 0; p < SPERM_N; p++) {
    const rep = cubieWithSlicePerm(p);
    for (let k = 0; k < 10; k++) {
      const c = cloneCubie(rep);
      applyMoveInPlace(c, P2_MOVES[k]);
      slicePermMove[p * 10 + k] = slicePermCoord(c);
    }
  }
}

/** Breadth-first exact distances in the (slice, flip) projection, all 18 moves. */
function buildSliceFlipPrun(): void {
  const size = SLICE_N * FLIP_N;
  sliceFlipPrun = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  const start = SLICE_GOAL * FLIP_N;
  sliceFlipPrun[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    const s = (cur / FLIP_N) | 0;
    const f = cur - s * FLIP_N;
    const d = sliceFlipPrun[cur] + 1;
    const sB = s * 18;
    const fB = f * 18;
    for (let m = 0; m < 18; m++) {
      const ni = sliceMove[sB + m] * FLIP_N + flipMove[fB + m];
      if (sliceFlipPrun[ni] === 255) {
        sliceFlipPrun[ni] = d;
        queue[tail++] = ni;
      }
    }
  }
}

/** Breadth-first exact distances in the (slice, twist) projection, all 18 moves. */
function buildSliceTwistPrun(): void {
  const size = SLICE_N * TWIST_N;
  sliceTwistPrun = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  const start = SLICE_GOAL * TWIST_N;
  sliceTwistPrun[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    const s = (cur / TWIST_N) | 0;
    const t = cur - s * TWIST_N;
    const d = sliceTwistPrun[cur] + 1;
    const sB = s * 18;
    const tB = t * 18;
    for (let m = 0; m < 18; m++) {
      const ni = sliceMove[sB + m] * TWIST_N + twistMove[tB + m];
      if (sliceTwistPrun[ni] === 255) {
        sliceTwistPrun[ni] = d;
        queue[tail++] = ni;
      }
    }
  }
}

/** Breadth-first exact distances in the (slicePerm, cornerPerm) projection, phase-2 moves. */
function buildSliceCornerPrun(): void {
  const size = SPERM_N * PERM_N;
  sliceCornerPrun = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  sliceCornerPrun[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const cur = queue[head++];
    const sp = (cur / PERM_N) | 0;
    const cp = cur - sp * PERM_N;
    const d = sliceCornerPrun[cur] + 1;
    const spB = sp * 10;
    const cpB = cp * 10;
    for (let k = 0; k < 10; k++) {
      const ni = slicePermMove[spB + k] * PERM_N + cornerPermMove[cpB + k];
      if (sliceCornerPrun[ni] === 255) {
        sliceCornerPrun[ni] = d;
        queue[tail++] = ni;
      }
    }
  }
}

/** Breadth-first exact distances in the (slicePerm, udEdgePerm) projection, phase-2 moves. */
function buildSliceEdgePrun(): void {
  const size = SPERM_N * PERM_N;
  sliceEdgePrun = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  sliceEdgePrun[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const cur = queue[head++];
    const sp = (cur / PERM_N) | 0;
    const ep = cur - sp * PERM_N;
    const d = sliceEdgePrun[cur] + 1;
    const spB = sp * 10;
    const epB = ep * 10;
    for (let k = 0; k < 10; k++) {
      const ni = slicePermMove[spB + k] * PERM_N + udEdgeMove[epB + k];
      if (sliceEdgePrun[ni] === 255) {
        sliceEdgePrun[ni] = d;
        queue[tail++] = ni;
      }
    }
  }
}

let built = false;

/** Generates every move and pruning table. Call once before searching. */
export function initTables(): void {
  if (built) return;
  built = true;
  buildPhase1MoveTables();
  buildPhase2MoveTables();
  buildSliceFlipPrun();
  buildSliceTwistPrun();
  buildSliceCornerPrun();
  buildSliceEdgePrun();
}
