// The hero model, orbital interaction, and GiangOS monitor.
import { INK } from "../core/config.js";
import { APPS } from "../data/apps.js";
import { addGrid, addLights, addShadowCatcher, makeRenderer, scheduleDraw, shared, withEdges } from "./three-helpers.js";

export class HeroScene {
  #i18n;
  #loader;
  #giangOS;

  constructor({ i18n, loader, giangOS }) {
    this.#i18n = i18n;
    this.#loader = loader;
    this.#giangOS = giangOS;
  }

  init() {
    const i18n = this.#i18n;
    const loader = this.#loader;
    const giangOS = this.#giangOS;
    const THREE = window.THREE;
    const hero = document.getElementById("hero"), canvas = document.getElementById("heroCanvas"), input = document.getElementById("heroInput");
    const renderer = makeRenderer(canvas), scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
    const wide = matchMedia("(min-width: 701px)"), motion = matchMedia("(prefers-reduced-motion: reduce)");
    addLights(scene);

    const controls = new THREE.OrbitControls(camera, input);
    Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: .06, minPolarAngle: .6, maxPolarAngle: 1.35, rotateSpeed: .55 });
    input.style.touchAction = "pan-y";
    // OrbitControls r128 cancels legacy touch events when enabled. Keep native swipes.
    ["touchstart", "touchmove"].forEach(type => {
      input.addEventListener(type, e => e.stopImmediatePropagation(), { capture: true, passive: true });
    });

    addGrid(scene, 40, 40, .35); addShadowCatcher(scene, 40);

    // Building that assembles itself
    const building = new THREE.Group(); building.position.set(3.2, 0, -.4); scene.add(building);
    const { concrete, glass } = shared();
    const N = 3, SP = 1.5, H = 1.15, FLOORS = 4, parts = [];
    const span = SP * (N - 1), off = span / 2;
    const colGeo = new THREE.BoxGeometry(.16, H, .16); colGeo.translate(0, H / 2, 0);
    const addPart = (m, d, axis) => {
      parts.push({ m, d, axis });
      building.add(m);
      m.scale.set(axis === "all" ? .001 : 1, .001, axis === "all" ? .001 : 1);
    };
    for (let f = 0; f < FLOORS; f++) {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const c = withEdges(new THREE.Mesh(colGeo, concrete));
        c.position.set(i * SP - off, f * H, j * SP - off);
        addPart(c, f * .55 + (i + j) * .05, "y");
      }
      const y = (f + 1) * H;
      const slab = withEdges(new THREE.Mesh(new THREE.BoxGeometry(span + .5, .09, span + .5), concrete));
      slab.position.set(0, y, 0); addPart(slab, f * .55 + .35, "all");
      for (let k = 0; k < N; k++) {
        [[new THREE.BoxGeometry(span, .14, .12), 0, k * SP - off], [new THREE.BoxGeometry(.12, .14, span), k * SP - off, 0]].forEach(([g, x, z]) => {
          const b = withEdges(new THREE.Mesh(g, concrete)); b.position.set(x, y - .1, z); addPart(b, f * .55 + .25, "all");
        });
      }
      if (f < FLOORS - 1) {
        const g = new THREE.Mesh(new THREE.BoxGeometry(span - .1, H - .22, .03), glass); g.position.set(0, f * H + H / 2, off); addPart(g, f * .55 + .5, "y");
      }
    }

    // Monitor with a live desktop texture
    const monitor = new THREE.Group(); monitor.position.set(-2.6, 0, .6); monitor.rotation.y = .45; scene.add(monitor);
    const dark = new THREE.MeshStandardMaterial({ color: INK, roughness: .5 }), monEdge = new THREE.LineBasicMaterial({ color: 0x3b4654 });
    const base = withEdges(new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .8), dark), monEdge); base.position.y = .04; monitor.add(base);
    const neck = withEdges(new THREE.Mesh(new THREE.BoxGeometry(.18, 1.3, .12), dark), monEdge); neck.position.set(0, .7, -.15); monitor.add(neck);
    const bodyM = withEdges(new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, .14), dark), monEdge); bodyM.position.set(0, 2.25, 0); monitor.add(bodyM);
    const tex = new THREE.CanvasTexture(drawDesktop()); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(0, 2.25, .075); monitor.add(screen);
    // Repaint the screen texture once app icons have loaded.
    Promise.all(APPS.filter(a => a.icon).map(a => new Promise(res => { const im = new Image(); im.onload = () => res([a.id, im]); im.onerror = () => res(null); im.src = a.icon; })))
      .then(list => { tex.image = drawDesktop(Object.fromEntries(list.filter(Boolean))); tex.needsUpdate = true; requestDraw(); });

    function drawDesktop(imgs = {}) {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 590; const x = c.getContext("2d");
      const g = x.createLinearGradient(0, 0, 1024, 590); g.addColorStop(0, "#173a63"); g.addColorStop(1, "#0c1f38"); x.fillStyle = g; x.fillRect(0, 0, 1024, 590);
      const rg = x.createRadialGradient(780, 90, 10, 780, 90, 420); rg.addColorStop(0, "rgba(232,89,12,.45)"); rg.addColorStop(1, "rgba(232,89,12,0)"); x.fillStyle = rg; x.fillRect(0, 0, 1024, 590);
      x.strokeStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 1024; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 590); x.stroke(); } for (let j = 0; j < 590; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); }
      x.font = "600 13px 'IBM Plex Sans', sans-serif"; x.textAlign = "center";
      APPS.forEach((a, k) => {
        const ix = 56, iy = 18 + k * 84;
        if (imgs[a.id]) x.drawImage(imgs[a.id], ix - 24, iy, 48, 48); else { x.fillStyle = a.color || "#555"; x.fillRect(ix - 24, iy, 48, 48); }
        x.fillStyle = "#fff"; x.fillText(a.name.length > 14 ? a.name.slice(0, 13) + "…" : a.name, ix, iy + 64);
      });
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(214, 74, 640, 400);
      x.fillStyle = "#f7f8fa"; x.fillRect(206, 64, 640, 400); x.fillStyle = "#e9ecf1"; x.fillRect(206, 64, 640, 34);
      x.fillStyle = "#222"; x.textAlign = "left"; x.font = "500 15px 'IBM Plex Sans', sans-serif"; x.fillText("Session Porter", 224, 87);
      x.fillStyle = "#e3f0e6"; x.fillRect(226, 116, 180, 320); x.fillStyle = "#dfe4ec"; for (let r = 0; r < 6; r++) x.fillRect(426, 120 + r * 50, 400, 34);
      x.fillStyle = "#1a7f37"; x.fillRect(706, 410, 120, 34);
      x.fillStyle = "rgba(14,22,36,.9)"; x.fillRect(0, 550, 1024, 40);
      x.fillStyle = "#fff"; x.font = "700 18px 'IBM Plex Sans Condensed', sans-serif"; x.fillText("GiangLab", 18, 576);
      x.fillStyle = "#e8590c"; x.fillRect(150, 586, 110, 3);
      return c;
    }

    // Hover + click on objects
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    const go = id => document.getElementById(id).scrollIntoView({ behavior: motion.matches ? "instant" : "smooth" });
    const targets = [{ group: monitor, go: () => { go("products"); giangOS.openApp("porter"); } },
                     { group: building, go: () => go("autodesk") }];
    let hover = null, down = null, canPick = false, mx = 0;
    const pick = e => {
      if (!canPick) return null;
      const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ptr, camera);
      return targets.find(t => ray.intersectObject(t.group, true).length) || null;
    };
    input.addEventListener("pointermove", e => {
      mx = e.clientX / innerWidth - .5; hover = pick(e);
      input.style.cursor = hover ? "pointer" : "grab"; requestDraw();
    });
    input.addEventListener("pointerleave", () => { hover = null; mx = 0; requestDraw(); });
    input.addEventListener("pointerdown", e => down = [e.clientX, e.clientY]);
    input.addEventListener("pointercancel", () => down = null);
    input.addEventListener("pointerup", e => {
      const start = down; down = null;
      if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
      const t = pick(e); if (t) t.go();
    });

    const callouts = [[document.getElementById("coScreen"), new THREE.Vector3(-1.2, 3.5, .1), monitor], [document.getElementById("coModel"), new THREE.Vector3(0, FLOORS * H + .1, 0), building]];
    const orbitPosition = new THREE.Vector3(), orbitTarget = new THREE.Vector3();
    const v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), big = new THREE.Vector3(1.04, 1.04, 1.04);
    const clamp = x => Math.min(1, Math.max(0, x));
    const mix = THREE.MathUtils.lerp;
    let t0 = null, lost = false, width = 0, height = 0, pixelRatio = 0, restoreOrbit = true;
    const requestDraw = scheduleDraw(draw);

    function syncMode(resetOrbit = false) {
      hero.classList.toggle("hero-interactive", !lost);
      hero.classList.toggle("no-webgl", lost);
      if (resetOrbit) {
        // Leave room for desktop text on the left and mobile text below.
        orbitPosition.set(wide.matches ? 11 : 15, wide.matches ? 9.5 : 11, 17);
        orbitTarget.set(wide.matches ? -2.2 : .3, wide.matches ? 1.2 : -3.2, 0);
        restoreOrbit = true;
      }
      controls.enableRotate = wide.matches;
      requestDraw();
    }

    function placeLabel(el, point, object, bounds, shown) {
      el.classList.toggle("on", shown);
      if (!shown) return;
      v.copy(point); object.localToWorld(v); v.project(camera);
      const x = (v.x + 1) / 2 * width - bounds.left;
      const y = (1 - v.y) / 2 * height - bounds.top;
      el.style.transform = `translate(${x}px,${y}px)`;
      if (el.id) el.classList.toggle("flip", x > bounds.width - 300);
    }

    function draw(now) {
      if (lost) return;
      const heroRect = hero.getBoundingClientRect();
      const viewportHeight = document.documentElement.clientHeight;
      const interactive = heroRect.bottom > 58;
      const opacity = heroRect.bottom <= 0 || heroRect.top >= viewportHeight ? 0 : 1;
      canPick = interactive;
      controls.enabled = interactive && wide.matches;
      if (!interactive) { hover = null; mx = 0; restoreOrbit = true; }
      canvas.style.opacity = opacity;
      callouts.forEach(([el]) => { if (!interactive) el.classList.remove("on"); });
      if (!opacity) return;

      const canvasRect = canvas.getBoundingClientRect();
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (w !== width || h !== height || dpr !== pixelRatio) {
        width = w; height = h; pixelRatio = dpr;
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      }
      camera.aspect = w / h;
      camera.clearViewOffset();
      if (interactive) {
        if (restoreOrbit) {
          camera.position.copy(orbitPosition); controls.target.copy(orbitTarget); restoreOrbit = false;
        }
        controls.update();
        orbitPosition.copy(camera.position); orbitTarget.copy(controls.target);
      } else {
        camera.position.copy(orbitPosition);
        camera.lookAt(orbitTarget);
      }

      const t = motion.matches ? 99 : t0 === null ? 0 : (now - t0) / 1000;
      const assembly = !interactive ? 99 : t;
      parts.forEach(p => {
        const k = clamp((assembly - .2 - p.d) / .45), s = Math.max(.001, 1 - (1 - k) ** 3);
        if (p.axis === "y") p.m.scale.y = s; else p.m.scale.setScalar(s);
      });
      let settling = false;
      targets.forEach(tg => {
        const scale = tg === hover ? big : one;
        tg.group.scale.lerp(scale, motion.matches ? 1 : .15);
        if (tg.group.scale.distanceToSquared(scale) > .000001) settling = true;
        else tg.group.scale.copy(scale);
      });
      const turn = motion.matches || !interactive ? 0 : mx * .08;
      scene.rotation.y = mix(scene.rotation.y, turn, .05);
      if (Math.abs(turn - scene.rotation.y) > .0002) settling = true;
      else scene.rotation.y = turn;
      renderer.render(scene, camera);

      const origin = { left: heroRect.left - canvasRect.left, top: heroRect.top - canvasRect.top, width: heroRect.width };
      callouts.forEach(([el, p, obj]) => {
        placeLabel(el, p, obj, origin, interactive && t > 2.6);
      });
      if (settling || (interactive && t0 !== null && !motion.matches && t < 2.72)) requestDraw();
    }

    controls.addEventListener("change", requestDraw);
    addEventListener("scroll", requestDraw, { passive: true });
    addEventListener("resize", requestDraw);
    document.addEventListener("theme3dchange", requestDraw);
    i18n.onChange(requestDraw);
    const layout = new ResizeObserver(requestDraw);
    [hero, document.getElementById("os"), document.querySelector("main")].forEach(el => layout.observe(el));
    wide.addEventListener("change", () => syncMode(true));
    motion.addEventListener("change", () => syncMode());
    canvas.addEventListener("webglcontextlost", () => { lost = true; syncMode(); });
    canvas.addEventListener("webglcontextrestored", () => { lost = false; width = 0; syncMode(); });
    loader.onDone(() => { t0 = performance.now(); requestDraw(); });
    syncMode(true);
  }
}
