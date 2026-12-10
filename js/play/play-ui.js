export function translatePane(pane, i18n) {
  pane.querySelectorAll("[data-i18n]").forEach(node => {
    node.textContent = i18n.t(node.dataset.i18n);
  });
}

export function readBest(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveBest(key, score) {
  try {
    localStorage.setItem(key, String(score));
  } catch {
    // The in-memory best still works when storage is unavailable.
  }
}
