// The interactive PCCC (fire protection) model built from geometry exported from a Revit model.
import { PAL } from "../core/config.js";
import { themeName } from "../core/theme.js";
import { fitOnResize, scheduleDraw } from "./three-helpers.js";

const SIZE_COLORS = { small: 0x3b79c4, mid: 0x2f9e8f, main: 0xe8590c }; // pipe colour by nominal diameter
const LAYERS = ["walls", "ground", "grids", "doors", "pipes", "fittings", "sprinklers", "hose", "valves"];
const sizeGroup = dn => (dn <= 40 ? "small" : dn <= 80 ? "mid" : "main");

export class PcccViewer {
  #i18n; #started = false; #visible = false;
  #layers = {}; #pipeMesh; #pipeData = []; #sprMesh; #sprData = []; #pickables = []; #selected = null; #selText = null;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const stage = document.querySelector("#labStage [data-pane=\"pccc\"]");
    this.#buildLegendAndLayers();
    this.#i18n.onChange(() => this.#renderLabels());
    // Load the model only when the panel nears the viewport: it is ~100 KB of JSON plus geometry building.
    new IntersectionObserver((entries, io) => {
      if (entries.some(e => e.isIntersecting) && !this.#started) { this.#started = true; io.disconnect(); this.#start(stage); }
    }, { rootMargin: "300px" }).observe(stage);
  }

  async #start(stage) {
    try {
      const response = await fetch("data/pccc-model.json");
      if (!response.ok) throw new Error("model HTTP " + response.status);
      this.#build(stage, await response.json());
      document.getElementById("pcccLoading").classList.add("done");
    } catch (e) {
      console.warn("PCCC model failed:", e);
      document.getElementById("pcccLoading").textContent = this.#i18n.t("pccc.fail");
    }
  }

  #build(stage, m) {
    const THREE = window.THREE, canvas = document.getElementById("pcccCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .5, 700);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c1b0, .75));
    const sun = new THREE.DirectionalLight(0xffffff, .7); sun.position.set(30, 60, 25); scene.add(sun);
    const controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: .08, screenSpacePanning: true, minDistance: 12, maxDistance: 210, maxPolarAngle: 1.5 });
    const frame = () => { if (!this.#visible) return; controls.update(); renderer.render(scene, camera); };
    const requestDraw = scheduleDraw(frame);
    controls.addEventListener("change", requestDraw);
    new IntersectionObserver(es => { this.#visible = es[0].isIntersecting; if (this.#visible) requestDraw(); }).observe(stage);
    fitOnResize(stage, renderer, camera, requestDraw);

    const merge = geos => THREE.BufferGeometryUtils.mergeBufferGeometries(geos);
    const V = a => new THREE.Vector3(a[0], a[1], a[2]);
    const up = new THREE.Vector3(0, 1, 0);
    // A cylinder (or cone) from a to b, radius ra at a and rb at b, as a ready-transformed geometry.
    const segment = (a, b, ra, rb) => {
      const dir = b.clone().sub(a), len = dir.length();
      const g = new THREE.CylinderGeometry(rb, ra, len, 10, 1, false);
      g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()), new THREE.Vector3(1, 1, 1)));
      return g;
    };
    const pal = () => PAL[themeName()];
    const odOf = dn => (m.od[String(dn)] ?? dn * 1.1) / 2000; // outer radius in metres
    const wallMat = new THREE.MeshStandardMaterial({ color: pal().concrete, roughness: .9, transparent: true, opacity: .42, depthWrite: false });
    const edgeMat = new THREE.LineBasicMaterial({ color: pal().edge, transparent: true, opacity: .55 });
    const groundColor = () => (themeName() === "day" ? 0xa9a496 : pal().slab); // asphalt: darker than the paper so the plan reads
    const groundMat = new THREE.MeshStandardMaterial({ color: groundColor(), roughness: 1 });
    const gridMat = new THREE.LineBasicMaterial({ color: pal().edge, transparent: true, opacity: .8 });
    const add = (name, obj) => { (this.#layers[name] ??= []).push(obj); scene.add(obj); };

    // Walls: one merged mesh, drawn translucent so the pipework above stays visible.
    const wallGeos = m.walls.map(w => {
      const a = V(w.a), b = V(w.b), len = a.distanceTo(b);
      const g = new THREE.BoxGeometry(len, w.h, w.w);
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a.x + b.x) / 2, w.h / 2, (a.z + b.z) / 2), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-(b.z - a.z), b.x - a.x)), new THREE.Vector3(1, 1, 1)));
      return g;
    });
    const wallGeo = merge(wallGeos);
    add("walls", new THREE.Mesh(wallGeo, wallMat));
    add("walls", new THREE.LineSegments(new THREE.EdgesGeometry(wallGeo, 30), edgeMat));

    // Ground slab (the Revit Toposolid): its top outline extruded down to its thickness.
    const loop = m.ground.loops[0].filter((p, i, arr) => i === 0 || p[0] !== arr[i - 1][0] || p[1] !== arr[i - 1][1]);
    const depth = -m.ground.z0;
    const ground = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(loop.map(p => new THREE.Vector2(p[0], -p[1]))), { depth, bevelEnabled: false }), groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -depth - .01; add("ground", ground);

    // Grid lines with numbered bubbles at both ends.
    const bubble = text => {
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
      x.fillStyle = "#f3efe6"; x.strokeStyle = "#1f4e8c"; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fill(); x.stroke();
      x.fillStyle = "#17202b"; x.font = "600 28px 'IBM Plex Mono',monospace"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 32, 34);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(1.9, 1.9, 1); s.renderOrder = 5; return s;
    };
    const gridPts = [];
    m.grids.forEach(g => {
      const a = V(g.a), b = V(g.b), d = b.clone().sub(a).normalize();
      a.y = b.y = .03; gridPts.push(a, b);
      [[a, d.clone().negate()], [b, d]].forEach(([end, dir]) => { const s = bubble(g.n); s.position.copy(end).addScaledVector(dir, 1.6); add("grids", s); });
    });
    add("grids", new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPts), gridMat));

    // Doors: a slab slightly thicker than the wall so it reads on the façade (wall openings are not cut).
    const doorGeos = m.doors.map(d => {
      const g = new THREE.BoxGeometry(d.w, d.h, d.t + .08);
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(d.p[0], d.h / 2, d.p[2]), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-d.hd[1], d.hd[0])), new THREE.Vector3(1, 1, 1)));
      return g;
    });
    add("doors", new THREE.Mesh(merge(doorGeos), new THREE.MeshStandardMaterial({ color: 0xb08a5b, roughness: .8 })));

    // Pipes: one instanced mesh, coloured by nominal diameter, picked by instance id.
    const pipeMat = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .2 });
    this.#pipeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, false), pipeMat, m.pipes.length);
    const tmp = new THREE.Object3D(), col = new THREE.Color();
    m.pipes.forEach((p, i) => {
      const a = V(p.slice(0, 3)), b = V(p.slice(3, 6)), dir = b.clone().sub(a), len = dir.length(), r = odOf(p[6]) * 1.6; // drawn 1.6x so pipes stay visible at building scale
      tmp.position.copy(a).add(b).multiplyScalar(.5); tmp.quaternion.setFromUnitVectors(up, dir.normalize()); tmp.scale.set(r, len, r); tmp.updateMatrix();
      this.#pipeMesh.setMatrixAt(i, tmp.matrix); this.#pipeMesh.setColorAt(i, col.setHex(SIZE_COLORS[sizeGroup(p[6])]));
      this.#pipeData.push({ a, b, dn: p[6], od: m.od[String(p[6])], len, z: (a.y + b.y) / 2, color: SIZE_COLORS[sizeGroup(p[6])] });
    });
    add("pipes", this.#pipeMesh);

    // Fittings (elbow, tee, cross, transition): legs from the fitting origin to each connector, merged into one mesh.
    const fitGeos = [];
    m.fittings.forEach(f => {
      if (!f.p) return; const o = V(f.p);
      if (f.k === "T" && f.c.length === 2) { fitGeos.push(segment(V(f.c[0]), V(f.c[1]), odOf(f.c[0][3]) * 1.15, odOf(f.c[1][3]) * 1.15)); return; }
      let rMax = 0;
      f.c.forEach(c => { const r = odOf(c[3]) * 1.15; rMax = Math.max(rMax, r); fitGeos.push(segment(o, V(c), r, r)); });
      const s = new THREE.SphereGeometry(rMax, 10, 8); s.translate(o.x, o.y, o.z); fitGeos.push(s);
    });
    add("fittings", new THREE.Mesh(merge(fitGeos), new THREE.MeshStandardMaterial({ color: 0x8795a6, roughness: .5, metalness: .4 })));

    // Sprinklers are drawn larger than life (0.12 m) so they read at building scale.
    this.#sprMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe8590c, emissive: 0xe8590c, emissiveIntensity: .25, roughness: .6 }), m.sprinklers.length);
    m.sprinklers.forEach((p, i) => { tmp.position.set(p[0], p[1], p[2]); tmp.quaternion.identity(); tmp.scale.setScalar(.13); tmp.updateMatrix(); this.#sprMesh.setMatrixAt(i, tmp.matrix); this.#sprMesh.setColorAt(i, col.setHex(0xffffff)); this.#sprData.push(p); });
    add("sprinklers", this.#sprMesh);

    // Hose cabinets and alarm valves: boxes from their bounding boxes.
    const boxes = (list, color, kind) => list.forEach(e => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...e.bb), new THREE.MeshStandardMaterial({ color, roughness: .6 }));
      mesh.position.set(...e.c); mesh.userData = { kind, base: color }; this.#pickables.push(mesh); add(kind === "hose" ? "hose" : "valves", mesh);
    });
    boxes(m.hose, 0xd64545, "hose"); boxes(m.valves, 0x1f4e8c, "valve");
    this.#pickables.push(this.#pipeMesh, this.#sprMesh);

    this.#wire({ canvas, camera, controls, requestDraw, scene, wallMat, edgeMat, groundMat, gridMat, m });
  }

  #wire({ canvas, camera, controls, requestDraw, wallMat, edgeMat, groundMat, gridMat, m }) {
    const THREE = window.THREE, ray = new THREE.Raycaster(), info = document.getElementById("pcccInfo");
    const setView = name => {
      const k = Math.max(1, 1.2 / camera.aspect); // pull back on narrow panes so the whole plan fits
      if (name === "top") camera.position.set(0, 105 * k, .01); else camera.position.set(58 * k, 56 * k, 76 * k);
      controls.target.set(0, 1.5, 0); controls.update(); requestDraw();
      document.querySelectorAll(".pccc-views button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === name));
    };
    document.querySelectorAll(".pccc-views button").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
    setView("iso");
    if (canvas.clientWidth < 640) document.querySelector(".pccc-box").open = false; // keep a narrow pane clear for the model

    // Layer toggles.
    document.querySelectorAll("#pcccLayers input").forEach(cb => cb.addEventListener("change", () => {
      (this.#layers[cb.dataset.layer] ?? []).forEach(o => { o.visible = cb.checked; }); if (!cb.checked) this.#clearSelection(); requestDraw();
    }));
    document.addEventListener("theme3dchange", () => {
      const p = PAL[themeName()]; wallMat.color.setHex(p.concrete); edgeMat.color.setHex(p.edge); groundMat.color.setHex(themeName() === "day" ? 0xa9a496 : p.slab); gridMat.color.setHex(p.edge); requestDraw();
    });

    // Click (not drag) to inspect an object.
    let down = null;
    canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      // Boxes by ray; thin pipes and small sprinklers by distance on screen, which is far easier to hit.
      const boxHit = ray.intersectObjects(this.#pickables.filter(o => o.visible && o.isMesh && !o.isInstancedMesh), false)[0];
      const hit = boxHit ?? this.#nearest(e.clientX - r.left, e.clientY - r.top, r, camera);
      this.#clearSelection();
      if (!hit) { info.textContent = this.#i18n.t("pccc.hint"); this.#selText = null; requestDraw(); return; }
      this.#select(hit, info); requestDraw();
    });
    this.#redraw = requestDraw;
    this.#renderLabels();
  }
  #redraw = () => {};

  // Closest sprinkler (within 10 px) or pipe (within 7 px) to the pointer, as a hit-like {object, instanceId}.
  #nearest(px, py, rect, camera) {
    const v = new window.THREE.Vector3(), toScreen = p => { v.copy(p).project(camera); return [(v.x + 1) / 2 * rect.width, (1 - v.y) / 2 * rect.height, v.z]; };
    if (this.#sprMesh.visible) {
      let best = null, bd = 10;
      this.#sprData.forEach((p, i) => { const s = toScreen({ x: p[0], y: p[1], z: p[2] }); const d = Math.hypot(s[0] - px, s[1] - py); if (s[2] < 1 && d < bd) { bd = d; best = i; } });
      if (best !== null) return { object: this.#sprMesh, instanceId: best };
    }
    if (this.#pipeMesh.visible) {
      let best = null, bd = 7;
      this.#pipeData.forEach((p, i) => {
        const a = toScreen(p.a), b = toScreen(p.b); if (a[2] >= 1 || b[2] >= 1) return;
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0;
        const d = Math.hypot(a[0] + t * dx - px, a[1] + t * dy - py); if (d < bd) { bd = d; best = i; }
      });
      if (best !== null) return { object: this.#pipeMesh, instanceId: best };
    }
    return null;
  }

  #clearSelection() {
    const s = this.#selected; if (!s) return;
    if (s.mesh === this.#pipeMesh) { this.#pipeMesh.setColorAt(s.id, new window.THREE.Color(this.#pipeData[s.id].color)); this.#pipeMesh.instanceColor.needsUpdate = true; }
    else if (s.mesh === this.#sprMesh) { this.#sprMesh.setColorAt(s.id, new window.THREE.Color(0xffffff)); this.#sprMesh.instanceColor.needsUpdate = true; }
    else s.mesh.material.emissive.setHex(0);
    this.#selected = null;
  }

  #select(hit, info) {
    const THREE = window.THREE, mesh = hit.object, id = hit.instanceId, f = (n, d = 2) => n.toFixed(d);
    this.#selected = { mesh, id };
    if (mesh === this.#pipeMesh) {
      const d = this.#pipeData[id]; this.#pipeMesh.setColorAt(id, new THREE.Color(0xfff1a8)); this.#pipeMesh.instanceColor.needsUpdate = true;
      this.#selText = () => this.#i18n.t("pccc.i.pipe").replace("{dn}", d.dn).replace("{od}", d.od).replace("{len}", f(d.len)).replace("{z}", f(d.z));
    } else if (mesh === this.#sprMesh) {
      const p = this.#sprData[id];
      this.#sprMesh.setColorAt(id, new THREE.Color(0xfff1a8)); this.#sprMesh.instanceColor.needsUpdate = true;
      this.#selText = () => this.#i18n.t("pccc.i.spr").replace("{n}", id + 1).replace("{z}", f(p[1]));
    } else {
      mesh.material.emissive.setHex(0x886600);
      this.#selText = () => this.#i18n.t(mesh.userData.kind === "hose" ? "pccc.i.hose" : "pccc.i.valve");
    }
    info.textContent = this.#selText();
  }

  #buildLegendAndLayers() {
    const box = document.getElementById("pcccLayers");
    box.innerHTML = LAYERS.map(l => `<label><input type="checkbox" data-layer="${l}" checked><span data-l="${l}"></span><span class="n" data-n="${l}"></span></label>`).join("");
    document.getElementById("pcccLegend").innerHTML = `<div><i style="background:#3b79c4"></i>DN25–40</div><div><i style="background:#2f9e8f"></i>DN50–80</div><div><i style="background:#e8590c"></i>DN100</div><div data-note></div>`;
  }

  #renderLabels() {
    document.querySelectorAll("#pcccLayers [data-l]").forEach(s => { s.textContent = this.#i18n.t("pccc.l." + s.dataset.l); });
    const counts = { walls: 256, ground: 1, grids: 13, doors: 59, pipes: 557, fittings: 460, sprinklers: 188, hose: 7, valves: 2 };
    document.querySelectorAll("#pcccLayers [data-n]").forEach(s => { s.textContent = counts[s.dataset.n]; });
    const note = document.querySelector("#pcccLegend [data-note]"); if (note) note.textContent = this.#i18n.t("pccc.note");
    if (this.#selText) document.getElementById("pcccInfo").textContent = this.#selText();
  }
}
