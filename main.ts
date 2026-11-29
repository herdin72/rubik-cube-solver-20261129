// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261129.
//
// Algorithm: Herbert Kociemba's two-phase algorithm as cubejs 1.3.2 implements it
// (twophase.mjs / cube.mjs in this repo, MIT, see NOTICE), but instead of taking the
// first solution of at most 22 moves (the house baseline, two-phase 1.0.0), this
// entry keeps searching for shorter solutions within a fixed node budget, and it
// solves both the cube and its inverse and keeps the shorter of the two answers
// (a solution T of the inverse cube, inverted and reversed, solves the cube).
//
// Determinism: the search is budgeted by nodes counted, never by the wall clock,
// so two executions write the same bytes. No network, no environment reads.
// Budget: 10,000,000 search nodes per solve, two solves per cube (direct + inverse),
// about 1 second per cube on the machine this was tuned on; the whole set of 10
// cubes stays far inside the 60-second wall.
//
// Usage (local, on the kit's practice set):
//   MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
// The program reads /input/<id>/cube.txt (or $MAKEFUN_INPUT_DIR) and writes
// /output/<id>/solution.txt (or $MAKEFUN_OUTPUT_DIR), one move string per cube.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

/** Search nodes spent on one solve() call. */
const NODES_PER_SOLVE = 10_000_000;
/** The baseline's cap; optimal is 20 in the half-turn metric, so 22 always suffices. */
const MAX_LENGTH = 22;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The inverse cube: if T solves inv(C), then inverse(T) reversed solves C. */
function invertCube(c) {
  const inv = new Cube();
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

/** The move that undoes move m (same face, opposite power). */
const invMove = (m) => {
  const face = (m / 3) | 0;
  const power = m % 3;
  return face * 3 + (power === 0 ? 2 : power === 2 ? 0 : 1);
};

initTables();

for (const id of readdirSync(I).sort()) {
  let moves = [];
  try {
    const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube !== null) {
      const direct = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_SOLVE, first: false });
      const inverse = solve(invertCube(cube), { maxLength: MAX_LENGTH, nodes: NODES_PER_SOLVE, first: false });
      let best = direct.moves ?? null;
      if (inverse.moves !== null && (best === null || inverse.moves.length < best.length)) {
        best = inverse.moves.map(invMove).reverse();
      }
      // Fallback: the baseline's first solution, so an instance is never left
      // unanswered just because the node budget ran out before a first solution.
      if (best === null) {
        const first = solve(cube, { maxLength: MAX_LENGTH, first: true });
        best = first.moves ?? [];
      }
      // Safety: only ship a sequence that really solves this cube.
      if (best.length > 0 && !cube.clone().apply(best).isSolved()) best = [];
      moves = best;
    }
  } catch {
    moves = [];
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
