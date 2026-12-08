/**
 * Логіка сторінки «Про нас» (about.html):
 * динамічний рендеринг тренерів і FAQ з data.json, акордеон та модальний перегляд галереї арени.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const coachesGrid = document.getElementById("coaches-grid");
  const faqList = document.getElementById("faq-list");
  const lightbox = document.getElementById("gallery-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  // Модальна галерея арени
  document.querySelectorAll("[data-lightbox-src]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = btn.dataset.lightboxSrc;
      lightboxImg.alt = btn.dataset.lightboxAlt || "";
      if (lightboxCaption) lightboxCaption.textContent = btn.dataset.lightboxAlt || "";
      lightbox.hidden = false;
      document.body.classList.add("overflow-hidden");
      lightboxClose?.focus();
    });
  });

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.classList.remove("overflow-hidden");
  }

  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  try {
    const data = await window.CyberData.loadAcademyData();
    const { escapeHtml } = window.CyberData;

    if (coachesGrid && Array.isArray(data.coaches)) {
      coachesGrid.innerHTML = data.coaches
        .map(
          (c) => `
          <article class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                  ${escapeHtml(c.nickname)}
                </span>
                <span class="text-xs font-semibold text-violet-600 dark:text-violet-400">${escapeHtml(c.rating)}</span>
              </div>
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">${escapeHtml(c.name)}</h3>
              <p class="text-xs font-semibold text-cyan-600 dark:text-cyan-400 mb-3">${escapeHtml(c.role)}</p>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">${escapeHtml(c.bio)}</p>
            </div>
            <div class="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              ${escapeHtml(c.experience)}
            </div>
          </article>
        `
        )
        .join("");
    }

    if (faqList && Array.isArray(data.faqs)) {
      faqList.innerHTML = data.faqs
        .map(
          (item, index) => `
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden">
            <button
              type="button"
              class="faq-trigger w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
              aria-expanded="${index === 0 ? "true" : "false"}"
              aria-controls="faq-panel-${index}"
            >
              <span>${escapeHtml(item.q)}</span>
              <span class="faq-icon text-cyan-500 text-xl font-bold shrink-0">${index === 0 ? "−" : "+"}</span>
            </button>
            <div id="faq-panel-${index}" class="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed ${index === 0 ? "" : "hidden"}">
              ${escapeHtml(item.a)}
            </div>
          </div>
        `
        )
        .join("");

      faqList.querySelectorAll(".faq-trigger").forEach((btn) => {
        btn.addEventListener("click", () => {
          const expanded = btn.getAttribute("aria-expanded") === "true";
          const panelId = btn.getAttribute("aria-controls");
          const panel = panelId ? document.getElementById(panelId) : null;
          const icon = btn.querySelector(".faq-icon");
          btn.setAttribute("aria-expanded", String(!expanded));
          panel?.classList.toggle("hidden", expanded);
          if (icon) icon.textContent = expanded ? "+" : "−";
        });
      });
    }
  } catch (error) {
    if (coachesGrid) {
      coachesGrid.innerHTML = `<div class="col-span-full rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">Помилка завантаження профілів: ${window.CyberData.escapeHtml(error.message)}</div>`;
    }
  }
});
