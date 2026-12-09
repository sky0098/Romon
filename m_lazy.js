/* m_lazy.js — loads the technical-analysis stack (m_forecast.js → m_chart.js → m_ta.js, ~184 KB raw) only when the
 * «تحلیل تکنیکال» tab is first opened, instead of on every page load. Nothing else uses RTA / RKChart / RForecast
 * (checked with grep, 1405/09/18). After loading, the 'ta' hooks are re-run so m_ta mounts exactly as before. */
(function () {
  "use strict";
  var W = window, D = document, V = "20261209a";
  var TA = ["m_forecast.js", "m_chart.js", "m_ta.js"], st = { p: null, err: null };
  function load(src) { return new Promise(function (res, rej) { var s = D.createElement("script"); s.src = src + "?v=" + V; s.async = false; s.onload = res; s.onerror = function () { rej(new Error(src)); }; D.body.appendChild(s); }); }
  function loadTA() {
    if (W.RTA) return Promise.resolve();
    if (!st.p) st.p = TA.reduce(function (p, f) { return p.then(function () { return load(f); }); }, Promise.resolve())
      .catch(function (e) { st.err = e; st.p = null; throw e; });
    return st.p;
  }
  W.RLazy = { loadTA: loadTA, state: st };
  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    var tab = t === "boot" ? (W.S && W.S.tab) : t;
    if (tab !== "ta" || W.RTA) return;
    loadTA().then(function () { if ((W.S && W.S.tab) === "ta" && W.romonHooks) W.romonHooks("ta", D.getElementById("view")); })
      .catch(function (e) { var r = D.getElementById("taRoot"); if (r) r.innerHTML = '<p class="warn" role="alert">بارگذاری ماژول تحلیل تکنیکال ناموفق بود (' + String(e.message).replace(/[<>&]/g, "") + '). اتصال را بررسی کن و تب را دوباره باز کن.</p>'; });
  });
})();
