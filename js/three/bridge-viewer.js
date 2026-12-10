// The interactive bridge model: structure exported from Revit plus illustrative reinforcement generated from it.
import { fitOnResize, scheduleDraw } from "./three-helpers.js";

// Material colours per structural group; "bearing" also covers expansion joints, "road" also covers road markings.
const COLORS = { pile: 0xa7adb3, abut: 0xded9cd, pier: 0xded9cd, girder: 0xe6e1d6, deck: 0xd2ccbe, approach: 0xcbc5b6, road: 0x5d636b, rail: 0x8795a6, slope: 0xb4ad8c, bearing: 0x2f3b4a, paint: 0xf5f5f0, joint: 0x3a3f46 };
const LAYER_OF = { pile: "pile", abut: "abut", pier: "pier", girder: "girder", deck: "deck", approach: "approach", road: "road", paint: "road", rail: "rail", slope: "slope", bearing: "bearing", joint: "bearing" };
const LAYERS = ["pile", "abut", "pier", "girder", "deck", "approach", "road", "bearing", "rail", "slope"];
const SHOW_REBAR = false; // rebar generation is kept but switched off for now
const EDGED = new Set(["pile", "abut", "pier", "girder"]); // blueprint-style outlines on the main structure

export class BridgeViewer {
  #i18n; #started = false; #visible = false; #layers = {}; #structure = []; #pickables = []; #selected = null; #selText = null; #rebarTons = 0; #redraw = () => {};

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const pane = document.querySelector('#labStage [data-pane="bridge"]');
    this.#buildLayerList();
    this.#i18n.onChange(() => this.#renderLabels());
    // Load only when the pane is actually shown: hidden panes never intersect.
    new IntersectionObserver((entries, io) => {
      if (entries.some(e => e.isIntersecting) && !this.#started) { this.#started = true; io.disconnect(); this.#start(pane); }
    }, { rootMargin: "200px" }).observe(pane);
  }

  async #start(pane) {
    const loading = document.getElementById("bridgeLoading");
    try {
      const response = await fetch("data/bridge-model.json");
      if (!response.ok) throw new Error("model HTTP " + response.status);
      this.#build(pane, await response.json());
      loading.classList.add("done");
    } catch (e) { console.warn("Bridge model failed:", e); loading.textContent = this.#i18n.t("pccc.fail"); }
  }

  #build(pane, m) {
    const THREE = window.THREE, canvas = document.getElementById("bridgeCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 1500);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a0, .85));
    const sun = new THREE.DirectionalLight(0xffffff, .85); sun.position.set(60, 120, 80); scene.add(sun);
    const controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: .08, screenSpacePanning: true, minDistance: 8, maxDistance: 700, maxPolarAngle: 1.52 });
    const requestDraw = scheduleDraw(() => { if (!this.#visible) return; controls.update(); renderer.render(scene, camera); });
    controls.addEventListener("change", requestDraw);
    new IntersectionObserver(es => { this.#visible = es[0].isIntersecting; if (this.#visible) requestDraw(); }).observe(pane);
    fitOnResize(pane, renderer, camera, requestDraw);
    this.#redraw = requestDraw;

    // Revit (x, y, z) in cm, Z up  ->  three (x, y = z, z = -y) in metres, centred on the structure.
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    m.parts.forEach(p => { for (let k = 0; k < p.v.length; k += 3) { x0 = Math.min(x0, p.v[k]); x1 = Math.max(x1, p.v[k]); y0 = Math.min(y0, p.v[k + 1]); y1 = Math.max(y1, p.v[k + 1]); } });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const P = (x, y, z) => [(x - cx) / 100, z / 100, -(y - cy) / 100];
    this.#span = (x1 - x0) / 100;
    const add = (name, obj) => { (this.#layers[name] ??= []).push(obj); scene.add(obj); };
    const merge = geos => THREE.BufferGeometryUtils.mergeBufferGeometries(geos);

    // Concrete and other solid parts: one mesh per part so each can be picked and highlighted.
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x1f4e8c, transparent: true, opacity: .45 });
    m.parts.forEach(p => {
      const pos = new Float32Array(p.v.length);
      for (let k = 0; k < p.v.length; k += 3) pos.set(P(p.v[k], p.v[k + 1], p.v[k + 2]), k);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(p.i); g.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: COLORS[p.g], roughness: .85, flatShading: true, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, mat); mesh.userData = { name: p.n, vol: p.vol, group: p.g, base: COLORS[p.g] };
      add(LAYER_OF[p.g], mesh); this.#pickables.push(mesh); this.#structure.push(mesh);
      if (EDGED.has(p.g)) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 35), edgeMat); add(LAYER_OF[p.g], e); }
    });
    // Expansion joints and road markings are thin boxes.
    const quadsBy = {};
    m.boxes.forEach(b => { const q = b.q.map(c => P(...c)); (quadsBy[b.g] ??= []).push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); });
    Object.entries(quadsBy).forEach(([g, pos]) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLORS[g], roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      add(LAYER_OF[g], mesh);
    });
    // Railing posts: one geometry instanced at every post.
    if (m.rail) {
      const r = m.rail, rp = new Float32Array(r.v.length);
      for (let k = 0; k < r.v.length; k += 3) rp.set([(r.v[k] - r.o[0]) / 100, (r.v[k + 2] - r.o[2]) / 100, -(r.v[k + 1] - r.o[1]) / 100], k);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(rp, 3)); g.setIndex(r.i); g.computeVertexNormals();
      const inst = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: COLORS.rail, roughness: .6, flatShading: true, side: THREE.DoubleSide }), r.at.length), o = new THREE.Object3D();
      r.at.forEach((a, i) => { o.position.set(...P(a[0], a[1], a[2])); o.rotation.set(0, a[3] * Math.PI / 180, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
      add("rail", inst);
    }

    // Reinforcement: main bars as thin tubes, stirrups and pile spirals as lines.
    if (SHOW_REBAR) this.#buildRebar(m, P, add, merge);
    const ground = new THREE.GridHelper(220, 44, 0x1f4e8c, 0xb9c4cf); ground.position.y = -5.6; ground.material.transparent = true; ground.material.opacity = .35; scene.add(ground);
    this.#wire({ pane, canvas, camera, controls, requestDraw });
  }

  #buildRebar(m, P, add, merge) {
    const THREE = window.THREE;
    const barGeos = [], up = new THREE.Vector3(0, 1, 0); let steelMm = 0;
    m.rebar.bars.forEach(b => {
      const a = new THREE.Vector3(...P(b[0], b[1], b[2])), c = new THREE.Vector3(...P(b[3], b[4], b[5])), dir = c.clone().sub(a), len = dir.length(); if (len < .05) return;
      const g = new THREE.CylinderGeometry(b[6] / 2000, b[6] / 2000, len, 5, 1, false);
      g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()), new THREE.Vector3(1, 1, 1)));
      barGeos.push(g); steelMm += len * b[6] * b[6] * .00617;
    });
    const rebarMat = new THREE.MeshStandardMaterial({ color: 0xe8590c, emissive: 0xe8590c, emissiveIntensity: .25, roughness: .5 });
    add("rebar", new THREE.Mesh(merge(barGeos), rebarMat));
    const lines = [], seg = (a, b) => lines.push(...a, ...b);
    m.rebar.stir.forEach(([ax, a0, a1, sp, u0, u1, v0, v1, r]) => {
      for (let t = a0; t <= a1 + 1; t += sp) {
        const c = ax === "x" ? [[t, u0, v0], [t, u1, v0], [t, u1, v1], [t, u0, v1]] : ax === "y" ? [[u0, t, v0], [u1, t, v0], [u1, t, v1], [u0, t, v1]] : [[u0, v0, t], [u1, v0, t], [u1, v1, t], [u0, v1, t]];
        for (let k = 0; k < 4; k++) seg(P(...c[k]), P(...c[(k + 1) % 4]));
        steelMm += 2 * ((u1 - u0) + (v1 - v0)) / 100 * r * r * .00617;
      }
    });
    m.rebar.rings.forEach(([rx, ry, z0, z1, sp, rad, r]) => {
      for (let z = z0; z <= z1; z += sp) for (let k = 0; k < 20; k++) { const a = 2 * Math.PI * k / 20, b = 2 * Math.PI * (k + 1) / 20; seg(P(rx + rad * Math.cos(a), ry + rad * Math.sin(a), z), P(rx + rad * Math.cos(b), ry + rad * Math.sin(b), z)); }
      steelMm += 2 * Math.PI * rad / 100 * ((z1 - z0) / sp) * r * r * .00617;
    });
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    add("rebar", new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xf08c00 })));
    this.#rebarTons = steelMm / 1000;

  }
  #span = 100;

  #wire({ canvas, camera, controls, requestDraw }) {
    const THREE = window.THREE, ray = new THREE.Raycaster(), info = document.getElementById("bridgeInfo");
    const setView = name => {
      const L = this.#span, fit = f => f * L / (.573 * Math.max(.5, camera.aspect)); // distance at which the span fills the pane width
      if (name === "top") { camera.position.set(0, fit(1.05), .01); controls.target.set(0, 0, 0); }
      else if (name === "elev") { camera.position.set(0, 8, fit(1.05)); controls.target.set(0, 4, 0); }
      else { camera.position.set(.53 * fit(.8), .36 * fit(.8), .77 * fit(.8)); controls.target.set(0, 3, 0); }
      controls.update(); requestDraw();
      document.querySelectorAll("#bridgeViews button[data-bview]").forEach(b => b.setAttribute("aria-pressed", b.dataset.bview === name));
    };
    document.querySelectorAll("#bridgeViews button[data-bview]").forEach(b => b.addEventListener("click", () => setView(b.dataset.bview)));
    requestAnimationFrame(() => setView("iso")); // after fitOnResize has set the real aspect
    if (canvas.clientWidth < 640) document.getElementById("bridgeBox").open = false;
    document.querySelectorAll("#bridgeLayers input").forEach(cb => cb.addEventListener("change", () => { (this.#layers[cb.dataset.layer] ?? []).forEach(o => { o.visible = cb.checked; }); requestDraw(); }));
    let down = null;
    canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      if (this.#selected) this.#selected.material.emissive.setHex(0);
      const hit = ray.intersectObjects(this.#pickables.filter(o => o.visible), false)[0];
      if (!hit) { this.#selected = null; this.#selText = null; info.textContent = this.#i18n.t("bridge.hint"); requestDraw(); return; }
      this.#selected = hit.object; hit.object.material.emissive.setHex(0x886600);
      const u = hit.object.userData; this.#selText = () => this.#i18n.t("bridge.i.part").replace("{name}", u.name).replace("{vol}", u.vol.toFixed(1));
      info.textContent = this.#selText(); requestDraw();
    });
    this.#renderLabels();
  }

  #buildLayerList() {
    document.getElementById("bridgeLayers").innerHTML = LAYERS.map(l => `<label><input type="checkbox" data-layer="${l}" checked><span data-l="${l}"></span><span class="n" data-n="${l}"></span></label>`).join("");
  }

  #renderLabels() {
    document.querySelectorAll("#bridgeLayers [data-l]").forEach(s => { s.textContent = this.#i18n.t("bridge.l." + s.dataset.l); });
    const tons = document.querySelector('#bridgeLayers [data-n="rebar"]'); if (tons && this.#rebarTons) tons.textContent = "≈" + this.#rebarTons.toFixed(0) + " t";
    if (this.#selText) document.getElementById("bridgeInfo").textContent = this.#selText();
  }
}
