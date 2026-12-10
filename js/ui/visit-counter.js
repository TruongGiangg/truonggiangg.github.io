import { CountUp } from "./count-up.js";

const MIN_VISIBLE = 1;
const API = "https://abacus.jasoncameron.dev";
const COUNTER = "truonggiangg-github-io/site";
const SESSION_KEY = "abacus:visit-counted";

export class VisitCounter {
  #i18n;

  constructor({ i18n }) { this.#i18n = i18n; }

  async init() {
    const counter = document.getElementById("visit-counter");
    // Local previews must not inflate the real count.
    if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
    try {
      // A new tab session counts as another visit. This measures visits, not unique people.
      const visited = sessionStorage.getItem(SESSION_KEY) === "1";
      // Reserve the hit before sending it so a reload during the request cannot count twice.
      if (!visited) sessionStorage.setItem(SESSION_KEY, "1");
      const response = await fetch(`${API}/${visited ? "get" : "hit"}/${COUNTER}`, { cache: "no-store" });
      if (!response.ok) return;
      const { value } = await response.json();
      if (!Number.isSafeInteger(value) || value < MIN_VISIBLE) return;
      CountUp.observe(counter, value, {
        i18n: this.#i18n,
        format: count => this.#i18n.t("visit.count").replace("{n}", String(count).padStart(2, "0"))
      });
      counter.hidden = false;
    } catch {
      counter.hidden = true;
    }
  }
}
