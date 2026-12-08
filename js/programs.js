/**
 * Логіка сторінки програм тренувань (programs.html):
 * фільтрація за дисципліною, рівнем, форматом, пошук та модальне вікно деталей.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("programs-grid");
  const countEl = document.getElementById("programs-count");
  const disciplineSelect = document.getElementById("filter-discipline");
  const levelSelect = document.getElementById("filter-level");
  const formatSelect = document.getElementById("filter-format");
  const searchInput = document.getElementById("filter-search");
  const resetBtn = document.getElementById("filter-reset");

  const modal = document.getElementById("program-modal");
  const modalTitle = document.getElementById("modal-program-title");
  const modalBody = document.getElementById("modal-program-body");
  const modalCloseBtn = document.getElementById("modal-close-btn");

  let allPrograms = [];
  let coachesMap = new Map();

  function openModal(program) {
    if (!modal || !modalTitle || !modalBody) return;
    const { escapeHtml } = window.CyberData;
    const coach = coachesMap.get(program.coachId);

    modalTitle.textContent = program.title;
    modalBody.innerHTML = `
      <div class="space-y-4">
        <img src="${escapeHtml(program.image)}" alt="${escapeHtml(program.title)}" class="w-full h-48 object-cover rounded-xl border border-slate-200 dark:border-slate-700" width="640" height="360" />
        <div class="flex flex-wrap gap-2 text-xs">
          <span class="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold">${escapeHtml(program.disciplineLabel)}</span>
          <span class="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 font-semibold">${escapeHtml(program.levelLabel)}</span>
          <span class="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">${escapeHtml(program.formatLabel)}</span>
        </div>
        <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(program.summary)}</p>
        <div class="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-center text-xs">
          <div><div class="text-slate-500 dark:text-slate-400">Тривалість</div><div class="font-bold text-slate-900 dark:text-white mt-0.5">${program.durationWeeks} тиж.</div></div>
          <div><div class="text-slate-500 dark:text-slate-400">Навантаження</div><div class="font-bold text-slate-900 dark:text-white mt-0.5">${program.hoursPerWeek} год/тиж.</div></div>
          <div><div class="text-slate-500 dark:text-slate-400">Вартість</div><div class="font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">${program.priceUah} грн/міс</div></div>
        </div>
        <div>
          <h4 class="text-sm font-bold text-slate-900 dark:text-white mb-2">Модулі програми:</h4>
          <ul class="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            ${program.curriculum.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>
        ${
          coach
            ? `<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                <span class="font-semibold text-slate-900 dark:text-white">Куратор:</span> ${escapeHtml(coach.name)} («${escapeHtml(coach.nickname)}») — ${escapeHtml(coach.role)} (${escapeHtml(coach.rating)})
              </div>`
            : ""
        }
        <div class="pt-2 flex flex-wrap gap-3 justify-end">
          <a href="contacts.html?program=${encodeURIComponent(program.id)}" class="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            Записатися на тест
          </a>
          <a href="calculator.html?program=${encodeURIComponent(program.id)}" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-semibold shadow hover:opacity-95 transition">
            Розрахувати план у калькуляторі
          </a>
        </div>
      </div>
    `;
    modal.hidden = false;
    document.body.classList.add("overflow-hidden");
    modalCloseBtn?.focus();

    if (window.CyberAnalytics) {
      window.CyberAnalytics.trackEvent("program_modal_open", { programId: program.id });
    }
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("overflow-hidden");
  }

  function renderPrograms() {
    if (!grid) return;
    const { escapeHtml } = window.CyberData;
    const dVal = disciplineSelect?.value || "all";
    const lVal = levelSelect?.value || "all";
    const fVal = formatSelect?.value || "all";
    const qVal = (searchInput?.value || "").trim().toLowerCase();

    const filtered = allPrograms.filter((p) => {
      const matchD = dVal === "all" || p.discipline === dVal;
      const matchL = lVal === "all" || p.level === lVal;
      const matchF = fVal === "all" || p.format === fVal;
      const matchQ =
        !qVal ||
        p.title.toLowerCase().includes(qVal) ||
        p.summary.toLowerCase().includes(qVal) ||
        p.disciplineLabel.toLowerCase().includes(qVal);
      return matchD && matchL && matchF && matchQ;
    });

    if (countEl) {
      countEl.textContent = `Знайдено програм: ${filtered.length} з ${allPrograms.length}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p class="text-slate-700 dark:text-slate-200 font-semibold mb-2">За обраними параметрами програм не знайдено</p>
          <p class="text-sm text-slate-500 dark:text-slate-400 mb-4">Спробуйте скинути фільтри або змінити пошуковий запит.</p>
          <button type="button" id="empty-reset-btn" class="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition">Скинути фільтри</button>
        </div>
      `;
      document.getElementById("empty-reset-btn")?.addEventListener("click", resetFilters);
      return;
    }

    grid.innerHTML = filtered
      .map(
        (p) => `
        <article class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden shadow-sm hover:border-cyan-500/60 transition flex flex-col">
          <div class="relative aspect-video bg-slate-950 overflow-hidden">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" width="640" height="360" loading="lazy" class="w-full h-full object-cover" />
            <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-950/85 text-cyan-300 border border-cyan-500/30">
              ${escapeHtml(p.disciplineLabel)}
            </span>
            <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-950/85 text-violet-300 border border-violet-500/30">
              ${p.hoursPerWeek} год/тиж.
            </span>
          </div>
          <div class="p-5 flex-1 flex flex-col">
            <div class="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">${escapeHtml(p.levelLabel)} · ${escapeHtml(p.formatLabel)}</div>
            <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-2">${escapeHtml(p.title)}</h2>
            <p class="text-sm text-slate-600 dark:text-slate-300 mb-4 flex-1">${escapeHtml(p.summary)}</p>
            <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <span class="text-base font-bold text-cyan-600 dark:text-cyan-400">${p.priceUah} грн/міс</span>
              <div class="flex items-center gap-2">
                <button type="button" data-program-id="${escapeHtml(p.id)}" class="open-program-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  Детальніше
                </button>
                <a href="calculator.html?program=${encodeURIComponent(p.id)}" class="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition">
                  План →
                </a>
              </div>
            </div>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll(".open-program-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = allPrograms.find((p) => p.id === btn.dataset.programId);
        if (target) openModal(target);
      });
    });
  }

  function resetFilters() {
    if (disciplineSelect) disciplineSelect.value = "all";
    if (levelSelect) levelSelect.value = "all";
    if (formatSelect) formatSelect.value = "all";
    if (searchInput) searchInput.value = "";
    renderPrograms();
  }

  modalCloseBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  [disciplineSelect, levelSelect, formatSelect].forEach((el) => {
    el?.addEventListener("change", renderPrograms);
  });
  searchInput?.addEventListener("input", renderPrograms);
  resetBtn?.addEventListener("click", resetFilters);

  try {
    const data = await window.CyberData.loadAcademyData();
    allPrograms = data.programs || [];
    (data.coaches || []).forEach((c) => coachesMap.set(c.id, c));
    renderPrograms();
  } catch (error) {
    if (grid) {
      grid.innerHTML = `<div class="col-span-full rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">Помилка завантаження каталогу: ${window.CyberData.escapeHtml(error.message)}</div>`;
    }
  }
});
