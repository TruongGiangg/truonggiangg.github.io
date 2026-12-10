// Day/night theme, persistence, and the theme button.
export const themeName = () => document.documentElement.dataset.theme === "night" ? "night" : "day";

export class ThemeSwitch {
  #applyTheme3D;

  constructor({ applyTheme3D }) { this.#applyTheme3D = applyTheme3D; }

  init() {
    const btn = document.getElementById("themeBtn"), meta = document.querySelector('meta[name="theme-color"]');
    const sync = () => { const night = themeName() === "night"; btn.innerHTML = `<i class="fa-solid ${night ? "fa-sun" : "fa-moon"}"></i>`; btn.setAttribute("aria-pressed", night); meta.content = night ? "#0b1f3a" : "#f3efe6"; };
    btn.addEventListener("click", () => {
      const next = themeName() === "night" ? "day" : "night";
      if (next === "night") document.documentElement.dataset.theme = "night"; else delete document.documentElement.dataset.theme;
      try { localStorage.setItem("theme", next); } catch {}
      sync(); this.#applyTheme3D();
    });
    sync();
  }
}
