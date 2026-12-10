import assert from "node:assert/strict";
import { angleDeg, dist, formatArea, formatLength, nearestPoint, perimeter, polygonArea, snapGrid, snapOrtho, toDxf } from "../js/play/minicad-math.js";

const rect = [{ x: 0, y: 0 }, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, { x: 0, y: 3000 }];
assert.equal(dist(rect[0], rect[2]), 5000);
assert.equal(polygonArea(rect), 12e6);
assert.equal(polygonArea([...rect].reverse()), 12e6);
assert.equal(formatArea(polygonArea(rect)), "12.00 m²");
assert.equal(perimeter(rect, true), 14000);
assert.equal(perimeter(rect, false), 11000);
assert.ok(Math.abs(angleDeg(rect[0], rect[1], rect[2]) - 90) < 1e-9);
assert.equal(angleDeg(rect[0], rect[0], rect[1]), 0);
assert.deepEqual(snapGrid({ x: 1260, y: -240 }, 500), { x: 1500, y: -0 });
assert.deepEqual(snapOrtho({ x: 0, y: 0 }, { x: 900, y: 120 }), { x: 900, y: 0 });
assert.deepEqual(snapOrtho({ x: 0, y: 0 }, { x: 100, y: -700 }), { x: 0, y: -700 });
assert.deepEqual(nearestPoint(rect, { x: 3990, y: 20 }, 50), { x: 4000, y: 0 });
assert.equal(nearestPoint(rect, { x: 2000, y: 1500 }, 50), null);
assert.equal(formatLength(1500, "m"), "1.500 m");
assert.equal(formatLength(1234.56, "mm"), "1234.6 mm");

const lines = toDxf([{ points: rect, closed: true }, { points: [{ x: 0, y: 0 }], closed: false }]).trimEnd().split("\r\n");
assert.equal(lines.length % 2, 0, "group code/value pairs");
assert.deepEqual(lines.slice(-2), ["0", "EOF"]);
assert.equal(lines.filter((l, i) => i % 2 === 0 && l === "0" && lines[i + 1] === "VERTEX").length, 4);
assert.equal(lines.filter((l, i) => i % 2 === 0 && l === "0" && lines[i + 1] === "POLYLINE").length, 1, "single-point shape skipped");
assert.equal(lines[lines.indexOf("70") + 1], "1", "closed flag");
assert.ok(lines.includes("4000") && lines.includes("3000"));
console.log("PASS minicad-math: area, perimeter, angle, snaps, formats and DXF structure");
