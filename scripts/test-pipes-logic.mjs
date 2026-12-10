import assert from "node:assert/strict";
import { PIPES_LEVELS, connections, createRng, floodFill, generateLevel, rotate } from "../js/play/pipes-logic.js";

const expectedLevels = [
  { size: 6, sprinklers: 2 }, { size: 6, sprinklers: 3 }, { size: 6, sprinklers: 3 },
  { size: 6, sprinklers: 4 }, { size: 7, sprinklers: 4 }, { size: 7, sprinklers: 5 },
  { size: 7, sprinklers: 5 }, { size: 8, sprinklers: 6 }, { size: 8, sprinklers: 7 },
  { size: 8, sprinklers: 8 },
];
assert.deepEqual(PIPES_LEVELS, expectedLevels);

assert.deepEqual([0, 1, 2, 3].map(rotation => rotate(rotation)), [1, 2, 3, 0]);
assert.equal(rotate(0, -1), 3);
assert.equal(rotate(1, 10), 3);
assert.equal(rotate(2, 4), 2);

const portMasks = {
  straight: [5, 10, 5, 10],
  elbow: [3, 6, 12, 9],
  tee: [11, 7, 14, 13],
  cap: [1, 2, 4, 8],
};
for (const [type, masks] of Object.entries(portMasks)) {
  assert.deepEqual([0, 1, 2, 3].map(rotation => connections(type, rotation)), masks, type);
}

const tile = (type, rotation) => ({ type, rotation });
const branch = [
  tile("cap", 1), tile("elbow", 2), tile("cap", 3),
  tile("cap", 1), tile("tee", 0), tile("cap", 3),
  tile("cap", 1), tile("cap", 0), tile("cap", 3),
];
assert.deepEqual(floodFill(3, branch, 4), new Set([4, 1, 3, 5, 0]), "follows every reciprocal branch");
branch[5] = tile("cap", 0);
assert.deepEqual(floodFill(3, branch, 4), new Set([4, 1, 3, 0]), "blocks one-sided ports at both ends");
branch[2] = tile("cap", 1);
branch[3] = tile("cap", 3);
assert.deepEqual(floodFill(3, branch, 2), new Set([2]), "blocks ports that would wrap between rows");

const directions = [
  { rowOffset: -1, columnOffset: 0, port: 1, opposite: 4 },
  { rowOffset: 0, columnOffset: 1, port: 2, opposite: 8 },
  { rowOffset: 1, columnOffset: 0, port: 4, opposite: 1 },
  { rowOffset: 0, columnOffset: -1, port: 8, opposite: 2 },
];
const isRotation = value => Number.isInteger(value) && value >= 0 && value < 4;
const boardsPerLevel = 300;

for (const [levelIndex, expected] of expectedLevels.entries()) {
  const level = levelIndex + 1;
  for (let seed = 0; seed < boardsPerLevel; seed++) {
    const { size, source, tiles, sprinklers } = generateLevel(level, createRng(seed));
    const context = `level ${level}, seed ${seed}`;
    assert.equal(size, expected.size, context);
    assert.equal(sprinklers, expected.sprinklers, context);
    assert.equal(tiles.length, size ** 2, context);
    assert.ok(Number.isInteger(source) && source >= 0 && source < tiles.length, `${context} source`);
    assert.equal(tiles[source].sprinkler, false, `${context} source is separate from sprinklers`);

    const heads = [];
    let totalSolvedPorts = 0;
    tiles.forEach((current, index) => {
      const cell = `${context}, tile ${index}`;
      assert.ok(Object.hasOwn(portMasks, current.type), `${cell} type`);
      assert.ok(isRotation(current.rotation), `${cell} rotation`);
      assert.ok(isRotation(current.solvedRotation), `${cell} solved rotation`);
      assert.equal(typeof current.sprinkler, "boolean", `${cell} sprinkler flag`);
      if (current.sprinkler) {
        assert.equal(current.type, "cap", `${cell} sprinkler is a leaf`);
        heads.push(index);
      }

      const row = Math.floor(index / size);
      const column = index % size;
      const solved = portMasks[current.type][current.solvedRotation];
      const scrambled = portMasks[current.type][current.rotation];
      for (const { rowOffset, columnOffset, port, opposite } of directions) {
        const nextRow = row + rowOffset;
        const nextColumn = column + columnOffset;
        if (nextRow < 0 || nextRow >= size || nextColumn < 0 || nextColumn >= size) {
          assert.equal((solved | scrambled) & port, 0, `${cell} has an outward port`);
        } else if (solved & port) {
          const neighbor = tiles[nextRow * size + nextColumn];
          assert.ok(portMasks[neighbor.type][neighbor.solvedRotation] & opposite, `${cell} has an unmatched solved port`);
          totalSolvedPorts++;
        }
      }
    });

    assert.equal(heads.length, sprinklers, `${context} sprinkler count`);
    const wetAtStart = floodFill(size, tiles, source);
    assert.ok(heads.some(head => !wetAtStart.has(head)), `${context} starts solved`);
    const restoredTiles = tiles.map(current => ({ ...current, rotation: current.solvedRotation }));
    const wetAtSolution = floodFill(size, restoredTiles, source);
    assert.equal(wetAtSolution.size, tiles.length, `${context} solution wets every tile`);
    assert.equal(totalSolvedPorts / 2, tiles.length - 1, `${context} solution is a spanning tree`);
  }
}

assert.deepEqual(generateLevel(10, createRng(42)), generateLevel(10, createRng(42)), "seeded boards are deterministic");
console.log(`PASS pipes-logic: rotations, reciprocal flood fill and ${boardsPerLevel * expectedLevels.length} seeded boards`);
