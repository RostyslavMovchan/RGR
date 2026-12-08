/**
 * Логіка сторінки контактів (contacts.html):
 * клієнтська валідація форми за допомогою RegEx, маска телефону (+38 (0XX) XXX-XX-XX),
 * безпечне збереження демонстраційних заявок у localStorage.
 */
document.addEventListener("DOMContentLoaded", () => {
  const DEMO_KEY = "cyberlviv_contact_requests";

  const form = document.getElementById("contact-form");
  const nameEl = document.getElementById("contact-name");
  const emailEl = document.getElementById("contact-email");
  const phoneEl = document.getElementById("contact-phone");
  const disciplineEl = document.getElementById("contact-discipline");
  const messageEl = document.getElementById("contact-message");
  const consentEl = document.getElementById("contact-consent");
  const successBanner = document.getElementById("contact-success");
  const historyList = document.getElementById("contact-history");

  // Регулярні вирази для валідації
  const REGEX_NAME = /^[А-Яа-яІіЇїЄєҐґA-Za-z'’\-\s]{2,50}$/;
  const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const REGEX_UA_PHONE = /^\+38\s?\(0\d{2}\)\s?\d{3}-\d{2}-\d{2}$/;

  function formatUaPhone(rawDigits) {
    let digits = rawDigits.replace(/\D/g, "");
    if (digits.startsWith("380")) {
      digits = digits.slice(2);
    } else if (digits.startsWith("80")) {
      digits = digits.slice(1);
    } else if (!digits.startsWith("0") && digits.length > 0) {
      digits = "0" + digits;
    }
    digits = digits.slice(0, 10);

    if (digits.length === 0) return "";
    let formatted = "+38 (";
    formatted += digits.slice(0, 3);
    if (digits.length >= 3) formatted += ") ";
    if (digits.length > 3) formatted += digits.slice(3, 6);
    if (digits.length > 6) formatted += "-" + digits.slice(6, 8);
    if (digits.length > 8) formatted += "-" + digits.slice(8, 10);
    return formatted;
  }

  phoneEl?.addEventListener("input", (e) => {
    const formatted = formatUaPhone(e.target.value);
    e.target.value = formatted;
  });

  function setFieldError(inputEl, errorId, message) {
    const errEl = document.getElementById(errorId);
    if (!inputEl || !errEl) return;
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      inputEl.classList.add("border-rose-500");
      errEl.textContent = message;
      errEl.classList.remove("hidden");
    } else {
      inputEl.removeAttribute("aria-invalid");
      inputEl.classList.remove("border-rose-500");
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
  }

  function validateForm() {
    let valid = true;

    const nameVal = (nameEl?.value || "").trim();
    if (!REGEX_NAME.test(nameVal)) {
      setFieldError(nameEl, "err-name", "Введіть коректне ім'я або нікнейм (2–50 літер, без цифр та спецсимволів).");
      valid = false;
    } else {
      setFieldError(nameEl, "err-name", "");
    }

    const emailVal = (emailEl?.value || "").trim();
    if (!REGEX_EMAIL.test(emailVal)) {
      setFieldError(emailEl, "err-email", "Введіть коректний e-mail (наприклад, player@lviv.ua).");
      valid = false;
    } else {
      setFieldError(emailEl, "err-email", "");
    }

    const phoneVal = (phoneEl?.value || "").trim();
    if (!REGEX_UA_PHONE.test(phoneVal)) {
      setFieldError(phoneEl, "err-phone", "Введіть український номер у форматі +38 (0XX) XXX-XX-XX.");
      valid = false;
    } else {
      setFieldError(phoneEl, "err-phone", "");
    }

    const msgVal = (messageEl?.value || "").trim();
    if (msgVal.length < 10 || msgVal.length > 600) {
      setFieldError(messageEl, "err-message", "Повідомлення має містити від 10 до 600 символів.");
      valid = false;
    } else {
      setFieldError(messageEl, "err-message", "");
    }

    if (!consentEl?.checked) {
      setFieldError(consentEl, "err-consent", "Підтвердіть ознайомлення з демонстраційним форматом форми.");
      valid = false;
    } else {
      setFieldError(consentEl, "err-consent", "");
    }

    return valid;
  }

  function renderHistory() {
    if (!historyList) return;
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
    } catch (_) {
      items = [];
    }

    if (items.length === 0) {
      historyList.innerHTML = `<p class="text-xs text-slate-500 dark:text-slate-400">Поки що немає збережених демо-заявок.</p>`;
      return;
    }

    historyList.innerHTML = "";
    items
      .slice()
      .reverse()
      .forEach((entry) => {
        const card = document.createElement("div");
        card.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs space-y-1";

        const head = document.createElement("div");
        head.className = "flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-white";
        const nameSpan = document.createElement("span");
        nameSpan.textContent = `${entry.name} (${entry.discipline})`;
        const dateSpan = document.createElement("span");
        dateSpan.className = "text-slate-500 dark:text-slate-400 font-normal";
        dateSpan.textContent = entry.date;
        head.append(nameSpan, dateSpan);

        const meta = document.createElement("div");
        meta.className = "text-slate-600 dark:text-slate-300";
        meta.textContent = `${entry.email} · ${entry.phone}`;

        const msg = document.createElement("p");
        msg.className = "text-slate-500 dark:text-slate-400";
        msg.textContent = entry.message;

        card.append(head, meta, msg);
        historyList.appendChild(card);
      });
  }

  // Підстановка програми з query-параметра
  const params = new URLSearchParams(window.location.search);
  const progParam = params.get("program");
  if (progParam && messageEl && !messageEl.value) {
    messageEl.value = `Цікавить запис на програму «${progParam}» та пробне тренування на арені.`;
  }

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    successBanner?.classList.add("hidden");

    if (!validateForm()) {
      if (window.CyberAnalytics) {
        window.CyberAnalytics.trackEvent("contact_validation_error");
      }
      return;
    }

    const record = {
      name: nameEl.value.trim(),
      email: emailEl.value.trim(),
      phone: phoneEl.value.trim(),
      discipline: disciplineEl?.value || "Загальна консультація",
      message: messageEl.value.trim(),
      date: new Date().toLocaleString("uk-UA")
    };

    try {
      const existing = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
      existing.push(record);
      localStorage.setItem(DEMO_KEY, JSON.stringify(existing.slice(-5)));
    } catch (_) {}

    form.reset();
    renderHistory();
    successBanner?.classList.remove("hidden");

    if (window.CyberAnalytics) {
      window.CyberAnalytics.trackEvent("contact_submit", { discipline: record.discipline });
    }
  });

  renderHistory();
});
