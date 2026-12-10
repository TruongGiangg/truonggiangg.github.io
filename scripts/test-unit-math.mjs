import assert from "node:assert/strict";
import { feetToMm, formatFeetInches, mmToFeet, parseFeetInches } from "../js/play/unit-math.js";

const near = (actual, expected, label) => {
  assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, `${label}: expected ${expected}, got ${actual}`);
};

const valid = [
  ["5'", 1524], ["5' 3\"", 1600.2], ["5'-3 1/2\"", 1612.9], ["5ft 3in", 1600.2],
  ["63\"", 1600.2], ["63 1/2\"", 1612.9], ["-2'-6\"", -762], ["5.25'", 1600.2],
  ["5′ 3″", 1600.2], ["−2′-6″", -762], ["1FT", 304.8], ["0'", 0], ["0″", 0],
  ["+1ft", 304.8], ["-1/2\"", -12.7], [".5'", 152.4], ["  3.5 in  ", 88.9],
  ["2′-0 3/8″", 619.125], ["5ft3in", 1600.2], ["1/32in", .79375],
];
for (const [input, expected] of valid) near(parseFeetInches(input), expected, input);
const invalid = ["", "bad", "1", "5' abc", "5'-", "1/0\"", "5 1/2'", "5'--3\"", "1e3ft",
  "1m", "12\" trailing", "5' 3", "--1ft", "1/2/3in", `1/${"9".repeat(400)}in`, "99999999999999999ft"];
for (const input of invalid) assert.equal(parseFeetInches(input), null, input);

near(mmToFeet(304.8), 1, "mm to ft");
near(feetToMm(1), 304.8, "ft to mm");
assert.equal(formatFeetInches(304.8 * 2 - .1, 16), "2'-0\"");
assert.equal(formatFeetInches(-(304.8 * 2 - .1), 32), "-2'-0\"");
assert.equal(formatFeetInches(25.4 * (11 + 15 / 16), 8), "1'-0\"");
assert.equal(formatFeetInches(25.4 * 3.5, 16), "0'-3 1/2\"");
assert.equal(formatFeetInches(-.01, 32), "0'-0\"");
assert.equal(formatFeetInches(1e24), "");
for (const denominator of [2, 4, 8, 16, 32]) {
  const tolerance = 25.4 / denominator / 2 + 1e-9;
  for (const mm of [-5000, -762, -304.7, -1, 0, 1, 300, 600, 1000, 1234.567, 9000]) {
    const formatted = formatFeetInches(mm, denominator);
    const parsed = parseFeetInches(formatted);
    assert.ok(parsed !== null && Math.abs(mm - parsed) <= tolerance, `${mm} mm → ${formatted} → ${parsed} mm`);
  }
}
console.log("PASS unit-math: 20 valid formats, 16 invalid formats, conversion, carry and 55 round trips");
