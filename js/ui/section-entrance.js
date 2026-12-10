// Replaying section entrances as sections enter the viewport.
import { REDUCED } from "../core/config.js";

export class SectionEntrance {
  init() {
    if (!REDUCED && "IntersectionObserver" in window) {
      document.documentElement.classList.add("sec-fx");
      document.querySelectorAll("#products .icon, #autodesk .tool").forEach(el => el.style.setProperty("--i", [...el.parentNode.children].indexOf(el)));
      // Play once 12% is visible; remove the class when the section is fully out so it plays again next visit.
      const watch = new IntersectionObserver(entries => entries.forEach(e => { if (e.intersectionRatio >= .12) e.target.classList.add("sec-in"); else if (!e.isIntersecting) e.target.classList.remove("sec-in"); }), { threshold: [0, .12] });
      ["products", "autodesk", "services", "about"].forEach(id => watch.observe(document.getElementById(id)));
    }
  }
}
