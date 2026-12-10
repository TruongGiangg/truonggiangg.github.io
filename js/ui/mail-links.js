export class MailLinks {
  #i18n;

  constructor({ i18n }) { this.#i18n = i18n; }

  init() {
    const links = [...document.querySelectorAll("[data-mail]")].map(link => [link, link.href]);
    const update = () => {
      const subject = encodeURIComponent(this.#i18n.t("mail.subject"));
      const body = encodeURIComponent(this.#i18n.t("mail.body"));
      links.forEach(([link, address]) => { link.href = `${address}?subject=${subject}&body=${body}`; });
    };
    update();
    this.#i18n.onChange(update);
  }
}
