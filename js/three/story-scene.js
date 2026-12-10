// The scroll-driven construction sequence.
import { ORANGE, REDUCED } from "../core/config.js";
import { addLights, addShadowCatcher, fitOnResize, makeRenderer, scheduleDraw, shared, withEdges } from "./three-helpers.js";

export class StoryScene {
  init() {
    const THREE = window.THREE;
    const section = document.getElementById("story"), view = section.querySelector(".story-view"), canvas = document.getElementById("storyCanvas");
    const steps = [...section.querySelectorAll(".story-step")], bar = document.getElementById("storyBar"), count = document.getElementById("storyCount"), hint = section.querySelector(".story-scroll");
    const renderer = makeRenderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 200);
    addLights(scene); addShadowCatcher(scene, 60);
    const { concrete, glass, accent } = shared(), slabMat = shared().slab.clone(); // own copy: slabs turn see-through so the sprinklers show
    const N = 3, SP = 2.2, H = 1.5, FLOORS = 4, off = SP * (N - 1) / 2, TOP = FLOORS * H;
    const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    // Item i of n appears over the phase progress k, one after another.
    const stagger = (k, i, n, spread = .65) => ease((k - i / n * spread) / (1 - spread));
    const box = (w, h, d, mat, x, y, z, edges = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (edges) withEdges(m); else { m.castShadow = true; } scene.add(m); return m; };

    // Phase 1: grid lines with bubbles, like a structural plan.
    const axisMat = new THREE.MeshBasicMaterial({ color: ORANGE }), axes = [], bubbles = [];
    for (let i = 0; i < N; i++) for (const dir of [0, 1]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(dir ? .025 : SP * (N - 1) + 3, .01, dir ? SP * (N - 1) + 3 : .025), axisMat);
      a.position.set(dir ? i * SP - off : 0, .01, dir ? 0 : i * SP - off); scene.add(a); axes.push(a);
      const b = new THREE.Mesh(new THREE.RingGeometry(.2, .26, 32), axisMat); b.rotation.x = -Math.PI / 2;
      b.position.set(dir ? i * SP - off : -off - 1.8, .012, dir ? -off - 1.8 : i * SP - off); scene.add(b); bubbles.push(b);
    }
    // Phase 2-3: columns, beams, slabs per floor.
    const cols = [], beams = [], slabs = [];
    for (let f = 0; f < FLOORS; f++) {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const c = box(.2, H, .2, concrete, i * SP - off, f * H + H / 2, j * SP - off); c.geometry.translate(0, 0, 0); cols.push({ m: c, f, y: f * H }); }
      for (let k = 0; k < N; k++) {
        beams.push({ m: box(SP * (N - 1), .2, .14, concrete, 0, (f + 1) * H - .1, k * SP - off), f });
        beams.push({ m: box(.14, .2, SP * (N - 1), concrete, k * SP - off, (f + 1) * H - .1, 0), f });
      }
      slabs.push({ m: box(SP * (N - 1) + .5, .1, SP * (N - 1) + .5, slabMat, 0, (f + 1) * H + .05, 0), f });
    }
    // Phase 4: sprinkler heads under each slab (one per bay) and a branch pipe.
    const heads = [], pipes = [];
    for (let f = 0; f < FLOORS; f++) {
      pipes.push({ m: box(SP * (N - 1), .08, .08, accent, 0, (f + 1) * H - .32, 0, false), f });
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) {
        const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), accent);
        h.position.set((i + .5) * SP - off, (f + 1) * H - .38, (j + .5) * SP - off); scene.add(h); heads.push({ m: h, f });
      }
    }
    // Phase 5: glass facade.
    const facade = [];
    for (let f = 0; f < FLOORS; f++) for (const [x, z, ry] of [[0, off, 0], [0, -off, 0], [off, 0, 1], [-off, 0, 1]]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(SP * (N - 1), H - .25), glass); g.material.side = THREE.DoubleSide;
      g.position.set(x, f * H + H / 2, z); g.rotation.y = ry * Math.PI / 2; scene.add(g); facade.push({ m: g, f });
    }
    // Pivot columns at their base so they grow upward.
    cols.forEach(c => { c.m.geometry.translate(0, H / 2, 0); c.m.children[0].geometry.translate(0, H / 2, 0); c.m.position.y = c.y; });

    const target = new THREE.Vector3();
    let progress = -1;
    function draw() {
      const r = section.getBoundingClientRect(), span = r.height - innerHeight;
      const p = REDUCED ? 1 : clamp(-r.top / span), phase = k => clamp(p * 5 - k);
      progress = p;
      const show = (m, k) => { m.visible = k > .01; return Math.max(.001, k); }; // hide not-yet-built parts instead of drawing flat slivers
      const k1 = phase(0), k2 = phase(1), k3 = phase(2), k4 = phase(3), k5 = phase(4);
      axes.forEach((a, i) => { const s = show(a, stagger(k1, i, axes.length)); a.scale.set(a.geometry.parameters.width > 1 ? s : 1, 1, a.geometry.parameters.depth > 1 ? s : 1); });
      bubbles.forEach((b, i) => b.scale.setScalar(show(b, stagger(k1, i, bubbles.length))));
      cols.forEach((c, i) => c.m.scale.y = show(c.m, stagger(k2, c.f * N * N + i % (N * N), cols.length)));
      beams.forEach((b, i) => { const s = show(b.m, stagger(k3 * 1.4, i, beams.length)); b.m.scale.set(s, 1, s); });
      slabs.forEach((sl, i) => { const s = stagger(k3 * 1.4 - .4, i, slabs.length); sl.m.visible = s > .01; sl.m.scale.set(Math.max(.001, s), 1, Math.max(.001, s)); });
      pipes.forEach((pp, i) => { const s = stagger(k4, i, pipes.length); pp.m.visible = s > .01; pp.m.scale.x = Math.max(.001, s); });
      heads.forEach((h, i) => { const s = stagger(k4 * 1.2 - .1, i, heads.length); h.m.visible = s > .01; h.m.scale.setScalar(Math.max(.001, s)); });
      slabMat.opacity = .8 - .62 * ease(k4 * 2) * (1 - ease(k5 * 2)) ;
      facade.forEach((g, i) => { const s = stagger(k5, g.f, FLOORS); g.m.visible = s > .01; g.m.scale.y = Math.max(.001, s); });
      // Camera: starts nearly top-down (a plan drawing), then orbits down to a 3/4 view.
      const aspect = camera.aspect, dist = (aspect < 1 ? 26 : 19) + 3 * (1 - k5);
      const elev = THREE.MathUtils.lerp(1.32, .42, ease(p * 1.3)), azim = .55 + p * 1.6;
      target.set(0, THREE.MathUtils.lerp(0, TOP * .45, ease(p * 2)), 0);
      camera.position.set(target.x + dist * Math.cos(elev) * Math.sin(azim), target.y + dist * Math.sin(elev), target.z + dist * Math.cos(elev) * Math.cos(azim));
      camera.lookAt(target);
      renderer.render(scene, camera);
      // Text: one step at a time.
      const idx = Math.min(4, Math.floor(p * 5));
      steps.forEach((st, i) => st.classList.toggle("on", i === idx));
      count.textContent = `0${idx + 1} / 05`; bar.style.width = p * 100 + "%"; hint.style.opacity = p > .04 ? 0 : 1;
    }
    const requestDraw = scheduleDraw(draw);
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestDraw(); }).observe(section);
    addEventListener("scroll", () => { if (visible) requestDraw(); }, { passive: true });
    document.addEventListener("theme3dchange", () => { slabMat.color.copy(shared().slab.color); requestDraw(); });
    fitOnResize(view, renderer, camera, requestDraw);
  }
}
