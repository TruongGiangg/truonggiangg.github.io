import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { EN } from "../js/data/dict-en.js";
import { JA } from "../js/data/dict-ja.js";
import { VI_EXTRA } from "../js/data/dict-vi-extra.js";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const markup = source => [...source.matchAll(/data-i18n=["']([\w.-]+)["']/g)].map(match => match[1]);
const htmlKeys = new Set(["../index.html", "../playground.html", "../cv.html"].flatMap(path => markup(read(path))));
const jsKeys = new Set();
const playDir = new URL("../js/play/", import.meta.url);
const sources = readdirSync(playDir).filter(file => file.endsWith(".js")).map(file => read(`../js/play/${file}`));
sources.push(read("../js/ui/playground.js"));
for (const source of sources) {
  markup(source).forEach(key => jsKeys.add(key));
  for (const match of source.matchAll(/\bi18n\.t\(\s*["']([\w.-]+)["']\s*\)|\[\s*["'](match\.kind\.[\w.-]+)["']\s*,/g)) {
    jsKeys.add(match[1] ?? match[2]);
  }
}

const missing = [];
const keys = new Set([...htmlKeys, ...jsKeys]);
for (const key of keys) {
  for (const [lang, dict] of [["EN", EN], ["JA", JA]]) {
    if (!Object.hasOwn(dict, key)) missing.push(`${lang}: ${key}`);
  }
  if (!htmlKeys.has(key) && !Object.hasOwn(VI_EXTRA, key)) missing.push(`VI: ${key}`);
}
assert.deepEqual(missing, [], "Missing translations");
console.log(`PASS i18n: ${keys.size} keys in EN and JA, ${[...jsKeys].filter(key => !htmlKeys.has(key)).length} JS-only keys in VI`);
