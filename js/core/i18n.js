// Language selection, storage, translated markup, and change listeners.
import { EN } from "../data/dict-en.js";
import { JA } from "../data/dict-ja.js";
import { VI_EXTRA } from "../data/dict-vi-extra.js";

export class I18n {
  #nodes = [];
  #dictionary = { en: { ...EN }, ja: { ...JA }, vi: { ...VI_EXTRA } };
  #lang = "vi";
  #listeners = [];

  init() {
    this.#nodes = [...document.querySelectorAll("[data-i18n]")];
    this.#nodes.forEach(n => this.#dictionary.vi[n.dataset.i18n] ??= n.innerHTML);
    try { const saved = localStorage.getItem("lang"); if (this.#dictionary[saved]) this.#lang = saved; } catch {}
    const trigger = document.querySelector(".lang-trigger");
    const group = trigger.parentElement;
    const menu = document.getElementById(trigger.getAttribute("aria-controls"));
    const options = [...document.querySelectorAll(".lang [data-lang]")];
    const close = (restoreFocus = false) => {
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
      menu.hidden = true;
    };
    const open = () => {
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      (options.find(option => option.dataset.lang === this.#lang) ?? options[0]).focus();
    };
    trigger.addEventListener("click", () => {
      if (menu.hidden) open();
      else close();
    });
    group.addEventListener("keydown", event => {
      if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        close(true);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (menu.hidden) {
          open();
        } else {
          const focused = options.indexOf(document.activeElement);
          const index = focused >= 0 ? focused : options.findIndex(option => option.dataset.lang === this.#lang);
          const direction = event.key === "ArrowDown" ? 1 : -1;
          options[(index + direction + options.length) % options.length].focus();
        }
      }
    });
    group.addEventListener("focusout", event => {
      if (!group.contains(event.relatedTarget)) close();
    });
    document.addEventListener("click", event => {
      if (!group.contains(event.target)) close();
    });
    options.forEach(option => option.addEventListener("click", () => {
      this.set(option.dataset.lang);
      close(true);
    }));
    this.set(this.#lang);
  }

  get lang() { return this.#lang; }

  t(key) { return this.#dictionary[this.#lang][key] ?? this.#dictionary.vi[key] ?? key; }

  // Pick the current language from a {vi,en,ja} object.
  localize(value) { return typeof value === "string" ? value : (value[this.#lang] ?? value.vi); }

  addTranslations(key, translations) {
    for (const [lang, value] of Object.entries(translations)) this.#dictionary[lang][key] = value;
  }

  onChange(callback) { this.#listeners.push(callback); }

  set(lang) {
    if (!this.#dictionary[lang]) return;
    this.#lang = lang;
    try { localStorage.setItem("lang", lang); } catch {}
    document.documentElement.lang = lang;
    this.#nodes.forEach(n => n.innerHTML = this.t(n.dataset.i18n));
    document.querySelectorAll(".lang [data-lang]").forEach(option => {
      const selected = option.dataset.lang === lang;
      option.setAttribute("aria-selected", selected);
      if (selected) document.querySelector(".lang-label").textContent = option.textContent;
    });
    this.#listeners.forEach(f => f(lang));
  }
}
