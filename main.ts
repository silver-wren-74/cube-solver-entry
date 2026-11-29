// Rubik's Cube solver: a two-phase (Kociemba) search that keeps improving
// its solutions until a deterministic node budget is spent, instead of
// stopping at the first solution found. All lookup tables are generated in
// memory at start-up; the search counts visited nodes and never reads the
// clock, so the output is byte-identical between runs.
//
// Input:  /input/<id>/cube.txt   (or $MAKEFUN_INPUT_DIR) — a 54-letter
//         facelet string in Kociemba order (U, R, F, D, L, B).
// Output: /output/<id>/solution.txt (or $MAKEFUN_OUTPUT_DIR) — space
//         separated moves in the half-turn metric.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, moveName } from './src/cubie.ts';
import { initTables } from './src/tables.ts';
import { solveBest, type Budget } from './src/search.ts';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * Total search nodes for the whole set of cubes. Each cube may spend an
 * equal share of what is left; unspent share rolls over to the next cubes.
 * Sized so the full run (table generation plus search) stays comfortably
 * inside the set's time wall on one CPU.
 */
const TOTAL_NODES = 360_000_000;

initTables();

const ids = readdirSync(I).sort();
const budget: Budget = { used: 0, limit: 0 };
let pool = TOTAL_NODES;

ids.forEach((id, idx) => {
  const cubesLeft = ids.length - idx;
  const allowance = Math.max(1, Math.floor(pool / cubesLeft));
  const before = budget.used;
  budget.limit = budget.used + allowance;
  let out = '';
  try {
    const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const cube = fromFacelets(text);
    if (cube !== null) out = solveBest(cube, budget).map(moveName).join(' ');
  } catch {
    // One bad instance must never take the whole set down with it: an
    // empty (but well-formed) answer scores zero, a crash scores nothing.
    out = '';
  }
  pool -= Math.min(allowance, budget.used - before);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), out + '\n');
});
