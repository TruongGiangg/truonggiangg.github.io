export const BOARD_ROWS = 6;
export const BOARD_COLUMNS = 8;
const TILES_PER_KIND = 4;

function clearLine(grid, a, b) {
  if (a.r !== b.r && a.c !== b.c) return false;
  const dr = Math.sign(b.r - a.r);
  const dc = Math.sign(b.c - a.c);
  for (let r = a.r + dr, c = a.c + dc; r !== b.r || c !== b.c; r += dr, c += dc) {
    if (grid[r]?.[c] !== 0) return false;
  }
  return true;
}

export function canConnect(grid, a, b) {
  const kind = grid[a.r]?.[a.c];
  if (!kind || kind !== grid[b.r]?.[b.c] || (a.r === b.r && a.c === b.c)) return null;
  if (clearLine(grid, a, b)) return [a, b];
  if (a.r !== b.r && a.c !== b.c) {
    for (const corner of [{ r: a.r, c: b.c }, { r: b.r, c: a.c }]) {
      if (grid[corner.r][corner.c] === 0 && clearLine(grid, a, corner) && clearLine(grid, corner, b)) {
        return [a, corner, b];
      }
    }
  }
  for (let r = 0; r < grid.length && a.c !== b.c; r++) {
    if (r === a.r || r === b.r || grid[r][a.c] !== 0 || grid[r][b.c] !== 0) continue;
    const p = { r, c: a.c }, q = { r, c: b.c };
    if (clearLine(grid, a, p) && clearLine(grid, p, q) && clearLine(grid, q, b)) return [a, p, q, b];
  }
  for (let c = 0; c < grid[0].length && a.r !== b.r; c++) {
    if (c === a.c || c === b.c || grid[a.r][c] !== 0 || grid[b.r][c] !== 0) continue;
    const p = { r: a.r, c }, q = { r: b.r, c };
    if (clearLine(grid, a, p) && clearLine(grid, p, q) && clearLine(grid, q, b)) return [a, p, q, b];
  }
  return null;
}

export function findPair(grid) {
  const byKind = new Map();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const kind = grid[r][c];
      if (!kind) continue;
      const tile = { r, c };
      const earlier = byKind.get(kind) ?? [];
      for (const other of earlier) if (canConnect(grid, other, tile)) return [other, tile];
      earlier.push(tile);
      byKind.set(kind, earlier);
    }
  }
  return null;
}

export function shuffleRemaining(grid, rng = Math.random) {
  const result = grid.map(row => [...row]);
  const cells = [];
  const kinds = [];
  grid.forEach((row, r) => row.forEach((kind, c) => {
    if (kind) {
      cells.push({ r, c });
      kinds.push(kind);
    }
  }));
  if (!cells.length) return result;

  const write = () => cells.forEach(({ r, c }, index) => { result[r][c] = kinds[index]; });
  for (let attempt = 0; attempt < 200; attempt++) {
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    write();
    if (findPair(result)) return result;
  }

  // With the earlier pairs removed, consecutive cells in the first occupied row
  // connect directly. A lone cell connects to the next row via the empty left ring.
  kinds.sort((a, b) => a - b);
  write();
  return result;
}

export function createBoard(rng = Math.random) {
  const grid = Array.from({ length: BOARD_ROWS + 2 }, (_, r) => Array.from({ length: BOARD_COLUMNS + 2 }, (_, c) =>
    r > 0 && r <= BOARD_ROWS && c > 0 && c <= BOARD_COLUMNS
      ? 1 + Math.floor(((r - 1) * BOARD_COLUMNS + c - 1) / TILES_PER_KIND)
      : 0
  ));
  return shuffleRemaining(grid, rng);
}
