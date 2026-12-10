// Services drawing and timeline effects, plus About dimensions and viewfinder.
import { scheduleDraw } from "../three/three-helpers.js";

export class AboutEffects {
  #i18n;
  #titleblock;
  #photo;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const i18n = this.#i18n;
    const ABOUT_DIMS = {
      top:  { vi: "AUTODESK · WINDOWS · AI · WEB", en: "AUTODESK · WINDOWS · AI · WEB", ja: "AUTODESK · WINDOWS · AI · WEB" },
      side: { vi: "REVIT 2024 – 2026", en: "REVIT 2024 – 2026", ja: "REVIT 2024 – 2026" }
    };
    const labels = Object.entries(ABOUT_DIMS).map(([side, translations]) => {
      const key = `ab.dim.${side}`;
      const label = document.querySelector(`#about [data-i18n="${key}"]`);
      i18n.addTranslations(key, translations);
      return [label, translations];
    });
    const renderDims = () => labels.forEach(([label, translations]) => {
      label.textContent = i18n.localize(translations);
    });
    renderDims();
    i18n.onChange(renderDims);
    this.#titleblock = document.querySelector("#about .titleblock");
    this.#photo = this.#titleblock.querySelector(".tb-photo");
  }

  resetMotion() {
    this.#titleblock.classList.remove("fx-dimensions");
    this.#photo.classList.remove("fx-viewfinder");
  }

  revealTargets() {
    return [
      [this.#titleblock, () => this.#titleblock.classList.add("fx-dimensions")],
      [this.#photo, () => this.#photo.classList.add("fx-viewfinder")]
    ];
  }
}

export class ServicesEffects {
  #i18n;
  #loader;
  #about;

  constructor({ i18n, loader, about }) {
    this.#i18n = i18n;
    this.#loader = loader;
    this.#about = about;
  }

  init() {
    const i18n = this.#i18n;
    const loader = this.#loader;
    const about = this.#about;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = matchMedia("(max-width:700px)");
    const table = document.querySelector("#services .spec-table");
    const timeline = document.querySelector("#services .timeline");
    const line = timeline.querySelector(".tl-progress");
    const stages = [...timeline.querySelectorAll(".stage")];
    const strokes = [...table.querySelectorAll(".sv-icon")].map(icon =>
      [...icon.children].map(shape => ({ shape, length: shape.getTotalLength() }))
    );
    const drawing = new Set();

    function drawIcon(index, duration, delay = 0) {
      if (motion.matches) return;
      strokes[index].forEach(({ shape, length }) => {
        const dash = `${length}px`;
        const animation = shape.animate([
          { strokeDasharray: dash, strokeDashoffset: dash },
          { strokeDasharray: dash, strokeDashoffset: "0px" }
        ], { duration, delay, easing: "ease-out", fill: "backwards" });
        drawing.add(animation);
        animation.onfinish = animation.oncancel = () => drawing.delete(animation);
      });
    }

    [...table.tBodies[0].rows].forEach((row, index) => {
      row.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse" || table.classList.contains("fx-drawing")) return;
        drawIcon(index, 500);
      });
    });
    table.addEventListener("animationend", event => {
      const rows = table.tBodies[0].rows;
      if (event.target === rows[rows.length - 1] && event.animationName === "sv-reveal-row") {
        table.classList.remove("fx-drawing");
      }
    });

    let nearTimeline = false;
    const updateProgress = scheduleDraw(() => {
      if (!nearTimeline || motion.matches) return;
      const bounds = timeline.getBoundingClientRect();
      const viewportHeight = document.documentElement.clientHeight;
      const progress = Math.min(1, Math.max(0, (.85 * viewportHeight - bounds.top) / (.5 * viewportHeight)));
      const vertical = mobile.matches;
      const axis = vertical ? "top" : "left";
      const length = progress * (vertical ? bounds.height : bounds.width);
      const reached = stages.map(stage => stage.getBoundingClientRect()[axis] - bounds[axis] <= length + 8);
      line.style.width = vertical ? "" : `${length}px`;
      line.style.height = vertical ? `${length}px` : "";
      stages.forEach((stage, index) => stage.classList.toggle("lit", reached[index]));
    });
    const requestProgress = () => { if (nearTimeline && !motion.matches) updateProgress(); };
    const hasObserver = "IntersectionObserver" in window;

    function syncMotion() {
      const followsScroll = hasObserver && !motion.matches;
      if (!followsScroll) {
        table.classList.remove("fx-drawing");
        about.resetMotion();
        drawing.forEach(animation => animation.cancel());
        line.style.width = line.style.height = "";
        stages.forEach(stage => stage.classList.add("lit"));
      }
      timeline.classList.toggle("fx-scroll", followsScroll);
      requestProgress();
    }
    syncMotion();
    if (!hasObserver) return;
    motion.addEventListener("change", syncMotion);

    const reveals = new Map([
      [table, () => {
        table.classList.add("fx-drawing");
        strokes.forEach((_, index) => drawIcon(index, 700, (index + 1) * 120 + 200));
      }],
      ...about.revealTargets()
    ]);
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(({ target, intersectionRatio }) => {
        if (intersectionRatio < .25) return;
        revealObserver.unobserve(target);
        if (!motion.matches) reveals.get(target)();
      });
    }, { threshold: .25 });
    const timelineObserver = new IntersectionObserver(([entry]) => {
      nearTimeline = entry.isIntersecting;
      requestProgress();
    }, { rootMargin: "100px 0px" });

    loader.onDone(() => {
      reveals.forEach((_, element) => revealObserver.observe(element));
      timelineObserver.observe(timeline);
    });
    addEventListener("scroll", requestProgress, { passive: true });
    addEventListener("resize", requestProgress);
    i18n.onChange(requestProgress);
    if ("ResizeObserver" in window) new ResizeObserver(requestProgress).observe(timeline);
  }
}
