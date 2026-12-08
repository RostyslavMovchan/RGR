/**
 * Модуль керування темою оформлення (Dark / Light Mode)
 * Зберігає вибір користувача в localStorage під ключем "cyberlviv_theme".
 */
(function () {
  const STORAGE_KEY = "cyberlviv_theme";

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        return saved;
      }
    } catch (_) {
      // localStorage може бути заблокований у приватному режимі
    }
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      const sunIcon = btn.querySelector("[data-icon-sun]");
      const moonIcon = btn.querySelector("[data-icon-moon]");
      if (sunIcon && moonIcon) {
        sunIcon.classList.toggle("hidden", theme !== "dark");
        moonIcon.classList.toggle("hidden", theme === "dark");
      }
    });

    window.dispatchEvent(new CustomEvent("cyberlviv:themechange", { detail: { theme } }));
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    const next = isDark ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {
      // Ігноруємо помилку запису
    }
    applyTheme(next);
    if (window.CyberAnalytics) {
      window.CyberAnalytics.trackEvent("theme_toggle", { theme: next });
    }
  }

  // Початкове застосування до рендеру DOM
  applyTheme(getPreferredTheme());

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getPreferredTheme());
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });
  });

  window.CyberTheme = { getPreferredTheme, applyTheme, toggleTheme };
})();
