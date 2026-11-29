# Rubik's Cube Solver — make.fun bounty entry

A fast, deterministic 3x3x3 Rubik's Cube solver in TypeScript (Node 22, no
dependencies) for make.fun's `rubiks-cube-solver-01-run-20261129` bounty.

## How it works

The solver is Herbert Kociemba's **two-phase algorithm** as cubejs 1.3.2
implements it (`cube.mjs` / `twophase.mjs`, MIT — see `NOTICE` for the
upstream copyright lines). Phase 1 brings the cube into the subgroup
`<U, D, R2, F2, L2, B2>`; phase 2 finishes it using only those moves.

The house baseline (`two-phase 1.0.0`) stops at the **first** solution of at
most 22 moves. This entry goes further, in two ways:

1. **Continued search for shorter solutions.** After the first solution is
   found, the search keeps going within a fixed budget of 10,000,000 search
   nodes, keeping the shortest solution seen. On the practice set this brings
   solutions from the baseline's 21–22 moves down to 16–21 moves.
2. **Solving the inverse cube too.** A solution `T` of the inverse cube, when
   inverted and reversed, solves the original cube — and the search often
   finds a shorter one there. The entry solves both and ships the shorter
   answer (same 10,000,000-node budget each).

The budget is counted in **search nodes, never wall-clock time**, so two runs
produce byte-identical output. No network, no environment reads, no files
outside `/input`, `/output` and the repository itself.

## Results (practice set, official scorer)

| | Score (of 1,000,000) | Avg. solution length |
|---|---|---|
| House baseline (two-phase 1.0.0) | 564,967 | 21.8 moves |
| This entry | **671,393** | **19.6 moves** |

All 10 practice instances solved (`passed: 1`); solution lengths vs par:
16, 20, 18, 21, 19, 20, 20, 19, 20, 20 (par: 14, 15, 14, 14, 16, 14, 14, 15,
16, 15). On a second, independently drawn random set the entry scored
711,901 vs the baseline's 571,258. Runtime for a full set of 10 cubes is
about 11 seconds, far inside the 60-second wall.

## Running it

```sh
MAKEFUN_INPUT_DIR=<input dir> MAKEFUN_OUTPUT_DIR=<output dir> node main.ts
```

It reads `<input>/<id>/cube.txt` (the 54-letter Kociemba facelet string) for
each instance and writes `<output>/<id>/solution.txt` with the move string
(`U`, `U2`, `U'`, … — the half-turn metric, one move each).

## Files

- `main.ts` — the entry point (this solver's own code).
- `cube.mjs`, `twophase.mjs` — cube model and Kociemba two-phase search,
  ported from cubejs 1.3.2 (MIT); see `NOTICE`.
- `LICENSE` — MIT. `NOTICE` — upstream attributions for the cubejs-derived
  files.
