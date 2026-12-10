import { I18n } from "./core/i18n.js";
import { Loader } from "./core/loader.js";
import { ThemeSwitch } from "./core/theme.js";
import { SocialDock } from "./ui/social-dock.js";
import { MailLinks } from "./ui/mail-links.js";
import { VisitCounter } from "./ui/visit-counter.js";
import { ScrollProgress } from "./ui/scroll-progress.js";
import { SectionEntrance } from "./ui/section-entrance.js";
import { LabSwitcher } from "./ui/lab-switcher.js";
import { Playground } from "./ui/playground.js";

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
init("Section entrance", () => new SectionEntrance().init());
init("Theme switch", () => new ThemeSwitch().init());
init("Lab switcher", () => new LabSwitcher({ root: "#play" }).init());
init("Playground", () => new Playground({ i18n }).init());
