import { angleDeg, dist, formatArea, formatLength, nearestPoint, perimeter, polygonArea, snapGrid, snapOrtho, toDxf } from "./minicad-math.js";
import { translatePane } from "./play-ui.js";

const MIN_SCALE = .005, MAX_SCALE = 2, DRAG_PX = 5, SNAP_PX = 10, CLOSE_PX = 14;
const clone = value => JSON.parse(JSON.stringify(value));

export default class MiniCad {
  shapes = [];
  cur = [];
  view = { s: .08, ox: 0, oy: 0 };
  opts = { grid: true, ortho: false, dims: true, unit: "m", step: 500 };
  hover = null;
  #undo = [];
  #redo = [];
  #pointers = new Map();
  #drag = null;
  #dirty = false;
  #sized = false;
  #clearTimer = 0;

  init(pane, { i18n }) {
    this.pane = pane;
    this.i18n = i18n;
    pane.innerHTML = `
      <div class="play-cad" data-play-surface>
        <div class="lab-ctrl play-cad-bar">
          <button type="button" data-act="finish" data-i18n="cad.finish"></button>
          <button type="button" data-act="close" data-i18n="cad.close"></button>
          <button type="button" data-act="undo" data-i18n="cad.undo"></button>
          <button type="button" data-act="redo" data-i18n="cad.redo"></button>
          <button type="button" data-act="clear" data-i18n="cad.clear"></button>
          <button type="button" data-opt="grid" aria-pressed="true" data-i18n="cad.snap"></button>
          <button type="button" data-opt="ortho" aria-pressed="false" data-i18n="cad.ortho"></button>
          <button type="button" data-opt="dims" aria-pressed="true" data-i18n="cad.dims"></button>
          <select data-sel="step" aria-label="Grid"><option value="100">100 mm</option><option value="250">250 mm</option><option value="500" selected>500 mm</option><option value="1000">1000 mm</option></select>
          <select data-sel="unit" aria-label="Unit"><option value="m" selected>m</option><option value="mm">mm</option></select>
        </div>
        <div class="play-cad-canvas"><canvas tabindex="0" data-i18n-aria="cad.canvas"></canvas></div>
        <div class="play-cad-readout">
          <span><b data-i18n="cad.total"></b> <output data-r="total">–</output></span>
          <span><b data-i18n="cad.segment"></b> <output data-r="seg">–</output></span>
          <span><b data-i18n="cad.angle"></b> <output data-r="angle">–</output></span>
          <span><b data-i18n="cad.area"></b> <output data-r="area">–</output></span>
        </div>
        <div class="lab-ctrl play-cad-bar">
          <button type="button" data-act="zoomin">+</button>
          <button type="button" data-act="zoomout">−</button>
          <button type="button" data-act="fit" data-i18n="cad.fit"></button>
          <button type="button" data-act="json" data-i18n="cad.json"></button>
          <button type="button" data-act="dxf" data-i18n="cad.dxf"></button>
          <span class="play-cad-status" role="status"></span>
        </div>
        <p class="pccc-info" data-i18n="cad.hint"></p>
      </div>`;
    this.canvas = pane.querySelector("canvas");
    this.wrap = pane.querySelector(".play-cad-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.status = pane.querySelector(".play-cad-status");
    this.out = Object.fromEntries([...pane.querySelectorAll("output[data-r]")].map(o => [o.dataset.r, o]));
    this.#translate();
    this.i18n.onChange(() => this.#translate());

    pane.addEventListener("click", e => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      const opt = e.target.closest("[data-opt]");
      if (act) this.#act(act);
      if (opt) {
        const key = opt.dataset.opt;
        this.opts[key] = !this.opts[key];
        opt.setAttribute("aria-pressed", String(this.opts[key]));
        this.#refresh();
      }
    });
    pane.addEventListener("change", e => {
      const sel = e.target.closest("[data-sel]");
      if (!sel) return;
      this.opts[sel.dataset.sel] = sel.dataset.sel === "step" ? Number(sel.value) : sel.value;
      this.#refresh();
    });
    pane.addEventListener("keydown", e => this.#key(e));
    const c = this.canvas;
    c.addEventListener("pointerdown", e => this.#down(e));
    c.addEventListener("pointermove", e => this.#move(e));
    c.addEventListener("pointerup", e => this.#up(e));
    c.addEventListener("pointercancel", e => this.#pointers.delete(e.pointerId));
    c.addEventListener("pointerleave", () => { if (!this.#pointers.size) { this.hover = null; this.#refresh(); } });
    c.addEventListener("wheel", e => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      this.#zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    this.resizer = new ResizeObserver(() => this.#resize());
    this.resizer.observe(this.wrap);
    this.#resize();
  }

  pause() {}
  resume() { this.#resize(); }

  #translate() {
    translatePane(this.pane, this.i18n);
    this.pane.querySelectorAll("[data-i18n-aria]").forEach(n => n.setAttribute("aria-label", this.i18n.t(n.dataset.i18nAria)));
    this.#refresh();
  }

  #resize() {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    if (!this.#sized) {
      this.#sized = true;
      this.view.ox = 40;
      this.view.oy = h - 40;
    }
    this.#refresh();
  }

  toWorld(sx, sy) { return { x: (sx - this.view.ox) / this.view.s, y: (this.view.oy - sy) / this.view.s }; }
  toScreen(p) { return [this.view.ox + p.x * this.view.s, this.view.oy - p.y * this.view.s]; }

  #zoomAt(sx, sy, factor) {
    const before = this.toWorld(sx, sy);
    this.view.s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, this.view.s * factor));
    this.view.ox = sx - before.x * this.view.s;
    this.view.oy = sy + before.y * this.view.s;
    this.#refresh();
  }

  // Applies Ortho, grid and vertex snapping to a world point.
  #resolve(p) {
    const last = this.cur[this.cur.length - 1];
    if (this.opts.grid) p = snapGrid(p, this.opts.step);
    if (this.opts.ortho && last) return snapOrtho(last, p);
    const all = [...this.shapes.flatMap(s => s.points), ...this.cur];
    return nearestPoint(all, p, SNAP_PX / this.view.s) ?? p;
  }

  #local(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  #down(e) {
    this.canvas.setPointerCapture?.(e.pointerId);
    this.canvas.focus({ preventScroll: true });
    const [x, y] = this.#local(e);
    this.#pointers.set(e.pointerId, { x, y });
    this.#drag = { moved: this.#pointers.size > 1, sx: x, sy: y, pinch: this.#pinchState() };
  }

  #pinchState() {
    if (this.#pointers.size < 2) return null;
    const [a, b] = [...this.#pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }

  #move(e) {
    const [x, y] = this.#local(e);
    const prev = this.#pointers.get(e.pointerId);
    if (!prev) {
      this.hover = this.#resolve(this.toWorld(x, y));
      this.#refresh();
      return;
    }
    if (this.#pointers.size === 1) {
      if (!this.#drag.moved && Math.hypot(x - this.#drag.sx, y - this.#drag.sy) > DRAG_PX) this.#drag.moved = true;
      if (this.#drag.moved) {
        this.view.ox += x - prev.x;
        this.view.oy += y - prev.y;
      }
      this.#pointers.set(e.pointerId, { x, y });
    } else {
      this.#pointers.set(e.pointerId, { x, y });
      const now = this.#pinchState(), old = this.#drag.pinch;
      if (old && old.d > 0) {
        this.view.ox += now.mx - old.mx;
        this.view.oy += now.my - old.my;
        this.#zoomAt(now.mx, now.my, now.d / old.d);
      }
      this.#drag.pinch = now;
    }
    this.#refresh();
  }

  #up(e) {
    const [x, y] = this.#local(e);
    const wasClick = this.#pointers.size === 1 && this.#drag && !this.#drag.moved && e.button === 0;
    this.#pointers.delete(e.pointerId);
    if (this.#drag?.moved && this.#pointers.size === 1) this.#drag.pinch = null;
    if (wasClick) this.#addPoint(this.#resolve(this.toWorld(x, y)), x, y);
  }

  #addPoint(p, sx, sy) {
    const last = this.cur[this.cur.length - 1];
    if (last && dist(last, p) < 1e-6) return;
    this.#push();
    if (this.cur.length >= 3) {
      const [fx, fy] = this.toScreen(this.cur[0]);
      if (Math.hypot(fx - sx, fy - sy) <= CLOSE_PX) {
        this.shapes.push({ points: this.cur, closed: true });
        this.cur = [];
        return this.#refresh();
      }
    }
    this.cur.push(p);
    this.#refresh();
  }

  #push() {
    this.#undo.push(clone({ shapes: this.shapes, cur: this.cur }));
    if (this.#undo.length > 200) this.#undo.shift();
    this.#redo = [];
  }

  #restore(from, to) {
    if (!from.length) return;
    to.push(clone({ shapes: this.shapes, cur: this.cur }));
    ({ shapes: this.shapes, cur: this.cur } = from.pop());
    this.#refresh();
  }

  #act(act) {
    if (act !== "clear") this.#cancelClear();
    switch (act) {
      case "finish": return this.#finish(false);
      case "close": return this.#finish(true);
      case "undo": return this.#restore(this.#undo, this.#redo);
      case "redo": return this.#restore(this.#redo, this.#undo);
      case "clear": return this.#clear();
      case "zoomin": return this.#zoomAt(this.w / 2, this.h / 2, 1.25);
      case "zoomout": return this.#zoomAt(this.w / 2, this.h / 2, .8);
      case "fit": return this.#fit();
      case "json": return this.#copyJson();
      case "dxf": return this.#downloadDxf();
    }
  }

  #finish(close) {
    const min = close ? 3 : 2;
    if (this.cur.length < min) return;
    this.#push();
    this.shapes.push({ points: this.cur, closed: close });
    this.cur = [];
    this.#refresh();
  }

  #clear() {
    const button = this.pane.querySelector('[data-act="clear"]');
    if (!this.#clearTimer) {
      button.textContent = this.i18n.t("cad.clearConfirm");
      this.#clearTimer = setTimeout(() => this.#cancelClear(), 3000);
      return;
    }
    this.#cancelClear();
    if (!this.shapes.length && !this.cur.length) return;
    this.#push();
    this.shapes = [];
    this.cur = [];
    this.#refresh();
  }

  #cancelClear() {
    if (!this.#clearTimer) return;
    clearTimeout(this.#clearTimer);
    this.#clearTimer = 0;
    this.pane.querySelector('[data-act="clear"]').textContent = this.i18n.t("cad.clear");
  }

  #fit() {
    const pts = [...this.shapes.flatMap(s => s.points), ...this.cur];
    if (!pts.length) {
      this.view = { s: .08, ox: 40, oy: this.h - 40 };
      return this.#refresh();
    }
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const pad = 50;
    const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min((this.w - 2 * pad) / Math.max(maxX - minX, 1), (this.h - 2 * pad) / Math.max(maxY - minY, 1))));
    this.view = { s, ox: (this.w - (maxX - minX) * s) / 2 - minX * s, oy: (this.h + (maxY - minY) * s) / 2 + minY * s };
    this.#refresh();
  }

  #exportShapes() {
    return this.cur.length >= 2 ? [...this.shapes, { points: this.cur, closed: false }] : this.shapes;
  }

  #say(key) {
    this.status.textContent = this.i18n.t(key);
  }

  async #copyJson() {
    const data = this.#exportShapes().map(({ points, closed }) => ({ closed, points: points.map(({ x, y }) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]) }));
    try {
      await navigator.clipboard.writeText(JSON.stringify({ unit: "mm", shapes: data }, null, 2));
      this.#say("cad.copied");
    } catch {
      this.#say("cad.copyFailed");
    }
  }

  #downloadDxf() {
    const shapes = this.#exportShapes();
    if (!shapes.length) return this.#say("cad.empty");
    const url = URL.createObjectURL(new Blob([toDxf(shapes)], { type: "application/dxf" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "gianglab-minicad.dxf" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.#say("cad.saved");
  }

  #key(e) {
    if (e.target.tagName === "SELECT") return;
    const k = e.key.toLowerCase();
    const onCanvas = e.target === this.canvas;
    if (k === "enter" && onCanvas) this.#finish(false);
    else if (k === "escape") { this.cur = []; this.#refresh(); }
    else if (k === "f8") { e.preventDefault(); this.pane.querySelector('[data-opt="ortho"]').click(); }
    else if (k === "backspace" && onCanvas && this.cur.length) { this.#push(); this.cur.pop(); this.#refresh(); }
    else if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); this.#act(e.shiftKey ? "redo" : "undo"); }
    else if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); this.#act("redo"); }
    else return;
    if (k !== "f8") e.preventDefault();
  }

  #refresh() {
    if (!this.ctx || this.#dirty) return;
    this.#dirty = true;
    requestAnimationFrame(() => {
      this.#dirty = false;
      this.#draw();
    });
  }

  #draw() {
    if (!this.w) return;
    const { ctx, w, h } = this;
    const css = getComputedStyle(document.documentElement);
    const col = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
    const paper = col("--paper", "#f3efe6"), ink = col("--ink", "#17202b"), line = col("--line", "#cfc9bb"), orange = col("--orange", "#e8590c"), blue = col("--blue", "#1d4ed8"), mono = col("--mono", "monospace");
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);

    const { s, ox, oy } = this.view;
    let step = this.opts.step;
    while (step * s < 10) step *= 2;
    ctx.lineWidth = 1;
    ctx.strokeStyle = line;
    ctx.beginPath();
    const x0 = Math.floor(-ox / s / step) * step, x1 = (w - ox) / s;
    for (let x = x0; x <= x1; x += step) { const px = Math.round(ox + x * s) + .5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
    const y1 = Math.floor(-(h - oy) / s / step) * step, y2 = oy / s;
    for (let y = y1; y <= y2; y += step) { const py = Math.round(oy - y * s) + .5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = .45;
    ctx.beginPath();
    ctx.moveTo(Math.round(ox) + .5, 0); ctx.lineTo(Math.round(ox) + .5, h);
    ctx.moveTo(0, Math.round(oy) + .5); ctx.lineTo(w, Math.round(oy) + .5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.font = `11px ${mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = (a, b) => {
      if (!this.opts.dims) return;
      const [ax, ay] = this.toScreen(a), [bx, by] = this.toScreen(b);
      const text = formatLength(dist(a, b), this.opts.unit);
      const mx = (ax + bx) / 2, my = (ay + by) / 2, tw = ctx.measureText(text).width + 8;
      ctx.fillStyle = paper;
      ctx.fillRect(mx - tw / 2, my - 8, tw, 16);
      ctx.fillStyle = ink;
      ctx.fillText(text, mx, my);
    };
    const path = (pts, closed) => {
      ctx.beginPath();
      pts.forEach((p, i) => { const [px, py] = this.toScreen(p); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      if (closed) ctx.closePath();
    };
    const dots = pts => {
      for (const p of pts) { const [px, py] = this.toScreen(p); ctx.fillRect(px - 3, py - 3, 6, 6); }
    };
    ctx.lineJoin = "round";
    ctx.lineWidth = 2;
    for (const { points, closed } of this.shapes) {
      path(points, closed);
      if (closed) { ctx.fillStyle = blue; ctx.globalAlpha = .1; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = ink;
      dots(points);
      for (let i = 1; i < points.length; i++) label(points[i - 1], points[i]);
      if (closed && points.length > 2) label(points[points.length - 1], points[0]);
    }
    if (this.cur.length) {
      path(this.cur, false);
      ctx.strokeStyle = orange;
      ctx.stroke();
      if (this.hover) {
        const last = this.cur[this.cur.length - 1];
        ctx.setLineDash([6, 4]);
        path([last, this.hover], false);
        ctx.stroke();
        ctx.setLineDash([]);
        label(last, this.hover);
      }
      for (let i = 1; i < this.cur.length; i++) label(this.cur[i - 1], this.cur[i]);
      ctx.fillStyle = orange;
      dots(this.cur);
    }
    if (this.hover) {
      const [hx, hy] = this.toScreen(this.hover);
      ctx.strokeStyle = orange;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx - 5, hy - 5, 10, 10);
    }
    this.#readout();
  }

  #readout() {
    const unit = this.opts.unit;
    let pts, closed = false;
    if (this.cur.length) pts = this.hover ? [...this.cur, this.hover] : this.cur;
    else if (this.shapes.length) ({ points: pts, closed } = this.shapes[this.shapes.length - 1]);
    const set = (key, value) => { this.out[key].textContent = value; };
    if (!pts || pts.length < 2) {
      ["total", "seg", "angle", "area"].forEach(k => set(k, "–"));
      return;
    }
    const n = pts.length;
    set("total", formatLength(perimeter(pts, closed), unit));
    set("seg", formatLength(dist(pts[n - 2], pts[n - 1]), unit));
    set("angle", n >= 3 ? `${angleDeg(pts[n - 3], pts[n - 2], pts[n - 1]).toFixed(1)}°` : "–");
    set("area", n >= 3 ? formatArea(polygonArea(pts)) : "–");
  }
}
