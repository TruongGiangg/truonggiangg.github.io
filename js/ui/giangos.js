// GiangOS icons, windows, taskbar, and clock.
import { APPS } from "../data/apps.js";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));
const glyph = a => a.icon ? `<img src="${a.icon}" alt="">` : `<span style="background:${a.color};display:grid;place-items:center;width:100%;height:100%;color:#fff"><i class="${a.fa}"></i></span>`;

export class GiangOS {
  #i18n;
  #os;
  #wins;
  #tasks;
  #open = new Map();
  #z = 10;
  #cascade = 0;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    this.#os = document.getElementById("os");
    this.#wins = document.getElementById("wins");
    this.#tasks = document.getElementById("tasks");
    const icons = document.getElementById("icons");
    APPS.forEach(a => {
      const b = document.createElement("button");
      b.className = "icon"; b.type = "button";
      b.innerHTML = `<span class="ic">${glyph(a)}</span>${esc(a.name)}`;
      b.addEventListener("click", () => this.openApp(a.id));
      icons.appendChild(b);
    });

    // Re-render open windows in place when the language changes.
    this.#i18n.onChange(() => this.#open.forEach(o => { o.win.querySelector(".body").innerHTML = this.#body(o.app); }));
    document.getElementById("startBtn").addEventListener("click", () => APPS.forEach(a => this.openApp(a.id)));
    const clock = document.getElementById("clock");
    const tick = () => { const d = new Date(), loc = { vi:"vi-VN", en:"en-GB", ja:"ja-JP" }[this.#i18n.lang]; clock.innerHTML = d.toLocaleTimeString(loc, { hour:"2-digit", minute:"2-digit" }) + "<br>" + d.toLocaleDateString(loc); };
    tick(); setInterval(tick, 30000); this.#i18n.onChange(tick);
    if (innerWidth > 700) this.openApp("porter");
  }

  #focus(w) { w.style.zIndex = ++this.#z; this.#open.forEach(o => o.task.classList.toggle("active", o.win === w && !w.classList.contains("min"))); }

  #body(a) {
    const shot = a.shot ? `<div class="shot"><img src="${a.shot}" alt="${esc(a.name)}" loading="lazy"></div>` : `<div class="ph">${esc(this.#i18n.t("win.ph"))} · ${esc(a.name)}<br>1400 × 900</div>`;
    const links = a.links.map(([t, h, c, i]) => `<a class="btn ${c}" href="${h}" ${h.startsWith("#") ? "" : 'target="_blank" rel="noopener"'}><i class="${i}"></i> ${esc(this.#i18n.localize(t))}</a>`).join("");
    return `${shot}<h3>${esc(a.name)} <span class="pill ${a.status[0]}">${esc(this.#i18n.t(a.status[1]))}</span>${a.tags.map(t => `<span class="pill">${esc(t)}</span>`).join("")}</h3><p>${esc(this.#i18n.localize(a.desc))}</p><ul>${a.points.map(p => `<li>${esc(this.#i18n.localize(p))}</li>`).join("")}</ul>${links ? `<div class="acts">${links}</div>` : ""}`;
  }

  openApp(id) {
    const a = APPS.find(x => x.id === id); if (!a) return;
    if (this.#open.has(id)) { const o = this.#open.get(id); o.win.classList.remove("min"); this.#focus(o.win); return; }
    const w = document.createElement("div");
    w.className = "win"; w.setAttribute("role", "dialog"); w.setAttribute("aria-label", a.name);
    w.style.left = Math.min(130 + this.#cascade * 34, Math.max(10, this.#os.clientWidth - 680)) + "px";
    w.style.top = 22 + this.#cascade * 26 + "px"; this.#cascade = (this.#cascade + 1) % 6;
    w.innerHTML = `<div class="tb"><span class="mini" style="background:${a.color || "transparent"}">${a.icon ? `<img src="${a.icon}" alt="">` : `<i class="${a.fa}"></i>`}</span><span class="t">${esc(a.name)}</span><button class="m" type="button" aria-label="${esc(this.#i18n.t("win.min"))}">&#8212;</button><button class="x" type="button" aria-label="${esc(this.#i18n.t("win.close"))}">&#10005;</button></div><div class="body">${this.#body(a)}</div>`;
    this.#wins.appendChild(w);

    const t = document.createElement("button");
    t.className = "task"; t.type = "button";
    t.innerHTML = `${a.icon ? `<img src="${a.icon}" alt="">` : `<i class="${a.fa}" style="color:${a.color}"></i>`}${esc(a.name)}`;
    t.addEventListener("click", () => {
      if (w.classList.contains("min")) { w.classList.remove("min"); this.#focus(w); }
      else if (+w.style.zIndex === this.#z) { w.classList.add("min"); t.classList.remove("active"); }
      else this.#focus(w);
    });
    this.#tasks.appendChild(t);
    this.#open.set(id, { win: w, task: t, app: a });

    w.addEventListener("pointerdown", () => this.#focus(w));
    w.querySelector(".x").addEventListener("click", () => { w.remove(); t.remove(); this.#open.delete(id); });
    w.querySelector(".m").addEventListener("click", e => { e.stopPropagation(); w.classList.add("min"); t.classList.remove("active"); });
    this.#drag(w, w.querySelector(".tb"));
    this.#focus(w);
  }

  #drag(w, handle) {
    let sx, sy, ox, oy, on = false;
    handle.addEventListener("pointerdown", e => {
      if (e.target.closest("button") || innerWidth <= 700) return;
      on = true; sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop; handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", e => {
      if (!on) return;
      w.style.left = Math.min(this.#os.clientWidth - 80, Math.max(-w.offsetWidth + 80, ox + e.clientX - sx)) + "px";
      w.style.top = Math.min(this.#os.clientHeight - 82, Math.max(0, oy + e.clientY - sy)) + "px";
    });
    handle.addEventListener("pointerup", () => on = false);
  }
}
