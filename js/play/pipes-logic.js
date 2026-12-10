export const PIPES_LEVELS = Object.freeze([
  [6, 2], [6, 3], [6, 3], [6, 4], [7, 4],
  [7, 5], [7, 5], [8, 6], [8, 7], [8, 8],
].map(([size, sprinklers]) => Object.freeze({ size, sprinklers })));

const NORTH = 1, EAST = 2, SOUTH = 4, WEST = 8;
const directions = [NORTH, EAST, SOUTH, WEST];
const opposite = bit => rotateMask(bit, 2);
const basePorts = { straight: NORTH | SOUTH, elbow: NORTH | EAST, tee: NORTH | EAST | WEST, cap: NORTH };

export function rotate(rotation, quarterTurns = 1) {
  return ((rotation + quarterTurns) % 4 + 4) % 4;
}

function rotateMask(mask, rotation) {
  const turns = rotate(rotation, 0);
  return ((mask << turns) | (mask >> (4 - turns))) & 15;
}

export function connections(type, rotation) {
  return rotateMask(basePorts[type], rotation);
}

function neighbors(index, size) {
  const row = Math.floor(index / size);
  const column = index % size;
  return [
    row > 0 ? index - size : -1,
    column < size - 1 ? index + 1 : -1,
    row < size - 1 ? index + size : -1,
    column > 0 ? index - 1 : -1,
  ];
}

export function floodFill(size, tiles, source) {
  const ports = tiles.map(tile => connections(tile.type, tile.rotation));
  const wet = new Set([source]);
  for (const index of wet) {
    neighbors(index, size).forEach((neighbor, direction) => {
      const bit = directions[direction];
      if (neighbor >= 0 && (ports[index] & bit) && (ports[neighbor] & opposite(bit))) wet.add(neighbor);
    });
  }
  return wet;
}

export function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function randomTree(size, minimumLeaves, rng) {
  const count = size * size;
  const masks = Array(count).fill(0);
  const edges = [];
  const adjacency = Array.from({ length: count }, (_, index) => neighbors(index, size));
  const toggle = ([from, to, bit]) => {
    masks[from] ^= bit;
    masks[to] ^= opposite(bit);
  };
  for (let index = 0; index < count; index++) {
    for (const [direction, bit] of [[1, EAST], [2, SOUTH]]) {
      const next = adjacency[index][direction];
      if (next < 0) continue;
      const edge = [index, next, bit];
      edges.push(edge);
      if (bit === EAST || index % size === 0) toggle(edge);
    }
  }

  // A comb starts with enough leaves. Each exchange adds one edge and removes one from its cycle.
  for (let attempt = 0; attempt < count * 3; attempt++) {
    const edge = edges[Math.floor(rng() * edges.length)];
    const [from, to, bit] = edge;
    if (masks[from] & bit) continue;

    const parent = Array(count);
    parent[from] = [from];
    const queue = [from];
    for (let cursor = 0; cursor < queue.length && !parent[to]; cursor++) {
      const index = queue[cursor];
      adjacency[index].forEach((next, direction) => {
        if (next < 0 || parent[next] || !(masks[index] & directions[direction])) return;
        parent[next] = [index, next, directions[direction]];
        queue.push(next);
      });
    }
    const path = [];
    for (let index = to; index !== from; index = parent[index][0]) path.push(parent[index]);
    const removed = path[Math.floor(rng() * path.length)];
    toggle(edge);
    toggle(removed);
    if (masks.includes(15) || masks.filter(isLeaf).length < minimumLeaves) {
      toggle(removed);
      toggle(edge);
    }
  }
  return masks;
}

const isLeaf = mask => (mask & (mask - 1)) === 0;

export function generateLevel(level, rng = Math.random) {
  const { size, sprinklers } = PIPES_LEVELS[level - 1];
  const masks = randomTree(size, sprinklers, rng);
  const leaves = [];
  const sources = [];
  masks.forEach((mask, index) => {
    if (isLeaf(mask)) leaves.push(index);
    else if (neighbors(index, size).every(next => next >= 0)) sources.push(index);
  });
  const source = sources[Math.floor(rng() * sources.length)];
  const heads = new Set();
  for (let i = 0; i < sprinklers; i++) {
    const [head] = leaves.splice(Math.floor(rng() * leaves.length), 1);
    heads.add(head);
  }

  const tiles = masks.map((mask, index) => {
    const type = Object.keys(basePorts).find(kind => directions.some((_, turn) => connections(kind, turn) === mask));
    const solvedRotation = directions.findIndex((_, turn) => connections(type, turn) === mask);
    const inside = neighbors(index, size).reduce((ports, next, direction) => next < 0 ? ports : ports | directions[direction], 0);
    const options = directions.map((_, turn) => turn).filter(turn => (connections(type, turn) & inside) === connections(type, turn));
    return { type, sprinkler: heads.has(index), solvedRotation, rotation: options[Math.floor(rng() * options.length)] };
  });
  const solved = () => {
    const wet = floodFill(size, tiles, source);
    return [...heads].every(index => wet.has(index));
  };
  if (solved()) {
    tiles.forEach(tile => { tile.rotation = tile.solvedRotation; });
    // Changing the interior source cuts at least one branch of the tree feeding a head.
    for (let turn = 0; turn < 4; turn++) {
      tiles[source].rotation = turn;
      if (!solved()) break;
    }
  }
  return { size, source, tiles, sprinklers };
}
