/**
 * Модуль веб-аналітики порталу «КіберЛьвів»
 * Безпечна інтеграція з dataLayer (Google Analytics 4) та Vercel Web Analytics
 * без збереження секретних ключів у клієнтському коді.
 */
(function () {
  const SESSION_EVENTS_KEY = "cyberlviv_analytics_log";
  window.dataLayer = window.dataLayer || [];

  function trackEvent(eventName, payload = {}) {
    const record = {
      event: eventName,
      page: window.location.pathname.split("/").pop() || "index.html",
      timestamp: new Date().toISOString(),
      ...payload
    };

    // Передача в dataLayer (сумісно з GA4 / GTM при підключенні контейнера)
    window.dataLayer.push(record);

    // Підтримка Vercel Web Analytics (якщо активовано у деплої)
    if (typeof window.va === "function") {
      try {
        window.va("event", { name: eventName, data: payload });
      } catch (_) {
        // Безпечне ігнорування
      }
    }

    // Локальний діагностичний журнал останніх 20 подій для перевірки в DevTools
    try {
      const existing = JSON.parse(sessionStorage.getItem(SESSION_EVENTS_KEY) || "[]");
      existing.push(record);
      sessionStorage.setItem(SESSION_EVENTS_KEY, JSON.stringify(existing.slice(-20)));
    } catch (_) {
      // Ігноруємо обмеження sessionStorage
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    trackEvent("page_view", { title: document.title });
  });

  window.CyberAnalytics = { trackEvent };
})();
