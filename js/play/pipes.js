import { createRng, floodFill, generateLevel, PIPES_LEVELS, rotate } from "./pipes-logic.js";
import { readBest, saveBest, translatePane } from "./play-ui.js";

const pipePaths = {
  straight: "M16 0V32",
  elbow: "M16 0V16H32",
  tee: "M0 16H32M16 0V16",
  cap: "M16 0V16",
};
const bestKey = level => `gl:pipes:best:${level}`;

export default class Pipes {
  #board;
  #buttons = [];
  #angles = [];
  #tabIndex = 0;
  #best = [];
  #level = 1;
  #unlocked = 1;
  #moves = 0;
  #won = false;
  #active = false;
  #elapsed = 0;
  #started = null;
  #timer = null;

  init(pane, { i18n }) {
    this.i18n = i18n;
    pane.innerHTML = `
      <div class="play-pipes" data-play-surface>
        <div class="play-pipes-header">
          <div class="play-pipes-level">
            <label for="pipes-level" data-i18n="pipes.level"></label>
            <select id="pipes-level"></select>
          </div>
          <div class="lab-hud">
            <span><b data-i18n="pipes.moves"></b> <strong data-value="moves"></strong></span>
            <span><b data-i18n="pipes.best"></b> <strong data-value="best"></strong></span>
            <span><b data-i18n="pipes.time"></b> <strong data-value="time"></strong></span>
          </div>
        </div>
        <p class="play-pipes-instructions" id="pipes-instructions" data-i18n="pipes.instructions"></p>
        <div class="play-pipes-board">
          <div class="play-pipes-grid" role="group" aria-describedby="pipes-instructions"></div>
          <div class="play-pipes-overlay" tabindex="-1" role="group" aria-labelledby="pipes-win-title" hidden>
            <strong id="pipes-win-title" data-i18n="pipes.win"></strong>
          </div>
        </div>
        <div class="play-pipes-footer">
          <p class="play-pipes-water" role="status" data-value="water"></p>
          <div class="lab-ctrl">
            <button type="button" data-action="shuffle" data-i18n="pipes.shuffle"></button>
            <button type="button" data-action="next" data-i18n="pipes.next"></button>
          </div>
        </div>
      </div>`;
    this.surface = pane.querySelector("[data-play-surface]");
    this.select = pane.querySelector("select");
    this.grid = pane.querySelector(".play-pipes-grid");
    this.overlay = pane.querySelector(".play-pipes-overlay");
    this.next = pane.querySelector('[data-action="next"]');
    this.values = Object.fromEntries([...pane.querySelectorAll("[data-value]")].map(node => [node.dataset.value, node]));
    this.#best = PIPES_LEVELS.map((_, index) => readBest(bestKey(index + 1)));
    const firstUnsolved = this.#best.findIndex(best => !best);
    this.#unlocked = firstUnsolved < 0 ? PIPES_LEVELS.length : firstUnsolved + 1;

    this.select.addEventListener("change", () => this.#start(Number(this.select.value)));
    pane.querySelector('[data-action="shuffle"]').addEventListener("click", () => this.#start(this.#level));
    this.next.addEventListener("click", () => {
      this.#start(this.#level + 1);
      this.#buttons[0].focus({ preventScroll: true });
    });
    this.grid.addEventListener("click", event => {
      const tile = event.target.closest(".play-pipes-tile");
      if (tile) this.#turn(Number(tile.dataset.index));
    });
    this.grid.addEventListener("keydown", event => this.#moveFocus(event));
    const localize = () => {
      translatePane(pane, i18n);
      this.grid.setAttribute("aria-label", i18n.t("pipes.board"));
      this.#render();
    };
    this.#start(this.#unlocked);
    localize();
    i18n.onChange(localize);
  }

  pause() {
    this.#active = false;
    this.surface.removeAttribute("data-active");
    this.#stopClock();
  }

  resume() {
    this.#active = true;
    this.surface.setAttribute("data-active", "");
    if (this.#moves && !this.#won) this.#startClock();
  }

  #start(level) {
    if (!Number.isInteger(level) || level < 1 || level > this.#unlocked) return;
    this.#stopClock();
    this.#level = level;
    this.#elapsed = 0;
    this.#moves = 0;
    this.#won = false;
    this.#tabIndex = 0;
    this.overlay.hidden = true;
    this.grid.inert = false;
    const seed = Math.floor(Math.random() * 2 ** 32);
    this.#board = generateLevel(level, createRng(seed));
    this.grid.dataset.seed = seed;
    this.grid.dataset.level = level;
    const { size, source, tiles } = this.#board;
    this.grid.style.setProperty("--pipes-size", size);
    this.#angles = tiles.map(tile => tile.rotation * 90);
    this.#buttons = tiles.map((tile, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "play-pipes-tile";
      button.dataset.index = index;
      button.dataset.type = tile.type;
      button.toggleAttribute("data-source", index === source);
      button.toggleAttribute("data-sprinkler", tile.sprinkler);
      button.tabIndex = index === 0 ? 0 : -1;
      const fitting = index === source
        ? '<rect class="play-pipes-valve" x="10" y="10" width="12" height="12" rx="1.5"/><path class="play-pipes-spoke" d="M12 16H20M16 12V20"/>'
        : tile.sprinkler
          ? '<circle class="play-pipes-head" cx="16" cy="16" r="6"/><path class="play-pipes-spoke" d="M13 16H19M16 13V19"/>'
          : tile.type === "cap" ? '<path class="play-pipes-cap" d="M11 16H21"/>' : "";
      const pipe = pipePaths[tile.type];
      button.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path class="play-pipes-outline" d="${pipe}"/><path class="play-pipes-fill" d="${pipe}"/>${fitting}
      </svg>`;
      return button;
    });
    this.grid.replaceChildren(...this.#buttons);
    this.#render();
  }

  #moveFocus(event) {
    const { size } = this.#board;
    const index = Number(event.target.dataset.index);
    if (!Number.isInteger(index)) return;
    const column = index % size;
    const offsets = {
      ArrowLeft: column > 0 ? -1 : 0,
      ArrowRight: column < size - 1 ? 1 : 0,
      ArrowUp: index >= size ? -size : 0,
      ArrowDown: index < size * (size - 1) ? size : 0,
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    this.#setTabStop(index + offsets[event.key]);
    this.#buttons[this.#tabIndex].focus();
  }

  #setTabStop(index) {
    this.#buttons[this.#tabIndex].tabIndex = -1;
    this.#tabIndex = index;
    this.#buttons[index].tabIndex = 0;
  }

  #turn(index) {
    if (this.#won) return;
    const { size, source, tiles, sprinklers } = this.#board;
    const tile = tiles[index];
    tile.rotation = rotate(tile.rotation);
    this.#angles[index] += 90;
    this.#moves++;
    this.#setTabStop(index);
    if (this.#active) this.#startClock();
    const wet = floodFill(size, tiles, source);
    if ([...wet].filter(i => tiles[i].sprinkler).length === sprinklers) {
      this.#won = true;
      this.#stopClock();
      const previous = readBest(bestKey(this.#level)) || this.#best[this.#level - 1];
      const best = Math.min(previous || this.#moves, this.#moves);
      this.#best[this.#level - 1] = best;
      saveBest(bestKey(this.#level), best);
      if (this.#level === this.#unlocked && this.#unlocked < PIPES_LEVELS.length) this.#unlocked++;
      this.overlay.hidden = false;
      this.overlay.focus({ preventScroll: true });
      this.grid.inert = true;
    }
    this.#render(wet);
  }

  #startClock() {
    if (this.#started !== null) return;
    this.#started = performance.now();
    this.#timer = setInterval(() => this.#renderTime(), 250);
  }

  #stopClock() {
    if (this.#started === null) return;
    this.#elapsed += performance.now() - this.#started;
    this.#started = null;
    clearInterval(this.#timer);
    this.#renderTime();
  }

  #renderTime() {
    const seconds = Math.floor((this.#elapsed + (this.#started === null ? 0 : performance.now() - this.#started)) / 1000);
    this.values.time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  #render(wet = floodFill(this.#board.size, this.#board.tiles, this.#board.source)) {
    const { i18n } = this;
    const { size, source, tiles, sprinklers } = this.#board;
    const types = {
      straight: i18n.t("pipes.straight"), elbow: i18n.t("pipes.elbow"), tee: i18n.t("pipes.tee"), cap: i18n.t("pipes.cap"),
    };
    const cellLabel = i18n.t("pipes.cell");
    const sourceLabel = i18n.t("pipes.source");
    const sprinklerLabel = i18n.t("pipes.sprinkler");
    let connected = 0;
    this.#buttons.forEach((button, index) => {
      const tile = tiles[index];
      const isWet = wet.has(index);
      if (tile.sprinkler && isWet) connected++;
      const type = index === source ? `${sourceLabel}, ${types[tile.type]}`
        : tile.sprinkler ? sprinklerLabel : types[tile.type];
      button.dataset.rotation = tile.rotation;
      button.style.setProperty("--pipes-turn", `${this.#angles[index]}deg`);
      button.toggleAttribute("data-wet", isWet);
      button.setAttribute("aria-label", cellLabel.replace("{row}", Math.floor(index / size) + 1)
        .replace("{column}", index % size + 1).replace("{type}", type).replace("{rotation}", tile.rotation * 90));
    });

    const levelLabel = i18n.t("pipes.levelOption");
    const lockedLabel = i18n.t("pipes.locked");
    for (const [index, { size }] of PIPES_LEVELS.entries()) {
      const level = index + 1;
      const option = this.select.options[index] ?? this.select.appendChild(document.createElement("option"));
      option.value = level;
      option.disabled = level > this.#unlocked;
      option.textContent = levelLabel.replace("{level}", level).replace("{size}", `${size}×${size}`)
        + (option.disabled ? ` · ${lockedLabel}` : "");
    }
    this.select.value = this.#level;
    this.next.disabled = this.#level >= this.#unlocked;
    this.values.moves.textContent = this.#moves;
    this.values.best.textContent = this.#best[this.#level - 1] || "—";
    const progress = i18n.t("pipes.water").replace("{wet}", connected).replace("{total}", sprinklers);
    if (this.values.water.textContent !== progress) this.values.water.textContent = progress;
    this.#renderTime();
  }
}
