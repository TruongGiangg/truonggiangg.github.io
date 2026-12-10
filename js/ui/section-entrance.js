// Replaying section entrances as sections enter the viewport.
import { REDUCED } from "../core/config.js";

export class SectionEntrance {
  init() {
    if (REDUCED) return;
    this.#watchLinks();
    if ("IntersectionObserver" in window) {
      document.documentElement.classList.add("sec-fx");
      const sections = document.querySelectorAll("[data-section-entrance]");
      sections.forEach(section => section.querySelectorAll(".icon, .tool, tbody tr").forEach(el =>
        el.style.setProperty("--i", [...el.parentNode.children].indexOf(el))
      ));
      // Play once 12% is visible; remove the class when the section is fully out so it plays again next visit.
      const watch = new IntersectionObserver(entries => entries.forEach(e => { if (e.intersectionRatio >= .12) e.target.classList.add("sec-in"); else if (!e.isIntersecting) e.target.classList.remove("sec-in"); }), { threshold: [0, .12] });
      sections.forEach(el => watch.observe(el));
    }
  }

  #watchLinks() {
    let pending;
    document.querySelectorAll('.bar .nav a[href^="#"]').forEach(link => {
      const section = document.getElementById(link.hash.slice(1));
      const head = section?.querySelector(".head");
      if (!head) return;
      const sweep = () => {
        const running = head.getAnimations({ subtree: true }).find(animation => animation.animationName === "section-sweep");
        if (running) running.currentTime = 0;
        else head.classList.add("sweep");
      };
      head.addEventListener("animationend", event => {
        if (event.animationName === "section-sweep") head.classList.remove("sweep");
      });
      link.addEventListener("click", event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        pending?.disconnect();
        if (!("IntersectionObserver" in window)) {
          sweep();
          return;
        }
        pending = new IntersectionObserver(([entry], observer) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          sweep();
        }, { rootMargin: "-58px 0px 0px" });
        pending.observe(head);
      });
    });
  }
}
