// Chooses which project the left-hand lab view shows when a tool card on the right is selected.
export class LabSwitcher {
  init() {
    const stage = document.getElementById("labStage"), cards = [...document.querySelectorAll("#autodesk .tool[data-pane]")];
    const show = card => {
      cards.forEach(c => { const on = c === card; c.classList.toggle("active", on); c.setAttribute("aria-pressed", on); });
      stage.querySelectorAll(".pane").forEach(p => { p.hidden = p.dataset.pane !== card.dataset.pane; });
    };
    cards.forEach(card => {
      card.addEventListener("click", () => show(card));
      card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(card); } });
    });
  }
}
