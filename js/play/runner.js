import { REDUCED } from "../core/config.js";
import {
  JUMP_SPEED, OBSTACLES, PLAYER_X, brickLift, brickWarning, nextSpawn, obstacleX, overlaps,
  playerBounds, scoreMultiplierAt, speedAt, stepJump,
} from "./runner-logic.js";
import { readBest, saveBest, translatePane } from "./play-ui.js";

const WIDTH = 800;
const HEIGHT = 350;
const GROUND = 284;
const STEP = 1000 / 60;
const BEST_KEY = "gl:runner:best";
const JUMP_KEYS = [" ", "arrowup", "w"];
const DUCK_KEYS = ["arrowdown", "s"];
const SWIPE_DISTANCE = 18;
const DUCK_TAP_FRAMES = 18;

export default class Runner {
  #frameId = null;
  #lastFrame = null;
  #accumulator = 0;
  #duckKeys = new Set();
  #duckPointer = null;
  #swipePointer = null;
  #swipeStart = 0;
  #swipeDuck = false;
  #duckUntil = 0;
  #player = {};

  init(pane, { i18n }) {
    this.pane = pane;
    this.stage = pane.closest(".lab-view");
    this.i18n = i18n;
    this.best = this.savedBest = readBest(BEST_KEY);
    this.state = "idle";
    pane.innerHTML = `
      <div class="play-runner">
        <div class="play-runner-surface" data-play-surface>
          <canvas aria-hidden="true"></canvas>
          <div class="lab-hud">
            <span class="runner-distance">0 m</span>
            <span><b data-i18n="runner.score"></b> <span class="runner-score">0</span></span>
            <span class="runner-multiplier" hidden>×2</span>
          </div>
          <div class="play-overlay play-runner-overlay">
            <div class="play-runner-message">
              <strong data-i18n="runner.idle"></strong>
              <div class="runner-result" hidden>
                <p class="runner-summary" role="status"></p>
                <button class="btn" type="button" data-i18n="runner.restart"></button>
              </div>
            </div>
          </div>
        </div>
        <div class="play-runner-controls">
          <p class="pccc-info" data-i18n="runner.controls"></p>
          <button class="btn runner-duck" type="button">↓</button>
        </div>
      </div>`;
    this.canvas = pane.querySelector("canvas");
    this.context = this.canvas.getContext("2d");
    this.overlay = pane.querySelector(".play-runner-overlay");
    this.message = this.overlay.querySelector("strong");
    this.result = pane.querySelector(".runner-result");
    this.summary = pane.querySelector(".runner-summary");
    this.restart = this.result.querySelector("button");
    this.distanceDisplay = pane.querySelector(".runner-distance");
    this.scoreDisplay = pane.querySelector(".runner-score");
    this.multiplier = pane.querySelector(".runner-multiplier");
    this.duck = pane.querySelector(".runner-duck");
    this.#reset();

    const localize = () => {
      translatePane(pane, i18n);
      this.duck.setAttribute("aria-label", i18n.t("runner.duck"));
      if (this.state === "over") this.#showResult();
    };
    localize();
    i18n.onChange(localize);
    this.#readPalette();
    new MutationObserver(() => {
      this.#readPalette();
      this.#draw();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    new ResizeObserver(() => this.#resize()).observe(this.canvas);
    window.addEventListener("resize", () => this.#resize());

    this.stage.addEventListener("keydown", event => this.#keyDown(event));
    this.stage.addEventListener("keyup", event => {
      if (!this.#duckKeys.delete(event.key.toLowerCase())) return;
      if (event.target === this.stage && this.visible) event.preventDefault();
    });
    this.stage.addEventListener("blur", () => this.#duckKeys.clear());
    window.addEventListener("blur", () => this.#releaseDuck());
    const surface = this.canvas.parentElement;
    surface.addEventListener("click", event => {
      if (!this.visible || event.button !== 0 || event.detail === 0 || event.target.closest("button") ||
          event.pointerType === "touch" || event.sourceCapabilities?.firesTouchEvents) return;
      this.stage.focus({ preventScroll: true });
      if (this.state !== "over") this.#jump();
    });
    surface.addEventListener("pointerdown", event => {
      if (!this.visible || this.state === "over" || event.pointerType !== "touch" || !event.isPrimary) return;
      this.#swipePointer = event.pointerId;
      this.#swipeStart = event.clientY;
      surface.setPointerCapture(event.pointerId);
      this.stage.focus({ preventScroll: true });
    });
    surface.addEventListener("pointermove", event => {
      if (event.pointerId === this.#swipePointer && this.state === "running" &&
          event.clientY - this.#swipeStart >= SWIPE_DISTANCE) {
        this.#swipeDuck = true;
      }
    });
    surface.addEventListener("pointerup", event => {
      if (event.pointerId !== this.#swipePointer) return;
      if (this.#swipeDuck || event.clientY - this.#swipeStart >= SWIPE_DISTANCE) {
        this.#duckUntil = this.frame + DUCK_TAP_FRAMES;
      } else {
        this.#jump();
      }
      this.#swipePointer = null;
      this.#swipeDuck = false;
    });
    for (const type of ["pointercancel", "lostpointercapture"]) {
      surface.addEventListener(type, event => {
        if (event.pointerId !== this.#swipePointer) return;
        this.#swipePointer = null;
        this.#swipeDuck = false;
      });
    }
    this.duck.addEventListener("pointerdown", event => {
      if (!this.visible || event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      this.stage.focus({ preventScroll: true });
      this.duck.setPointerCapture(event.pointerId);
      this.duck.setAttribute("data-held", "");
      this.#duckPointer = event.pointerId;
    });
    this.duck.addEventListener("click", event => {
      if (event.detail !== 0 || !this.visible || this.state !== "running") return;
      this.#duckUntil = this.frame + DUCK_TAP_FRAMES;
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      this.duck.addEventListener(type, event => {
        if (event.pointerId === this.#duckPointer) this.#releaseDuck();
      });
    }
    this.restart.addEventListener("click", () => {
      this.stage.focus({ preventScroll: true });
      this.#start();
    });
    this.#resize();
  }

  pause() {
    this.visible = false;
    this.#persistBest();
    this.#releaseDuck();
    this.#stopLoop();
  }

  resume() {
    this.visible = true;
    this.#resize();
    this.#schedule();
  }

  #releaseDuck() {
    this.#duckKeys.clear();
    this.#swipePointer = null;
    this.#swipeDuck = false;
    this.#duckUntil = 0;
    const pointer = this.#duckPointer;
    this.#duckPointer = null;
    if (pointer !== null && this.duck.hasPointerCapture(pointer)) this.duck.releasePointerCapture(pointer);
    this.duck.removeAttribute("data-held");
  }

  #persistBest() {
    if (this.best === this.savedBest) return;
    saveBest(BEST_KEY, this.best);
    this.savedBest = this.best;
  }

  #keyDown(event) {
    if (event.target !== this.stage || document.activeElement !== this.stage || !this.visible ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (JUMP_KEYS.includes(key) && this.state !== "over") {
      event.preventDefault();
      if (!event.repeat) this.#jump();
    }
    if (DUCK_KEYS.includes(key) && this.state === "running") {
      event.preventDefault();
      this.#duckKeys.add(key);
    }
  }

  #jump() {
    if (this.state === "idle") this.#start();
    if (this.elevation === 0 && !this.#isDucking()) this.verticalSpeed = JUMP_SPEED;
  }

  #isDucking() {
    return this.elevation === 0 && (this.#duckKeys.size > 0 || this.#duckPointer !== null ||
      this.#swipeDuck || this.frame < this.#duckUntil);
  }

  #reset() {
    this.frame = this.distance = this.meters = this.elevation = this.verticalSpeed = this.score = 0;
    this.obstacles = [];
    this.nextObstacle = nextSpawn(null);
    this.distanceDisplay.textContent = "0 m";
    this.scoreDisplay.textContent = "0";
    this.multiplier.hidden = true;
    this.multiplier.getAnimations().forEach(animation => animation.cancel());
  }

  #start() {
    this.#reset();
    this.#releaseDuck();
    this.state = "running";
    this.overlay.hidden = true;
    this.#schedule();
  }

  #schedule() {
    if (this.visible && this.state === "running" && this.#frameId === null) {
      this.#frameId = requestAnimationFrame(this.#frame);
    }
  }

  #stopLoop() {
    if (this.#frameId !== null) cancelAnimationFrame(this.#frameId);
    this.#frameId = this.#lastFrame = null;
    this.#accumulator = 0;
  }

  #frame = now => {
    this.#frameId = null;
    this.#accumulator += this.#lastFrame === null ? 0 : Math.min(50, now - this.#lastFrame);
    this.#lastFrame = now;
    while (this.#accumulator >= STEP && this.state === "running") {
      this.#accumulator -= STEP;
      this.#update();
    }
    this.#draw();
    this.#schedule();
  };

  #update() {
    this.frame++;
    this.distance += speedAt(this.distance);
    if (obstacleX(this.nextObstacle, this.frame, this.distance) <= WIDTH ||
        (this.nextObstacle.kind === "brick" && brickWarning(this.nextObstacle.frame - this.frame))) {
      const obstacle = this.nextObstacle;
      const { width, height, bottom } = OBSTACLES[obstacle.kind];
      Object.assign(obstacle, { width, height, groundY: GROUND - bottom - height });
      this.obstacles.push(obstacle);
      this.nextObstacle = nextSpawn(obstacle);
    }

    stepJump(this);
    playerBounds(this.#player, this.elevation, this.#isDucking(), GROUND);
    const meters = Math.floor(this.distance / 10);
    if (meters !== this.meters) {
      for (let meter = this.meters + 1; meter <= meters; meter++) {
        const milestone = meter % 500;
        this.score += scoreMultiplierAt(meter);
        if (milestone === 0) {
          this.multiplier.hidden = false;
          if (!REDUCED) this.multiplier.animate([{ opacity: .35 }, { opacity: 1 }], 300);
        }
        if (milestone === 100) this.multiplier.hidden = true;
      }
      this.meters = meters;
      this.best = Math.max(this.best, this.score);
      this.distanceDisplay.textContent = `${meters} m`;
      this.scoreDisplay.textContent = this.score;
    }
    let hit = false;
    for (const obstacle of this.obstacles) {
      obstacle.x = obstacleX(obstacle, this.frame, this.distance);
      obstacle.y = obstacle.groundY - (obstacle.kind === "brick" ? brickLift(obstacle.frame - this.frame) : 0);
      hit ||= overlaps(this.#player, obstacle);
    }
    if (this.obstacles.length && this.obstacles[0].x + this.obstacles[0].width < 0) {
      this.obstacles.shift();
    }
    if (!hit) return;
    this.state = "over";
    this.#stopLoop();
    this.#releaseDuck();
    this.#persistBest();
    this.#showResult();
    this.overlay.hidden = false;
    if (document.activeElement === this.stage) this.restart.focus({ preventScroll: true });
  }

  #showResult() {
    this.message.textContent = this.i18n.t("runner.over");
    this.summary.textContent = `${this.i18n.t("runner.score")} ${this.score} · ${this.i18n.t("runner.best")} ${this.best}`;
    this.result.hidden = false;
  }

  #readPalette() {
    const style = getComputedStyle(document.documentElement);
    this.colors = Object.fromEntries(["ink", "orange", "line", "labbg", "mono"].map(
      key => [key, style.getPropertyValue(`--${key}`).trim()]
    ));
  }

  #resize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    const pixelsWide = Math.round(width * dpr), pixelsHigh = Math.round(height * dpr);
    if (this.canvas.width !== pixelsWide) this.canvas.width = pixelsWide;
    if (this.canvas.height !== pixelsHigh) this.canvas.height = pixelsHigh;
    this.#draw();
  }

  #draw() {
    const ctx = this.context;
    if (!ctx) return;
    const { ink, orange, line, labbg, mono } = this.colors;
    const drift = REDUCED ? 0 : this.distance;
    ctx.setTransform(this.canvas.width / WIDTH, 0, 0, this.canvas.height / HEIGHT, 0, 0);
    ctx.fillStyle = labbg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (!REDUCED && Math.floor(this.meters / 1000) % 2) {
      ctx.fillStyle = "rgba(24, 66, 112, .18)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -(drift * .15 % 24); x < WIDTH; x += 24) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
    }
    for (let y = 0; y < HEIGHT; y += 24) {
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
    }
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.globalAlpha = .42;
    ctx.font = `15px ${mono}`;
    ctx.fillText("⟷ 3.0 m", WIDTH - (drift * .25 + 230) % (WIDTH + 120), 78);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(WIDTH, GROUND);
    for (let x = -(drift % 26); x < WIDTH; x += 26) {
      ctx.moveTo(x, GROUND + 3);
      ctx.lineTo(x - 4, GROUND + 8);
    }
    ctx.stroke();

    if (!REDUCED && speedAt(this.distance) > 12) {
      ctx.globalAlpha = .28;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const x = (i * 29 - drift * .45 % 58 + 58) % 58;
        const y = 26 + i * 22;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 20 + i, y);
        ctx.moveTo(WIDTH - x - 22, y + 12);
        ctx.lineTo(WIDTH - x, y + 12);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const obstacle of this.obstacles) this.#drawObstacle(obstacle);
    this.#drawPlayer(ink, orange);
  }

  #drawObstacle({ kind, frame, x, y, width, height }) {
    const ctx = this.context;
    if (kind === "beam") {
      ctx.fillRect(x, y, width, 4);
      ctx.fillRect(x + 4, y + 4, width - 8, height - 8);
      ctx.fillRect(x, y + height - 4, width, 4);
      ctx.fillStyle = this.colors.labbg;
      for (let offset = 14; offset < width; offset += 20) {
        ctx.beginPath();
        ctx.arc(x + offset, y + height / 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = this.colors.ink;
      return;
    }
    if (kind === "hookHigh" || kind === "hookLow") {
      ctx.strokeStyle = this.colors.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.lineTo(x + width, y + 5);
      ctx.moveTo(x + width / 2, y + 8);
      ctx.lineTo(x + width / 2, y + 16);
      ctx.arc(x + width / 2 - 6, y + 16, 6, 0, Math.PI * .92);
      ctx.stroke();
      ctx.fillStyle = this.colors.orange;
      ctx.fillRect(x + 10, y, width - 20, 11);
      ctx.fillStyle = this.colors.ink;
      return;
    }
    if (kind === "barrel") {
      const radius = width / 2;
      ctx.save();
      ctx.translate(x + radius, y + radius);
      if (!REDUCED) ctx.rotate(-this.frame * .27);
      ctx.strokeStyle = this.colors.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 2, 0, 2 * Math.PI);
      ctx.moveTo(-radius + 3, 0);
      ctx.lineTo(radius - 3, 0);
      ctx.moveTo(0, -radius + 3);
      ctx.lineTo(0, radius - 3);
      ctx.stroke();
      ctx.fillStyle = this.colors.orange;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      return;
    }
    if (kind === "brick") {
      const arrival = frame - this.frame;
      const warning = brickWarning(arrival);
      if (warning) {
        const center = Math.min(WIDTH - 16, x + width / 2);
        ctx.strokeStyle = this.colors.orange;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(center - 10, GROUND - 5);
        ctx.lineTo(center, GROUND - 25);
        ctx.lineTo(center + 10, GROUND - 5);
        ctx.closePath();
        ctx.moveTo(center, GROUND - 18);
        ctx.lineTo(center, GROUND - 12);
        ctx.stroke();
        const hoist = x + width / 2;
        ctx.strokeStyle = this.colors.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(hoist - 13, 20, 26, 9);
        ctx.beginPath();
        ctx.moveTo(hoist, 29);
        ctx.lineTo(hoist, y);
        ctx.stroke();
      }
      ctx.strokeStyle = this.colors.orange;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
      ctx.fillRect(x + 1, y + height / 2, width - 2, 2);
      ctx.fillRect(x + 10, y + 1, 2, height / 2);
      ctx.fillRect(x + 19, y + height / 2, 2, height / 2);
      return;
    }
    this.#drawRebar(x, y, kind === "double" ? 32 : width, height);
    if (kind === "double") this.#drawRebar(x + width - 32, y, 32, height);
  }

  #drawRebar(x, y, width, height) {
    const ctx = this.context;
    for (let i = 0; i < 3; i++) {
      const bar = x + 4 + i * 10;
      ctx.fillRect(bar, y, 3, height);
      for (let rib = y + 4; rib < GROUND; rib += 7) ctx.fillRect(bar - 1, rib, 5, 1);
    }
    ctx.fillRect(x, y + height * .65, width, 3);
  }

  #drawPlayer(ink, orange) {
    const ctx = this.context;
    const ducking = this.#isDucking();
    const stride = !REDUCED && this.state === "running" && !this.elevation && !ducking
      ? Math.sin(this.distance / 17) * 9 : 4;
    ctx.save();
    ctx.translate(PLAYER_X, GROUND - this.elevation);
    ctx.fillStyle = ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, ducking ? -11 : -21);
    ctx.lineTo(-stride - 4, -2);
    ctx.moveTo(5, ducking ? -11 : -21);
    ctx.lineTo(stride + 5, -2);
    ctx.stroke();
    const headX = ducking ? 10 : 2;
    const headY = ducking ? -25 : -49;
    ctx.fillRect(-9, ducking ? -22 : -42, ducking ? 26 : 19, ducking ? 14 : 24);
    ctx.beginPath();
    ctx.arc(headX, headY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.arc(headX, headY - 4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(headX - 10, headY - 5, 24, 4);
    ctx.restore();
  }
}
