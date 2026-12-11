// "Hire me" request form: composes an email on the visitor's own device; nothing is sent by the page itself.
export class HireDialog {
  #i18n;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const dialog = document.getElementById("hireDialog");
    const form = document.getElementById("hireForm");
    const status = document.getElementById("hireStatus");
    const address = document.querySelector("a[data-mail]").getAttribute("href").split("?")[0].replace("mailto:", "");
    const t = key => this.#i18n.t(key);
    const setStatus = (key, vars = {}) => {
      status.dataset.key = key;
      status.textContent = Object.entries(vars).reduce((text, [name, value]) => text.replace(`{${name}}`, value), t(key));
    };

    const compose = () => {
      const data = new FormData(form);
      const line = (labelKey, value) => value.trim() ? `${t(labelKey)}: ${value.trim()}` : "";
      const type = t(`hire.o.${data.get("type")}`);
      const body = [
        line("hire.type", type),
        line("hire.soft", data.get("soft") ?? ""),
        line("hire.when", data.get("when") ?? ""),
        line("hire.name", data.get("name") ?? ""),
        line("hire.contact", data.get("contact") ?? ""),
        "",
        `${t("hire.what")}:`,
        String(data.get("what") ?? "").trim()
      ].filter((text, index) => text || index === 5).join("\r\n");
      return { subject: `${t("mail.subject")}: ${type}`, body };
    };
    const valid = () => {
      if (form.checkValidity()) return true;
      form.reportValidity();
      return false;
    };

    document.querySelectorAll("[data-open-hire]").forEach(trigger => trigger.addEventListener("click", event => {
      event.preventDefault();
      setStatus("hire.note");
      dialog.showModal();
      document.documentElement.classList.add("has-dialog");
    }));
    // Play the closing animation first; Esc is intercepted so it animates too.
    const closeAnimated = () => {
      if (!dialog.open || dialog.classList.contains("closing")) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { dialog.close(); return; }
      dialog.classList.add("closing");
      dialog.addEventListener("animationend", () => { dialog.classList.remove("closing"); dialog.close(); }, { once: true });
    };
    dialog.addEventListener("close", () => document.documentElement.classList.remove("has-dialog"));
    dialog.addEventListener("cancel", event => { event.preventDefault(); closeAnimated(); });
    dialog.addEventListener("click", event => { if (event.target === dialog) closeAnimated(); });
    dialog.querySelectorAll("[data-close-hire]").forEach(button => button.addEventListener("click", closeAnimated));

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!valid()) return;
      const { subject, body } = compose();
      location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus("hire.opened", { mail: address });
    });
    document.getElementById("hireCopy").addEventListener("click", async () => {
      if (!valid()) return;
      try {
        await navigator.clipboard.writeText(`${compose().body}`);
        setStatus("hire.copied", { mail: address });
      } catch {
        setStatus("hire.copyFailed", { mail: address });
      }
    });
    // Keep the status line in the current language when the visitor switches language.
    this.#i18n.onChange(() => { if (status.dataset.key) setStatus(status.dataset.key, { mail: address }); });
  }
}
