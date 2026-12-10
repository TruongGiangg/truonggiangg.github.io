const loadGame = {
  match: () => import("../play/match.js"),
  runner: () => import("../play/runner.js"),
  units: () => import("../play/units.js"),
  pipes: () => import("../play/pipes.js"),
  minicad: () => import("../play/minicad.js"),
};

export class Playground {
  #games = new Map();
  #pending = new Map();
  #inSection = false;
  #visibleSurfaces = new Set();
  #watch;

  constructor({ i18n }) {
    this.i18n = i18n;
  }

  init() {
    const root = this.root = document.getElementById("play");
    const stage = root.querySelector(".lab-view");
    const tools = root.querySelector(".tools");
    this.pane = stage.querySelector(".pane:not([hidden])");
    this.status = stage.querySelector(".play-load-status");
    this.loading = stage.querySelector(".play-loading");
    this.loadingText = this.loading.querySelector(".play-loading-text");
    this.progress = this.loading.querySelector("progress");
    this.focusHint = stage.querySelector(".lab-hint");
    root.addEventListener("labchange", ({ detail: { pane } }) => {
      if (this.pane !== pane) this.#games.get(this.pane)?.game.pause();
      this.pane = pane;
      this.status.hidden = true;
      this.#updateLoading();
      stage.setAttribute("aria-labelledby", `play-${pane.dataset.pane}-title`);
      if (pane.dataset.pane === "runner") stage.setAttribute("aria-describedby", this.focusHint.id);
      else stage.removeAttribute("aria-describedby");
      this.#sync();
      if (matchMedia("(width < 900px)").matches && tools.getBoundingClientRect().top < 58) {
        tools.scrollIntoView({ block: "start" });
      }
    });
    document.addEventListener("visibilitychange", () => this.#sync());
    this.i18n.onChange(() => {
      if (!this.status.hidden) this.status.textContent = this.i18n.t("play.loadError");
      this.#updateLoading();
    });

    if (!("IntersectionObserver" in window)) {
      this.#inSection = true;
      this.#sync();
      return;
    }
    this.#watch = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === root) this.#inSection = entry.isIntersecting;
        else if (entry.isIntersecting) this.#visibleSurfaces.add(entry.target);
        else this.#visibleSurfaces.delete(entry.target);
      }
      this.#sync();
    }, { rootMargin: "-58px 0px 0px" });
    this.#watch.observe(root);
  }

  #updateLoading() {
    const start = this.#pending.get(this.pane);
    const elapsed = start === undefined ? 0 : performance.now() - start;
    this.loading.hidden = elapsed < 200;
    if (this.loading.hidden) return;

    // Dynamic imports don't expose byte progress. Cap the estimate until initialization finishes.
    const percent = Math.min(90, Math.floor(elapsed / (elapsed + 1200) * 100));
    this.progress.value = percent;
    this.loadingText.textContent = this.i18n.t("play.loading").replace("{n}", percent);
  }

  async #sync() {
    const pane = this.pane;
    this.focusHint.hidden = pane.dataset.pane !== "runner";
    let loaded = this.#games.get(pane);
    if (!loaded && this.#inSection && !document.hidden && !this.#pending.has(pane) && this.status.hidden) {
      this.#pending.set(pane, performance.now());
      const progressTimer = setInterval(() => this.#updateLoading(), 100);
      try {
        const { default: Game } = await loadGame[pane.dataset.pane]();
        const game = new Game();
        await game.init(pane, { i18n: this.i18n });
        const surface = pane.querySelector("[data-play-surface]");
        loaded = { game, surface };
        this.#games.set(pane, loaded);
        this.#watch?.observe(surface);
      } catch {
        if (this.pane === pane) {
          this.status.textContent = this.i18n.t("play.loadError");
          this.status.hidden = false;
        }
        return;
      } finally {
        clearInterval(progressTimer);
        this.#pending.delete(pane);
        this.#updateLoading();
      }
    }
    const visible = !this.#watch || this.#visibleSurfaces.has(loaded?.surface);
    const active = this.pane === pane && this.#inSection && visible && !document.hidden;
    if (this.pane === pane) this.root.toggleAttribute("data-surface-visible", !!this.#watch && active);
    if (active) loaded?.game.resume();
    else loaded?.game.pause();
  }
}
