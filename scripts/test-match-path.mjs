import assert from "node:assert/strict";
import { BOARD_COLUMNS, BOARD_ROWS, canConnect, createBoard, findPair, shuffleRemaining } from "../js/play/match-path.js";

const cell = (r, c) => ({ r, c });
const board = (...rows) => rows.map(row => [...row].map(Number));
const square = board("0000", "0120", "0210", "0000");

assert.deepEqual(canConnect(board("0110"), cell(0, 1), cell(0, 2)), [cell(0, 1), cell(0, 2)]);
assert.deepEqual(canConnect(board("0101"), cell(0, 1), cell(0, 3)), [cell(0, 1), cell(0, 3)]);
assert.deepEqual(canConnect(board("010", "201"), cell(0, 1), cell(1, 2)), [cell(0, 1), cell(0, 2), cell(1, 2)]);
assert.deepEqual(canConnect(board("120", "000", "021"), cell(0, 0), cell(2, 2)),
  [cell(0, 0), cell(1, 0), cell(1, 2), cell(2, 2)]);
assert.deepEqual(canConnect(board("00000", "01210", "02220", "00000"), cell(1, 1), cell(1, 3)),
  [cell(1, 1), cell(0, 1), cell(0, 3), cell(1, 3)]);
assert.equal(canConnect(square, cell(1, 1), cell(2, 2)), null);
assert.equal(canConnect(square, cell(1, 1), cell(1, 1)), null);
assert.equal(canConnect(square, cell(1, 1), cell(1, 2)), null);
assert.equal(canConnect(square, cell(0, 0), cell(0, 1)), null);
assert.equal(findPair(square), null);
assert.deepEqual(findPair(board("0000", "0120", "0120", "0000")), [cell(1, 1), cell(2, 1)]);

let calls = 0;
const fallback = shuffleRemaining(square, () => { calls++; return .999999; });
assert.equal(calls, 600);
assert.deepEqual(fallback, board("0000", "0110", "0220", "0000"));
assert.deepEqual(square, board("0000", "0120", "0210", "0000"));
for (let i = 0; i < 2; i++) {
  const pair = findPair(fallback);
  assert.ok(pair);
  for (const { r, c } of pair) fallback[r][c] = 0;
}
assert.ok(fallback.flat().every(kind => kind === 0));

let seed = 42;
const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
assert.equal(BOARD_ROWS, 6);
assert.equal(BOARD_COLUMNS, 8);
for (let trial = 0; trial < 200; trial++) {
  const grid = createBoard(rng);
  assert.equal(grid.length, 8);
  grid.forEach((row, r) => {
    assert.equal(row.length, 10);
    row.forEach((kind, c) => {
      const inRing = r === 0 || r === 7 || c === 0 || c === 9;
      assert.equal(kind === 0, inRing);
    });
  });
  const tiles = grid.flat().filter(Boolean);
  assert.equal(tiles.length, 48);
  for (let kind = 1; kind <= 12; kind++) assert.equal(tiles.filter(tile => tile === kind).length, 4);
  assert.ok(findPair(grid), `Trial ${trial} starts without a pair`);
  for (let i = 0; i < trial % 24; i++) {
    const pair = findPair(grid);
    if (!pair) break;
    for (const { r, c } of pair) grid[r][c] = 0;
  }
  const before = grid.flat();
  const shuffled = shuffleRemaining(grid, rng);
  assert.ok(findPair(shuffled), `Trial ${trial} has no pair`);
  assert.deepEqual(shuffled.flat().map(Boolean), before.map(Boolean));
  assert.deepEqual(shuffled.flat().sort(), [...before].sort());
  assert.deepEqual(grid.flat(), before);
}
console.log("PASS match-path: path rules, forced fallback and 200 shuffled 8×6 boards with 12 kinds");
