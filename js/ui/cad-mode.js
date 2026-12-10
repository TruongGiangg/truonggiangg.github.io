// The CAD crosshair, selection box, and command panel.
export class CadMode {
  #i18n;

  constructor({ i18n }) {
    this.#i18n = i18n;
  }

  init() {
    const i18n = this.#i18n;
    document.documentElement.classList.add("cad");
    const cur = document.getElementById("cadCur"), xy = cur.querySelector(".xy"), sel = document.getElementById("cadSel"), dim = sel.querySelector("b");
    const log = document.getElementById("cadLog"), inp = document.getElementById("cadIn");
    const PICK = ".btn,.sd-btn,.icon,.task,.tool,.stage,.spec-table tbody tr,.contact-list a,.nav a,.footer-lang button,.theme,.lab-ctrl button,.chips span,.tb-photo";
    let picked = null, mx = 0, my = 0;
    const place = () => {
      if (!picked || !picked.isConnected) { sel.classList.remove("on"); return; }
      const r = picked.getBoundingClientRect(), pad = 4;
      Object.assign(sel.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
      dim.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`; sel.classList.add("on");
    };
    addEventListener("pointermove", e => {
      mx = e.clientX; my = e.clientY;
      cur.style.transform = `translate(${mx}px,${my}px)`;
      xy.textContent = `X ${(mx * 10).toFixed(0)}  Y ${((innerHeight - my) * 10).toFixed(0)}`; // pretend mm, Y up like CAD
      const hit = e.target.closest?.(PICK) || null;
      if (hit !== picked) { picked = hit; place(); }
    }, { passive: true });
    addEventListener("scroll", place, { passive: true });
    document.addEventListener("pointerleave", () => { cur.style.transform = "translate(-99px,-99px)"; picked = null; place(); });

    const go = id => document.getElementById(id).scrollIntoView({ behavior: "smooth" });
    const CMDS = {
      help: () => "PRODUCTS · AUTODESK · SERVICES · ABOUT · CONTACT · FILL · CLEAR · OPEN · VI/EN/JA · TOP",
      products: () => (go("products"), "Đi tới 01 GiangOS"), autodesk: () => (go("autodesk"), "Đi tới 02 Autodesk lab"),
      services: () => (go("services"), "Đi tới 03"), about: () => (go("about"), "Đi tới 04"), contact: () => (go("cta"), "Đi tới liên hệ"),
      top: () => (scrollTo({ top: 0, behavior: "smooth" }), "OK"),
      fill: () => (go("autodesk"), document.getElementById("labFill").click(), "Lưới đã đầy cột"),
      clear: () => (go("autodesk"), document.getElementById("labClear").click(), "Đã xoá cột"),
      open: () => (go("products"), document.getElementById("startBtn").click(), "Mở tất cả app"),
      vi: () => (i18n.set("vi"), "Tiếng Việt"), en: () => (i18n.set("en"), "English"), ja: () => (i18n.set("ja"), "日本語"),
    };
    const ALIAS = { p:"products", ad:"autodesk", sv:"services", a:"about", c:"contact", f:"fill", e:"clear", o:"open", h:"help", "?":"help" };
    const btn = document.getElementById("cadBtn"), panel = document.getElementById("cadCmd");
    const isOpen = () => panel.classList.contains("open");
    const toggle = on => { panel.classList.toggle("open", on); btn.setAttribute("aria-expanded", on); };
    btn.addEventListener("click", () => toggle(!isOpen()));
    const run = name => { const f = CMDS[name]; log.textContent = f ? `${name.toUpperCase()}: ${f()}` : `Unknown command "${name}". Gõ help.`; };
    Object.keys(CMDS).filter(k => k !== "help").forEach(k => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = k.toUpperCase();
      b.addEventListener("click", () => run(k)); document.getElementById("cadList").appendChild(b);
    });
    let buf = "";
    const hint = () => i18n.t("cmd.hint");
    log.textContent = hint(); i18n.onChange(() => { if (!buf) log.textContent = hint(); });
    addEventListener("keydown", e => {
      if (!isOpen() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input,textarea,[contenteditable]")) return;
      if (e.key === "Enter" || e.key === " ") {
        if (!buf) return; e.preventDefault();
        run(ALIAS[buf] || buf); buf = "";
      } else if (e.key === "Escape") { buf = ""; toggle(false); }
      else if (e.key === "Backspace") { buf = buf.slice(0, -1); }
      else if (e.key.length === 1 && /[a-z?]/i.test(e.key) && buf.length < 20) { buf += e.key.toLowerCase(); }
      else return;
      inp.textContent = buf.toUpperCase();
    });
  }
}
