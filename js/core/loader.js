// Loader progress, completion, and callbacks.
import { REDUCED } from "./config.js";

export class Loader {
  #callbacks = [];
  #done = false;

  constructor({ minMs = 1500 } = {}) {
    this.minMs = REDUCED ? 300 : minMs;
  }

  onDone(callback) {
    if (this.#done) callback();
    else this.#callbacks.push(callback);
  }

  init() {
    const el = document.getElementById("loader"), num = document.getElementById("ldNum"), bar = document.getElementById("ldBar");
    const imgs = [...document.images]; let loaded = 0, shown = 0, pageLoaded = document.readyState === "complete";
    imgs.forEach(im => { if (im.complete) loaded++; else { im.addEventListener("load", () => loaded++); im.addEventListener("error", () => loaded++); } });
    addEventListener("load", () => pageLoaded = true);
    const start = performance.now();
    const finish = () => {
      if (this.#done) return; this.#done = true; num.textContent = 100; bar.style.width = "100%";
      el.classList.add("out"); document.documentElement.classList.remove("loading");
      setTimeout(() => el.remove(), 800); this.#callbacks.forEach(f => f());
    };
    let last = performance.now();
    const frame = () => {
      if (this.#done) return;
      const now = performance.now(), dt = now - last; last = now;
      const assets = (imgs.length ? loaded / imgs.length : 1) * .8 + (pageLoaded ? .2 : 0);
      const target = Math.min(assets, (now - start) / this.minMs) * 100;
      shown += (target - shown) * Math.min(1, dt / 110); if (target >= 100 && shown > 99.4) return finish(); // time-based so slow frames still finish
      num.textContent = Math.floor(shown); bar.style.width = shown + "%";
      requestAnimationFrame(frame);
    };
    frame();
    setTimeout(finish, 9000); // never trap the visitor behind a slow CDN
  }
}
