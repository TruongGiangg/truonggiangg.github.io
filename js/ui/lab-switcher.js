// Chooses which project the left-hand lab view shows when a tool card on the right is selected.
export class LabSwitcher {
  constructor({ root }) {
    this.root = typeof root === "string" ? document.querySelector(root) : root;
  }

  init() {
    const stage = this.root.querySelector(".lab-view");
    const cards = [...this.root.querySelectorAll(".tool[data-pane]")];
    const panes = [...stage.querySelectorAll(".pane[data-pane]")];
    const show = card => {
      cards.forEach(c => { const on = c === card; c.classList.toggle("active", on); c.setAttribute("aria-pressed", on); });
      panes.forEach(p => { p.hidden = p.dataset.pane !== card.dataset.pane; });
      const pane = panes.find(p => !p.hidden);
      this.root.dispatchEvent(new CustomEvent("labchange", { detail: { pane } }));
    };
    cards.forEach(card => {
      card.addEventListener("click", () => show(card));
      card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(card); } });
    });
  }
}
