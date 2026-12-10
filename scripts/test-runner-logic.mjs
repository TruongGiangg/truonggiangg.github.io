import assert from "node:assert/strict";
import {
  JUMP_LEAD, JUMP_SPEED, MAX_SPEED, OBSTACLES, PLAYER_X, PLAYER_WIDTH, START_SPEED, brickLift,
  brickWarning, minimumGap, nextSpawn, obstacleX, overlaps, playerBounds, scoreMultiplierAt, speedAt, stepJump,
} from "../js/play/runner-logic.js";

const player = { x: 10, y: 10, width: 20, height: 30 };
assert.equal(overlaps(player, { x: 20, y: 20, width: 10, height: 10 }), true);
assert.equal(overlaps(player, { x: 0, y: 0, width: 40, height: 50 }), true);
assert.equal(overlaps(player, { x: 30, y: 10, width: 10, height: 10 }), false);
assert.equal(overlaps(player, { x: 10, y: 40, width: 10, height: 10 }), false);
assert.equal(overlaps(player, { x: 10, y: 2, width: 20, height: 5 }), false);
assert.equal(speedAt(0), START_SPEED);
assert.equal(speedAt(1750), 10.5);
assert.equal(speedAt(3500), MAX_SPEED);
assert.equal(speedAt(1e9), MAX_SPEED);
assert.deepEqual([499, 500, 599, 600, 999, 1000].map(scoreMultiplierAt), [1, 2, 2, 1, 1, 2]);
assert.equal(Array.from({ length: 60 }, (_, frame) => frame).filter(brickWarning).length, 30);
assert.ok(brickLift(54) === brickLift(24) && brickLift(24) > brickLift(17));
assert.equal(brickLift(10), 0);

const playerBox = {};
const obstacleBox = {};
const ground = 284;
const exercise = (spawn, frame, distance, ducking, elevation) => {
  const { bottom, width, height } = OBSTACLES[spawn.kind];
  playerBounds(playerBox, elevation, ducking, ground);
  obstacleBox.x = obstacleX(spawn, frame, distance);
  obstacleBox.y = ground - bottom - height - (spawn.kind === "brick" ? brickLift(spawn.frame - frame) : 0);
  obstacleBox.width = width;
  obstacleBox.height = height;
  return overlaps(playerBox, obstacleBox);
};

for (const [kind, profile] of Object.entries(OBSTACLES)) {
  const spawn = { kind, distance: 3500, frame: 100 };
  assert.equal(obstacleX(spawn, 101, 3515), PLAYER_X + PLAYER_WIDTH / 2 - 15 - (profile.extraSpeed ?? 0));
  assert.equal(exercise(spawn, 101, 3515, false, 0), profile.action !== "run", kind);
  assert.equal(exercise(spawn, 101, 3515, true, 0), profile.action === "jump", kind);
}

let clusters = 0;
let pairs = 0;
const kinds = new Set();
for (let sequence = 1; sequence <= 2048; sequence++) {
  let seed = sequence;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  let spawn = nextSpawn(null, rng);
  let frame = 0;
  let distance = 0;
  let previous;
  const body = { elevation: 0, verticalSpeed: 0 };
  for (let i = 0; i < 32; i++) {
    if (previous) {
      const frames = spawn.frame - previous.frame;
      assert.ok(frames >= minimumGap(previous));
      if (previous.cluster) {
        assert.equal(previous.kind, "low");
        assert.equal(spawn.kind, "beam");
        assert.equal(frames, minimumGap(previous));
        clusters++;
      }
      if (["barrel", "brick"].includes(spawn.kind)) assert.ok(previous.distance >= 3000);
      if (["hookHigh", "hookLow"].includes(spawn.kind) || spawn.cluster) assert.ok(previous.distance >= 1500);
      pairs++;
    }
    kinds.add(spawn.kind);
    const { action, width, extraSpeed = 0 } = OBSTACLES[spawn.kind];
    const jumpLead = spawn.cluster && sequence % 2 === 0 ? 1 : JUMP_LEAD;
    const release = spawn.frame + Math.ceil((width + PLAYER_WIDTH) / (speedAt(spawn.distance) + extraSpeed));
    while (frame < release) {
      frame++;
      distance += speedAt(distance);
      if (action === "jump" && frame === spawn.frame - jumpLead) {
        assert.equal(body.elevation, 0, "Ready to jump again");
        body.verticalSpeed = JUMP_SPEED;
      }
      stepJump(body);
      if (frame === spawn.frame) assert.equal(spawn.distance, distance);
      const ducking = action === "duck" && frame >= spawn.frame - (previous?.cluster ? 0 : 3);
      if (ducking) assert.equal(body.elevation, 0, "Ready to duck after the previous hazard");
      assert.ok(!exercise(spawn, frame, distance, ducking, body.elevation), `Collision with ${spawn.kind}`);
    }
    previous = spawn;
    spawn = nextSpawn(previous, rng);
  }
}
assert.deepEqual(kinds, new Set(Object.keys(OBSTACLES)));
assert.ok(clusters > 0);
console.log(`PASS runner-logic: ramp, warning, scoring and collision-free jump/duck/run over 2048 sequences, ${pairs} pairs and ${clusters} clusters`);
