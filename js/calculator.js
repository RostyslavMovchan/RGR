/**
 * Інтерактивний віджет: Калькулятор аналізу ігрового часу та розрахунку плану тренувань.
 * Підтримує сувору валідацію Edge Cases, динамічну візуалізацію через Chart.js,
 * генерацію 7-денного плану тренувань, збереження в localStorage та експорт у файл.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const STORAGE_KEY = "cyberlviv_saved_plan_v1";

  const form = document.getElementById("calc-form");
  const errorBox = document.getElementById("calc-error-box");
  const warningBox = document.getElementById("calc-warning-box");
  const resultsEmpty = document.getElementById("calc-results-empty");
  const resultsContent = document.getElementById("calc-results-content");

  const disciplineEl = document.getElementById("calc-discipline");
  const levelEl = document.getElementById("calc-level");
  const matchesEl = document.getElementById("calc-matches");
  const mechanicsEl = document.getElementById("calc-mechanics");
  const vodEl = document.getElementById("calc-vod");
  const sleepEl = document.getElementById("calc-sleep");
  const targetHoursEl = document.getElementById("calc-target-hours");
  const intensityEl = document.getElementById("calc-intensity");

  const scoreValueEl = document.getElementById("res-score");
  const totalHoursEl = document.getElementById("res-total-hours");
  const burnoutEl = document.getElementById("res-burnout");
  const etaWeeksEl = document.getElementById("res-eta-weeks");
  const diagnosisEl = document.getElementById("res-diagnosis");
  const scheduleBodyEl = document.getElementById("res-schedule-body");

  const saveBtn = document.getElementById("btn-save-plan");
  const exportBtn = document.getElementById("btn-export-plan");
  const resetBtn = document.getElementById("btn-reset-calc");
  const statusBanner = document.getElementById("calc-status-banner");

  let academyData = null;
  let splitChart = null;
  let compareChart = null;
  let lastPlan = null;

  const DAYS = ["Понеділок", "Вівторок", "Середа", "Четвер", "П'ятниця", "Субота", "Неділя"];

  const LEVEL_MULTIPLIERS = {
    beginner: { targetWeeksBase: 10, label: "Новачок" },
    intermediate: { targetWeeksBase: 8, label: "Аматор" },
    advanced: { targetWeeksBase: 6, label: "Напівпро" },
    tournament: { targetWeeksBase: 5, label: "Турнірний" }
  };

  const INTENSITY_RATIOS = {
    balanced: { mechBonus: 0, vodBonus: 0, restDays: 1, label: "Збалансована" },
    intensive: { mechBonus: 5, vodBonus: 5, restDays: 1, label: "Інтенсивна (Буткемп)" },
    study: { mechBonus: 5, vodBonus: 0, restDays: 2, label: "Навчання + Кіберспорт" }
  };

  function showError(messages) {
    if (!errorBox) return;
    const { escapeHtml } = window.CyberData;
    errorBox.innerHTML = `
      <p class="font-bold mb-1">Виявлено помилки введення даних:</p>
      <ul class="list-disc pl-5 space-y-1">${messages.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ul>
    `;
    errorBox.classList.remove("hidden");
    errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearFeedback() {
    errorBox?.classList.add("hidden");
    warningBox?.classList.add("hidden");
    if (statusBanner) statusBanner.classList.add("hidden");
  }

  /**
   * Парсинг числового поля із захистом від порожніх значень, літер та від'ємних величин.
   */
  function parseStrictNumber(inputEl, fieldLabel, minVal, maxVal) {
    const raw = (inputEl?.value ?? "").trim().replace(",", ".");
    if (raw === "") {
      return { error: `Поле «${fieldLabel}» не може бути порожнім.` };
    }
    if (!/^-?\d+(\.\d+)?$/.test(raw)) {
      return { error: `Поле «${fieldLabel}» містить недопустимі символи (дозволено лише числа).` };
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      return { error: `Некоректне числове значення у полі «${fieldLabel}».` };
    }
    if (num < minVal) {
      return { error: `Значення поля «${fieldLabel}» не може бути меншим за ${minVal}.` };
    }
    if (num > maxVal) {
      return { error: `Значення поля «${fieldLabel}» не може перевищувати ${maxVal}.` };
    }
    return { value: num };
  }

  function validateInputs() {
    const errors = [];
    const matches = parseStrictNumber(matchesEl, "Змагальні матчі (год/тиж.)", 0, 120);
    const mechanics = parseStrictNumber(mechanicsEl, "Механіка / Aim (год/тиж.)", 0, 80);
    const vod = parseStrictNumber(vodEl, "Аналіз VOD / Теорія (год/тиж.)", 0, 60);
    const sleep = parseStrictNumber(sleepEl, "Сон (год/добу)", 0, 24);
    const targetHours = parseStrictNumber(targetHoursEl, "Цільовий бюджет часу (год/тиж.)", 2, 60);

    [matches, mechanics, vod, sleep, targetHours].forEach((res) => {
      if (res.error) errors.push(res.error);
    });

    if (errors.length > 0) {
      return { errors };
    }

    const totalGaming = matches.value + mechanics.value + vod.value;
    const weeklySleep = sleep.value * 7;

    // Edge case: перевищення 168 годин на тиждень (фізична неможливість)
    if (totalGaming + weeklySleep > 168) {
      errors.push(
        `Сума ігрового часу (${totalGaming.toFixed(1)} год) та сну (${weeklySleep.toFixed(1)} год) перевищує 168 годин у тижні!`
      );
    }

    // Edge case: нереалістичний сон
    if (sleep.value < 3) {
      errors.push("Вказано критично низький час сну (< 3 год/добу). Вкажіть реальний час для коректного аналізу.");
    }

    if (errors.length > 0) {
      return { errors };
    }

    return {
      values: {
        disciplineId: disciplineEl?.value || "cs2",
        level: levelEl?.value || "intermediate",
        intensity: intensityEl?.value || "balanced",
        matches: matches.value,
        mechanics: mechanics.value,
        vod: vod.value,
        sleep: sleep.value,
        targetHours: targetHours.value
      }
    };
  }

  function computeAnalysis(v) {
    const disciplines = academyData?.disciplines || [];
    const disc = disciplines.find((d) => d.id === v.disciplineId) || {
      id: v.disciplineId,
      name: v.disciplineId.toUpperCase(),
      optimalSplit: { matches: 45, mechanics: 30, vod: 25 },
      minWeeklyHours: 10
    };

    const currentTotal = v.matches + v.mechanics + v.vod;
    const warnings = [];

    // Захист від ділення на нуль (Edge Case: поточний ігровий час = 0)
    let actualPct = { matches: 0, mechanics: 0, vod: 0 };
    if (currentTotal === 0) {
      warnings.push(
        "Поточний ігровий час становить 0 год/тиж. — діагностика поточного перекосу пропущена, план побудовано з нуля за вашим цільовим бюджетом."
      );
    } else {
      actualPct = {
        matches: Math.round((v.matches / currentTotal) * 100),
        mechanics: Math.round((v.mechanics / currentTotal) * 100),
        vod: Math.max(0, 100 - Math.round((v.matches / currentTotal) * 100) - Math.round((v.mechanics / currentTotal) * 100))
      };
    }

    // Оптимальні пропорції з урахуванням інтенсивності
    const intCfg = INTENSITY_RATIOS[v.intensity] || INTENSITY_RATIOS.balanced;
    const optMech = Math.min(45, disc.optimalSplit.mechanics + intCfg.mechBonus);
    const optVod = Math.min(40, disc.optimalSplit.vod + intCfg.vodBonus);
    const optMatches = Math.max(25, 100 - optMech - optVod);
    const optimalPct = { matches: optMatches, mechanics: optMech, vod: optVod };

    // Обчислення індексу ефективності (0–100)
    let score = 88;
    if (currentTotal === 0) {
      score = 50;
    } else {
      const deviation =
        Math.abs(actualPct.matches - optimalPct.matches) +
        Math.abs(actualPct.mechanics - optimalPct.mechanics) +
        Math.abs(actualPct.vod - optimalPct.vod);
      score -= Math.round(deviation * 0.45);
      if (actualPct.vod === 0) {
        score -= 10;
        warnings.push("Відсутній VOD-розбір: без аналізу власних помилок прогрес сповільнюється у 1.5–2 рази.");
      }
      if (actualPct.matches > 75) {
        warnings.push("Виявлено ефект «грінду» (>75% часу лише в матчах). Рекомендовано перенести частину годин у прицільну практику.");
      }
    }

    if (v.sleep < 7) {
      const penalty = Math.round((7 - v.sleep) * 8);
      score -= penalty;
      warnings.push(`Дефіцит сну (${v.sleep} год/добу) знижує швидкість реакції та запам'ятовування патернів.`);
    }

    if (v.targetHours > 35 && v.sleep < 7.5) {
      warnings.push("Високе тижневе навантаження (>35 год) за недостатнього сну підвищує ризик вигорання.");
    }

    score = Math.max(15, Math.min(99, score));

    // Оцінка ризику вигорання
    let burnout = { label: "Низький", colorClass: "text-emerald-600 dark:text-emerald-400" };
    if (v.targetHours > 40 || (v.sleep < 6.5 && v.targetHours > 25)) {
      burnout = { label: "Високий", colorClass: "text-rose-600 dark:text-rose-400" };
    } else if (v.targetHours > 28 || v.sleep < 7) {
      burnout = { label: "Помірний", colorClass: "text-amber-600 dark:text-amber-400" };
    }

    // Рекомендований розподіл годин у цільовому бюджеті
    const recHours = {
      matches: Number(((v.targetHours * optimalPct.matches) / 100).toFixed(1)),
      mechanics: Number(((v.targetHours * optimalPct.mechanics) / 100).toFixed(1)),
      vod: Number(((v.targetHours * optimalPct.vod) / 100).toFixed(1))
    };

    // Прогнозований термін досягнення наступного рангового рубежу (тижні)
    const lvlCfg = LEVEL_MULTIPLIERS[v.level] || LEVEL_MULTIPLIERS.intermediate;
    const hoursRatio = Math.max(0.5, disc.minWeeklyHours / Math.max(4, v.targetHours));
    const etaWeeks = Math.max(3, Math.round(lvlCfg.targetWeeksBase * hoursRatio));

    // Генерація тижневого розкладу (Пн–Нд)
    const activeDaysCount = 7 - intCfg.restDays;
    const dailyMatches = Number((recHours.matches / activeDaysCount).toFixed(1));
    const dailyMech = Number((recHours.mechanics / activeDaysCount).toFixed(1));
    const vodSessions = Math.max(2, Math.min(activeDaysCount, Math.round(recHours.vod / 1)));
    const vodPerSession = Number((recHours.vod / vodSessions).toFixed(1));

    const schedule = DAYS.map((dayName, idx) => {
      const isRest = idx === 6 || (intCfg.restDays === 2 && idx === 2);
      if (isRest) {
        return {
          day: dayName,
          type: "Відновлення",
          mechanics: 0,
          matches: 0,
          vod: 0,
          total: 0,
          focus: "Повний відпочинок від ПК, прогулянка, розтяжка кистей, сон 8+ год."
        };
      }
      const hasVod = idx % 2 === 1 || idx === 5;
      const dayVod = hasVod ? vodPerSession : 0;
      const dayTotal = Number((dailyMech + dailyMatches + dayVod).toFixed(1));
      return {
        day: dayName,
        type: hasVod ? "Тренування + VOD" : "Механіка + Рейтинг",
        mechanics: dailyMech,
        matches: dailyMatches,
        vod: dayVod,
        total: dayTotal,
        focus: hasVod
          ? "Розминка на полігоні → 1–2 фокусовані матчі → аналіз власного демо."
          : "Прицільна робота над механікою (Aim/Last-hit) → рейтингова сесія."
      };
    });

    // Формування діагнозу
    let diagnosis = `Для дисципліни ${disc.name} (${lvlCfg.label}) оптимальна модель тренувань передбачає ${optimalPct.matches}% матчів, ${optimalPct.mechanics}% механіки та ${optimalPct.vod}% VOD-аналізу. `;
    if (currentTotal === 0) {
      diagnosis += `За вашого цільового бюджету ${v.targetHours} год/тиж. ми сформували стартовий план на ${activeDaysCount} активних днів із ${intCfg.restDays} днем(ями) відновлення.`;
    } else if (actualPct.matches > optimalPct.matches + 12) {
      diagnosis += `Зараз ви витрачаєте ${actualPct.matches}% часу на самі матчі. Скорочення безсистемних ігор на користь ${recHours.mechanics} год механіки та ${recHours.vod} год VOD-розборів дозволить вийти на наступний ранг орієнтовно за ${etaWeeks} тижнів.`;
    } else {
      diagnosis += `Ваш поточний баланс близький до оптимального! Дотримання режиму ${v.targetHours} год/тиж. та сну ${v.sleep} год/добу дасть стабільний приріст результатів протягом ${etaWeeks} тижнів.`;
    }

    return {
      inputs: v,
      disciplineName: disc.name,
      currentTotal: Number(currentTotal.toFixed(1)),
      actualPct,
      optimalPct,
      recHours,
      score,
      burnout,
      etaWeeks,
      warnings,
      diagnosis,
      schedule,
      generatedAt: new Date().toISOString()
    };
  }

  function getChartColors() {
    const isDark = document.documentElement.classList.contains("dark");
    return {
      text: isDark ? "#cbd5e1" : "#334155",
      grid: isDark ? "rgba(148, 163, 184, 0.15)" : "rgba(100, 116, 139, 0.15)"
    };
  }

  function renderCharts(plan) {
    if (typeof Chart === "undefined") return;
    const colors = getChartColors();

    const splitCanvas = document.getElementById("chart-split");
    const compareCanvas = document.getElementById("chart-compare");

    if (splitChart) splitChart.destroy();
    if (compareChart) compareChart.destroy();

    if (splitCanvas) {
      splitChart = new Chart(splitCanvas, {
        type: "doughnut",
        data: {
          labels: ["Змагальні матчі", "Механіка / Aim", "VOD-аналіз і теорія"],
          datasets: [
            {
              data: [plan.recHours.matches, plan.recHours.mechanics, plan.recHours.vod],
              backgroundColor: ["#06b6d4", "#8b5cf6", "#10b981"],
              borderWidth: 0,
              hoverOffset: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: colors.text, padding: 14, font: { size: 12 } }
            }
          }
        }
      });
    }

    if (compareCanvas) {
      compareChart = new Chart(compareCanvas, {
        type: "bar",
        data: {
          labels: ["Матчі", "Механіка", "VOD-розбір"],
          datasets: [
            {
              label: "Зараз (год/тиж.)",
              data: [plan.inputs.matches, plan.inputs.mechanics, plan.inputs.vod],
              backgroundColor: "rgba(148, 163, 184, 0.6)",
              borderRadius: 6
            },
            {
              label: "План (год/тиж.)",
              data: [plan.recHours.matches, plan.recHours.mechanics, plan.recHours.vod],
              backgroundColor: "#06b6d4",
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: colors.text }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: colors.text }, grid: { color: colors.grid } }
          },
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: colors.text, font: { size: 12 } }
            }
          }
        }
      });
    }
  }

  function renderPlan(plan) {
    lastPlan = plan;
    const { escapeHtml } = window.CyberData;

    resultsEmpty?.classList.add("hidden");
    resultsContent?.classList.remove("hidden");

    if (scoreValueEl) scoreValueEl.textContent = `${plan.score}/100`;
    if (totalHoursEl) totalHoursEl.textContent = `${plan.currentTotal} → ${plan.inputs.targetHours} год`;
    if (burnoutEl) {
      burnoutEl.textContent = plan.burnout.label;
      burnoutEl.className = `text-2xl font-extrabold mt-1 ${plan.burnout.colorClass}`;
    }
    if (etaWeeksEl) etaWeeksEl.textContent = `~${plan.etaWeeks} тижнів`;
    if (diagnosisEl) diagnosisEl.textContent = plan.diagnosis;

    if (warningBox) {
      if (plan.warnings.length > 0) {
        warningBox.innerHTML = `
          <p class="font-bold mb-1">Рекомендації та застереження:</p>
          <ul class="list-disc pl-5 space-y-1">${plan.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>
        `;
        warningBox.classList.remove("hidden");
      } else {
        warningBox.classList.add("hidden");
      }
    }

    if (scheduleBodyEl) {
      scheduleBodyEl.innerHTML = plan.schedule
        .map(
          (row) => `
          <tr class="border-b border-slate-100 dark:border-slate-800 ${row.total === 0 ? "bg-emerald-500/5" : ""}">
            <td class="py-3 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">${escapeHtml(row.day)}</td>
            <td class="py-3 px-3 text-xs font-medium text-cyan-700 dark:text-cyan-300 whitespace-nowrap">${escapeHtml(row.type)}</td>
            <td class="py-3 px-3 text-center">${row.mechanics} год</td>
            <td class="py-3 px-3 text-center">${row.matches} год</td>
            <td class="py-3 px-3 text-center">${row.vod} год</td>
            <td class="py-3 px-3 font-bold text-center text-slate-900 dark:text-white">${row.total} год</td>
            <td class="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">${escapeHtml(row.focus)}</td>
          </tr>
        `
        )
        .join("");
    }

    renderCharts(plan);
  }

  function showStatus(message) {
    if (!statusBanner) return;
    statusBanner.textContent = message;
    statusBanner.classList.remove("hidden");
  }

  function applyQueryPreset() {
    const params = new URLSearchParams(window.location.search);
    const programId = params.get("program");
    const discParam = params.get("discipline");

    if (programId && academyData?.programs) {
      const prog = academyData.programs.find((p) => p.id === programId);
      if (prog) {
        if (disciplineEl) disciplineEl.value = prog.discipline;
        if (levelEl && LEVEL_MULTIPLIERS[prog.level]) levelEl.value = prog.level;
        if (targetHoursEl) targetHoursEl.value = String(prog.hoursPerWeek);
        showStatus(`Підставлено параметри програми «${prog.title}». Натисніть «Розрахувати план», щоб побачити графік.`);
        return;
      }
    }
    if (discParam && disciplineEl) {
      disciplineEl.value = discParam;
    }
  }

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    clearFeedback();
    const result = validateInputs();
    if (result.errors) {
      showError(result.errors);
      if (window.CyberAnalytics) {
        window.CyberAnalytics.trackEvent("calculator_validation_error", { count: result.errors.length });
      }
      return;
    }
    const plan = computeAnalysis(result.values);
    renderPlan(plan);
    if (window.CyberAnalytics) {
      window.CyberAnalytics.trackEvent("calculator_submit", {
        discipline: plan.inputs.disciplineId,
        score: plan.score,
        targetHours: plan.inputs.targetHours
      });
    }
  });

  saveBtn?.addEventListener("click", () => {
    if (!lastPlan) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lastPlan));
      showStatus("План тренувань збережено у браузері (localStorage). При наступному візиті він завантажиться автоматично.");
      if (window.CyberAnalytics) {
        window.CyberAnalytics.trackEvent("calculator_save_plan", { discipline: lastPlan.inputs.disciplineId });
      }
    } catch (_) {
      showStatus("Не вдалося зберегти план: сховище localStorage недоступне.");
    }
  });

  exportBtn?.addEventListener("click", () => {
    if (!lastPlan) return;
    const lines = [
      `ПЛАН ТРЕНУВАНЬ АКАДЕМІЇ «КІБЕРЛЬВІВ»`,
      `Дисципліна: ${lastPlan.disciplineName}`,
      `Індекс ефективності: ${lastPlan.score}/100 | Ризик вигорання: ${lastPlan.burnout.label}`,
      `Цільовий бюджет: ${lastPlan.inputs.targetHours} год/тиж. | Прогноз прогресу: ~${lastPlan.etaWeeks} тижнів`,
      ``,
      `ДІАГНОСТИКА:`,
      lastPlan.diagnosis,
      ``,
      `РОЗКЛАД НА ТИЖДЕНЬ:`,
      ...lastPlan.schedule.map(
        (r) => `- ${r.day} (${r.type}): всього ${r.total} год [Механіка ${r.mechanics}г, Матчі ${r.matches}г, VOD ${r.vod}г] — ${r.focus}`
      )
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cyberlviv-plan-${lastPlan.inputs.disciplineId}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showStatus("Текстовий звіт із планом тренувань завантажено.");
  });

  resetBtn?.addEventListener("click", () => {
    clearFeedback();
    form?.reset();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    resultsContent?.classList.add("hidden");
    resultsEmpty?.classList.remove("hidden");
    lastPlan = null;
  });

  window.addEventListener("cyberlviv:themechange", () => {
    if (lastPlan) renderCharts(lastPlan);
  });

  try {
    academyData = await window.CyberData.loadAcademyData();
    applyQueryPreset();

    // Відновлення збереженого плану, якщо немає query-параметра
    if (!window.location.search) {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved?.inputs && saved?.schedule) {
          if (disciplineEl) disciplineEl.value = saved.inputs.disciplineId;
          if (levelEl) levelEl.value = saved.inputs.level;
          if (intensityEl) intensityEl.value = saved.inputs.intensity;
          if (matchesEl) matchesEl.value = String(saved.inputs.matches);
          if (mechanicsEl) mechanicsEl.value = String(saved.inputs.mechanics);
          if (vodEl) vodEl.value = String(saved.inputs.vod);
          if (sleepEl) sleepEl.value = String(saved.inputs.sleep);
          if (targetHoursEl) targetHoursEl.value = String(saved.inputs.targetHours);
          renderPlan(saved);
          showStatus("Відновлено ваш останній збережений план тренувань.");
        }
      }
    }
  } catch (error) {
    showError([`Не вдалося завантажити налаштування дисциплін (${error.message}). Використано базові коефіцієнти.`]);
  }
});
