export const START_SPEED = 6;
export const MAX_SPEED = 15;
export const JUMP_SPEED = 11;
export const GRAVITY = .48;
export const PLAYER_X = 90;
export const PLAYER_WIDTH = 20;
export const JUMP_LEAD = 14;
const RAMP_DISTANCE = 3500;
const JUMP_FRAMES = Math.ceil(2 * JUMP_SPEED / GRAVITY) + 1;
const WARNING_FRAMES = 30;
const DROP_FRAMES = 14;
const DROP_START = 24;
const DROP_HEIGHT = 142;

export const OBSTACLES = {
  low: { width: 32, height: 27, bottom: 0, action: "jump" },
  tall: { width: 32, height: 54, bottom: 0, action: "jump" },
  beam: { width: 68, height: 24, bottom: 44, action: "duck" },
  double: { width: 84, height: 27, bottom: 0, action: "jump" },
  hookHigh: { width: 42, height: 24, bottom: 76, action: "run" },
  hookLow: { width: 42, height: 24, bottom: 37, action: "duck" },
  barrel: { width: 38, height: 38, bottom: 0, action: "jump", extraSpeed: 2 },
  brick: { width: 30, height: 26, bottom: 0, action: "jump" },
};

export function speedAt(distance) {
  return START_SPEED + (MAX_SPEED - START_SPEED) * Math.min(1, Math.max(0, distance) / RAMP_DISTANCE);
}

export function minimumGap(previous) {
  // A beam follows the cluster's low post. Landing before ducking only needs one jump cycle.
  if (previous.cluster) return JUMP_FRAMES;
  const { width, extraSpeed = 0 } = OBSTACLES[previous.kind];
  const occupiedFrames = Math.ceil((width + PLAYER_WIDTH) / (speedAt(previous.distance) + extraSpeed));
  // Leave room for the previous jump to land and a fresh jump before the next leading edge.
  return occupiedFrames + JUMP_FRAMES + 4;
}

export function nextSpawn(previous, rng = Math.random) {
  if (!previous) return { kind: "low", frame: 110, distance: distanceAfter(0, 110), cluster: false };
  const { distance } = previous;
  const roll = rng();
  const cluster = !previous.cluster && distance >= 1500 && roll < .19;
  let kind;
  if (previous.cluster) kind = "beam";
  else if (cluster) kind = "low";
  else if (distance >= 3000 && roll >= .84) kind = roll < .92 ? "barrel" : "brick";
  else if (distance >= 1500 && roll >= .59 && roll < .84) kind = roll < .72 ? "hookLow" : "hookHigh";
  else if (distance >= 650 && roll >= .44 && roll < .59) kind = "double";
  else kind = roll < .34 ? "low" : "tall";

  const gap = minimumGap(previous) + (previous.cluster ? 0 : 5 + Math.floor(rng() * 19));
  return { kind, frame: previous.frame + gap, distance: distanceAfter(distance, gap), cluster };
}

function distanceAfter(distance, frames) {
  for (let frame = 0; frame < frames; frame++) distance += speedAt(distance);
  return distance;
}

export function obstacleX(obstacle, frame, distance) {
  const { extraSpeed = 0 } = OBSTACLES[obstacle.kind];
  return PLAYER_X + PLAYER_WIDTH / 2 + (obstacle.distance - distance) + (obstacle.frame - frame) * extraSpeed;
}

export function brickLift(framesUntilArrival) {
  const progress = Math.min(1, Math.max(0, (DROP_START - framesUntilArrival) / DROP_FRAMES));
  return DROP_HEIGHT * (1 - progress ** 2);
}

export function brickWarning(framesUntilArrival) {
  return framesUntilArrival > DROP_START && framesUntilArrival <= DROP_START + WARNING_FRAMES;
}

export function stepJump(body) {
  if (body.elevation === 0 && body.verticalSpeed <= 0) return;
  body.elevation = Math.max(0, body.elevation + body.verticalSpeed);
  body.verticalSpeed = body.elevation > 0 ? body.verticalSpeed - GRAVITY : 0;
}

export function scoreMultiplierAt(meter) {
  return meter >= 500 && meter % 500 < 100 ? 2 : 1;
}

export function playerBounds(player, elevation, ducking, ground) {
  const height = ducking ? 34 : 62;
  player.x = PLAYER_X - PLAYER_WIDTH / 2;
  player.y = ground - elevation - height + 4;
  player.width = PLAYER_WIDTH;
  player.height = height - 8;
}

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}
