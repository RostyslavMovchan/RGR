/**
 * Логіка головної сторінки (index.html):
 * асинхронне завантаження дисциплін та відгуків, ініціалізація Swiper.js.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const disciplinesGrid = document.getElementById("disciplines-grid");
  const testimonialsTrack = document.getElementById("testimonials-wrapper");

  try {
    const data = await window.CyberData.loadAcademyData();
    const { escapeHtml } = window.CyberData;

    if (disciplinesGrid && Array.isArray(data.disciplines)) {
      disciplinesGrid.innerHTML = data.disciplines
        .map(
          (d) => `
          <article class="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden shadow-sm hover:border-cyan-500/60 transition-all duration-300 flex flex-col">
            <div class="relative aspect-video overflow-hidden bg-slate-950">
              <img
                src="${escapeHtml(d.image)}"
                alt="${escapeHtml(d.name)} — тренувальний напрямок КіберЛьвів"
                width="640"
                height="360"
                loading="lazy"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span class="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-950/80 text-cyan-300 border border-cyan-500/30">
                ${escapeHtml(d.category)}
              </span>
            </div>
            <div class="p-5 flex-1 flex flex-col">
              <h3 class="text-lg font-bold text-slate-900 dark:text-white mb-2">${escapeHtml(d.name)}</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300 mb-4 flex-1">${escapeHtml(d.description)}</p>
              <div class="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between gap-2">
                <span>Оптимальний баланс: ${d.optimalSplit.matches}/${d.optimalSplit.mechanics}/${d.optimalSplit.vod}%</span>
                <a href="calculator.html?discipline=${encodeURIComponent(d.id)}" class="text-cyan-600 dark:text-cyan-400 font-semibold hover:underline whitespace-nowrap">
                  Розрахувати →
                </a>
              </div>
            </div>
          </article>
        `
        )
        .join("");
    }

    if (testimonialsTrack && Array.isArray(data.testimonials)) {
      testimonialsTrack.innerHTML = data.testimonials
        .map(
          (t) => `
          <div class="swiper-slide h-auto">
            <article class="h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 flex flex-col justify-between shadow-sm">
              <div>
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                    ${escapeHtml(t.result)}
                  </span>
                  <span class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(t.discipline)}</span>
                </div>
                <p class="text-slate-700 dark:text-slate-200 text-sm leading-relaxed mb-5">«${escapeHtml(t.text)}»</p>
              </div>
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-900 dark:text-white">
                ${escapeHtml(t.author)}
              </div>
            </article>
          </div>
        `
        )
        .join("");

      if (typeof Swiper !== "undefined") {
        new Swiper("#testimonials-swiper", {
          slidesPerView: 1,
          spaceBetween: 20,
          loop: true,
          autoplay: { delay: 5500, disableOnInteraction: true },
          pagination: { el: ".swiper-pagination", clickable: true },
          navigation: {
            nextEl: ".swiper-button-next-custom",
            prevEl: ".swiper-button-prev-custom"
          },
          breakpoints: {
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 }
          }
        });
      }
    }
  } catch (error) {
    const fallback = `<div class="col-span-full rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">Не вдалося завантажити дані академії (${window.CyberData.escapeHtml(error.message)}). Запустіть сайт через локальний або хмарний вебсервер.</div>`;
    if (disciplinesGrid) disciplinesGrid.innerHTML = fallback;
    if (testimonialsTrack) testimonialsTrack.innerHTML = "";
  }
});
