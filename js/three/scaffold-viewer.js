// Scaffold model: instanced Revit families plus a sampled point cloud of the site.
import { fitOnResize, scheduleDraw } from "./three-helpers.js";

const AWNING = new Set(["Asagao_3D", "AsagaoCorner_3D", "Hariwaku_ashiba"]);
const LAYERS = ["frame", "awning", "cloud"];
// Revit shows these colours as view overrides, so the material colours in the model are plain greys: match the Revit view here.
const FAMILY_COLOR = { N28_KhungDung: 0xf2d600, N28_SkyGuard: 0xf2d600, N28_LanCan: 0xf2d600, N28_Guard_Tube: 0xf2d600, N28_Guard_Collar: 0xf2d600, N28_ChanKich_DieuChinh: 0x555555,
  N28_GiangCheo: 0x22cc22, N28_VanSan: 0x3a3a3a, N28_VanSan_DongBoKichThuoc: 0x3a3a3a, N28_BracketFrame_A3017: 0x2b2b2b, N28_Guard_Net: 0x2f8f4f, N28_Guard_ToeBoard: 0x3a3a3a,
  Asagao_3D: 0x2f8cf0, AsagaoCorner_3D: 0x2f8cf0, Hariwaku_ashiba: 0x2f8cf0, ScaffoldStaircase: 0x2b2b2b, HangerStage_3D: 0x2b2b2b };

export class ScaffoldViewer {
  #i18n; #started = false; #visible = false; #layers = {}; #pickables = []; #span = 30; #selText = null;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const pane = document.querySelector('#labStage [data-pane="scaffold"]');
    document.getElementById("scafLayers").innerHTML = LAYERS.map(l => `<label><input type="checkbox" data-layer="${l}" checked><span data-l="${l}"></span></label>`).join("");
    this.#i18n.onChange(() => this.#renderLabels());
    this.#renderLabels();
    new IntersectionObserver((entries, io) => {
      if (entries.some(e => e.isIntersecting) && !this.#started) { this.#started = true; io.disconnect(); this.#start(pane); }
    }, { rootMargin: "200px" }).observe(pane);
  }

  async #start(pane) {
    const loading = document.getElementById("scafLoading");
    try {
      const response = await fetch("data/scaffold-model.json");
      if (!response.ok) throw new Error("model HTTP " + response.status);
      this.#build(pane, await response.json());
      loading.classList.add("done");
    } catch (e) { console.warn("Scaffold model failed:", e); loading.textContent = this.#i18n.t("pccc.fail"); }
  }

  #build(pane, m) {
    const THREE = window.THREE, canvas = document.getElementById("scafCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .5, 800);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a0, .95));
    const sun = new THREE.DirectionalLight(0xffffff, .7); sun.position.set(30, 60, 40); scene.add(sun);
    const controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: .08, screenSpacePanning: true, minDistance: 4, maxDistance: 200, maxPolarAngle: 1.55 });
    const requestDraw = scheduleDraw(() => { if (!this.#visible) return; controls.update(); renderer.render(scene, camera); });
    controls.addEventListener("change", requestDraw);
    new IntersectionObserver(es => { this.#visible = es[0].isIntersecting; if (this.#visible) requestDraw(); }).observe(pane);
    fitOnResize(pane, renderer, camera, requestDraw);
    const add = (name, obj) => { (this.#layers[name] ??= []).push(obj); scene.add(obj); };

    // Group every instance by mesh so each mesh is one InstancedMesh (28 draw calls for ~320 members).
    const byMesh = m.meshes.map(() => []);
    m.inst.forEach(i => byMesh[i.m].push(i.t));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, side: THREE.DoubleSide });
    const mtx = new THREE.Matrix4(), box = new THREE.Box3();
    m.meshes.forEach((mesh, n) => {
      const t = byMesh[n]; if (!t.length) return;
      const g = new THREE.BufferGeometry(), pos = new Float32Array(mesh.v.length), col = new Float32Array(mesh.v.length);
      for (let k = 0; k < mesh.v.length; k++) pos[k] = mesh.v[k] / 1000;
      let v0 = 0; const c = new THREE.Color();
      const override = FAMILY_COLOR[m.names[n]];
      mesh.s.forEach(([r, gg, b, count]) => { override !== undefined ? c.setHex(override).convertSRGBToLinear() : c.setRGB(r / 255, gg / 255, b / 255).convertSRGBToLinear(); for (let k = v0; k < v0 + count; k++) col.set([c.r, c.g, c.b], k * 3); v0 += count; });
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(mesh.i); g.computeVertexNormals();
      const inst = new THREE.InstancedMesh(g, mat, t.length);
      t.forEach((a, i) => { // [origin mm (three axes), basis x, y, z]
        mtx.makeBasis(new THREE.Vector3(a[3], a[4], a[5]), new THREE.Vector3(a[6], a[7], a[8]), new THREE.Vector3(a[9], a[10], a[11])).setPosition(a[0] / 1000, a[1] / 1000, a[2] / 1000);
        inst.setMatrixAt(i, mtx); box.expandByPoint(new THREE.Vector3(a[0] / 1000, a[1] / 1000, a[2] / 1000));
      });
      inst.userData = { name: m.names[n], count: t.length };
      add(AWNING.has(m.names[n]) ? "awning" : "frame", inst); this.#pickables.push(inst);
    });

    // Point cloud: sampled points, colour packed as 0xBBGGRR.
    const pg = new THREE.BufferGeometry(), np = m.pc.c.length, pp = new Float32Array(np * 3), pcol = new Float32Array(np * 3), cc = new THREE.Color();
    for (let k = 0; k < np * 3; k++) pp[k] = m.pc.p[k] / 100;
    m.pc.c.forEach((v, k) => { cc.setRGB((v & 255) / 255, ((v >> 8) & 255) / 255, ((v >> 16) & 255) / 255).convertSRGBToLinear(); pcol.set([cc.r, cc.g, cc.b], k * 3); });
    pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pcol, 3));
    add("cloud", new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true })));

    // Centre on the scaffold: look at the middle of its bounding box.
    const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    this.#span = Math.max(size.x, size.z) * 1.6 + 8;
    this.#wire({ canvas, camera, controls, requestDraw, centre });
  }

  #wire({ canvas, camera, controls, requestDraw, centre }) {
    const THREE = window.THREE, ray = new THREE.Raycaster(), info = document.getElementById("scafInfo");
    const setView = name => {
      const L = this.#span, fit = f => f * L / (.573 * Math.max(.5, camera.aspect)), c = centre;
      if (name === "top") camera.position.set(c.x, c.y + fit(1), c.z + .01);
      else if (name === "front") camera.position.set(c.x, c.y, c.z + fit(1));
      else camera.position.set(c.x + .6 * fit(.9), c.y + .5 * fit(.9), c.z + .8 * fit(.9));
      controls.target.copy(c); controls.update(); requestDraw();
      document.querySelectorAll("#scafViews button").forEach(b => b.setAttribute("aria-pressed", b.dataset.sview === name));
    };
    document.querySelectorAll("#scafViews button").forEach(b => b.addEventListener("click", () => setView(b.dataset.sview)));
    requestAnimationFrame(() => setView("iso")); // after fitOnResize has set the real aspect
    if (canvas.clientWidth < 640) document.getElementById("scafBox").open = false;
    document.querySelectorAll("#scafLayers input").forEach(cb => cb.addEventListener("change", () => { (this.#layers[cb.dataset.layer] ?? []).forEach(o => { o.visible = cb.checked; }); requestDraw(); }));
    let down = null;
    canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(this.#pickables.filter(o => o.visible), false)[0];
      if (!hit) { this.#selText = null; info.textContent = this.#i18n.t("scaf.hint"); return; }
      const u = hit.object.userData; this.#selText = () => this.#i18n.t("scaf.i.part").replace("{name}", u.name).replace("{n}", u.count);
      info.textContent = this.#selText();
    });
  }

  #renderLabels() {
    document.querySelectorAll("#scafLayers [data-l]").forEach(s => { s.textContent = this.#i18n.t("scaf.l." + s.dataset.l); });
    if (this.#selText) document.getElementById("scafInfo").textContent = this.#selText();
  }
}
