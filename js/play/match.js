import { REDUCED } from "../core/config.js";
import { BOARD_COLUMNS, BOARD_ROWS, canConnect, createBoard, findPair, shuffleRemaining } from "./match-path.js";
import { readBest, saveBest, translatePane } from "./play-ui.js";

const BEST_KEY = "gl:match:best";
const RING_TRACK = .15;
const boardWidth = BOARD_COLUMNS + 2 * RING_TRACK;
const boardHeight = BOARD_ROWS + 2 * RING_TRACK;
const TILES = [
  ["match.kind.helmet", '<path class="filled" d="M4 16v-2a8 8 0 0 1 16 0v2l2 3H2z"/><path d="M4 16h16M12 6v6"/>'],
  ["match.kind.cone", '<path class="filled" d="M5 18 10 4h4l5 14z"/><path d="M8 10h8m-10 5h12M3 21h18"/>'],
  ["match.kind.beam", '<path class="filled" d="M4 3h16v4h-6v10h6v4H4v-4h6V7H4z"/>'],
  ["match.kind.hook", '<path d="M12 2v4m0 5v2a4 4 0 1 1-4 4"/><circle class="filled" cx="12" cy="8.5" r="2.5"/>'],
  ["match.kind.wall", '<path class="filled" d="M3 5h18v14H3z"/><path d="M3 12h18M9 5v7m6 0v7"/>'],
  ["match.kind.elbow", '<path class="filled" d="M4 21V11a7 7 0 0 1 7-7h10v6h-9a2 2 0 0 0-2 2v9z"/><path d="M4 17h6m7-13v6"/>'],
  ["match.kind.valve", '<circle class="filled" cx="12" cy="7" r="4.5"/><path d="M7.5 7h9M12 3v13"/><path class="filled" d="M2 16h20v4H2z"/>'],
  ["match.kind.droplet", '<path class="filled" d="M12 2c2 4 7 8.4 7 13a7 7 0 0 1-14 0c0-4.6 5-9 7-13z"/><path d="M9 15a3 3 0 0 0 3 3"/>'],
  ["match.kind.ladder", '<path d="M7 2v20M17 2v20M7 5h10M7 10h10M7 15h10M7 20h10"/>'],
  ["match.kind.nut", '<path class="filled" fill-rule="evenodd" d="M7 3h10l5 9-5 9H7l-5-9zM16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0z"/>'],
  ["match.kind.door", '<path class="filled" d="M5 21V9a7 7 0 0 1 14 0v12z"/><path d="M3 21h18m-7-7h1"/>'],
  ["match.kind.tape", '<path class="filled" d="M3 10a7 7 0 0 1 14 0v5h4v5H7a4 4 0 0 1-4-4z"/><circle cx="10" cy="10" r="2.5"/><path d="M11 17v3m5-3v3"/>'],
];

export default class Match {
  #interval = null;
  #activeSince = null;
  #elapsed = 0;
  #lastMatch = null;
  #pendingMatch = null;
  #timers = {};

  init(pane, { i18n }) {
    this.pane = pane;
    this.i18n = i18n;
    this.best = readBest(BEST_KEY);
    pane.innerHTML = `
      <div class="play-match" data-play-surface>
        <div class="lab-hud">
          <span><b data-i18n="match.score"></b> <output data-value="score" aria-live="off"></output></span>
          <span><b data-i18n="match.time"></b> <output data-value="time" aria-live="off"></output></span>
          <span><b data-i18n="match.best"></b> <output data-value="best" aria-live="off"></output></span>
        </div>
        <div class="lab-ctrl">
          <button type="button" data-action="hint"><span data-i18n="match.hint"></span> (<output data-value="hints"></output>)</button>
          <button type="button" data-action="shuffle"><span data-i18n="match.shuffle"></span> (<output data-value="shuffles"></output>)</button>
          <button type="button" data-action="restart" data-i18n="match.restart"></button>
        </div>
        <div class="play-match-board" style="--columns:${BOARD_COLUMNS};--rows:${BOARD_ROWS};--ring-track:${RING_TRACK}fr;--board-width:${boardWidth};--board-height:${boardHeight}">
          <div class="play-match-tiles">
            <svg class="play-match-path" viewBox="0 0 ${boardWidth} ${boardHeight}" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg>
          </div>
          <div class="play-overlay play-match-overlay" hidden>
            <strong data-i18n="match.cleared"></strong>
            <p><span data-i18n="match.time"></span> <output data-value="time"></output> · <span data-i18n="match.score"></span> <output data-value="score"></output> · <span data-i18n="match.best"></span> <output data-value="best"></output></p>
            <button class="btn" type="button" data-action="restart" data-i18n="match.restart"></button>
          </div>
        </div>
        <p class="play-match-toast" role="status"></p>
      </div>`;
    this.board = pane.querySelector(".play-match-tiles");
    this.overlay = pane.querySelector(".play-match-overlay");
    this.toast = pane.querySelector(".play-match-toast");
    this.line = this.board.querySelector("polyline");
    this.outputs = [...pane.querySelectorAll("[data-value]")];
    this.hintButton = pane.querySelector('[data-action="hint"]');
    this.shuffleButton = pane.querySelector('[data-action="shuffle"]');
    this.tiles = [];
    for (let r = 1; r <= BOARD_ROWS; r++) {
      this.tiles[r] = [];
      for (let c = 1; c <= BOARD_COLUMNS; c++) {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "play-match-tile";
        tile.style.setProperty("--tile-r", r + 1);
        tile.style.setProperty("--tile-c", c + 1);
        tile.addEventListener("click", () => this.#select({ r, c }));
        this.board.append(tile);
        this.tiles[r][c] = tile;
      }
    }
    this.board.addEventListener("pointerover", event => {
      if (event.pointerType !== "mouse") return;
      this.hovered = event.target.closest(".play-match-tile");
      this.#highlightTwins();
    });
    this.board.addEventListener("pointerout", event => {
      if (event.pointerType !== "mouse") return;
      this.hovered = event.relatedTarget?.closest?.(".play-match-tile");
      this.#highlightTwins();
    });
    this.board.addEventListener("focusin", () => this.#highlightTwins());
    this.board.addEventListener("focusout", event => this.#highlightTwins(event.relatedTarget));
    pane.addEventListener("click", event => {
      if (!this.visible) return;
      const action = event.target.closest("button")?.dataset.action;
      if (action === "restart") {
        const fromOverlay = this.overlay.contains(event.target);
        this.#restart();
        if (fromOverlay) this.tiles[1][1].focus({ preventScroll: true });
      }
      if (action === "shuffle") {
        this.shuffles--;
        this.#shuffle();
      }
      if (action === "hint") this.#hint();
    });
    const localize = () => {
      translatePane(pane, i18n);
      this.#renderTiles();
      if (this.toast.textContent) this.toast.textContent = i18n.t("match.autoShuffle");
    };
    this.#restart();
    localize();
    i18n.onChange(localize);
  }

  pause() {
    this.visible = false;
    this.#stopClock();
    if (this.#pendingMatch) this.#finishMatch();
  }

  resume() {
    this.visible = true;
    this.#startClock();
  }

  #startClock() {
    if (this.#activeSince !== null || !this.visible || !this.overlay.hidden) return;
    this.#activeSince = performance.now();
    this.#interval = setInterval(() => this.#stats(), 250);
  }

  #stopClock() {
    this.#elapsed = this.#time();
    this.#activeSince = null;
    clearInterval(this.#interval);
    this.#stats();
  }

  #time() {
    return this.#elapsed + (this.#activeSince === null ? 0 : performance.now() - this.#activeSince);
  }

  #restart() {
    this.#stopClock();
    Object.values(this.#timers).forEach(clearTimeout);
    this.#pendingMatch = null;
    this.#lastMatch = null;
    this.#elapsed = 0;
    this.score = 0;
    this.hints = this.shuffles = 3;
    this.grid = createBoard();
    this.overlay.hidden = true;
    this.toast.textContent = "";
    this.selected = null;
    this.#clearEffects();
    this.#renderTiles();
    this.#stats();
    this.#startClock();
  }

  #stats() {
    const seconds = Math.floor(this.#time() / 1000);
    const values = {
      time: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
      score: this.score, best: this.best, hints: this.hints, shuffles: this.shuffles,
    };
    for (const output of this.outputs) output.textContent = values[output.dataset.value] ?? "";
    this.hintButton.disabled = !this.hints || !!this.#pendingMatch || !this.overlay.hidden;
    this.shuffleButton.disabled = !this.shuffles || !!this.#pendingMatch || !this.overlay.hidden;
  }

  #renderTiles() {
    for (let r = 1; r <= BOARD_ROWS; r++) {
      for (let c = 1; c <= BOARD_COLUMNS; c++) {
        const tile = this.tiles[r][c];
        const kind = this.grid[r][c];
        tile.hidden = !kind;
        tile.setAttribute("aria-pressed", this.selected?.r === r && this.selected.c === c);
        if (!kind) continue;
        const [key, icon] = TILES[kind - 1];
        tile.setAttribute("aria-label", this.i18n.t(key));
        if (tile.dataset.kind === String(kind)) continue;
        tile.dataset.kind = kind;
        tile.style.setProperty("--kind-color", `var(--m${kind})`);
        tile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
      }
    }
    this.#highlightTwins();
  }

  #highlightTwins(focused = document.activeElement) {
    const selected = this.selected && this.tiles[this.selected.r][this.selected.c];
    const preview = focused?.matches?.(".play-match-tile:focus-visible") ? focused : this.hovered;
    const source = selected || preview;
    const kind = this.#pendingMatch || source?.hidden ? null : source?.dataset.kind;
    for (const tile of this.board.children) {
      if (tile === this.line.ownerSVGElement) continue;
      const isTwin = Boolean(kind && kind === tile.dataset.kind && tile !== source && !tile.hidden);
      tile.classList.toggle("twin", Boolean(selected && isTwin));
      tile.classList.toggle("twin-preview", !selected && isTwin);
    }
  }

  #select(next) {
    if (!this.visible || this.#pendingMatch || !this.grid[next.r][next.c]) return;
    const previous = this.selected;
    if (!previous || (previous.r === next.r && previous.c === next.c)) {
      this.selected = previous ? null : next;
      this.#renderTiles();
      return;
    }
    const path = canConnect(this.grid, previous, next);
    this.selected = next;
    if (!path) {
      this.#renderTiles();
      if (!REDUCED) {
        const tile = this.tiles[next.r][next.c];
        tile.getAnimations().forEach(animation => animation.cancel());
        tile.animate([
          { transform: "translateX(0)" }, { transform: "translateX(-4px)" },
          { transform: "translateX(4px)" }, { transform: "translateX(0)" },
        ], 250);
      }
      return;
    }

    const now = this.#time();
    this.score += this.#lastMatch !== null && now - this.#lastMatch < 3000 ? 15 : 10;
    this.#lastMatch = now;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(BEST_KEY, this.best);
    }
    this.#pendingMatch = [previous, next];
    for (const { r, c } of this.#pendingMatch) {
      this.tiles[r][c].getAnimations().forEach(animation => animation.cancel());
    }
    this.#renderTiles();
    const center = (i, count) => {
      if (i === 0) return RING_TRACK / 2;
      if (i > count) return count + 1.5 * RING_TRACK;
      return RING_TRACK + i - .5;
    };
    const points = path.map(({ r, c }) => [center(c, BOARD_COLUMNS), center(r, BOARD_ROWS)]);
    this.line.setAttribute("points", points.map(([x, y]) => `${x},${y}`).join(" "));
    this.#stats();
    if (REDUCED) {
      this.#timers.remove = setTimeout(() => this.#finishMatch(), 250);
    } else {
      this.#timers.fade = setTimeout(() => {
        this.line.removeAttribute("points");
        this.#pendingMatch.forEach(({ r, c }) => this.tiles[r][c].classList.add("removing"));
      }, 250);
      this.#timers.remove = setTimeout(() => this.#finishMatch(), 370);
    }
  }

  #finishMatch() {
    const moveFocus = this.#pendingMatch.some(({ r, c }) => this.tiles[r][c] === document.activeElement);
    this.#pendingMatch.forEach(({ r, c }) => { this.grid[r][c] = 0; });
    this.#pendingMatch = null;
    this.selected = null;
    this.#clearEffects();
    this.#renderTiles();
    const nextTile = this.board.querySelector("button:not([hidden])");
    if (!nextTile) {
      this.overlay.hidden = false;
      this.#stopClock();
      if (moveFocus && !this.pane.hidden) this.overlay.querySelector("button").focus({ preventScroll: true });
    } else {
      if (!findPair(this.grid)) {
        this.#shuffle();
        this.toast.textContent = this.i18n.t("match.autoShuffle");
        clearTimeout(this.#timers.toast);
        this.#timers.toast = setTimeout(() => { this.toast.textContent = ""; }, 2500);
      }
      if (moveFocus && !this.pane.hidden) nextTile.focus({ preventScroll: true });
    }
    this.#stats();
  }

  #clearEffects() {
    for (const name of ["fade", "remove", "hint"]) clearTimeout(this.#timers[name]);
    this.line.removeAttribute("points");
    this.board.querySelectorAll(".hinted, .removing").forEach(tile => tile.classList.remove("hinted", "removing"));
  }

  #shuffle() {
    this.grid = shuffleRemaining(this.grid);
    this.selected = null;
    this.#clearEffects();
    this.#renderTiles();
    this.#stats();
  }

  #hint() {
    const pair = findPair(this.grid);
    if (!pair) return;
    clearTimeout(this.#timers.hint);
    this.board.querySelectorAll(".hinted").forEach(tile => tile.classList.remove("hinted"));
    const tiles = pair.map(({ r, c }) => this.tiles[r][c]);
    tiles.forEach(tile => tile.classList.add("hinted"));
    this.#timers.hint = setTimeout(() => tiles.forEach(tile => tile.classList.remove("hinted")), 1200);
    this.hints--;
    this.score -= 20;
    this.#stats();
  }
}
