import { REDUCED } from "../core/config.js";

export class ScrollProgress {
  init() {
    if (REDUCED) return;
    const bar = document.querySelector(".scroll-progress");
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const distance = root.scrollHeight - root.clientHeight;
      const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(document.body);
    update();
  }
}
