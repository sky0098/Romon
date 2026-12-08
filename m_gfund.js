/* m_gfund.js — tab «صندوق‌های طلا» (gold ETFs on IME / بورس کالا).
   Registers itself at load: TABS (tabs1.js) gets ["gfund","صندوق‌های طلا"] right after "gold", TAB_ORDER (tabs2.js) too,
   R.gfund returns a host card (#gfHost) whose #gfRoot (data-keep) this module fills from a ROMON_HOOKS hook.
   The filled root is one persistent node: it is re-attached on every render, values update in place.
   Data: window.GFUND (gfund_data.js, baked 17 آذر ۱۴۰۵) → live: tgju ajax.json (ounce, free USD, gold-bar cert, some fund prices),
   cdn.tsetmc.com (closing price, ETF NAV, real/legal) direct or via CORS relay, rahavard365 asset API via CORS relay.
   Live polling every 60 s only while this tab is open and the market is open (Sat–Wed 09:00–12:30 Tehran); otherwise closing data.
   Formulas:
     حباب نسبت به گواهی = قیمت صندوق ÷ NAV ابطال − ۱   (NAV با قیمت گواهی‌ها ارزش‌گذاری می‌شود)
     حباب نسبت به انس = حباب ذاتی گواهی شمش × سهم شمش + حباب ذاتی گواهی سکه × سهم سکه
       (حباب ذاتی = قیمت گواهی ÷ (انس × دلار آزاد) − ۱؛ سکه از CERT2/CERTI، اگر نبود با شمش تقریب)
     حباب کل = (۱ + حباب نسبت به گواهی) × (۱ + حباب نسبت به انس) − ۱
   Test hook: window.RGFund. */
(function () {
  "use strict";
  var W = window, D = document;
  var G = W.GFUND || { funds: [], market: {}, sources: [], asOf: "" };
  var TAB = "gfund", TITLE = "صندوق‌های طلا";
  var GOZ = 31.1035, PUR = 0.995, DEF_SHARE = 0.93;

  /* ---------- tab registration (TABS / TAB_ORDER / R are top-level consts of tabs1.js / tabs2.js) ---------- */
  var RR = (typeof R !== "undefined" && R) || W.R;
  try { if (typeof TABS !== "undefined" && !TABS.some(function (t) { return t[0] === TAB; })) { var gi = -1; TABS.forEach(function (t, i) { if (t[0] === "gold") gi = i; }); TABS.splice(gi < 0 ? TABS.length : gi + 1, 0, [TAB, TITLE]); } } catch (e) { warn(e); }
  try { if (typeof TAB_ORDER !== "undefined" && TAB_ORDER.indexOf(TAB) < 0) { var oi = TAB_ORDER.indexOf("gold"); TAB_ORDER.splice(oi < 0 ? TAB_ORDER.length : oi + 1, 0, TAB); } } catch (e) { warn(e); }
  try { if (typeof FEAT !== "undefined" && FEAT.indexOf("صندوق‌های طلا: حباب صندوق، ذاتی و کل") < 0) FEAT.push("صندوق‌های طلا: حباب صندوق، ذاتی و کل"); } catch (e) { warn(e); }
  if (RR) RR[TAB] = function () {
    var ask = typeof askBtn === "function" ? askBtn(askQ(), "تحلیل عمیق‌تر") : "";
    return '<section class="card gf-host" id="gfHost"><h3>صندوق‌های طلا <small class="mut">بورس کالا · ' + (G.funds || []).length.toLocaleString("fa-IR") + ' صندوق</small></h3><div id="gfRoot" class="gf-root" data-keep><p class="mut">در حال بارگذاری…</p></div>' + ask + "</section>";
  };
  function ensureBtn() {
    var bar = D.getElementById("tabs"); if (!bar || bar.querySelector('[data-tab="' + TAB + '"]')) return;
    var b = D.createElement("button"); b.dataset.tab = TAB; b.textContent = TITLE;
    var ref = bar.querySelector('[data-tab="gold"]'); bar.insertBefore(b, ref ? ref.nextSibling : null);
    b.onclick = function () { W.S.tab = TAB; [].forEach.call(bar.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b); }); W.scrollTo(0, 0); if (typeof render === "function") render(); };
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(ensureBtn, 0); }); else setTimeout(ensureBtn, 0);

  /* ---------- helpers ---------- */
  function warn(e) { try { console.warn("[m_gfund]", e && e.message || e); } catch (_) {} }
  var S = function () { return W.S || {}; };
  function faD(x) { x = String(x); return S().en ? x : x.replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function num(v, d) { if (v == null || !isFinite(v)) return "—"; return faD(Number(v).toLocaleString("en-US", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 })); }
  function sp(v, d) { if (v == null || !isFinite(v)) return "—"; d = d == null ? 2 : d; var a = Math.abs(v); var s = a < Math.pow(10, -d) / 2 ? "" : v > 0 ? "+" : "−"; return "\u2066" + s + faD(a.toFixed(d)) + "٪\u2069"; }
  function cl(v) { return v == null || !isFinite(v) ? "" : v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var bT = function (rial) { return rial == null ? null : rial / 1e10; };   // ریال → میلیارد تومان
  var hT = function (rial) { return rial == null ? null : rial / 1e13; };   // ریال → همت (هزار میلیارد تومان)
  function teh() { try { var p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()); var g = function (t) { return (p.find(function (x) { return x.type === t; }) || {}).value; }; var h = +g("hour"); if (h === 24) h = 0; return { wd: g("weekday"), m: h * 60 + (+g("minute")), date: g("year") + "-" + g("month") + "-" + g("day") }; } catch (e) { return { wd: "", m: -1, date: "" }; } }
  function mktOpen() { var t = teh(); return ["Sat", "Sun", "Mon", "Tue", "Wed"].indexOf(t.wd) >= 0 && t.m >= 540 && t.m < 750; }
  function hm(ts) { try { return new Date(ts).toLocaleTimeString(S().en ? "en-GB" : "fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function jdate(iso) { try { return new Date(iso + "T12:00:00+03:30").toLocaleDateString(S().en ? "en-GB" : "fa-IR-u-ca-persian", { timeZone: "Asia/Tehran" }); } catch (e) { return iso || "—"; } }
  function jts(x) { if (!x) return ""; var p = String(x).split(" "); return jdate(p[0]) + (p[1] ? " " + faD(p[1].slice(0, 5)) : ""); }
  var LS = { get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- state ---------- */
  var F = {}, ORDER = [];
  (G.funds || []).forEach(function (b) { var f = {}; for (var k in b) f[k] = b[k]; f.src = "baked"; f.at = null; F[b.s] = f; ORDER.push(b.s); });
  var UI = LS.get("gf_ui", {}); UI = { sort: UI.sort || "tot", dir: UI.dir || 1, minVal: +UI.minVal || 0, share: +UI.share || DEF_SHARE, basis: UI.basis || "auto", onlyOk: UI.onlyOk !== false, q: "", all: false };
  var TG = { usd: null, ons: null, cert: null, at: 0, ok: false };
  var NET = { tgju: null, tse: null, rv: null, last: 0, err: "" };

  /* ---------- market inputs ---------- */
  function ounce() { var x = +S().xau; if (x > 500) return { v: x, src: S().xauProxy ? "انس زنده (پروکسی XAUT/PAXG)" : "انس زنده", live: true }; if (TG.ons) return { v: TG.ons, src: "TGJU", live: true }; return { v: G.market.ounce, src: "ثبت‌شده " + jts(G.market.ounceAt), live: false }; }
  /* free dollar: shared average of free-market sources (cert_px.js window.RUsd → window.USDAVG; manual override honoured) */
  function usd() {
    try { if (W.RUsd && W.RUsd.get) { var m = W.RUsd.get(); if (m && m.value > 10000) return { v: m.value, src: m.manual ? "دلار دستی کاربر" : (m.n > 1 ? "میانگین " + faD(m.n) + " منبع" : "دلار آزاد") + (m.live ? " (زنده)" : " (ثبت‌شده)"), live: !!m.live, avg: m }; } } catch (e) {}
    if (TG.usd) return { v: TG.usd, src: "دلار آزاد TGJU", live: true };
    try { if (W.CERT2 && typeof W.CERT2.rateFree === "function") { var r = W.CERT2.rateFree(); var v = typeof r === "number" ? r : r && (r.v || r.toman || r.rate); if (v > 10000) return { v: +v, src: "دلار آزاد (ماژول گواهی)", live: false }; } } catch (e) {}
    return { v: G.market.usd, src: "ثبت‌شده TGJU " + jts(G.market.usdAt), live: false };
  }
  function certG() {
    try { if (typeof CL !== "undefined" && CL.gold && CL.gold.up > 1e6) return { v: CL.gold.up, src: "گواهی شمش زنده (TGJU)", live: true }; } catch (e) {}
    if (TG.cert) return { v: TG.cert, src: "گواهی شمش TGJU", live: true };
    if (G.market.cert) return { v: G.market.cert, src: "پایانی " + jts(G.market.certAt), live: false };
    try { var g = (W.BCERT.list || []).find(function (c) { return c.k === "gold"; }); if (g && g.up) return { v: g.up, src: "BCERT " + W.BCERT.asOf, live: false }; } catch (e) {}
    return { v: null, src: "—", live: false };
  }
  /* coin certificate intrinsic bubble (vs ounce × free USD) from the certificate module, else from baked CERTI */
  function coinB() {
    try { if (W.CERT2 && W.CERT2.byKey) { var r = W.CERT2.byKey("coin"); if (r && r.bi != null && isFinite(r.bi)) return { v: r.bi / 100, src: "گواهی سکه" + (r.biLive ? " (زنده)" : "") }; } } catch (e) {}
    try { var l = (W.CERTI && W.CERTI.certs) || []; for (var i = 0; i < l.length; i++) if (l[i].key === "coin" && l[i].computed && l[i].computed.bi != null) return { v: l[i].computed.bi / 100, src: "گواهی سکه (ثبت‌شده)" }; } catch (e) {}
    return { v: null, src: "" };
  }
  function intr() { var o = ounce(), u = usd(), c = certG(), cb = coinB(); var iv = o.v && u.v ? o.v * u.v / GOZ * PUR : null; return { o: o, u: u, c: c, iv: iv, ib: iv && c.v ? c.v / iv - 1 : null, cb: cb.v, cbSrc: cb.src }; }
  function basis() { return UI.basis === "auto" ? (mktOpen() ? "last" : "close") : UI.basis; }
  function calc(f, I) {
    I = I || intr(); var b = basis(); var P = b === "last" ? (f.last || f.close) : (f.close || f.last);
    var fb = P && f.navR ? P / f.navR - 1 : null;
    var gs = f.gs ? ((f.gs.bar || 0) + (f.gs.coin || 0)) / 100 : null, share = gs != null ? gs : UI.share, assumed = gs == null;
    var sBar = assumed ? share : (f.gs.bar || 0) / 100, sCoin = assumed ? 0 : (f.gs.coin || 0) / 100;
    var coinApprox = sCoin > 0 && I.cb == null, cbv = I.cb != null ? I.cb : I.ib;
    var obBar = I.ib != null ? I.ib * sBar : null, obCoin = I.ib != null && sCoin > 0 ? cbv * sCoin : 0;
    var ob = obBar != null ? obBar + obCoin : null;
    var tot = fb != null && ob != null ? (1 + fb) * (1 + ob) - 1 : null;
    var aum = f.units && f.navR ? f.units * f.navR : f.aum;
    return { P: P, fb: fb, ob: ob, obBar: obBar, obCoin: obCoin, sBar: sBar, sCoin: sCoin, coinApprox: coinApprox, share: share, assumed: assumed, tot: tot, aum: aum, halted: !!(f.st && /ممنوع|متوقف/.test(f.st)) };
  }
  function askQ() {
    var I = intr(), L = ranked(I).slice(0, 3).map(function (x) { return x.f.s + " (حباب کل " + sp(x.c.tot * 100) + ")"; }).join("، ");
    return "صندوق‌های طلای بورس کالا را بر اساس حباب نسبت به گواهی (قیمت ÷ NAV ابطال)، حباب نسبت به انس (حباب ذاتی گواهی شمش " + sp(I.ib * 100) + " × سهم طلا) و حباب کل مقایسه کن" + (L ? "؛ ارزان‌ترین‌ها: " + L : "") + ". کدام برای خرید امروز مناسب‌تر است و ریسک‌ها چیست؟";
  }
  function visible(I) {
    var q = (UI.q || "").replace(/[يى]/g, "ی").replace(/ك/g, "ک").trim();
    return ORDER.map(function (s) { var f = F[s]; return { f: f, c: calc(f, I) }; }).filter(function (x) {
      if (UI.onlyOk && x.c.halted) return false;
      if (UI.minVal > 0 && !((bT(x.f.val) || 0) > UI.minVal)) return false;
      if (q && (x.f.s + " " + (x.f.n || "") + " " + (x.f.mgr || "")).indexOf(q) < 0) return false;
      return true;
    });
  }
  function ranked(I) { return visible(I).filter(function (x) { return x.c.tot != null && !x.c.halted; }).sort(function (a, b) { return a.c.tot - b.c.tot; }); }

  /* ---------- columns ---------- */
  var COLS = [
    ["rk", "رتبه", function (x) { return x.rank || null; }],
    ["s", "نماد", function (x) { return x.f.s; }],
    ["fb", "حباب نسبت به گواهی", function (x) { return x.c.fb; }],
    ["ob", "حباب نسبت به انس", function (x) { return x.c.ob; }],
    ["tot", "حباب کل", function (x) { return x.c.tot; }],
    ["last", "آخرین", function (x) { return x.f.last; }],
    ["close", "پایانی", function (x) { return x.f.close; }],
    ["chL", "تغییر آخرین", function (x) { return x.f.chL; }],
    ["navR", "NAV ابطال", function (x) { return x.f.navR; }],
    ["navI", "NAV صدور", function (x) { return x.f.navI; }],
    ["share", "سهم طلا", function (x) { return x.c.share; }],
    ["val", "ارزش معاملات", function (x) { return x.f.val; }],
    ["vol", "حجم", function (x) { return x.f.vol; }],
    ["tc", "دفعات", function (x) { return x.f.tc; }],
    ["realIn", "پول حقیقی", function (x) { return x.f.realIn; }],
    ["r30", "بازده ۳۰ روز", function (x) { return x.f.r30; }],
    ["r1y", "بازده ۱ سال", function (x) { return x.f.r1y; }],
    ["aum", "خالص دارایی", function (x) { return x.c.aum; }],
    ["mgr", "مدیر", function (x) { return x.f.mgr || ""; }],
    ["navD", "تاریخ NAV", function (x) { return x.f.navD || ""; }]
  ];
  var UNIT = { fb: "قیمت ÷ NAV − ۱", ob: "ذاتی گواهی × سهم", tot: "(۱+گواهی)(۱+انس)−۱", last: "ریال", close: "ریال", navR: "ریال", navI: "ریال", val: "میلیارد تومان", realIn: "میلیارد تومان", aum: "همت", vol: "واحد" };
  function cellHTML(k, x) {
    var f = x.f, c = x.c;
    switch (k) {
      case "rk": return x.rank ? faD(x.rank) : "—";
      case "s": return '<b>' + esc(f.s) + '</b><small class="gf-nm">' + faD(esc((f.n || "").replace(/^صندوق (سرمایه‌گذاری|سرمایه گذاری) /, ""))) + (c.halted ? ' · <span class="dn">متوقف</span>' : "") + "</small>";
      case "last": return num(f.last); case "close": return num(f.close);
      case "chL": return '<span class="' + cl(f.chL) + '">' + sp(f.chL) + "</span>";
      case "navR": return num(f.navR); case "navI": return num(f.navI);
      case "fb": return '<span class="' + cl(c.fb) + '">' + sp(c.fb == null ? null : c.fb * 100) + "</span>";
      case "ob": return '<span class="' + cl(c.ob) + '">' + sp(c.ob == null ? null : c.ob * 100) + "</span>" + (c.sCoin > 0 ? '<small class="gf-nm">شمش ' + sp(c.obBar * 100) + " + سکه " + sp(c.obCoin * 100) + (c.coinApprox ? " (تقریب)" : "") + "</small>" : "");
      case "share": return faD((c.share * 100).toFixed(1)) + "٪" + (c.assumed ? '<sup class="gf-as" title="سهم واقعی پیدا نشد؛ فرض">فرض</sup>' : "");
      case "tot": return '<b class="' + cl(c.tot) + '">' + sp(c.tot == null ? null : c.tot * 100) + "</b>";
      case "val": return num(bT(f.val), 1); case "vol": return num(f.vol); case "tc": return num(f.tc);
      case "realIn": return '<span class="' + cl(f.realIn) + '">' + (f.realIn == null ? "—" : (f.realIn > 0 ? "+" : f.realIn < 0 ? "−" : "") + num(Math.abs(bT(f.realIn)), 1)) + "</span>";
      case "r30": return '<span class="' + cl(f.r30) + '">' + sp(f.r30) + "</span>";
      case "r1y": return '<span class="' + cl(f.r1y) + '">' + sp(f.r1y, 1) + "</span>";
      case "aum": return num(hT(c.aum), 1);
      case "mgr": return '<small>' + esc(f.mgr || "—") + "</small>";
      case "navD": return '<small>' + (f.navD ? jdate(f.navD) : "—") + (f.src !== "baked" ? ' · <span class="up">' + esc(f.src) + "</span>" : "") + "</small>";
    }
    return "";
  }

  /* ---------- DOM ---------- */
  var ROOT = null, ROWS = {};
  function css() {
    if (D.getElementById("gfCss")) return;
    var s = D.createElement("style"); s.id = "gfCss";
    s.textContent = [
      "#gfHost{grid-column:1/-1;min-width:0}",
      ".gf-root{display:grid;gap:12px;min-width:0}",
      ".gf-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}",
      ".gf-k{background:var(--s2,#1a2230);border:1px solid var(--line,#222b3a);border-radius:10px;padding:8px 10px;min-width:0}",
      ".gf-k span{display:block;font-size:var(--fs-sm,13px);color:var(--mut,#9aa6b8)}.gf-k b{display:block;font-size:1.1em;margin-top:2px;overflow-wrap:anywhere}.gf-k small{color:var(--mut,#9aa6b8);font-size:11px;display:block;overflow-wrap:anywhere}",
      ".gf-fx{background:var(--s2,#1a2230);border-radius:10px;padding:8px 12px;font-size:var(--fs-sm,13px);line-height:1.9}.gf-fx code{font-family:inherit;background:none;color:var(--acc,#a5b4fc)}",
      ".gf-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      ".gf-bar label{display:flex;align-items:center;gap:6px;font-size:var(--fs-sm,13px);min-height:44px}",
      ".gf-bar input[type=number],.gf-bar input[type=search],.gf-bar select{min-height:44px;min-width:0;width:auto;max-width:150px;box-sizing:border-box}",
      ".gf-bar input[type=checkbox]{width:22px;height:22px}",
      ".gf-chip{min-height:44px;min-width:44px;padding:0 12px;border-radius:22px;border:1px solid var(--line-strong,#313d52);background:var(--s2,#1a2230);color:inherit;cursor:pointer}",
      ".gf-chip.on{background:var(--acc-fill,#4f46e5);color:var(--on-acc,#fff);border-color:transparent}",
      ".gf-scroll{overflow-x:auto;max-width:100%;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;border:1px solid var(--line,#222b3a);border-radius:10px}",
      "#gfHost table.gf-t{display:table;width:max-content;min-width:100%;border-collapse:separate;border-spacing:0;font-size:var(--fs-sm,13px)}",
      ".gf-t th,.gf-t td{padding:6px 8px;border-bottom:1px solid var(--line,#222b3a);white-space:nowrap;text-align:right;vertical-align:middle}",
      ".gf-t td.n{direction:ltr;unicode-bidi:isolate;text-align:left;font-variant-numeric:tabular-nums}",
      ".gf-t th{position:sticky;top:0;background:var(--s3,#222b3b);z-index:1;padding:0}",
      ".gf-t th button{min-height:44px;width:100%;padding:4px 8px;background:none;border:0;color:inherit;font:inherit;font-weight:600;cursor:pointer;text-align:right;white-space:nowrap}",
      ".gf-t th button small{display:block;font-weight:400;color:var(--mut,#9aa6b8);font-size:10px}",
      ".gf-t th.on button{color:var(--acc,#a5b4fc)}",
      ".gf-t .c-s{position:sticky;right:0;background:var(--s1,#121924);z-index:1;min-width:92px;max-width:150px;white-space:normal}.gf-t th.c-s{z-index:2;background:var(--s3,#222b3b)}",
      ".gf-nm{display:block;color:var(--mut,#9aa6b8);font-size:10.5px;line-height:1.3;max-width:150px;white-space:normal}",
      ".gf-t tr.gf-top td{background:var(--up-soft,#13302a)}",
      ".gf-as{font-size:9px;color:var(--warn,#fbbf24);margin-inline-start:2px}",
      ".gf-rk{list-style:none;margin:0;padding:0;border-top:1px solid var(--line,#222b3a)}",
      ".gf-rkh,.gf-rk li{display:grid;grid-template-columns:28px minmax(0,1fr) repeat(3,64px);column-gap:6px;align-items:center}",
      ".gf-rkh{font-size:12px;color:var(--mut,#9aa6b8);padding:0 4px 6px;line-height:1.3}.gf-rkh span:nth-child(n+3){text-align:right}",
      ".gf-rk li{padding:8px 4px;min-height:44px;border-bottom:1px solid var(--line,#222b3a);border-inline-start:3px solid transparent;row-gap:2px}",
      ".gf-rk li.gf-top{border-inline-start-color:var(--up,#34d399)}",
      ".gf-rk .i{font-weight:700;color:var(--mut,#9aa6b8);font-size:13px;text-align:center;white-space:nowrap}.gf-rk .t{min-width:0;font-size:14px;line-height:1.35}",
      ".gf-rk .t b{display:block}.gf-fn{display:block;color:var(--mut,#9aa6b8);font-size:12px;line-height:1.4;overflow-wrap:anywhere}",
      ".gf-c{font-size:11.5px;padding:2px 8px;border-radius:999px;background:var(--s3,#222b3b);white-space:nowrap}.gf-c i{font-style:normal;color:var(--mut,#9aa6b8)}",
      ".gf-c.n{background:none;padding:0;border-radius:0;font-size:14px;font-weight:600;direction:ltr;text-align:right;font-variant-numeric:tabular-nums}.gf-c.n.main{font-size:15px;font-weight:700}",
      ".gf-c.neg,.gf-c.dn{color:var(--dn,#f87171)}.gf-c.pos,.gf-c.up{color:var(--up,#34d399)}.gf-c.main:not(.n){font-weight:700;border:1px solid currentColor}",
      ".gf-meta{grid-column:2/-1;color:var(--mut,#9aa6b8);font-size:12px;line-height:1.6;display:flex;flex-wrap:wrap;column-gap:10px}.gf-meta span{white-space:nowrap}",
      "@media (max-width:399px){.gf-rkh,.gf-rk li{grid-template-columns:22px minmax(0,1fr) repeat(3,57px);column-gap:4px}.gf-c.n{font-size:13.5px}.gf-c.n.main{font-size:14px}}",
      ".gf-ex{margin-top:6px;padding-top:6px;border-top:1px dashed var(--line,#222b3a)}",
      ".gf-note{font-size:11.5px;color:var(--mut,#9aa6b8);line-height:1.8}",
      ".gf-st{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-sm,13px)}.gf-st i{width:8px;height:8px;border-radius:50%;background:var(--mut,#9aa6b8)}.gf-st i.on{background:var(--up,#34d399)}",
      ".gf-more{min-height:44px;width:100%;border-radius:10px;border:1px dashed var(--line-strong,#313d52);background:none;color:inherit;cursor:pointer}",
      "@media (max-width:600px){.gf-sum{grid-template-columns:repeat(2,minmax(0,1fr))}.gf-bar input[type=search]{max-width:none;flex:1 1 140px}}"
    ].join("\n");
    D.head.appendChild(s);
  }
  function build() {
    var r = D.createElement("div"); r.id = "gfRoot"; r.className = "gf-root"; r.setAttribute("data-keep", "");
    r.innerHTML =
      '<div class="usdavg" id="gfUsd" data-usdavg></div><div class="gf-sum" id="gfSum"></div>' +
      '<div class="gf-fx" id="gfFx"><b>سه حباب هر صندوق</b><br>' +
      '<code>۱) حباب نسبت به گواهی = قیمت صندوق ÷ NAV ابطال − ۱</code> <span class="gf-note">(NAV با قیمت گواهی‌ها ارزش‌گذاری می‌شود)</span><br>' +
      '<code>۲) حباب نسبت به انس = حباب ذاتی گواهی شمش × سهم شمش + حباب ذاتی گواهی سکه × سهم سکه</code><br>' +
      '<code>   حباب ذاتی گواهی = قیمت گواهی ÷ (انس × دلار آزاد ÷ ۳۱٫۱۰۳۵ × ۰٫۹۹۵) − ۱</code> <span class="gf-note">(دلار آزاد = میانگین چند منبع، بالای همین بخش)</span><br>' +
      '<code>۳) حباب کل = (۱ + حباب نسبت به گواهی) × (۱ + حباب نسبت به انس) − ۱</code>' +
      '<div class="gf-ex" id="gfEx"></div>' +
      '<div class="gf-note">سهم شمش و سکه از آخرین ترکیب دارایی هر صندوق (fundbase.ir)؛ سکه با حباب ذاتی گواهی سکه حساب می‌شود (نه با شمش). نقره و نقد حباب طلا ندارند. جایی که ترکیب دارایی پیدا نشد «فرض» خورده و سهم فرضی (شمش) به کار رفته. منفی = ارزان‌تر.</div></div>' +
      '<div class="gf-bar" id="gfBar">' +
      '<label>ارزش معاملات بیش از <input id="gfMin" type="number" inputmode="decimal" min="0" step="10" aria-label="حداقل ارزش معاملات (میلیارد تومان)"> میلیارد ت</label>' +
      '<span class="gf-chips">' + [0, 10, 50, 100, 500].map(function (v) { return '<button type="button" class="gf-chip" data-gfmin="' + v + '">' + (v ? faD(v) : "همه") + "</button>"; }).join(" ") + "</span>" +
      '<label>مبنای قیمت <select id="gfBasis" aria-label="مبنای قیمت حباب"><option value="auto">خودکار</option><option value="last">آخرین</option><option value="close">پایانی</option></select></label>' +
      '<label>سهم طلای فرضی ٪ <input id="gfShare" type="number" min="50" max="100" step="1" aria-label="سهم طلای فرضی برای صندوق‌های بدون ترکیب دارایی"></label>' +
      '<label><input id="gfOk" type="checkbox"> فقط نمادهای مجاز</label>' +
      '<input id="gfQ" type="search" placeholder="جستجو: نماد یا مدیر" aria-label="جستجوی صندوق">' +
      '<button type="button" class="gf-chip" id="gfRef" title="به‌روزرسانی">↻</button>' +
      '<span class="gf-st" id="gfSt"></span></div>' +
      '<div><h4 style="margin:4px 0 8px">رتبه‌بندی: منفی‌ترین حباب کل اول (ارزان‌ترین) <small class="mut" id="gfRkN"></small></h4><div class="gf-rkh" aria-hidden="true"><span>#</span><span>صندوق</span><span>نسبت به گواهی</span><span>نسبت به انس</span><span>حباب کل</span></div><ol class="gf-rk" id="gfRk"></ol><button type="button" class="gf-more" id="gfMore"></button></div>' +
      '<div class="gf-scroll" id="gfScroll"><table class="gf-t" id="gfT"><thead><tr>' + COLS.map(function (c) { return '<th class="c-' + c[0] + '" data-c="' + c[0] + '"><button type="button" data-gfsort="' + c[0] + '">' + c[1] + (UNIT[c[0]] ? "<small>" + UNIT[c[0]] + "</small>" : "<small>&nbsp;</small>") + "</button></th>"; }).join("") + '</tr></thead><tbody id="gfTb"></tbody></table></div>' +
      '<div class="gf-note" id="gfSrc"></div>';
    // events (delegated, bound once on the persistent node)
    r.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("button") : null; if (!t || !r.contains(t)) return;
      if (t.dataset.gfsort) { var k = t.dataset.gfsort; if (UI.sort === k) UI.dir = -UI.dir; else { UI.sort = k; UI.dir = ["tot", "fb", "rk", "s", "mgr", "chL"].indexOf(k) >= 0 ? 1 : -1; } save(); paint(); }
      else if (t.dataset.gfmin != null) { UI.minVal = +t.dataset.gfmin; save(); paint(); }
      else if (t.id === "gfMore") { UI.all = !UI.all; paint(); }
      else if (t.id === "gfRef") { refreshAll(true); }
    });
    r.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "gfMin") { UI.minVal = Math.max(0, +t.value || 0); save(); paint(); }
      else if (t.id === "gfShare") { var v = +t.value; if (v >= 50 && v <= 100) { UI.share = v / 100; save(); paint(); } }
      else if (t.id === "gfQ") { UI.q = t.value; paint(); }
    });
    r.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "gfBasis") { UI.basis = t.value; save(); paint(); }
      else if (t.id === "gfOk") { UI.onlyOk = t.checked; save(); paint(); }
    });
    return r;
  }
  function save() { LS.set("gf_ui", { sort: UI.sort, dir: UI.dir, minVal: UI.minVal, share: UI.share, basis: UI.basis, onlyOk: UI.onlyOk }); }
  function setTxt(el, h) { if (el && el.innerHTML !== h) el.innerHTML = h; }
  function kv(lbl, val, sub, c) { return '<span>' + lbl + '</span><b class="' + (c || "") + '">' + val + "</b><small>" + (sub || "") + "</small>"; }
  function paintSum(I) {
    var sum = ROOT.querySelector("#gfSum"); if (!sum) return;
    if (!sum.children.length) sum.innerHTML = ["oz", "usd", "cert", "iv", "ib", "mk"].map(function (k) { return '<div class="gf-k" data-k="' + k + '"></div>'; }).join("");
    var g = function (k) { return sum.querySelector('[data-k="' + k + '"]'); };
    setTxt(g("oz"), kv("انس جهانی", "$" + num(I.o.v, 2), esc(I.o.src)));
    setTxt(g("usd"), kv("دلار آزاد (مبنای محاسبه)", num(I.u.v) + " ت", esc(I.u.src)));
    setTxt(g("cert"), kv("گواهی شمش (هر گرم)", num(I.c.v) + " ت", esc(I.c.src) + " · هر گواهی ۰٫۱ گرم"));
    setTxt(g("iv"), kv("ارزش ذاتی هر گرم", num(I.iv) + " ت", "انس × دلار ÷ ۳۱٫۱۰۳۵ × ۰٫۹۹۵"));
    setTxt(g("ib"), kv("حباب ذاتی گواهی شمش (نسبت به انس)", sp(I.ib == null ? null : I.ib * 100), I.ib == null ? "داده کافی نیست" : I.ib < 0 ? "گواهی ارزان‌تر از انس × دلار" : "گواهی گران‌تر از انس × دلار", cl(I.ib)));
    var open = mktOpen();
    setTxt(g("mk"), kv("بازار صندوق‌ها", open ? "باز (زنده)" : "بسته (پایانی)", "شنبه تا چهارشنبه ۹:۰۰ تا ۱۲:۳۰ · مبنا: " + (basis() === "last" ? "آخرین" : "پایانی"), open ? "up" : ""));
  }
  function chip(lbl, v, main) { return '<span class="gf-c ' + (v == null ? "" : v < 0 ? "neg" : v > 0 ? "pos" : "") + (main ? " main" : "") + '"><i>' + lbl + "</i> " + (v == null ? "—" : (v < 0 ? "▼ " : v > 0 ? "▲ " : "") + sp(v * 100)) + "</span>"; }
  function paintEx(I, top) {
    var ex = ROOT.querySelector("#gfEx"); if (!ex) return;
    if (!top) { setTxt(ex, ""); return; }
    var f = top.f, c = top.c, p = function (v) { return sp(v * 100); };
    var h = "<b>مثال با عددهای واقعی، صندوق اول رتبه‌بندی (" + esc(f.s) + "):</b><br>" +
      "۱) " + num(c.P) + " ÷ " + num(f.navR) + " − ۱ = <b>" + p(c.fb) + "</b><br>" +
      "۲) حباب ذاتی شمش " + p(I.ib) + " × " + faD((c.sBar * 100).toFixed(1)) + "٪" +
      (c.sCoin > 0 ? " + حباب ذاتی سکه " + p(c.coinApprox ? I.ib : I.cb) + (c.coinApprox ? " (تقریب با شمش)" : "") + " × " + faD((c.sCoin * 100).toFixed(1)) + "٪" : "") + " = <b>" + p(c.ob) + "</b><br>" +
      "۳) (۱ + " + p(c.fb) + ") × (۱ + " + p(c.ob) + ") − ۱ = <b>" + p(c.tot) + "</b>";
    setTxt(ex, h);
  }
  function paint() {
    if (!ROOT) return;
    var I = intr();
    paintSum(I);
    if (W.RUsd) W.RUsd.mount(ROOT.querySelector("#gfUsd"));
    var mi = ROOT.querySelector("#gfMin"), sh = ROOT.querySelector("#gfShare"), bs = ROOT.querySelector("#gfBasis"), ok = ROOT.querySelector("#gfOk"), q = ROOT.querySelector("#gfQ");
    if (mi && D.activeElement !== mi && +mi.value !== UI.minVal) mi.value = UI.minVal || "";
    if (sh && D.activeElement !== sh) sh.value = Math.round(UI.share * 100);
    if (bs) bs.value = UI.basis; if (ok) ok.checked = UI.onlyOk; if (q && D.activeElement !== q && q.value !== UI.q) q.value = UI.q;
    [].forEach.call(ROOT.querySelectorAll("[data-gfmin]"), function (b) { b.classList.toggle("on", +b.dataset.gfmin === UI.minVal); });
    // ranking
    var rk = ranked(I); rk.forEach(function (x, i) { x.rank = i + 1; }); paintEx(I, rk[0]);
    var rmap = {}; rk.forEach(function (x) { rmap[x.f.s] = x.rank; });
    var ol = ROOT.querySelector("#gfRk"), show = UI.all ? rk : rk.slice(0, 10);
    setTxt(ROOT.querySelector("#gfRkN"), "(" + faD(rk.length) + " صندوق پس از فیلتر)");
    setTxt(ol, show.map(function (x) {
      var c = x.c, f = x.f;
      var nm = (f.n || "").replace(/^صندوق (سرمایه‌گذاری|سرمایه گذاری) /, "").trim(), c3 = function (v, m) { return '<span class="gf-c n ' + cl(v) + (m ? " main" : "") + '">' + sp(v == null ? null : v * 100) + "</span>"; };
      return '<li class="' + (x.rank <= 3 ? "gf-top" : "") + '" data-s="' + esc(f.s) + '"><span class="i">' + (x.rank <= 3 ? "★" : "") + faD(x.rank) + '</span><span class="t"><b>' + esc(f.s) + "</b>" +
        (nm && nm !== f.s ? '<small class="gf-fn">' + faD(esc(nm)) + "</small>" : "") + "</span>" +
        c3(c.fb) + c3(c.ob) + c3(c.tot, 1) +
        '<small class="gf-meta"><span>ارزش معاملات \u2066' + num(bT(f.val), 1) + "\u2069 میلیارد ت</span><span>سهم طلا \u2066" + faD((c.share * 100).toFixed(0)) + "٪\u2069" + (c.assumed ? " (فرض)" : "") + "</span><span>۳۰ روز " + sp(f.r30) + "</span><span>حجم \u2066" + num(f.vol) + "\u2069</span></small></li>";
    }).join("") || '<li><span class="i">—</span><span class="t">هیچ صندوقی با این فیلتر نیست.</span><span></span></li>');
    var mb = ROOT.querySelector("#gfMore"); if (mb) { mb.style.display = rk.length > 10 ? "" : "none"; setTxt(mb, UI.all ? "نمایش ۱۰ مورد اول" : "نمایش همه " + faD(rk.length) + " صندوق"); }
    // table
    var rows = visible(I); rows.forEach(function (x) { x.rank = rmap[x.f.s] || null; });
    var col = COLS.find(function (c) { return c[0] === UI.sort; }) || COLS.find(function (c) { return c[0] === "tot"; });
    rows.sort(function (a, b) { var va = col[2](a), vb = col[2](b); var na = va == null || va === "", nb = vb == null || vb === ""; if (na && nb) return 0; if (na) return 1; if (nb) return -1; return (typeof va === "string" ? va.localeCompare(vb, "fa") : va - vb) * UI.dir; });
    [].forEach.call(ROOT.querySelectorAll("#gfT th"), function (th) { var on = th.dataset.c === UI.sort; th.classList.toggle("on", on); th.setAttribute("aria-sort", on ? (UI.dir > 0 ? "ascending" : "descending") : "none"); });
    var tb = ROOT.querySelector("#gfTb"), keep = {};
    rows.forEach(function (x) {
      var tr = ROWS[x.f.s];
      if (!tr) { tr = D.createElement("tr"); tr.dataset.s = x.f.s; tr.innerHTML = COLS.map(function (c) { return '<td class="c-' + c[0] + (["s", "mgr", "navD", "share", "ob"].indexOf(c[0]) < 0 ? " n" : "") + '" data-c="' + c[0] + '"></td>'; }).join(""); ROWS[x.f.s] = tr; }
      COLS.forEach(function (c, i) { setTxt(tr.children[i], cellHTML(c[0], x)); });
      tr.classList.toggle("gf-top", !!x.rank && x.rank <= 3);
      keep[x.f.s] = 1; tb.appendChild(tr);
    });
    Object.keys(ROWS).forEach(function (s) { if (!keep[s] && ROWS[s].parentNode) ROWS[s].parentNode.removeChild(ROWS[s]); });
    paintStatus();
    var ab = D.querySelector("#gfHost > button.ask[data-ask]"); if (ab) ab.setAttribute("data-ask", askQ());
  }
  function paintStatus() {
    if (!ROOT) return;
    var st = ROOT.querySelector("#gfSt"), live = ORDER.filter(function (s) { return F[s].src !== "baked"; }).length;
    var on = mktOpen() && NET.last && Date.now() - NET.last < 150000;
    setTxt(st, '<i class="' + (on ? "on" : "") + '"></i>' + (live ? "زنده: " + faD(live) + " از " + faD(ORDER.length) + " صندوق · " + hm(NET.last) : "داده پایانی " + esc(G.asOf || "")) + (NET.err && !live ? ' · <span class="mut">منبع زنده در دسترس نیست</span>' : ""));
    var src = ROOT.querySelector("#gfSrc");
    if (src && !src.innerHTML) src.innerHTML = "منابع داده ثبت‌شده (" + esc(G.asOf) + "): " + (G.sources || []).map(esc).join(" · ") +
      ". زنده: TGJU (انس، دلار آزاد، گواهی شمش و قیمت برخی صندوق‌ها)، cdn.tsetmc.com (قیمت، NAV و حقیقی/حقوقی) و rahavard365 از طریق رله CORS. " +
      "قیمت‌ها و NAV به ریال؛ ارزش معاملات و پول حقیقی به میلیارد تومان (ورود پول حقیقی ≈ (حجم خرید حقیقی − حجم فروش حقیقی) × قیمت پایانی)؛ خالص دارایی به همت. " +
      (G.missing && G.missing.gs && G.missing.gs.length ? "ترکیب دارایی پیدا نشد: " + G.missing.gs.map(esc).join("، ") + " (سهم فرضی). " : "") +
      (G.missing && G.missing.aum && G.missing.aum.length ? "خالص دارایی منتشرنشده: " + G.missing.aum.map(esc).join("، ") + ". " : "") +
      "صرفاً تحلیلی است، توصیه خرید یا فروش نیست.";
  }
  function place(el) {
    css(); if (!ROOT) ROOT = build();
    var ph = el.querySelector("#gfRoot");
    if (ph && ph !== ROOT) ph.parentNode.replaceChild(ROOT, ph);
    else if (!ph && !el.contains(ROOT)) { var h = el.querySelector("#gfHost"); if (h) h.insertBefore(ROOT, h.querySelector("button.ask")); }
    paint();
  }

  /* ---------- network ---------- */
  var RELAYS = [
    ["allorigins", function (u) { return "https://api.allorigins.win/raw?url=" + encodeURIComponent(u); }],
    ["codetabs", function (u) { return "https://api.codetabs.com/v1/proxy/?quest=" + encodeURIComponent(u); }],
    ["corsproxy", function (u) { return "https://corsproxy.io/?url=" + encodeURIComponent(u); }]
  ];
  var DOWN = {};
  async function jfetch(u, ms) {
    if (typeof fetch !== "function") throw new Error("no fetch");
    var c = typeof AbortController === "function" ? new AbortController() : null, t = setTimeout(function () { c && c.abort(); }, ms || 9000);
    try { var r = await fetch(u, c ? { signal: c.signal, cache: "no-store" } : {}); if (!r.ok) throw new Error("HTTP " + r.status); var tx = await r.text(); return JSON.parse(tx); }
    finally { clearTimeout(t); }
  }
  async function jget(u, opt) {
    opt = opt || {}; var errs = [];
    var tries = (opt.direct === false ? [] : [["direct", function (x) { return x; }]]).concat(RELAYS);
    for (var i = 0; i < tries.length; i++) {
      var nm = tries[i][0], key = nm + "|" + u.split("/")[2];
      if (DOWN[key] && Date.now() < DOWN[key]) continue;
      try { var j = await jfetch(tries[i][1](u), opt.ms); delete DOWN[key]; return j; }
      catch (e) { errs.push(nm + ":" + (e && e.message || e)); DOWN[key] = Date.now() + 10 * 60000; }
    }
    throw new Error(errs.join(" ; ") || "unreachable");
  }
  var nn = function (x) { var v = +String(x == null ? "" : x).replace(/[^\d.\-]/g, ""); return isFinite(v) && String(x == null ? "" : x).trim() !== "" ? v : null; };
  /* TGJU: one CORS-enabled request → ounce, free USD, gold-bar certificate and the fund keys whose prices are fresh */
  var TGK = { alton: "آلتون", atash: "آتش", derakhshan: "درخشان", dorna: "درنا", emerald: "امرالد", ganj: "گنج", ghyrat: "قیراط", gohar: "گوهر", golda: "گلدا", goldis: "گلدیس", javaher: "جواهر", liyan: "لیان", miras: "میراث", riton: "ریتون", rosgold: "رزگلد", roz_toranj: "رز ترنج", tabesh: "تابش", zar: "زر", zarfam: "زرفام", zargar: "زرگر", zarvan: "زروان", zomorod: "زمرد", ayar: "عیار", kahroba: "کهربا", mesghal: "مثقال", naab: "ناب", nafis: "نفیس", hamiyan: "همیان", jaam_tala: "جام طلا", negin_fars: "نگین فارس", lotus: "طلا" };
  async function pollTgju() {
    var urls = ["https://call4.tgju.org/ajax.json", "https://call3.tgju.org/ajax.json"], d = null;
    for (var i = 0; i < urls.length && !d; i++) { try { d = await jfetch(urls[i], 8000); } catch (e) { NET.err = "tgju"; } }
    if (!d || !d.current) return false;
    var c = d.current, today = teh().date;
    var o = c.ons && nn(c.ons.p); if (o > 500) TG.ons = o;
    var u = c.price_dollar_rl && nn(c.price_dollar_rl.p) / 10; if (u > 10000) { TG.usd = u; if (W.RUsd) W.RUsd.feed("tgju", u, Date.parse(String(c.price_dollar_rl.ts || "").replace(" ", "T") + "+03:30") || Date.now(), "free", "tgju", "call4.tgju.org price_dollar_rl"); }
    var g = c.ime_certificate_gold_bars && nn(c.ime_certificate_gold_bars.p); if (g > 1e6) TG.cert = g;
    TG.at = Date.now(); NET.tgju = Date.now();
    if (mktOpen()) Object.keys(TGK).forEach(function (k) {
      var r = c["ime_fund_" + k], f = F[TGK[k]]; if (!r || !f) return;
      var p = nn(r.p), ref = f.last || f.close; if (!p || !ref || String(r.ts || "").slice(0, 10) !== today || Math.abs(p / ref - 1) > 0.08) return; // stale or mismatched key → ignore
      if (f.src === "tsetmc" || f.src === "rahavard") return; // a fuller source already updated this fund
      f.last = p; if (f.y) f.chL = (p / f.y - 1) * 100; f.src = "TGJU"; f.at = Date.now();
    });
    return true;
  }
  /* TSETMC (insCode cached in localStorage) */
  var INS = LS.get("gf_ins", {});
  var norm = function (s) { return String(s || "").replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").replace(/\s+/g, " ").trim(); };
  async function tseIns(sym) {
    if (INS[sym]) return INS[sym];
    var d = await jget("https://cdn.tsetmc.com/api/Instrument/GetInstrumentSearch/" + encodeURIComponent(sym));
    var l = d.instrumentSearch || d.InstrumentSearch || [];
    var m = l.filter(function (x) { return norm(x.lVal18AFC) === norm(sym); }).sort(function (a, b) { return (b.lastDate || 0) - (a.lastDate || 0); })[0];
    if (!m) throw new Error("ins not found"); INS[sym] = String(m.insCode); LS.set("gf_ins", INS); return INS[sym];
  }
  function pick(o, re) { if (!o) return null; for (var k in o) if (re.test(k) && o[k] != null && o[k] !== "") return o[k]; return null; }
  async function fromTse(f) {
    var ins = await tseIns(f.s), base = "https://cdn.tsetmc.com/api/";
    var cp = (await jget(base + "ClosingPrice/GetClosingPriceInfo/" + ins)).closingPriceInfo; if (!cp) throw new Error("no closing");
    var o = { last: +cp.pDrCotVal || null, close: +cp.pClosing || null, y: +cp.priceYesterday || null, vol: +cp.qTotTran5J || 0, val: +cp.qTotCap || 0, tc: +cp.zTotTran || 0, hi: +cp.priceMax || null, lo: +cp.priceMin || null };
    try { var e = await jget(base + "Fund/GetETFByInsCode/" + ins), et = e.etf || e.ETF || e; var red = nn(pick(et, /^pRedTran$|redemption|ابطال/i)), sub = nn(pick(et, /^pSubTran$|subscri|issue|صدور/i)); if (red > 0) o.navR = red; if (sub > 0) o.navI = sub; } catch (x) {}
    try { var ct = (await jget(base + "ClientType/GetClientType/" + ins + "/1/0")).clientType; if (ct) { o.rNet = (+ct.buy_I_Volume) - (+ct.sell_I_Volume); o.rb = +ct.buy_CountI || null; o.rs = +ct.sell_CountI || null; } } catch (x) {}
    return o;
  }
  async function fromRv(f) {
    if (!f.rv) throw new Error("no rahavard id");
    var d = (await jget("https://rahavard365.com/api/v2/asset/" + f.rv, { direct: false, ms: 12000 })).data; if (!d) throw new Error("empty");
    var lt = d.last_trade || {}, cp = d.company_person || {}, fv = (d.fund_values || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0] || {};
    var o = { last: +lt.real_close_price || null, close: +lt.close_price || null, vol: +lt.volume || 0, val: +lt.value || 0, tc: +lt.trade_count || 0, hi: +lt.high_price || null, lo: +lt.low_price || null };
    if (lt.close_price_change != null && o.close) o.y = o.close - (+lt.close_price_change);
    if (+fv.redemption_price > 0) o.navR = +fv.redemption_price; if (+fv.bid_price > 0) o.navI = +fv.bid_price; if (+fv.units > 0) o.units = +fv.units;
    if (cp.person_buy_volume != null) { o.rNet = (+cp.person_buy_volume) - (+cp.person_sell_volume); o.rb = +cp.person_buyer_count || null; o.rs = +cp.person_seller_count || null; }
    return o;
  }
  function apply(f, o, src) {
    ["last", "close", "y", "vol", "val", "tc", "hi", "lo", "navR", "navI", "units", "rb", "rs"].forEach(function (k) { if (o[k] != null && isFinite(o[k]) && (o[k] > 0 || k === "vol" || k === "val" || k === "tc")) f[k] = o[k]; });
    if (f.y) { if (f.last) f.chL = (f.last / f.y - 1) * 100; if (f.close) f.chC = (f.close / f.y - 1) * 100; }
    if (o.rNet != null && isFinite(o.rNet)) { f.realNetVol = o.rNet; f.realIn = Math.round(o.rNet * (f.close || f.last || 0)); }
    if (o.navR) f.navD = teh().date;
    f.src = src; f.at = Date.now();
  }
  async function refreshFund(f) {
    try { apply(f, await fromTse(f), "tsetmc"); NET.tse = Date.now(); return true; } catch (e) { NET.err = "tse"; }
    try { apply(f, await fromRv(f), "rahavard"); NET.rv = Date.now(); return true; } catch (e) { NET.err = "rv"; }
    return false;
  }
  var RR_I = 0, BUSY = false, LAST_FULL = 0;
  async function refreshBatch(n) {
    var list = ORDER.filter(function (s) { return !(F[s].st && /ممنوع|متوقف/.test(F[s].st)); });
    var batch = []; for (var i = 0; i < Math.min(n, list.length); i++) batch.push(F[list[(RR_I + i) % list.length]]);
    RR_I = (RR_I + batch.length) % Math.max(1, list.length);
    var ok = 0, j = 0;
    await Promise.all([0, 1, 2, 3].map(async function () { while (j < batch.length) { var f = batch[j++]; if (await refreshFund(f)) ok++; } }));
    return ok;
  }
  async function refreshAll(force) {
    if (BUSY) return; BUSY = true;
    try {
      await pollTgju();
      var open = mktOpen();
      if (open) { var ok = await refreshBatch(8); if (ok) NET.last = Date.now(); }
      else if (force || Date.now() - LAST_FULL > 30 * 60000) { LAST_FULL = Date.now(); var ok2 = await refreshBatch(ORDER.length); if (ok2) NET.last = Date.now(); }
    } catch (e) { warn(e); }
    finally { BUSY = false; if (S().tab === TAB) paint(); }
  }
  setInterval(function () { if (S().tab === TAB && !D.hidden) refreshAll(false); }, 60000);

  /* ---------- hooks ---------- */
  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    if (t === "boot") { ensureBtn(); if (S().tab === TAB && el) place(el); return; }
    if (t !== TAB || !el) return;
    place(el);
    if (!place._started) { place._started = true; setTimeout(function () { refreshAll(false); }, 50); }
  });
  D.addEventListener("tick", function () { if (S().tab === TAB && ROOT && D.body.contains(ROOT)) paint(); });
  D.addEventListener("usdavg", function () { if (S().tab === TAB && ROOT && D.body.contains(ROOT)) paint(); });

  W.RGFund = { resetNet: function () { for (var k in DOWN) delete DOWN[k]; }, F: F, UI: UI, TG: TG, NET: NET, calc: calc, intr: intr, ranked: ranked, paint: paint, refreshAll: refreshAll, apply: apply, mktOpen: mktOpen, basis: basis, root: function () { return ROOT; } };
})();
