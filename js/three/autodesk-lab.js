// The interactive Autodesk frame, grid picking, and exploded view.
import { ORANGE, REDUCED } from "../core/config.js";
import { addGrid, addLights, addShadowCatcher, fitOnResize, makeRenderer, scheduleDraw, shared, withEdges } from "./three-helpers.js";

export class AutodeskLab {
  init() {
    const THREE = window.THREE;
    const view = document.querySelector(".lab-view"), canvas = document.getElementById("labCanvas");
    const renderer = makeRenderer(canvas), scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 100); camera.position.set(8, 7, 9);
    addLights(scene);
    const controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: .06, enablePan: false, minDistance: 6, maxDistance: 22, maxPolarAngle: 1.45 });
    controls.target.set(0, 1, 0);
    let visible = false;
    // Exploded view: lift beams and slabs above the columns, like a Revit exploded view.
    const LIFT = [0, 1.3, 2.7], labels = [...view.querySelectorAll(".lab-label")], v3 = new THREE.Vector3();
    let explode = 0, explodeTo = 0;
    const applyExplode = () => built.children.forEach(m => { m.position.y = m.userData.y + LIFT[m.userData.layer] * explode; });
    const requestDraw = scheduleDraw(() => {
      if (!visible) return;
      if (explode !== explodeTo) {
        explode += Math.sign(explodeTo - explode) * Math.min(Math.abs(explodeTo - explode), REDUCED ? 1 : .06);
        applyExplode(); requestDraw();
      }
      controls.update();
      renderer.render(scene, camera);
      const w = view.clientWidth, h = view.clientHeight;
      labels.forEach((el, layer) => {
        const parts = built.children.filter(m => m.userData.layer === layer);
        el.classList.toggle("on", explode > .6 && parts.length > 0);
        if (!parts.length) return;
        // Anchor each label on the part of that layer furthest to the right on screen.
        let best = null;
        parts.forEach(m => { v3.copy(m.position).project(camera); if (!best || v3.x > best.x) best = v3.clone(); });
        el.style.transform = `translate(${(best.x + 1) / 2 * w}px,${(1 - best.y) / 2 * h}px)`;
      });
    });
    const G = 5, SP = 1.5, H = 2.2, off = (G - 1) * SP / 2;
    addGrid(scene, (G - 1) * SP + 2, (G - 1) * 2 + 2, .5); addShadowCatcher(scene, 30);
    const concrete = shared().concrete, slabMat = shared().slab;
    const nodeIdle = new THREE.MeshStandardMaterial({ color: 0x7d8a99 }), nodeOn = new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: .35 });
    const nodes = [], active = new Set(), built = new THREE.Group(); scene.add(built);
    const key = (i, j) => i + ":" + j, pos = (i, j) => [i * SP - off, j * SP - off];
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const n = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), nodeIdle); const [x, z] = pos(i, j); n.position.set(x, .06, z); n.userData = { i, j }; scene.add(n); nodes.push(n);
    }
    function rebuild() {
      while (built.children.length) { const c = built.children.pop(); c.geometry.dispose(); c.children.forEach(k => k.geometry.dispose()); }
      let beams = 0, slabs = 0;
      active.forEach(k => { const [i, j] = k.split(":").map(Number), [x, z] = pos(i, j); const c = withEdges(new THREE.Mesh(new THREE.BoxGeometry(.22, H, .22), concrete)); c.position.set(x, H / 2, z); c.userData = { layer: 0, y: H / 2 }; built.add(c); });
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        if (!active.has(key(i, j))) continue; const [x, z] = pos(i, j);
        if (active.has(key(i + 1, j))) { const b = withEdges(new THREE.Mesh(new THREE.BoxGeometry(SP, .26, .18), concrete)); b.position.set(x + SP / 2, H - .13, z); b.userData = { layer: 1, y: H - .13 }; built.add(b); beams++; }
        if (active.has(key(i, j + 1))) { const b = withEdges(new THREE.Mesh(new THREE.BoxGeometry(.18, .26, SP), concrete)); b.position.set(x, H - .13, z + SP / 2); b.userData = { layer: 1, y: H - .13 }; built.add(b); beams++; }
        if (active.has(key(i + 1, j)) && active.has(key(i, j + 1)) && active.has(key(i + 1, j + 1))) { const s = withEdges(new THREE.Mesh(new THREE.BoxGeometry(SP - .1, .1, SP - .1), slabMat)); s.position.set(x + SP / 2, H + .05, z + SP / 2); s.userData = { layer: 2, y: H + .05 }; built.add(s); slabs++; }
      }
      nodes.forEach(n => n.material = active.has(key(n.userData.i, n.userData.j)) ? nodeOn : nodeIdle);
      applyExplode();
      document.getElementById("cCol").textContent = active.size; document.getElementById("cBeam").textContent = beams; document.getElementById("cSlab").textContent = slabs;
      requestDraw();
    }
    // Start with an L-shaped frame so the lab is not empty.
    [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[3,2],[3,3],[2,3]].forEach(([i, j]) => active.add(key(i, j)));
    rebuild();
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null, hov = null;
    const hit = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera); return ray.intersectObjects(nodes)[0]?.object || null; };
    canvas.addEventListener("pointerdown", e => down = [e.clientX, e.clientY]);
    canvas.addEventListener("pointerup", e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const n = hit(e); if (!n) return; const k = key(n.userData.i, n.userData.j); active.has(k) ? active.delete(k) : active.add(k); rebuild(); });
    canvas.addEventListener("pointermove", e => {
      const n = hit(e); if (hov === n) return;
      if (hov) hov.scale.setScalar(1); hov = n;
      if (n) n.scale.setScalar(1.7);
      canvas.style.cursor = n ? "pointer" : "grab"; requestDraw();
    });
    canvas.addEventListener("pointerleave", () => { if (hov) hov.scale.setScalar(1); hov = null; requestDraw(); });
    document.getElementById("labFill").addEventListener("click", () => { nodes.forEach(n => active.add(key(n.userData.i, n.userData.j))); rebuild(); });
    document.getElementById("labClear").addEventListener("click", () => { active.clear(); rebuild(); });
    const explodeBtn = document.getElementById("labExplode");
    explodeBtn.addEventListener("click", () => { explodeTo = explodeTo ? 0 : 1; explodeBtn.setAttribute("aria-pressed", explodeTo === 1); requestDraw(); });
    controls.addEventListener("change", requestDraw);
    document.addEventListener("theme3dchange", requestDraw);
    canvas.addEventListener("webglcontextrestored", requestDraw);
    fitOnResize(view, renderer, camera, requestDraw);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) requestDraw(); }).observe(view);
  }
}
