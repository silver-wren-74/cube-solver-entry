// Whole-cube rotations, used to give the two-phase search three different
// subgroup axes: a solution found for a rotated cube maps back to a solution
// of the original cube by renaming every move's face (a proper rotation
// carries clockwise turns to clockwise turns, so powers are unchanged).
//
// Each facelet gets 3D coordinates: the face's outward normal plus the
// page-up and page-right directions of the standard net (U seen with F at
// the bottom of its picture, D with F at the top). A rotation is a signed
// permutation of the axes applied to both the facelet's position and its
// normal; the rotated facelet string is rebuilt from the new coordinates.

import { fromFacelets, toFacelets, type Cubie } from './cubie.ts';

type Vec = [number, number, number];

interface Geom {
  n: Vec;
  up: Vec;
  right: Vec;
}

// Face order follows FACES = 'URFDLB'.
const GEOM: Geom[] = [
  { n: [0, 1, 0], up: [0, 0, -1], right: [1, 0, 0] }, // U
  { n: [1, 0, 0], up: [0, 1, 0], right: [0, 0, -1] }, // R
  { n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0] }, // F
  { n: [0, -1, 0], up: [0, 0, 1], right: [1, 0, 0] }, // D
  { n: [-1, 0, 0], up: [0, 1, 0], right: [0, 0, 1] }, // L
  { n: [0, 0, -1], up: [0, 1, 0], right: [-1, 0, 0] }, // B
];

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function faceletPos(face: number, r: number, c: number): Vec {
  const g = GEOM[face];
  const out: Vec = [0, 0, 0];
  for (let i = 0; i < 3; i++) out[i] = g.n[i] + g.right[i] * (c - 1) - g.up[i] * (r - 1);
  return out;
}

function faceIndexOfNormal(n: Vec): number {
  for (let f = 0; f < 6; f++) {
    const g = GEOM[f].n;
    if (g[0] === n[0] && g[1] === n[1] && g[2] === n[2]) return f;
  }
  throw new Error('no face with that normal');
}

export interface Rotation {
  apply: (v: Vec) => Vec;
}

/** Quarter turn about the R-L axis: the F/B pair becomes the U/D pair. */
export const ROT_A: Rotation = { apply: ([x, y, z]) => [x, z, -y] };
/** Quarter turn about the F-B axis: the R/L pair becomes the U/D pair. */
export const ROT_B: Rotation = { apply: ([x, y, z]) => [-y, x, z] };

/** The facelet string of a cube after a whole-cube rotation (centres move too). */
function rotateRaw(s: string, rot: Rotation): string {
  const out = new Array<string>(54);
  for (let face = 0; face < 6; face++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const pos = rot.apply(faceletPos(face, r, c));
        const n = rot.apply(GEOM[face].n);
        const f2 = faceIndexOfNormal(n);
        const g2 = GEOM[f2];
        const c2 = 1 + dot(pos, g2.right);
        const r2 = 1 - dot(pos, g2.up);
        out[f2 * 9 + r2 * 3 + c2] = s[face * 9 + r * 3 + c];
      }
    }
  }
  return out.join('');
}

const FACES_STR = 'URFDLB';

/**
 * The facelet string of a cube seen from a rotated orientation, with the
 * colours renamed so the centres sit in their canonical places again (the
 * raw rotation moves the centres; renaming the colour of each centre back
 * to its face restores the standard representation). This is exactly the
 * conjugation of the cube by the rotation: solving the rotated cube and
 * renaming the solution's faces back solves the original cube.
 */
export function rotateFacelets(s: string, rot: Rotation): string {
  const raw = rotateRaw(s, rot);
  // centre[f] = index of the face whose centre the rotation carried to f.
  const centre = new Array<number>(6);
  for (let f = 0; f < 6; f++) centre[f] = FACES_STR.indexOf(raw[9 * f + 4]);
  // Rename each letter L to the face position whose centre now holds L.
  const rename = new Array<number>(6);
  for (let f = 0; f < 6; f++) rename[centre[f]] = f;
  const out = new Array<string>(54);
  for (let i = 0; i < 54; i++) out[i] = FACES_STR[rename[FACES_STR.indexOf(raw[i])]];
  return out.join('');
}

/** The cubie cube after a whole-cube rotation (via its facelet string). */
export function rotateCubie(c: Cubie, rot: Rotation): Cubie {
  const rotated = fromFacelets(rotateFacelets(toFacelets(c), rot));
  if (rotated === null) throw new Error('rotation produced no cube');
  return rotated;
}

/**
 * Where each face goes under a rotation: FACE_MAP[rot](f) is the face whose
 * normal is the rotated normal of f. Conjugation by the rotation renames a
 * move's face by the inverse of this map (verified against the cubie model
 * in testing): if S solves the rotated cube, renaming each move of S by
 * inverseFaceMap gives a solution of the original cube.
 */
export function faceMap(rot: Rotation): number[] {
  const map = new Array<number>(6);
  for (let f = 0; f < 6; f++) map[f] = faceIndexOfNormal(rot.apply(GEOM[f].n));
  return map;
}

export function inverseMap(map: number[]): number[] {
  const inv = new Array<number>(6);
  for (let f = 0; f < 6; f++) inv[map[f]] = f;
  return inv;
}

/** Renames every move's face by a face map; powers are unchanged. */
export function mapMoves(moves: number[], fmap: number[]): number[] {
  return moves.map((m) => fmap[(m / 3) | 0] * 3 + (m % 3));
}
