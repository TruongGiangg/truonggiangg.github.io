// The site entry point and feature initialization order.
import { REDUCED } from "./core/config.js";
import { I18n } from "./core/i18n.js?v=2";
import { Loader } from "./core/loader.js";
import { ThemeSwitch } from "./core/theme.js";
import { SocialDock } from "./ui/social-dock.js";
import { MailLinks } from "./ui/mail-links.js";
import { HireDialog } from "./ui/hire-dialog.js?v=2";
import { VisitCounter } from "./ui/visit-counter.js";
import { CountUp } from "./ui/count-up.js";
import { ScrollProgress } from "./ui/scroll-progress.js";
import { TextMotion } from "./ui/text-motion.js";
import { GiangOS } from "./ui/giangos.js";
import { CadMode } from "./ui/cad-mode.js";
import { AboutEffects, ServicesEffects } from "./ui/services-about-fx.js";
import { SectionEntrance } from "./ui/section-entrance.js";
import { applyTheme3D } from "./three/three-helpers.js";
import { HeroScene } from "./three/hero-scene.js";
import { StoryScene } from "./three/story-scene.js";
import { AutodeskLab } from "./three/autodesk-lab.js";
import { PcccViewer } from "./three/pccc-viewer.js";
import { BridgeViewer } from "./three/bridge-viewer.js";
import { ScaffoldViewer } from "./three/scaffold-viewer.js";
import { LabSwitcher } from "./ui/lab-switcher.js";

document.getElementById("year").textContent = new Date().getFullYear();
const i18n = new I18n();
i18n.init();
new MailLinks({ i18n }).init();
new HireDialog({ i18n }).init();
new VisitCounter({ i18n }).init();
new ScrollProgress().init();
document.querySelectorAll("[data-count-up]").forEach(el => {
  CountUp.observe(el, Number(el.dataset.countUp), { i18n });
});
const loader = new Loader();
loader.init();
new SocialDock({ i18n, loader }).init();
new TextMotion({ i18n, loader }).init();
const giangOS = new GiangOS({ i18n });
giangOS.init();
if (matchMedia("(pointer: fine)").matches && !REDUCED) new CadMode({ i18n }).init();
const about = new AboutEffects();
about.init();
new ServicesEffects({ i18n, loader, about }).init();
new SectionEntrance().init();
const theme = new ThemeSwitch({ applyTheme3D });
theme.init();

// 3D is an enhancement: if WebGL or the CDN fails, the page still works.
try { if (!window.THREE) throw new Error("three.js not loaded"); new HeroScene({ i18n, loader, giangOS }).init(); }
catch (e) { console.warn("Hero 3D disabled:", e); document.getElementById("hero").classList.add("no-webgl"); }
try { if (!window.THREE) throw new Error("three.js not loaded"); new StoryScene().init(); }
catch (e) { console.warn("Story 3D disabled:", e); document.getElementById("story").classList.add("no-webgl"); }
new LabSwitcher({ root: "#autodesk" }).init();
try { if (!window.THREE) throw new Error("three.js not loaded"); new AutodeskLab().init(); }
catch (e) { console.warn("Lab 3D disabled:", e); document.getElementById("labStage").style.display = "none"; }
try { if (!window.THREE) throw new Error("three.js not loaded"); new ScaffoldViewer({ i18n }).init(); }
catch (e) { console.warn("Scaffold viewer disabled:", e); }
try { if (!window.THREE) throw new Error("three.js not loaded"); new BridgeViewer({ i18n }).init(); }
catch (e) { console.warn("Bridge viewer disabled:", e); }
try { if (!window.THREE) throw new Error("three.js not loaded"); new PcccViewer({ i18n }).init(); }
catch (e) { console.warn("PCCC viewer disabled:", e); }
