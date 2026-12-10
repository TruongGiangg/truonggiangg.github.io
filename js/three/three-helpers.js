// Shared three.js rendering, materials, and draw scheduling.
import { PAL } from "../core/config.js";
import { themeName } from "../core/theme.js";

const THREE = window.THREE;

export function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.outputEncoding = THREE.sRGBEncoding;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c1b0, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(6, 12, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  scene.add(sun);
}
// Materials shared by the scenes so the day/night switch recolors everything at once.
let SHARED = null;
export function shared() {
  if (SHARED) return SHARED;
  const p = PAL[themeName()];
  SHARED = { concrete: new THREE.MeshStandardMaterial({ color: p.concrete, roughness: .85 }),
             edge: new THREE.LineBasicMaterial({ color: p.edge }),
             slab: new THREE.MeshStandardMaterial({ color: p.slab, roughness: .9, transparent: true, opacity: .8 }),
             glass: new THREE.MeshStandardMaterial({ color: p.glass, roughness: .2, metalness: .1, transparent: true, opacity: .5 }),
             accent: new THREE.MeshStandardMaterial({ color: p.accent, emissive: p.accent, emissiveIntensity: .24, roughness: .85 }),
             shadows: [], grids: [] };
  return SHARED;
}
export function addGrid(scene, size, div, opacity) {
  const g = { scene, size, div, opacity, obj: null }; shared().grids.push(g); drawGrid(g); return g;
}
export function drawGrid(g) {
  const p = PAL[themeName()];
  if (g.obj) { g.scene.remove(g.obj); g.obj.geometry.dispose(); g.obj.material.dispose(); }
  g.obj = new THREE.GridHelper(g.size, g.div, p.gridA, p.gridB); g.obj.material.transparent = true; g.obj.material.opacity = g.opacity; g.scene.add(g.obj);
}
export function addShadowCatcher(scene, size) {
  const m = new THREE.ShadowMaterial({ opacity: PAL[themeName()].shadow }); shared().shadows.push(m);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; scene.add(sh);
}
export function applyTheme3D() {
  if (!SHARED) return; const p = PAL[themeName()];
  SHARED.concrete.color.setHex(p.concrete); SHARED.edge.color.setHex(p.edge); SHARED.slab.color.setHex(p.slab);
  SHARED.glass.color.setHex(p.glass); SHARED.accent.color.setHex(p.accent); SHARED.accent.emissive.setHex(p.accent);
  SHARED.shadows.forEach(m => m.opacity = p.shadow); SHARED.grids.forEach(drawGrid);
  document.dispatchEvent(new Event("theme3dchange"));
}
export function withEdges(mesh, mat = shared().edge) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), mat);
  mesh.add(e); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
// Coalesce events into one draw and let damping request another frame when needed.
export function scheduleDraw(frame) {
  let raf = 0;
  return () => {
    if (raf) return;
    raf = requestAnimationFrame(now => { raf = 0; frame(now); });
  };
}
export function fitOnResize(el, renderer, camera, requestDraw) {
  const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); requestDraw(); };
  new ResizeObserver(fit).observe(el); fit();
}
