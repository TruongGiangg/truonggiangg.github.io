// The hero headline reveal and section-number roll.
export class TextMotion {
  #i18n;
  #loader;

  constructor({ i18n, loader }) {
    this.#i18n = i18n;
    this.#loader = loader;
  }

  init() {
    const i18n = this.#i18n;
    const loader = this.#loader;
    loader.onDone(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const title = document.querySelector(".hero-text h1");
      title.innerHTML = title.innerHTML.split("<br>").map((line, index) =>
        `<span class="hero-line" style="--line-index:${index}"><span class="hero-line-text">${line}</span></span>`
      ).join(" ");
      title.classList.add("hero-reveal");
      // Keep the translated HTML visible even when the language changes during the reveal.
      i18n.onChange(() => title.classList.remove("hero-reveal"));
    });

    if ("IntersectionObserver" in window) {
      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const observer = new IntersectionObserver(entries => {
        entries.forEach(({ target: head, intersectionRatio }) => {
          if (intersectionRatio < .2) return;
          observer.unobserve(head);
          if (motion.matches) return;
          head.classList.add("is-revealing");

          const num = head.querySelector(".num");
          const [tens, units] = num.textContent.trim();
          const reel = Array.from({ length: Number(units) + 1 }, (_, digit) => `<span>${digit}</span>`).join("");
          num.innerHTML = `<span class="num-value">${tens}${units}</span><span class="num-roll" aria-hidden="true">${tens}<span class="num-roll-window"><span class="num-roll-reel">${reel}</span></span></span>`;
          const roll = num.querySelector(".num-roll-reel");
          roll.style.setProperty("--roll-distance", `${-100 * Number(units) / (Number(units) + 1)}%`);
          const finishRoll = () => { num.textContent = tens + units; };
          roll.addEventListener("animationend", finishRoll, { once: true });
          roll.addEventListener("animationcancel", finishRoll, { once: true });
        });
      }, { threshold: .2 });
      loader.onDone(() => document.querySelectorAll(".head").forEach(head => observer.observe(head)));
    }
  }
}
