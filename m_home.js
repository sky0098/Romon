/* m_home.js — dashboard hierarchy + data provenance (overhaul 1405/09/18).
 * 1) «خلاصهٔ بازار» strip at the top of داشبورد: value, unit, change (sign + colour), source, time of the last
 *    successful fetch and a freshness badge computed ONLY from real state (S.okAt / S.last.bin / USDAVG / BAKED.asOf).
 *    A later failed attempt is shown separately («آخرین تلاش ناموفق») and never replaces the success time.
 * 2) Orders the existing dashboard cards (summary → analysis → watchlist → mood → details) via data-home + CSS order;
 *    nothing is removed. 3) window.RFresh — shared badge helper for other modules.
 * Free-market dollar (USDAVG, banknote) and Tether (USDT/IRT, crypto exchanges) are separate cards with separate sources. */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.RFresh) return;
  var FAD = "۰۱۲۳۴۵۶۷۸۹";
  function S() { return W.S || {}; }
  function en() { return !!S().en; }
  function dg(x) { x = String(x); return en() ? x : x.replace(/\d/g, function (d) { return FAD[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function ok(v) { return typeof v === "number" && isFinite(v); }
  function num(v, d) { if (!ok(v)) return null; return "\u2066" + dg(Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })) + "\u2069"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hm(t) { try { return new Date(t).toLocaleTimeString(en() ? "en-GB" : "fa-IR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tehran" }); } catch (e) { return ""; } }
  var NA = "داده موجود نیست";

  /* freshness state from real timestamps. o = {at, thr(ms), asOf (baked label), failAt, manual} */
  function state(o) {
    o = o || {};
    if (o.manual) return { k: "manual", t: "ورودی دستی" };
    if (o.asOf && !o.at) return { k: "baked", t: "ذخیره‌شده · " + o.asOf };
    if (!o.at) return { k: "na", t: NA };
    var age = Date.now() - o.at;
    if (age <= (o.thr || 120000)) return { k: "live", t: "زنده · " + hm(o.at) };
    return { k: "stale", t: "تأخیری · آخرین دریافت " + hm(o.at) };
  }
  function badge(o) {
    var s = state(o), f = o && o.failAt && (!o.at || o.failAt > o.at) ? '<small class="fr-fail">آخرین تلاش ناموفق: ' + hm(o.failAt) + "</small>" : "";
    return '<span class="bdg fr-' + s.k + '" data-fr="' + s.k + '">' + esc(s.t) + "</span>" + f;
  }
  W.RFresh = { state: state, badge: badge, hm: hm };

  /* ---------- summary items (each reads its own real source) ---------- */
  function items() {
    var s = S(), okAt = s.okAt || {}, failAt = s.failAt || {}, tk = s.tk || {}, B = W.BAKED || {}, fx = B.fx || {}, U = W.USDAVG;
    var wsLive = s.ws === "live", last = s.last || {};
    var b = tk.BTCUSDT || {};
    var out = [];
    out.push({ id: "btc", n: "بیت‌کوین", v: b.c, d: 0, unit: "دلار", ch: b.ch, chLbl: "۲۴ ساعت",
      src: wsLive ? (s.src && s.src.ws) || "WebSocket" : (s.src && s.src.price) || "", fr: { at: wsLive ? last.bin : (okAt.price || null), thr: 120000, failAt: failAt.price } });
    out.push({ id: "xau", n: "انس طلا", v: s.xau, d: 1, unit: "دلار/اونس", ch: null,
      src: ((s.src && s.src.gold) || "") + (s.xauProxy ? " · پروکسی توکن طلا" : ""), fr: (s.bakedSrc || {}).gold ? { asOf: B.asOf, failAt: failAt.gold } : { at: okAt.gold || null, thr: 15 * 60000, failAt: failAt.gold } });
    out.push({ id: "usd", n: "دلار آزاد (اسکناس)", v: U && U.value, d: 0, unit: "تومان", ch: null,
      src: U ? (U.manual ? "ورودی دستی شما" : "میانگین " + dg(U.n || 0) + " منبع بازار آزاد" + (U.withTether ? " (با تتر، منبع آزاد کافی نبود)" : "")) : "",
      fr: U ? (U.manual ? { manual: true } : U.live ? { at: U.at, thr: 30 * 60000 } : { asOf: "تا " + hm(U.at || Date.now()) + " معتبر", at: null }) : {} });
    out.push({ id: "usdt", n: "تتر (USDT)", v: s.usdtIrt, d: 0, unit: "تومان", ch: null,
      src: (s.src && s.src.toman) || "صرافی‌های رمزارز", fr: (s.bakedSrc || {}).toman ? { asOf: B.asOf, failAt: failAt.toman } : { at: okAt.toman || null, thr: 15 * 60000, failAt: failAt.toman } });
    var t = (B.tse || {}).total || [];
    out.push({ id: "tse", n: "شاخص کل بورس", v: t[0], d: 0, unit: "واحد", ch: t[2], chLbl: "روزانه", src: "TSETMC", fr: { asOf: B.asOf } });
    out.push({ id: "coin", n: "سکه امامی", v: fx.emami, d: 0, unit: "تومان", ch: null, src: "بازار آزاد (TGJU)", fr: { asOf: B.asOf } });
    out.push({ id: "g18", n: "طلای ۱۸ عیار", v: fx.g18, d: 0, unit: "تومان/گرم", ch: null, src: "بازار آزاد (TGJU)", fr: { asOf: B.asOf } });
    return out;
  }
  function chHTML(x) {
    if (!ok(x.ch)) return '<span class="ov-ch mut">تغییر: —</span>';
    var c = x.ch > 0 ? "up" : x.ch < 0 ? "dn" : "", sg = x.ch > 0 ? "▲ +" : x.ch < 0 ? "▼ −" : "";
    return '<span class="ov-ch ' + c + '">' + sg + num(Math.abs(x.ch), 2) + "٪ " + '<small>' + (x.chLbl || "") + "</small></span>";
  }
  function cardHTML(x) {
    var v = num(x.v, x.d);
    return '<article class="ov-c" data-ov="' + x.id + '"><h3 class="ov-n">' + x.n + "</h3>" +
      (v ? '<p class="ov-v"><b>' + v + '</b> <small class="ov-u">' + x.unit + "</small></p>" : '<p class="ov-v mut">' + NA + "</p>") +
      chHTML(x) + '<p class="ov-src"><span>' + (x.src ? "منبع: " + esc(x.src) : "") + "</span> " + badge(x.fr) + "</p></article>";
  }
  function stripHTML() {
    return '<section class="card ov-home" id="ovHome" data-hook aria-labelledby="ovHomeH"><div class="ov-hd"><h2 id="ovHomeH">خلاصهٔ بازار</h2>' +
      '<nav class="ov-jump" aria-label="پرش به بخش‌ها"><a href="#daBox">تحلیل امروز</a><a href="#ovWl">واچ‌لیست</a><button type="button" data-ov-go="fx">ابزارها و ماشین‌حساب‌ها</button><a href="#ovMore">جزئیات بازارها</a></nav></div>' +
      '<div class="ov-grid" data-keep>' + items().map(cardHTML).join("") + "</div>" +
      '<details class="ov-legend"><summary>نشان‌ها چه معنایی دارند؟</summary><ul>' +
      '<li><span class="bdg fr-live">زنده</span> آخرین دریافت موفق در چند دقیقهٔ اخیر (کریپتو ۲ دقیقه، طلا و تتر ۱۵ دقیقه، دلار آزاد ۳۰ دقیقه).</li>' +
      '<li><span class="bdg fr-stale">تأخیری</span> این نشست داده گرفته، اما دریافت تازه‌تری موفق نبوده است.</li>' +
      '<li><span class="bdg fr-baked">ذخیره‌شده</span> عکس‌برداری ثابت با تاریخ و ساعت ذکرشده؛ زنده نیست.</li>' +
      '<li><span class="bdg fr-na">' + NA + "</span> هیچ منبعی پاسخ نداده است.</li>" +
      "<li>دلار آزاد (اسکناس) و تتر دو نرخ جدا با منبع جدا هستند و یکی فرض نمی‌شوند.</li></ul></details></section>";
  }
  function paint() {
    var g = D.querySelector("#ovHome .ov-grid"); if (!g) return;
    items().forEach(function (x) { var c = g.querySelector('[data-ov="' + x.id + '"]'); var h = cardHTML(x); if (c && c.outerHTML !== h) { var n = D.createElement("div"); n.innerHTML = h; c.replaceWith(n.firstChild); } });
  }
  /* ---------- dashboard ordering ---------- */
  var MAP = [[/تحلیل امروز/, "ana"], [/^واچ‌لیست من/, "wl"], [/^حال بازار/, "mood"]];
  function tag(el) {
    [].forEach.call(el.children, function (c) {
      if (c.id === "ovHome" || c.id === "ovMoreH") return;
      if (c.dataset.home) return;
      var h = c.querySelector && c.querySelector("h3"), t = h ? h.textContent.trim() : "", k = "more";
      MAP.forEach(function (m) { if (m[0].test(t)) k = m[1]; });
      c.dataset.home = k;
      if (k === "ana" && !c.id) c.id = "ovAna";
      if (k === "wl" && !D.getElementById("ovWl")) c.id = c.id || "ovWl";
    });
  }
  function mount(el) {
    el.classList.add("home");
    if (!el.querySelector("#ovHome")) el.insertAdjacentHTML("afterbegin", stripHTML()); else paint();
    if (!el.querySelector("#ovMoreH")) el.insertAdjacentHTML("beforeend", '<h2 class="sec ov-moreh" id="ovMoreH" data-hook data-home="moreh"><span id="ovMore"></span>جزئیات بازارها</h2>');
    tag(el);
  }
  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    if (!el) return;
    if (t === "boot") t = S().tab || "dash";
    el.classList.toggle("home", t === "dash");
    if (t === "dash") { mount(el); setTimeout(function () { if ((S().tab || "dash") === "dash") tag(el); }, 400); }
  });
  D.addEventListener("tick", function () { if ((S().tab || "dash") === "dash") { paint(); var v = D.getElementById("view"); if (v) tag(v); } });
  D.addEventListener("usdavg", paint);
  setInterval(function () { if ((S().tab || "dash") === "dash") paint(); }, 30000);
  D.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ov-go]"); if (!b) return;
    var tb = D.querySelector('#tabs [data-tab="' + b.getAttribute("data-ov-go") + '"]'); if (tb) tb.click();
  });
  W.RHome = { items: items, state: state, paint: paint };
})();
