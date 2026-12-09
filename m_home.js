/* m_home.js — «حال بازار» hero + gold panel (visual redesign 1405/09/18), dashboard hierarchy + data provenance (overhaul 1405/09/18).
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

  /* ---------- session price history (real ticks recorded in this tab only; used for sparklines) ---------- */
  var HIST = { btc: [] };
  function rec() {
    var b = (S().tk || {}).BTCUSDT; if (!b || !ok(b.c)) return;
    var h = HIST.btc, t = Date.now(), l = h[h.length - 1];
    if (l && t - l[0] < 10000) return;
    h.push([t, b.c]); if (h.length > 360) h.shift();
  }
  /* series = {pts:[numbers], cap:"caption"} or null — only from real data, never synthesised */
  function series(id) {
    var s = S(), B = W.BAKED || {};
    if (id === "btc") { var h = HIST.btc; if (h.length >= 8 && h[h.length - 1][0] - h[0][0] >= 60000) return { pts: h.map(function (x) { return x[1]; }), cap: "روند همین نشست از " + hm(h[0][0]) }; return null; }
    if (id === "xau") { var g = s.xauHist || []; if (!(s.bakedSrc || {}).gold && g.length >= 8 && g[g.length - 1][0] - g[0][0] >= 60000) return { pts: g.map(function (x) { return x[1]; }), cap: "روند همین نشست از " + hm(g[0][0]) }; return null; }
    if (id === "tse") {
      var T = (W.TSEH || {}).total || [], t = (B.tse || {}).total || [];
      if (T.length < 10 || !ok(t[0])) return null;
      var c = T.slice(-29).map(function (x) { return x[1]; }), last = c[c.length - 1];
      /* append the baked close only when the history ends exactly one session before it (prev close + change = close) */
      if (ok(t[1]) && Math.abs(last + t[1] - t[0]) <= Math.max(5, t[0] * 1e-5)) c.push(t[0]);
      else if (Math.abs(last - t[0]) > t[0] * 1e-5) return null;
      return { pts: c, cap: dg(c.length) + " روز تا " + (B.asOf || "").split("،")[0] + " · TSETMC" };
    }
    return null;
  }
  function spark(sr) {
    if (!sr) return "";
    var p = sr.pts, mn = Math.min.apply(null, p), mx = Math.max.apply(null, p), w = 120, h = 34, r = mx - mn || 1;
    var pts = p.map(function (v, i) { return (i / (p.length - 1) * w).toFixed(1) + "," + (h - 3 - (v - mn) / r * (h - 6)).toFixed(1); }).join(" ");
    var dir = p[p.length - 1] > p[0] ? "up" : p[p.length - 1] < p[0] ? "dn" : "flat";
    /* drawn left→right in time even in RTL (charts read in time order) */
    return '<figure class="ov-sp ' + dir + '"><svg viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="' + pts + '"/></svg><figcaption>' + esc(sr.cap) + "</figcaption></figure>";
  }

  /* ---------- KPI items (each reads its own real source) ---------- */
  function items() {
    var s = S(), okAt = s.okAt || {}, failAt = s.failAt || {}, tk = s.tk || {}, B = W.BAKED || {}, fx = B.fx || {}, U = W.USDAVG;
    var wsLive = s.ws === "live", last = s.last || {};
    var b = tk.BTCUSDT || {};
    var out = [];
    out.push({ id: "btc", lead: 1, n: "بیت‌کوین", v: b.c, d: 0, unit: "دلار", ch: b.ch, chLbl: "۲۴ ساعت", lo: b.l, hi: b.h, q: b.q,
      src: wsLive ? (s.src && s.src.ws) || "WebSocket" : (s.src && s.src.price) || "", fr: { at: wsLive ? last.bin : (okAt.price || null), thr: 120000, failAt: failAt.price } });
    out.push({ id: "xau", n: "انس طلا (جهانی)", v: s.xau, d: 1, unit: "دلار/اونس", ch: null,
      src: ((s.src && s.src.gold) || "") + (s.xauProxy ? " · پروکسی توکن طلا" : ""), fr: (s.bakedSrc || {}).gold ? { asOf: B.asOf, failAt: failAt.gold } : { at: okAt.gold || null, thr: 15 * 60000, failAt: failAt.gold } });
    out.push({ id: "usd", n: "دلار آزاد (اسکناس)", v: U && U.value, d: 0, unit: "تومان", ch: null,
      src: U ? (U.manual ? "ورودی دستی شما" : "میانگین " + dg(U.n || 0) + " منبع بازار آزاد" + (U.withTether ? " (با تتر، منبع آزاد کافی نبود)" : "")) : "",
      fr: U ? (U.manual ? { manual: true } : U.live ? { at: U.at, thr: 30 * 60000 } : { asOf: "تا " + hm(U.at || Date.now()) + " معتبر", at: null }) : {} });
    var t = (B.tse || {}).total || [];
    out.push({ id: "tse", n: "شاخص کل بورس", v: t[0], d: 0, unit: "واحد", ch: t[2], chLbl: "روزانه", src: "TSETMC", fr: { asOf: B.asOf } });
    out.push({ id: "usdt", n: "تتر (USDT)", v: s.usdtIrt, d: 0, unit: "تومان", ch: null,
      src: (s.src && s.src.toman) || "صرافی‌های رمزارز", fr: (s.bakedSrc || {}).toman ? { asOf: B.asOf, failAt: failAt.toman } : { at: okAt.toman || null, thr: 15 * 60000, failAt: failAt.toman } });
    /* gold group: MARKET price (TGJU snapshot) and calculated INTRINSIC value are kept apart and labelled */
    var tet = (s.bakedSrc || {}).toman ? "تتر ذخیره‌شده" : ok(s.usdtIrt) ? "تتر لحظه‌ای" : "تتر ذخیره‌شده";
    var ui = ok(s.usdtIrt) ? s.usdtIrt : fx.usdt;
    var xok = ok(s.xau) && ok(ui);
    out.push({ id: "coin", gold: 1, n: "سکه امامی", v: fx.emami, d: 0, unit: "تومان", ch: null, src: "بازار آزاد (TGJU)", fr: { asOf: B.asOf },
      iv: xok ? s.xau / 31.1035 * 8.133 * 0.9 * ui : null, ivF: "انس × " + tet + " × ۸٫۱۳۳ گرم × عیار ۹۰۰" });
    out.push({ id: "g18", gold: 1, n: "طلای ۱۸ عیار", v: fx.g18, d: 0, unit: "تومان/گرم", ch: null, src: "بازار آزاد (TGJU)", fr: { asOf: B.asOf },
      iv: xok ? s.xau / 31.1035 * 0.75 * ui : null, ivF: "انس × " + tet + " ÷ ۳۱٫۱ × عیار ۷۵۰" });
    return out;
  }
  function chHTML(x) {
    if (!ok(x.ch)) return '<span class="ov-ch mut">تغییر: —</span>';
    var c = x.ch > 0 ? "up" : x.ch < 0 ? "dn" : "", sg = x.ch > 0 ? "▲ +" : x.ch < 0 ? "▼ −" : "";
    return '<span class="ov-ch ' + c + '">' + sg + num(Math.abs(x.ch), 2) + "٪ " + '<small>' + (x.chLbl || "") + "</small></span>";
  }
  function goldHTML(x) {
    var v = num(x.v, x.d), iv = num(x.iv, 0), gap = ok(x.v) && ok(x.iv) && x.iv ? (x.v - x.iv) / x.iv * 100 : null;
    return '<article class="ov-c ov-gold" data-ov="' + x.id + '"><div class="ov-gh"><h3 class="ov-n">' + x.n + '</h3><span class="ov-k">قیمت بازار</span></div>' +
      (v ? '<p class="ov-v"><b>' + v + '</b> <small class="ov-u">' + x.unit + "</small></p>" : '<p class="ov-v mut">' + NA + "</p>") +
      '<p class="ov-src"><span>' + esc(x.src) + "</span> " + badge(x.fr) + "</p>" +
      '<dl class="ov-iv"><div><dt>ارزش ذاتی (محاسبه‌ای)</dt><dd>' + (iv ? "<b>" + iv + '</b> <small class="ov-u">' + x.unit + "</small>" : '<span class="mut">' + NA + "</span>") + "</dd></div>" +
      '<div class="ov-f"><dt class="sr">فرمول</dt><dd>' + esc(x.ivF) + "</dd></div>" +
      (gap != null ? '<div><dt>فاصلهٔ بازار از ذاتی</dt><dd><b class="ov-gap">' + (gap >= 0.05 ? "+" : gap <= -0.05 ? "−" : "") + num(Math.abs(gap), 1) + "٪</b></dd></div>" : "") + "</dl></article>";
  }
  function cardHTML(x) {
    if (x.gold) return goldHTML(x);
    var v = num(x.v, x.d);
    return '<article class="ov-c' + (x.lead ? " ov-lead" : "") + '" data-ov="' + x.id + '"><h3 class="ov-n">' + x.n + "</h3>" +
      (v ? '<p class="ov-v"><b>' + v + '</b> <small class="ov-u">' + x.unit + "</small></p>" : '<p class="ov-v mut">' + NA + "</p>") +
      '<div class="ov-mid">' + chHTML(x) + (v ? spark(series(x.id)) : "") + "</div>" + (x.lead && v ? rangeHTML(x) : "") +
      '<p class="ov-src"><span>' + (x.src ? "منبع: " + esc(x.src) : "") + "</span> " + badge(x.fr) + "</p></article>";
  }
  /* 24h low/high from the same ticker message as the price (same time, same source) */
  function rangeHTML(x) {
    if (!ok(x.lo) || !ok(x.hi) || x.hi <= x.lo) return "";
    var p = Math.max(0, Math.min(100, (x.v - x.lo) / (x.hi - x.lo) * 100));
    return '<div class="ov-rg"><div class="ov-rgl"><span>کف ۲۴ساعت <b>' + num(x.lo, 0) + '</b></span><span>سقف ۲۴ساعت <b>' + num(x.hi, 0) + "</b></span></div>" +
      '<div class="ov-rgb" role="img" aria-label="جایگاه قیمت در بازهٔ ۲۴ ساعت: ' + dg(Math.round(p)) + ' درصد"><i style="left:' + p.toFixed(1) + '%"></i></div>' +
      (ok(x.q) && x.q > 0 ? '<small class="ov-vol">حجم ۲۴ ساعت در همین صرافی: ' + num(x.q / 1e9, 2) + " میلیارد دلار</small>" : "") + "</div>";
  }
  function moodHTML() {
    var m = typeof W.mood === "function" ? W.mood() : null;
    if (!m) return "";
    var c = m.s > 0 ? "up" : m.s < 0 ? "dn" : "flat", ic = m.s > 0 ? "▲" : m.s < 0 ? "▼" : "◆";
    return '<div class="hx-mood ' + c + '"><span class="hx-pill">' + ic + " " + esc(m.lbl) + "</span>" +
      '<span class="meter hx-meter" role="img" aria-label="سنج ریسک: ' + esc(m.lbl) + '"><i style="right:' + (50 - m.s * 25) + '%"></i></span>' +
      '<small class="hx-why">بر پایهٔ تغییر ۲۴ ساعتهٔ بیت‌کوین و شاخص ترس و طمع</small></div>';
  }
  function stripHTML() {
    var it = items();
    return '<section class="card ov-home" id="ovHome" data-hook aria-labelledby="ovHomeH"><div class="hx">' +
      '<div class="hx-main"><div class="ov-hd"><h2 id="ovHomeH">حال بازار</h2><div class="hx-moodw" data-keep>' + moodHTML() + "</div></div>" +
      '<div class="ov-grid hx-kpi" data-keep>' + it.filter(function (x) { return !x.gold; }).map(cardHTML).join("") + "</div></div>" +
      '<aside class="hx-gold" aria-labelledby="ovGoldH"><h3 id="ovGoldH"><span aria-hidden="true">◆</span> طلا و سکه</h3>' +
      '<div class="ov-grid hx-g" data-keep>' + it.filter(function (x) { return x.gold; }).map(cardHTML).join("") + "</div>" +
      '<p class="hx-note">«قیمت بازار» نرخ معامله در بازار آزاد است؛ «ارزش ذاتی» فقط محاسبه از انس جهانی و نرخ تتر است و قیمت بازار نیست. این دو هم‌زمان نیستند (زمان هر کدام کنار آن آمده است).</p></aside></div>' +
      '<div class="hx-foot"><nav class="ov-jump scroll" aria-label="پرش به بخش‌ها"><a href="#daBox">تحلیل امروز</a><a href="#ovWl">واچ‌لیست</a><button type="button" data-ov-go="fx">ابزارها و ماشین‌حساب‌ها</button><a href="#ovMore">جزئیات بازارها</a></nav>' +
      '<details class="ov-legend"><summary>نشان‌ها چه معنایی دارند؟</summary><ul>' +
      '<li><span class="bdg fr-live">زنده</span> آخرین دریافت موفق در چند دقیقهٔ اخیر (کریپتو ۲ دقیقه، طلا و تتر ۱۵ دقیقه، دلار آزاد ۳۰ دقیقه).</li>' +
      '<li><span class="bdg fr-stale">تأخیری</span> این نشست داده گرفته، اما دریافت تازه‌تری موفق نبوده است.</li>' +
      '<li><span class="bdg fr-baked">ذخیره‌شده</span> عکس‌برداری ثابت با تاریخ و ساعت ذکرشده؛ زنده نیست.</li>' +
      '<li><span class="bdg fr-na">' + NA + "</span> هیچ منبعی پاسخ نداده است.</li>" +
      "<li>دلار آزاد (اسکناس) و تتر دو نرخ جدا با منبع جدا هستند و یکی فرض نمی‌شوند.</li>" +
      "<li>نمودار کوچک فقط وقتی دیده می‌شود که دادهٔ واقعی همان منبع وجود دارد: بیت‌کوین و انس از قیمت‌های دریافت‌شده در همین نشست، شاخص کل از سابقهٔ روزانهٔ TSETMC.</li></ul></details></div></section>";
  }
  function paint() {
    var g = D.getElementById("ovHome"); if (!g) return;
    items().forEach(function (x) { var c = g.querySelector('[data-ov="' + x.id + '"]'); var h = cardHTML(x); if (c && c.outerHTML !== h) { var n = D.createElement("div"); n.innerHTML = h; c.replaceWith(n.firstChild); } });
    var mw = g.querySelector(".hx-moodw"), mh = moodHTML(); if (mw && mw.innerHTML !== mh) mw.innerHTML = mh;
  }
  /* ---------- dashboard ordering + de-duplication ---------- */
  /* cards whose numbers now live in «حال بازار» are hidden on the home view (still built by tabs1.js; the same data is in the طلا tab) */
  var MAP = [[/تحلیل امروز/, "ana"], [/^واچ‌لیست من/, "wl"], [/^ساعت و وضعیت بازارها/, "clock"], [/^ترس و طمع/, "fng"], [/^بازار کل کریپتو/, "cap"],
    [/^(انس طلا|دلار و تتر|طلای ۱۸ عیار|سکه امامی|سنج ریسک)$/, "dup"], [/^شاخص‌های بورس تهران/, "tsei"], [/^بیشترین رشد/, "gain"], [/^بیشترین افت/, "lose"],
    [/^پیک‌های امروز بورس/, "picks"], [/^سلامت منابع داده/, "src"], [/^تقویم امروز/, "cal"], [/^حباب گواهی/, "bub"]];
  function key(c) {
    if (c.classList.contains("mood")) return "dup";
    if (c.id === "cbDash" || c.classList.contains("cb-dash")) return "bub";
    if (c.id === "mmSrc") return "src";
    var h = c.querySelector && c.querySelector("h3"), t = h ? h.textContent.trim() : "", k = "more";
    MAP.forEach(function (m) { if (m[0].test(t)) k = m[1]; });
    return k;
  }
  function tag(el) {
    [].forEach.call(el.children, function (c) {
      if (c.id === "ovHome" || c.id === "ovMoreH" || c.id === "ovSrcT") return;
      if (c.classList.contains("grid2")) { [].forEach.call(c.children, function (x) { if (!x.dataset.home || x.dataset.home === "more") { var k2 = key(x); if (x.dataset.home !== k2) x.dataset.home = k2; } }); if (!c.dataset.home) c.dataset.home = "wrap"; return; }
      if (c.dataset.home && c.dataset.home !== "more") return;
      var k = key(c);   /* "more" is re-checked: a module card can be tagged before its title is filled */
      if (c.dataset.home !== k) c.dataset.home = k;
      if (k === "ana" && !c.id) c.id = "ovAna";
      if (k === "wl" && !D.getElementById("ovWl")) c.id = c.id || "ovWl";
    });
    clampSrc(el);
  }
  /* AI assistant: docked in the header next to search instead of floating over content (it covered «افزودن») */
  function dock() {
    var f = D.getElementById("aiFab"), bar = D.querySelector(".x-sbar");
    if (!f || !bar) return;
    if (f.parentNode !== bar) bar.appendChild(f);
    if (!f.querySelector(".lbl")) { f.innerHTML = '<span aria-hidden="true">✦</span><span class="lbl">دستیار</span>'; f.setAttribute("aria-label", "دستیار هوش مصنوعی"); f.title = "دستیار هوش مصنوعی"; }
    f.classList.add("docked");
    var tk = D.getElementById("ticker"); if (tk && !tk.hasAttribute("tabindex")) { tk.setAttribute("tabindex", "0"); tk.setAttribute("role", "region"); tk.setAttribute("aria-label", "نوار قیمت‌ها"); }
  }
  /* live patching (tabs2 patchView → morph) copies attributes from fresh HTML and drops data-home; re-tag in a
     MutationObserver (runs as a microtask, before paint) so hidden/sized cards never flash */
  var MO = null;
  function watch(el) {
    if (MO || !W.MutationObserver) return;
    MO = new MutationObserver(function () { if ((S().tab || "dash") === "dash" && el.classList.contains("home")) tag(el); });
    MO.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-home"] });
  }
  /* phones: the long «سلامت منابع داده» card starts collapsed behind a toggle (content unchanged) */
  function clampSrc(el) {
    var c = el.querySelector(':scope > [data-home="src"]'); if (!c) return;
    var b = D.getElementById("ovSrcT");
    if (!b) { b = D.createElement("button"); b.type = "button"; b.id = "ovSrcT"; b.className = "ov-more"; b.setAttribute("data-hook", ""); b.dataset.home = "srct";
      b.onclick = function () { var x = D.querySelector('#view > [data-home="src"]'); if (!x) return; var o = !x.classList.contains("ov-open"); x.classList.toggle("ov-open", o); b.setAttribute("aria-expanded", o); b.textContent = o ? "بستن سلامت منابع ▴" : "نمایش کامل سلامت منابع داده ▾"; }; }
    if (b.previousElementSibling !== c) c.insertAdjacentElement("afterend", b);
    var o = c.classList.contains("ov-open"), tx = o ? "بستن سلامت منابع ▴" : "نمایش کامل سلامت منابع داده ▾";
    if (b.getAttribute("aria-expanded") !== String(o)) b.setAttribute("aria-expanded", String(o));
    if (b.textContent !== tx) b.textContent = tx;   /* write only on change: the MutationObserver would otherwise loop */
    if (!c.classList.contains("ov-clamp")) c.classList.add("ov-clamp");
  }
  function mount(el) {
    watch(el);
    el.classList.add("home");
    if (!el.querySelector("#ovHome")) el.insertAdjacentHTML("afterbegin", stripHTML()); else paint();
    if (!el.querySelector("#ovMoreH")) el.insertAdjacentHTML("beforeend", '<h2 class="sec ov-moreh" id="ovMoreH" data-hook data-home="moreh"><span id="ovMore"></span>جزئیات بازارها</h2>');
    tag(el);
  }
  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    dock();
    if (!el) return;
    if (t === "boot") t = S().tab || "dash";
    el.classList.toggle("home", t === "dash");
    if (t === "dash") { mount(el); setTimeout(function () { if ((S().tab || "dash") === "dash") tag(el); }, 400); }
  });
  D.addEventListener("tick", function () { rec(); if ((S().tab || "dash") === "dash") { paint(); var v = D.getElementById("view"); if (v) tag(v); } });
  D.addEventListener("usdavg", paint);
  setInterval(function () { rec(); if ((S().tab || "dash") === "dash") paint(); }, 30000);
  D.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ov-go]"); if (!b) return;
    var tb = D.querySelector('#tabs [data-tab="' + b.getAttribute("data-ov-go") + '"]'); if (tb) tb.click();
  });
  if (D.readyState !== "loading") setTimeout(dock, 0); else D.addEventListener("DOMContentLoaded", function () { setTimeout(dock, 0); });
  W.RHome = { items: items, state: state, paint: paint, series: series, hist: HIST };
})();
