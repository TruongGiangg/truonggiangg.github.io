// Language selection, storage, translated markup, and change listeners.
import { EN } from "../data/dict-en.js?v=2";
import { JA } from "../data/dict-ja.js?v=2";
import { VI_EXTRA } from "../data/dict-vi-extra.js?v=2";

export class I18n {
  #nodes = [];
  #dictionary = { en: { ...EN }, ja: { ...JA }, vi: { ...VI_EXTRA } };
  #lang = "vi";
  #listeners = [];

  init() {
    this.#nodes = [...document.querySelectorAll("[data-i18n]")];
    this.#nodes.forEach(n => this.#dictionary.vi[n.dataset.i18n] ??= n.innerHTML);
    const savedLanguage = () => {
      try {
        const saved = localStorage.getItem("lang");
        if (Object.hasOwn(this.#dictionary, saved)) return saved;
      } catch {}
      return this.#lang;
    };
    document.querySelectorAll(".footer-lang [data-lang]").forEach(b => b.addEventListener("click", () => this.set(b.dataset.lang)));
    this.set(savedLanguage());
    addEventListener("pageshow", event => {
      if (!event.persisted) return;
      const saved = savedLanguage();
      if (saved !== this.#lang) this.set(saved);
    });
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
    document.querySelectorAll(".footer-lang [data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    this.#listeners.forEach(f => f(lang));
  }
}
