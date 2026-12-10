import { feetToMm, formatFeetInches, isSupportedLength, mmToFeet, parseFeetInches } from "./unit-math.js";
import { translatePane } from "./play-ui.js";

const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const INTERNAL = new Intl.NumberFormat("en", {
  useGrouping: false, minimumFractionDigits: 6, maximumFractionDigits: 6,
});

export default class Units {
  #mm = null;
  #source = null;
  #invalid = false;
  #copyTimers = new Map();
  #copyAttempts = new Map();

  init(pane, { i18n }) {
    this.pane = pane;
    this.i18n = i18n;
    pane.innerHTML = `
      <div class="play-unit-panel" data-play-surface>
        <div class="play-unit-fields">
          <label for="play-mm" data-i18n="units.mm"></label>
          <div class="play-unit-row"><input id="play-mm" data-unit="mm" inputmode="decimal" autocomplete="off" spellcheck="false"><button type="button" class="btn" data-copy="mm" data-i18n="units.copy"></button></div>
          <label for="play-m" data-i18n="units.m"></label>
          <div class="play-unit-row"><input id="play-m" data-unit="m" inputmode="decimal" autocomplete="off" spellcheck="false"><button type="button" class="btn" data-copy="m" data-i18n="units.copy"></button></div>
          <label for="play-feet-inches" data-i18n="units.feetInches"></label>
          <div class="play-unit-row"><input id="play-feet-inches" data-unit="feetInches" placeholder="5'-3 1/2&quot;" autocomplete="off" spellcheck="false"><button type="button" class="btn" data-copy="feetInches" data-i18n="units.copy"></button></div>
          <label for="play-feet" data-i18n="units.feet"></label>
          <div class="play-unit-row"><input id="play-feet" data-unit="feet" inputmode="decimal" autocomplete="off" spellcheck="false"><button type="button" class="btn" data-copy="feet" data-i18n="units.copy"></button></div>
          <p class="play-unit-error" id="play-unit-error" role="status" hidden></p>
        </div>
        <div class="play-unit-precision">
          <label for="play-precision" data-i18n="units.precision"></label>
          <select id="play-precision">
            <option value="2">1/2″</option><option value="4">1/4″</option><option value="8">1/8″</option>
            <option value="16" selected>1/16″</option><option value="32">1/32″</option>
          </select>
        </div>
        <div class="lab-ctrl play-unit-presets">
          <button type="button" data-preset="mm" value="300">300 mm</button>
          <button type="button" data-preset="mm" value="600">600 mm</button>
          <button type="button" data-preset="m" value="1">1 m</button>
          <button type="button" data-preset="feetInches" value="1'-0&quot;">1'-0&quot;</button>
        </div>
        <p class="pccc-info play-unit-revit"></p>
        <p class="play-sr-only" role="status"></p>
      </div>`;
    this.fields = Object.fromEntries([...pane.querySelectorAll("input[data-unit]")].map(field => [field.dataset.unit, field]));
    this.copyButtons = [...pane.querySelectorAll("[data-copy]")];
    this.precision = pane.querySelector("select");
    this.error = pane.querySelector(".play-unit-error");
    this.revit = pane.querySelector(".play-unit-revit");
    this.status = pane.querySelector(".play-sr-only");
    for (const [unit, field] of Object.entries(this.fields)) {
      field.addEventListener("input", () => this.#read(unit));
    }
    this.precision.addEventListener("change", () => this.#render());
    pane.querySelectorAll("[data-preset]").forEach(button => button.addEventListener("click", () => {
      const unit = button.dataset.preset;
      this.fields[unit].value = button.value;
      this.#read(unit);
    }));
    this.copyButtons.forEach(button => button.addEventListener("click", () => this.#copy(button)));
    const localize = () => {
      translatePane(pane, i18n);
      this.#render();
    };
    localize();
    i18n.onChange(localize);
  }

  pause() {
    for (const [button, timer] of this.#copyTimers) {
      clearTimeout(timer);
      button.textContent = this.i18n.t("units.copy");
    }
    this.#copyTimers.clear();
    this.#copyAttempts.clear();
    this.status.textContent = "";
  }

  resume() {}

  #read(unit) {
    const raw = this.fields[unit].value.trim();
    this.#source = unit;
    this.#mm = null;
    if (raw && unit === "feetInches") this.#mm = parseFeetInches(raw);
    else if (DECIMAL.test(raw)) {
      const number = Number(raw);
      const mm = unit === "feet" ? feetToMm(number) : unit === "m" ? number * 1000 : number;
      if (isSupportedLength(mm)) this.#mm = mm;
    }
    this.#invalid = !!raw && this.#mm === null;
    this.#render();
  }

  #render() {
    const mm = this.#mm;
    const concise = number => String(Number(number.toPrecision(15)));
    const values = mm === null ? {} : {
      mm: concise(mm), m: concise(mm / 1000),
      feetInches: formatFeetInches(mm, Number(this.precision.value)), feet: concise(mmToFeet(mm)),
    };
    for (const [unit, field] of Object.entries(this.fields)) {
      if (unit !== this.#source) field.value = values[unit] ?? "";
      if (unit === this.#source && this.#invalid) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", this.error.id);
      } else {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
      }
    }
    this.error.hidden = !this.#invalid;
    this.error.textContent = !this.#invalid ? "" : this.#source === "feetInches"
      ? this.i18n.t("units.invalidFeet") : this.i18n.t("units.invalidNumber");
    this.revit.textContent = this.i18n.t("units.revit").replace("{value}", mm === null ? "—" : INTERNAL.format(mmToFeet(mm)));
    for (const button of this.copyButtons) {
      const field = this.fields[button.dataset.copy];
      button.disabled = mm === null || !field.value;
      button.textContent = this.#copyTimers.has(button) ? this.i18n.t("units.copied") : this.i18n.t("units.copy");
      button.setAttribute("aria-label", `${button.textContent} · ${field.labels[0].textContent}`);
    }
  }

  async #copy(button) {
    const attempt = Symbol();
    this.#copyAttempts.set(button, attempt);
    const value = this.fields[button.dataset.copy].value;
    let copied;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      if (this.#copyAttempts.get(button) !== attempt) return;
      copied = this.#copyFallback(value);
    }
    if (this.#copyAttempts.get(button) !== attempt) return;
    this.#copyAttempts.delete(button);
    this.status.textContent = copied ? this.i18n.t("units.copied") : this.i18n.t("units.copyError");
    if (!copied) return;
    clearTimeout(this.#copyTimers.get(button));
    this.#copyTimers.set(button, setTimeout(() => {
      this.#copyTimers.delete(button);
      this.#render();
      this.status.textContent = "";
    }, 1200));
    this.#render();
  }

  #copyFallback(value) {
    const active = document.activeElement;
    const field = document.createElement("textarea");
    field.value = value;
    field.readOnly = true;
    field.className = "play-sr-only";
    this.pane.append(field);
    field.focus({ preventScroll: true });
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      active?.focus({ preventScroll: true });
    }
  }
}
