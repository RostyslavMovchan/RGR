/**
 * Асинхронний завантажувач mock-даних із data/data.json
 * Використовує Fetch API (async/await) з кешуванням у межах сесії сторінки.
 */
(function () {
  let cachedPromise = null;

  async function loadAcademyData() {
    if (!cachedPromise) {
      cachedPromise = (async () => {
        const response = await fetch("./data/data.json", {
          headers: { Accept: "application/json" }
        });
        if (!response.ok) {
          throw new Error(`Помилка завантаження даних: HTTP ${response.status}`);
        }
        return response.json();
      })();
    }
    return cachedPromise;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.CyberData = { loadAcademyData, escapeHtml };
})();
