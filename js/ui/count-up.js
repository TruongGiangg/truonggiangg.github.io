import { REDUCED } from "../core/config.js";

export class CountUp {
  static run(el, to, ms, render = value => { el.textContent = value.toLocaleString(document.documentElement.lang); }) {
    if (REDUCED) {
      render(to);
      return;
    }
    const start = performance.now();
    const step = now => {
      const progress = Math.min(1, Math.max(0, (now - start) / ms));
      render(Math.round(to * (1 - (1 - progress) ** 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  static observe(el, to, { i18n, format = value => value }) {
    let current = to;
    const render = value => {
      current = value;
      el.textContent = format(value.toLocaleString(i18n.lang));
    };
    i18n.onChange(() => render(current));

    if (REDUCED || !("IntersectionObserver" in window)) {
      render(to);
      return;
    }
    render(0);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      this.run(el, to, 900, render);
    });
    observer.observe(el);
  }
}
