// Day/night theme, persistence, and the theme button.
export const themeName = () => document.documentElement.dataset.theme === "night" ? "night" : "day";

export class ThemeSwitch {
  #applyTheme3D;

  constructor({ applyTheme3D } = {}) { this.#applyTheme3D = applyTheme3D; }

  init() {
    const btn = document.getElementById("themeBtn"), meta = document.querySelector('meta[name="theme-color"]');
    const sync = () => {
      const night = themeName() === "night";
      btn.setAttribute("aria-checked", night);
      meta.content = night ? "#0b1f3a" : "#f3efe6";
    };
    const apply = next => {
      if (next === "night") document.documentElement.dataset.theme = "night"; else delete document.documentElement.dataset.theme;
      sync();
      this.#applyTheme3D?.();
    };
    btn.addEventListener("click", () => {
      const next = themeName() === "night" ? "day" : "night";
      try { localStorage.setItem("theme", next); } catch {}
      apply(next);
    });
    addEventListener("pageshow", event => {
      if (!event.persisted) return;
      let saved;
      try { saved = localStorage.getItem("theme"); } catch { return; }
      if ((saved === "day" || saved === "night") && saved !== themeName()) apply(saved);
    });
    sync();
  }
}
