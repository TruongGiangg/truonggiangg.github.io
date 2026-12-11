import { I18n } from "./core/i18n.js";
import { Loader } from "./core/loader.js";
import { ThemeSwitch } from "./core/theme.js";
import { SocialDock } from "./ui/social-dock.js";
import { MailLinks } from "./ui/mail-links.js";
import { VisitCounter } from "./ui/visit-counter.js";
import { ScrollProgress } from "./ui/scroll-progress.js";
import { initCv } from "./cv-scene.js?v=16";

function init(name, callback) {
  try { callback()?.catch(error => console.warn(`${name} disabled:`, error)); }
  catch (error) { console.warn(`${name} disabled:`, error); }
}

document.getElementById("year").textContent = new Date().getFullYear();
const i18n = new I18n();
init("Language switch", () => i18n.init());
init("Mail links", () => new MailLinks({ i18n }).init());
init("Visit counter", () => new VisitCounter({ i18n }).init());
init("Scroll progress", () => new ScrollProgress().init());
const loader = new Loader({ minMs: 900 });
loader.init();
init("Social dock", () => new SocialDock({ i18n, loader }).init());
init("Theme switch", () => new ThemeSwitch().init());
init("CV", () => {
  const cv = initCv({ i18n });
  const loadScene = async () => cv.mount(await loadThree());
  // Start the optional CDN request after the document loads or the loader times out.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    init("CV viewport", loadScene);
  };
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
  loader.onDone(start);
});

function loadThree() {
  return new Promise(resolve => {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    const finish = three => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      if (!three) script.remove();
      resolve(three);
    };
    const timeout = setTimeout(() => finish(null), 8000);
    script.onload = () => finish(window.THREE);
    script.onerror = () => finish(null);
    document.head.append(script);
  });
}
