import { REDUCED } from "../core/config.js";

// Social dock entrance and translated link labels.
export class SocialDock {
  #i18n;
  #loader;

  constructor({ i18n, loader }) {
    this.#i18n = i18n;
    this.#loader = loader;
  }

  init() {
    const i18n = this.#i18n;
    const loader = this.#loader;
    const dock = document.querySelector(".social-dock");
    const links = dock.querySelectorAll(".sd-btn");
    const syncLabels = () => {
      dock.setAttribute("aria-label", i18n.t("sd.nav"));
      links.forEach(link => {
        const label = i18n.t(link.dataset.sdLabel);
        link.setAttribute("aria-label", label);
        link.dataset.tip = label;
      });
    };
    dock.classList.add("is-pending");
    syncLabels();
    i18n.onChange(syncLabels);
    // The back-to-top button only shows once the visitor has scrolled down.
    const top = dock.querySelector(".sd-top");
    const sync = () => {
      const on = scrollY > 400;
      top.classList.toggle("show", on);
      top.tabIndex = on ? 0 : -1;
    };
    addEventListener("scroll", sync, { passive: true });
    top.addEventListener("click", () => scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }));
    sync();
    loader.onDone(() => dock.classList.replace("is-pending", "is-entering"));
  }
}
