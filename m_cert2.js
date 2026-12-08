/* m_cert2.js — ارزش ذاتی و حباب گواهی‌های سپرده کالایی
   Data: window.CERTI (cert_data.js, generated from cert_intrinsic.json).
   Live inputs: certificate prices from CL (tgju, pollCert in tabs2.js) or window.BCERT (when its values change after load),
   gold/silver ounce from S.xau / S.xag (core.js), free USD from tgju price_dollar_rl (own 60s poll) or USDT/IRT (S.usdtIrt).
   Hooks: "dash" → compact card #cbDash right after «✦ تحلیل امروز» (and the watchlist, if it sits there),
          "cert" → detailed section #cbDetail at the end of the cert tab. Values update in place on every "tick". */
(function () {
  "use strict";
  var W = window, D = document;
  var OZ = 31.1035, COIN_G = 8.133; /* Bahar Azadi coin: 8.133 g × 0.900 = 7.3197 g = 0.23533 oz pure gold */
  var FAD = "۰۱۲۳۴۵۶۷۸۹";
    var TG = { usd: null, at: 0, xau: null, xag: null, lme: {} };

  /* ---------- helpers ---------- */
  function en() { return !!(W.S && W.S.en); }
  function fd(x) { x = String(x); if (en()) return x; return x.replace(/\d/g, function (d) { return FAD[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function num(v, d) { if (v == null || !isFinite(v)) return "—"; if (d == null) d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 10 ? 1 : 2; return fd(Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })); }
  function usd(v) { if (v == null || !isFinite(v)) return "—"; return "$" + num(v, v >= 100 ? 1 : v >= 1 ? 3 : 4); }
  function cmp(v) { if (v == null || !isFinite(v)) return "—"; var a = Math.abs(v); if (a >= 1e9) return num(v / 1e9, 2) + " میلیارد"; if (a >= 1e6) return num(v / 1e6, a >= 1e8 ? 1 : 2) + " م"; if (a >= 1e4) return num(v / 1e3, 1) + " هزار"; return num(v, 0); }
  function sp(v) { if (v == null || !isFinite(v)) return "—"; var s = Math.abs(v).toFixed(1); return "\u2066" + (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + fd(s) + "٪\u2069"; }
  /* worded sign: «▼ منفی ۸٫۵٪» / «▲ مثبت ۲٫۱٪»; number wrapped in LTR isolates so RTL never hides the sign */
  function sgn(v) { if (v == null || !isFinite(v)) return "—"; var a = "\u2066" + fd(Math.abs(v).toFixed(1)) + "٪\u2069"; return v <= -0.05 ? "▼ منفی " + a : v >= 0.05 ? "▲ مثبت " + a : "≈ صفر " + a; }
  function cls2(v) { if (v == null || !isFinite(v)) return "cb-na"; return v < 0 ? "cb-neg" : v > 0 ? "cb-pos" : "cb-flat"; }
  function grp(r) { return r.bi == null ? "na" : r.bi < 0 ? "neg" : "pos"; }
  function cls(v) { if (v == null || !isFinite(v)) return "cb-na"; return v > 3 ? "cb-pos" : v < -3 ? "cb-neg" : "cb-flat"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function C() { return W.CERTI; }
  function bc() { try { return W.BCERT || (typeof BCERT !== "undefined" ? BCERT : null); } catch (e) { return W.BCERT || null; } }
  function cl() { try { return typeof CL !== "undefined" ? CL : null; } catch (e) { return null; } }
  function unitFa(u) { return u === "gram" ? "هر گرم" : u === "kg" ? "هر کیلو" : u === "coin" ? "هر سکه" : u === "cert" ? "هر گواهی" : u; }
  function asOfFa() {
    var a = (C() || {}).asOf || ""; var m = a.match(/(\d{4}\/\d{2}\/\d{2})/), t = a.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return fd(a); var h = t ? (+t[1] % 12) + (/PM/i.test(t[3]) ? 12 : 0) : null;
    return fd(m[1] + (t ? " ساعت " + (h < 10 ? "0" : "") + h + ":" + t[2] : "")) + " (تهران)";
  }
  function byKey(k) { var l = (C() || {}).certs || []; for (var i = 0; i < l.length; i++) if (l[i].key === k) return l[i]; return null; }

  /* ---------- live inputs ---------- */
  var LMEK = { copper: "cu", zinc: "zn", lead: "pb", cuco: "cu" };
  function fresh(t, min) { return t && Date.now() - t < (min || 10) * 60000; }
  /* free dollar = shared average of several free-market sources (window.RUsd in cert_px.js → window.USDAVG; manual override honoured) */
  function rateFree() {
    var c = C(), S = W.S || {}, U = W.RUsd;
    if (U && U.get) { var m = U.get(); if (m && m.value > 10000) return { v: m.value, live: !!m.live && !m.manual, src: m.manual ? "دلار دستی کاربر" : (m.n > 1 ? "میانگین " + fd(m.n) + " منبع" : (m.sources.filter(function (q) { return q.used; })[0] || {}).name || "دلار آزاد"), avg: m }; }
    if (TG.usd && fresh(TG.at)) return { v: TG.usd, live: true, src: "tgju · دلار آزاد" };
    var bk = W.BAKED && W.BAKED.fx && W.BAKED.fx.usdt;
    if (S.usdtIrt > 0 && S.usdtIrt !== bk) return { v: S.usdtIrt, live: true, src: "تتر/تومان (جایگزین دلار آزاد)" };
    return { v: c.usd.free.toman, live: false, src: "tgju" };
  }
  function rateOff() { var c = C(); return { v: c.usd.official.toman, live: false, src: "مرکز مبادله" }; }
  function spot() { return (C() || {}).spot || {}; }
  function ozRec() { return spot().xau || null; }
  function agRec() { return spot().xag || null; }
  function oz() { var S = W.S || {}; if (S.xau > 0) return { v: S.xau, live: true }; if (TG.xau && fresh(TG.at)) return { v: TG.xau, live: true }; return { v: ozRec(), live: false }; }
  function ag() { var S = W.S || {}; if (S.xag > 0) return { v: S.xag, live: true }; if (TG.xag && fresh(TG.at)) return { v: TG.xag, live: true }; return { v: agRec(), live: false }; }
  function lme(b) { if (TG.lme[b] && fresh(TG.at, 30)) return { v: TG.lme[b], live: true }; return { v: (spot().lme || {})[b] || null, live: false }; }
  function hob() { var P = W.RCertPx; var h = P && P.state && P.state.hobab; return h && fresh(h.at || P.state.hobabAt, 24 * 60) ? h : null; }
  function kindFa(k) { return k === "last" ? "آخرین معامله" : "پایانی"; }
  function tfa(ms) { if (!ms || !isFinite(ms)) return ""; try { return new Date(ms).toLocaleString(en() ? "en-GB" : "fa-IR", { timeZone: "Asia/Tehran", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  /* price per underlying unit (gram / kg / coin / certificate) + which price it is */
  function certPrice(c) {
    var rec = c.cert.price_per_unit_toman, per = c.per_cert || 1, L = cl(), x = L && L[c.key];
    if (x && x.pc > 0) {
      var v = x.pc / per;
      if (!(rec && (v / rec > 2 || v / rec < 0.5))) /* unit mismatch guard */
        return { v: v, at: x.at || null, live: !x.approx, kind: x.kind || "last", kindLbl: (x.kindFa || kindFa(x.kind)) + (x.at ? " " + tfa(x.at) : ""), src: x.src || "" };
    }
    return { v: rec, at: null, live: false, kind: c.cert.kind || "close", kindLbl: kindFa(c.cert.kind) + " " + fd(c.cert.date || ""), src: "ثبت‌شده" };
  }
  var ILBL = { spot: "اونس جهانی × دلار آزاد", lme: "LME × دلار آزاد", ime: "میانگین موزون تالار اصلی بورس کالا", kish: "قیر صادراتی تالار کیش × دلار آزاد",
    derived: "ارزش فلز محتوی (مس کاتد بورس کالا + طلا و نقره)", domestic: "قیمت عمده‌فروشی/بازار داخلی" };

  /* ---------- model ---------- */
  function calc(c) {
    var fr = rateFree(), of = rateOff(), o = oz(), a = ag(), P = certPrice(c), g = c.global, ref = c.ref || { kind: "none" }, k = c.key, H = hob(), hr = H && H.rows[k];
    var r = { c: c, P: P.v, Pat: P.at, Plive: P.live, Psrc: P.src, Pkind: P.kind, Plbl: P.kindLbl, free: fr.v, off: of.v, frLive: fr.live, Gusd: null, Glive: false, I: null, Ilive: false, Iwhy: "",
      Ikind: ref.kind, Ilabel: ILBL[ref.kind] || "", Iform: "", Gform: "", refDate: ref.date || "", refSrc: ref.src || "" };
    var ozs = num(o.v) + "$", ags = num(a.v) + "$", frs = num(fr.v);
    /* global price in USD per unit */
    if (g) {
      r.Gusd = g.price_usd_per_unit;
      if (k === "gold" && o.v) { r.Gusd = o.v / OZ * 0.995; r.Glive = o.live; r.Gform = "اونس " + ozs + " ÷ ۳۱٫۱۰۳۵ × ۰٫۹۹۵"; }
      else if (k === "silver" && a.v) { r.Gusd = a.v / OZ * 0.9999; r.Glive = a.live; r.Gform = "اونس نقره " + ags + " ÷ ۳۱٫۱۰۳۵ × ۰٫۹۹۹۹"; }
      else if (k === "coin" && o.v) { r.Gusd = o.v * COIN_G * 0.9 / OZ; r.Glive = o.live; r.Gform = "اونس " + ozs + " × ۸٫۱۳۳ گرم × ۰٫۹۰۰ ÷ ۳۱٫۱۰۳۵"; }
      else if (k === "cuco") { var lc = lme("cu"); if (lc.v && o.v && a.v) { r.Gusd = 0.22 * lc.v / 1000 + 0.001 * o.v / OZ + 0.03 * a.v / OZ; r.Glive = lc.live || o.live || a.live; r.Gform = "۰٫۲۲ × LME مس " + num(lc.v) + "$/t ÷ ۱۰۰۰ + ۰٫۰۰۱ گرم طلا + ۰٫۰۳ گرم نقره"; } }
      else if (LMEK[k]) { var lm = lme(LMEK[k]); if (lm.v) { r.Gusd = lm.v / 1000; r.Glive = lm.live; r.Gform = "LME " + num(lm.v) + "$/t ÷ ۱۰۰۰"; } }
      else r.Gform = usd(g.price_usd_per_unit) + " (" + (g.unit_note || "").slice(0, 90) + ")";
    }
    r.Gf = r.Gusd != null ? r.Gusd * r.free : null; r.Go = r.Gusd != null ? r.Gusd * r.off : null;
    r.Gflive = r.Glive || (r.Gusd != null && fr.live);
    /* intrinsic reference (hobabcheck definitions) */
    var dref = hr && hr.refs && hr.refs.domestic, gref = hr && hr.refs && hr.refs.global;
    if (ref.kind === "spot" || ref.kind === "lme") { r.I = r.Gf; r.Ilive = r.Gflive; r.Iform = r.Gform + " × دلار آزاد " + frs; }
    else if (ref.kind === "ime" || ref.kind === "domestic") {
      var t = ref.toman, live = false, vat = ref.vat || 1;
      if (dref && dref.toman > 0) { t = dref.toman / vat; live = true; r.refDate = dref.date || r.refDate; r.refSrc = dref.src || r.refSrc; }
      r.I = t; r.Ilive = live;
      r.Iform = (vat !== 1 ? num(t * vat) + " ÷ " + fd(vat.toFixed(2)) + " (بدون ارزش افزوده) = " + num(t) : num(t)) + " · " + fd(r.refDate) + " · " + (r.refSrc || "").slice(0, 80);
    }
    else if (ref.kind === "kish") {
      var u = ref.usd, lv = false; if (gref && gref.bench === "IME_BITUMEN" && gref.benchPrice > 0) { u = gref.benchPrice / 1000; lv = true; r.refDate = gref.date || r.refDate; }
      r.I = u * r.free; r.Ilive = lv || fr.live; r.Iform = "قیر ۶۰/۷۰ کیش " + num(u * 1000) + "$/t ÷ ۱۰۰۰ × دلار آزاد " + frs + " · " + fd(r.refDate);
    }
    else if (ref.kind === "derived") {
      var cu = ref.cu_toman, lv2 = false, cref = H && H.rows.copper && H.rows.copper.refs && H.rows.copper.refs.domestic;
      if (cref && cref.toman > 0) { cu = cref.toman; lv2 = true; r.refDate = cref.date || r.refDate; }
      if (cu && o.v && a.v) { r.I = 0.22 * cu + (0.001 * o.v + 0.03 * a.v) / OZ * r.free; r.Ilive = lv2 || o.live || a.live || fr.live;
        r.Iform = "۰٫۲۲ × مس کاتد تالار اصلی " + num(cu) + " + (۰٫۰۰۱ × اونس " + ozs + " + ۰٫۰۳ × اونس نقره " + ags + ") ÷ ۳۱٫۱۰۳۵ × دلار آزاد " + frs; }
    }
    if (r.I == null) r.Iwhy = "مرجع ذاتی پیدا نشد";
    r.bi = r.I ? (r.P / r.I - 1) * 100 : null;
    r.bf = r.Gf ? (r.P / r.Gf - 1) * 100 : null;
    r.bo = r.Go ? (r.P / r.Go - 1) * 100 : null;
    r.iv = (ref.kind === "ime") && r.I && r.Gf ? (r.I / r.Gf - 1) * 100 : null;
    r.ivo = (ref.kind === "ime") && r.I && r.Go ? (r.I / r.Go - 1) * 100 : null;
    r.biLive = r.Plive || r.Ilive; r.bfLive = r.Plive || r.Gflive; r.boLive = r.Plive || r.Glive;
    /* hobabcheck cross-check: live (relay) or recorded at generation time */
    r.hb = hr ? { pct: hr.premium, live: true, at: H.at } : c.hobab ? { pct: c.hobab.premium_pct, live: false, at: Date.parse(c.hobab.at) } : null;
    return r;
  }
  function all() { return ((C() || {}).certs || []).map(calc); }
  function byKeyCalc(k) { var c = byKey(k); return c ? calc(c) : null; }
  function ord(R) { return R.slice().sort(function (x, y) { var a = x.bi == null ? -1 : Math.abs(x.bi), b = y.bi == null ? -1 : Math.abs(y.bi); return b - a; }); }

  /* ---------- in-place writer: every value node has data-cv="key|field" ---------- */
  function tag(live) { return live ? "زنده" : "ثبت‌شده"; }
  /* price status badge: «آخرین معامله» only while the IME session is open AND the certificate traded today (Tehran); otherwise «پایانی» */
  function tehDay(ms) { try { return new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Tehran" }); } catch (e) { return ""; } }
  function sessOpen() { var P = W.RCertPx; try { if (P && P.session) return P.session(); } catch (e) {} return { open: false }; }
  function pst(r) { var s = sessOpen(); return s.open && r.Pkind === "last" && r.Plive && r.Pat && tehDay(r.Pat) === tehDay(Date.now()) ? "last" : "close"; }
  function pstFa(r) { return pst(r) === "last" ? "آخرین معامله" : "پایانی"; }
  function arr(v) { return v == null || !isFinite(v) ? "" : v <= -0.05 ? " ▼" : v >= 0.05 ? " ▲" : ""; }
  function field(r, f) {
    switch (f) {
      case "P": return [num(r.P), "", r.Plive];
      case "Pc": return [cmp(r.P), "", r.Plive];
      case "I": return r.I == null ? ["داده یافت نشد", "cb-na", false] : [num(r.I), "", r.Ilive];
      case "Ic": return r.I == null ? ["—", "cb-na", false] : [cmp(r.I), "", r.Ilive];
      case "Gu": return r.Gusd == null ? ["داده یافت نشد", "cb-na", false] : [usd(r.Gusd), "", r.Glive];
      case "Gf": return r.Gf == null ? ["داده یافت نشد", "cb-na", false] : [num(r.Gf), "", r.Gflive];
      case "Gfc": return r.Gf == null ? ["—", "cb-na", false] : [cmp(r.Gf), "", r.Gflive];
      case "Go": return r.Go == null ? ["داده یافت نشد", "cb-na", false] : [num(r.Go), "", r.Glive];
      case "bi": return [sp(r.bi), cls(r.bi), r.biLive];
      case "biS": return [sgn(r.bi), cls2(r.bi), r.biLive];
      case "bfS": return r.bf == null ? ["— (مرجع جهانی ندارد)", "cb-na", false] : [sgn(r.bf), cls2(r.bf), r.bfLive];
      case "c1": return [short(r), "", r.biLive];
      case "biA": return r.bi == null ? ["—", "cb-na", false] : [sp(r.bi) + arr(r.bi), cls2(r.bi), r.biLive];
      case "bfA": return r.bf == null ? ["—", "cb-na", false] : [sp(r.bf) + arr(r.bf), cls2(r.bf), r.bfLive];
      case "Ps": return [pstFa(r), "", false];
      case "Pt": return [(r.Plive ? (r.Psrc || "ره‌آورد ۳۶۵") + (r.Pat ? " · " + tfa(r.Pat) : "") : "ثبت‌شده " + fd(r.c.cert.date || "")), "", r.Plive];
      case "bf": return [sp(r.bf), cls(r.bf), r.bfLive];
      case "bo": return [sp(r.bo), cls(r.bo), r.boLive];
      case "iv": return [sp(r.iv), cls(r.iv), r.Gflive];
      case "ivo": return [sp(r.ivo), cls(r.ivo), false];
      case "free": return [num(r.free), "", r.frLive];
      case "concl": return [concl(r), "", r.biLive || r.bfLive];
      case "Pk": return [r.Plbl + (r.Psrc && r.Psrc !== "ثبت‌شده" ? " · " + r.Psrc : ""), "", r.Plive];
      case "If": return [r.Iform || "—", "", r.Ilive];
      case "Gfm": return [r.Gform || "—", "", r.Glive];
      case "hb": return r.hb ? [sp(r.hb.pct), cls(r.hb.pct), r.hb.live] : ["—", "cb-na", false];
      case "dh": return r.hb && r.bi != null ? [sp(r.bi - r.hb.pct), "", r.hb.live] : ["—", "cb-na", false];
    }
    return ["—", "", false];
  }
  function cv(k, f, extra) { return '<span class="cb-v' + (extra ? " " + extra : "") + '" data-cv="' + k + "|" + f + '"></span>'; }
  function lt(k, f) { return '<i class="cb-t" data-ct="' + k + "|" + f + '"></i>'; }
  function paint(root) {
    if (!root || !C()) return;
    var AL = all(), R = {}; AL.forEach(function (r) { R[r.c.key] = r; }); regroup(root, AL);
    root.querySelectorAll("[data-cv]").forEach(function (n) {
      var p = n.getAttribute("data-cv").split("|"), r = R[p[0]]; if (!r) return; var o = field(r, p[1]);
      if (n.textContent !== o[0]) n.textContent = o[0];
      var cn = "cb-v" + (n.classList.contains("cb-big") ? " cb-big" : "") + (o[1] ? " " + o[1] : "") + (o[2] ? " cb-live" : "");
      if (n.className !== cn) n.className = cn;
    });
    root.querySelectorAll("[data-ct]").forEach(function (n) {
      var p = n.getAttribute("data-ct").split("|"), r = R[p[0]]; if (!r) return; var t, cn;
      if (p[1] === "P") { var k0 = pst(r); t = k0 === "last" ? "آخرین معامله" : "پایانی"; cn = "cb-t cb-ps " + k0; }
      else { var live = field(r, p[1])[2]; t = tag(live); cn = "cb-t " + (live ? "on" : "off"); }
      if (n.textContent !== t) n.textContent = t; if (n.className !== cn) n.className = cn;
    });
    root.querySelectorAll("[data-cbar]").forEach(function (n) {
      var p = n.getAttribute("data-cbar").split("|"), r = R[p[0]]; if (!r) return;
      var vals = { P: r.P, I: r.I, G: r.Gf }, mx = Math.max(r.P || 0, r.I || 0, r.Gf || 0) || 1, v = vals[p[1]];
      var w = v ? Math.max(2, v / mx * 100).toFixed(1) + "%" : "0%"; if (n.style.width !== w) n.style.width = w;
    });
    root.querySelectorAll("[data-cbst]").forEach(function (n) {
      var last = AL.some(function (r) { return pst(r) === "last"; }), t = last ? "آخرین معامله" : "پایانی", cn = "cb-t cb-ps " + (last ? "last" : "close");
      if (n.textContent !== t) n.textContent = t; if (n.className !== cn) n.className = cn; n.title = last ? "بازار باز است؛ قیمت آخرین معامله امروز" : "بیرون از ساعت بازار؛ قیمت پایانی";
    });
    var rf = rateFree(), ozv = oz(), agv = ag();
    if (W.RUsd) root.querySelectorAll("[data-usdavg]").forEach(function (n) { W.RUsd.mount(n); });
    root.querySelectorAll("[data-cr]").forEach(function (n) {
      var k = n.getAttribute("data-cr"), t = k === "free" ? num(rf.v) : k === "freesrc" ? (rf.live ? "زنده · " : "ثبت‌شده · ") + rf.src :
        k === "oz" ? usd(ozv.v) : k === "ozt" ? tag(ozv.live) : k === "ag" ? usd(agv.v) : k === "agt" ? tag(agv.live) : "";
      if (n.textContent !== t) n.textContent = t;
      if (/t$|src$/.test(k)) { var live = k === "freesrc" ? rf.live : k === "ozt" ? ozv.live : agv.live; var cn = "cb-t " + (live ? "on" : "off"); if (n.className !== cn) n.className = cn; }
    });
  }
  function short(r) {
    if (r.bi == null) return "مرجع ذاتی پیدا نشد.";
    var a = fd(Math.abs(r.bi).toFixed(1)) + "٪";
    return (r.bi < 0 ? "حدود " + a + " ارزان‌تر از ارزش ذاتی" : "حدود " + a + " گران‌تر از ارزش ذاتی") + " (" + r.Ilabel + ")" +
      (r.bf != null && r.Ikind !== "spot" && r.Ikind !== "lme" ? "؛ نسبت به قیمت جهانی با دلار آزاد " + (r.bf < 0 ? "ارزان‌تر" : "گران‌تر") + "." : ".");
  }
  /* split lists: rows [data-cbrow=key] are moved (never rebuilt) between [data-cbgrp=neg|pos|na] lists so value nodes keep identity */
  function regroup(root, R) {
    root.querySelectorAll("[data-cbsplit]").forEach(function (box) {
      var L = { neg: [], pos: [], na: [] }; R.forEach(function (r) { L[grp(r)].push(r); });
      L.neg.sort(function (a, b) { return a.bi - b.bi; }); L.pos.sort(function (a, b) { return b.bi - a.bi; });
      ["neg", "pos", "na"].forEach(function (g) {
        var ul = box.querySelector('[data-cbgrp="' + g + '"]'); if (!ul) return;
        L[g].forEach(function (r) { var row = box.querySelector('[data-cbrow="' + r.c.key + '"]'); if (row && (row.parentNode !== ul || ul.lastElementChild !== row)) ul.appendChild(row); });
        var wrap = ul.closest("[data-cbwrap]"); if (wrap) wrap.style.display = L[g].length ? "" : "none";
        var n = box.querySelector('[data-cbn="' + g + '"]'); if (n) { var t = fd(L[g].length) + " گواهی"; if (n.textContent !== t) n.textContent = t; }
      });
    });
  }
  function concl(r) {
    var n = r.c.name, s = [];
    function dir(v) { return Math.abs(v) < 0.5 ? "تقریباً بدون حباب (" + sp(v) + ")" : fd(Math.abs(v).toFixed(1)) + "٪ حباب " + (v > 0 ? "مثبت" : "منفی"); }
    if (r.bi != null) s.push("نسبت به " + r.Ilabel + " " + dir(r.bi));
    if (r.bf != null && r.Ikind !== "spot" && r.Ikind !== "lme") s.push("نسبت به قیمت جهانی با دلار آزاد " + dir(r.bf) + (r.bo != null ? " و با دلار توافقی " + dir(r.bo) : ""));
    else if (r.bo != null) s.push("با دلار توافقی " + dir(r.bo));
    return s.length ? "گواهی " + n + " (" + r.Plbl + ") " + s.join(" و ") + " دارد." : "مرجع معتبری برای " + n + " پیدا نشد.";
  }

  /* ---------- styles ---------- */
  function css() {
    if (D.getElementById("cbCss")) return; var s = D.createElement("style"); s.id = "cbCss";
    s.textContent = [
      ".cb-pos{color:var(--up)}.cb-neg{color:var(--dn)}.cb-flat{color:var(--tx)}.cb-na{color:var(--mut)}",
      ".cb-v{font-variant-numeric:tabular-nums;white-space:nowrap}",
      ".cb-t{font-style:normal;font-size:12px;line-height:1;padding:2px 5px;border-radius:999px;margin-inline-start:4px;vertical-align:middle;white-space:nowrap;display:inline-block;min-width:3.6em;text-align:center}",
      ".cb-t.on{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up)}.cb-t.off{background:var(--s2);color:var(--mut)}",
      /* dashboard card */
      ".cb-dash .cb-rows{margin-top:var(--sp2,8px)}",
      ".cb-ps{background:transparent;border:1px solid var(--line-strong,var(--line));color:var(--mut);font-size:11px;font-weight:500;padding:3px 7px;min-width:0}",
      ".cb-ps.last{color:var(--tx)}h3 .cb-ps,h4 .cb-ps{margin-inline-start:6px;vertical-align:2px}",
      /* compact list (dash + summary) */
      ".cb-split{--cbc:76px;font-size:14px}",
      ".cb-hd,.cb-rh{display:grid;grid-template-columns:minmax(0,1fr) var(--cbc) var(--cbc) 14px;column-gap:8px;align-items:center}",
      ".cb-hd{font-size:12px;color:var(--mut);padding:0 2px 6px;border-bottom:1px solid var(--line);line-height:1.3}",
      ".cb-hd span:not(:first-child){text-align:right}.cb-hd small{display:block;font-size:11px;opacity:.85}",
      ".cb-grp{margin:0;padding:0;border:0;background:none}",
      ".cb-gh{display:flex;align-items:baseline;gap:8px;font-size:13px;padding:10px 8px 4px;margin-top:2px;border-inline-start:3px solid var(--line)}",
      ".cb-gh b{font-weight:600}.cb-gh b small{font-weight:400;color:var(--mut);font-size:12px;margin-inline-start:4px}.cb-gh .cb-cnt{color:var(--mut);font-size:12px;margin-inline-start:auto}",
      ".cb-g-neg .cb-gh{border-inline-start-color:var(--dn)}.cb-g-pos .cb-gh{border-inline-start-color:var(--up)}",
      ".cb-r{border-bottom:1px solid var(--line)}.cb-gl .cb-r:last-child{border-bottom:0}",
      ".cb-rh{width:100%;min-height:44px;padding:8px 2px;background:none;border:0;color:inherit;font:inherit;text-align:right;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:6px}",
      ".cb-rh:hover{background:var(--s2)}.cb-rh:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}",
      ".cb-n{font-weight:600;font-size:14px;line-height:1.35;min-width:0;overflow-wrap:anywhere;white-space:normal}",
      ".cb-b{direction:ltr;text-align:right;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}",
      ".cb-b .cb-v{font-weight:600}",
      ".cb-chev{width:14px;height:14px;justify-self:end;opacity:.55;background:currentColor;-webkit-mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 6l4 4 4-4' fill='none' stroke='black' stroke-width='2'/%3E%3C/svg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 6l4 4 4-4' fill='none' stroke='black' stroke-width='2'/%3E%3C/svg%3E\") center/contain no-repeat;transition:transform .15s}",
      ".cb-r.open .cb-chev{transform:rotate(180deg)}",
      ".cb-x{padding:2px 8px 10px;font-size:13px}.cb-x[hidden]{display:none}",
      ".cb-x1{margin:0 0 6px;color:var(--tx);line-height:1.7}.cb-x1 .cb-v{white-space:normal}",
      ".cb-kv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0}",
      ".cb-kv>div{background:var(--s2);border-radius:8px;padding:6px 8px;min-width:0}.cb-kv dt{font-size:12px;color:var(--mut);margin:0}.cb-kv dd{margin:2px 0 0;font-weight:600;font-size:14px}",
      ".cb-kv .cb-t{display:block;margin:4px 0 0;width:max-content}",
      ".cb-xs{margin:6px 0 0;font-size:12px;color:var(--mut);line-height:1.7;overflow-wrap:anywhere}.cb-xs .cb-v{white-space:normal}",
      ".cb-help{margin-top:var(--sp2,8px);font-size:12px}.cb-help>summary{cursor:pointer;color:var(--mut);min-height:32px;display:flex;align-items:center}",
      ".cb-ua details:not([open]) .ua-st{display:none}.cb-ua summary{line-height:1.6}.cb-ua summary::after{content:' · منابع';color:var(--mut);font-size:12px}.cb-ua details[open] summary::after{content:''}",
      "@media (max-width:359px){.cb-split{--cbc:68px}.cb-b{font-size:14px}.cb-kv{grid-template-columns:1fr 1fr}}",
      ".cb-sumbox{border:1px solid var(--line);border-radius:var(--r-m,10px);padding:8px 10px;margin:var(--sp2,8px) 0;background:var(--s1)}.cb-sumbox h4{margin:4px 0 8px}",
      ".cb-dash .cb-acts{display:flex;flex-wrap:wrap;gap:var(--sp2,8px);margin-top:var(--sp2,8px);align-items:center}",
      ".cb-btn{min-height:var(--tap,40px);padding:0 14px;border-radius:var(--r-pill,999px);border:1px solid var(--line-strong);background:var(--s2);color:var(--tx);font:inherit;font-size:var(--fs-sm,13px);cursor:pointer}",
      ".cb-btn.pri{background:var(--acc-soft,rgba(165,180,252,.15));border-color:var(--acc)}",
      ".cb-note{font-size:var(--fs-cap,12px);color:var(--mut);margin:var(--sp2,8px) 0 0;line-height:1.7}",
      /* grid span of the dashboard card: fills exactly the empty slot(s) of its row */
      "@media (min-width:600px) and (max-width:1023px){#view>.card.cb-dash[data-s2='2']{grid-column:1/-1}}",
      "@media (min-width:1024px){#view>.card.cb-dash[data-s3='2']{grid-column:span 2}#view>.card.cb-dash[data-s3='3']{grid-column:1/-1}}",
      /* detail section */
      "#view>.card.cb-full{grid-column:1/-1}",
      ".cb-full h4{margin:var(--sp4,16px) 0 var(--sp2,8px);font-size:var(--fs-body,15px)}",
      ".cbw{overflow-x:auto;max-width:100%;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:var(--r-m,10px)}",
      ".card .cbw>table{display:table;width:100%;min-width:var(--cbmin,760px);border-collapse:collapse;overflow:visible}",
      ".card .cbw>table>thead{display:table-header-group;min-width:0;width:auto}.card .cbw>table>tbody{display:table-row-group;min-width:0;width:auto}",
      ".cbw th,.cbw td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap;vertical-align:top}",
      ".cbw th{font-size:11px;color:var(--mut);font-weight:500;background:var(--s2);position:sticky;top:0}",
      ".cbw td.cb-name{position:sticky;right:0;background:var(--s1);font-weight:600;z-index:1}",
      ".cbw tr:last-child td{border-bottom:0}.cbw td small{color:var(--mut);display:block;font-size:12px}",
      ".cb-rates{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:var(--sp2,8px);margin:var(--sp2,8px) 0}",
      ".cb-rate{background:var(--s2);border-radius:var(--r-m,10px);padding:10px 12px;font-size:var(--fs-sm,13px);min-width:0}",
      ".cb-rate b{font-size:var(--fs-body,15px);display:block;margin:2px 0}.cb-rate small{color:var(--mut);display:block;overflow-wrap:anywhere;font-size:11px}",
      ".cb-det{border:1px solid var(--line);border-radius:var(--r-m,10px);margin:var(--sp2,8px) 0;background:var(--s1)}",
      ".cb-det>summary{cursor:pointer;padding:10px 12px;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;list-style:none;min-height:var(--tap,40px)}",
      ".cb-det>summary::-webkit-details-marker{display:none}.cb-det>summary::before{content:'◂';color:var(--mut);transition:transform .15s}.cb-det[open]>summary::before{transform:rotate(-90deg)}",
      ".cb-det>summary .cb-sn{font-weight:600;flex:1 1 auto}.cb-det>summary .cb-ss{font-size:var(--fs-sm,13px)}",
      ".cb-db{padding:0 12px 12px;font-size:var(--fs-sm,13px);line-height:1.9}",
      ".cb-f{background:var(--s2);border-radius:8px;padding:8px 10px;margin:6px 0;overflow-wrap:anywhere}",
      ".cb-concl{border-inline-start:3px solid var(--acc);padding:6px 10px;margin:10px 0;background:var(--s2);border-radius:6px;font-weight:500}",
      ".cb-bars{display:flex;flex-direction:column;gap:6px;margin:8px 0}",
      ".cb-bar{display:grid;grid-template-columns:7.5em minmax(0,1fr) auto;gap:8px;align-items:center;font-size:12px}",
      ".cb-bar .tr{height:12px;background:var(--s2);border-radius:6px;overflow:hidden}.cb-bar .tr>i{display:block;height:100%;border-radius:6px;transition:width .4s}",
      ".cb-bar .bp{background:var(--acc)}.cb-bar .bi{background:var(--warn)}.cb-bar .bg{background:var(--up)}",
      ".cb-src{font-size:11px;color:var(--mut);overflow-wrap:anywhere;line-height:1.8}.cb-src a{color:var(--acc)}",
      ".cb-disc{border:1px solid var(--warn);border-radius:var(--r-m,10px);padding:8px 12px;font-size:var(--fs-sm,13px);color:var(--tx);background:var(--warn-soft,rgba(251,191,36,.1));margin:var(--sp2,8px) 0}",
      ".cb-leg{font-size:11px;color:var(--mut);display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px}",
      "@media (max-width:599px){.cb-bar{grid-template-columns:6em minmax(0,1fr) auto}.cb-det>summary{padding:10px}.cb-db{padding:0 10px 10px}}"
    ].join("\n");
    D.head.appendChild(s);
  }

  /* ---------- dashboard card ---------- */
  /* compact bubble list (dashboard card + cert-tab summary): one header row, one row per certificate (full name, two aligned
     numeric columns), light group headers, tap a row to expand its price details. Rows [data-cbrow] are moved, never rebuilt. */
  function splitHTML(R, rowFn) {
    var L = { neg: [], pos: [], na: [] }; R.forEach(function (r) { L[grp(r)].push(r); });
    var hd = { neg: "حباب منفی <small>ارزان‌تر از ارزش</small>", pos: "حباب مثبت <small>گران‌تر از ارزش</small>", na: "بدون مرجع ذاتی" };
    return '<div class="cb-split" data-cbsplit><div class="cb-hd" aria-hidden="true"><span>گواهی</span><span>حباب ذاتی</span><span>حباب کلی<small>دلار آزاد</small></span><i></i></div>' +
      ["neg", "pos", "na"].map(function (g) {
        return '<div class="cb-grp cb-g-' + g + '" data-cbwrap' + (L[g].length ? "" : ' style="display:none"') + '><div class="cb-gh"><b>' + hd[g] + '</b><span class="cb-cnt" data-cbn="' + g + '"></span></div>' +
          '<div class="cb-gl" data-cbgrp="' + g + '">' + L[g].map(rowFn).join("") + "</div></div>";
      }).join("") + "</div>";
  }
  function listRow(r, sum) {
    var k = r.c.key, id = (sum ? "cbsx-" : "cbdx-") + k;
    return '<div class="cb-r" data-cbrow="' + k + '"><button type="button" class="cb-rh" data-cbtog aria-expanded="false" aria-controls="' + id + '">' +
      '<span class="cb-n">' + esc(r.c.name) + "</span>" +
      '<span class="cb-b">' + cv(k, "biA") + "</span>" +
      '<span class="cb-b">' + cv(k, "bfA") + '</span><i class="cb-chev" aria-hidden="true"></i></button>' +
      '<div class="cb-x" id="' + id + '" hidden>' + (sum ? '<p class="cb-x1">' + cv(k, "c1") + "</p>" : "") +
      '<dl class="cb-kv"><div><dt>قیمت گواهی</dt><dd>' + cv(k, "Pc") + lt(k, "P") + "</dd></div>" +
      "<div><dt>ارزش ذاتی</dt><dd>" + cv(k, "Ic") + "</dd></div>" +
      "<div><dt>جهانی (دلار آزاد)</dt><dd>" + cv(k, "Gfc") + "</dd></div></dl>" +
      '<p class="cb-xs">قیمت: ' + cv(k, "Pt") + " · مرجع ذاتی: " + esc(r.Ilabel || "—") + " · تومان، " + unitFa(r.c.unit) + "</p></div></div>";
  }
  function dashRow(r) { return listRow(r, false); }
  function toggleRow(btn) {
    var x = btn.parentNode.querySelector(".cb-x"); if (!x) return; var open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", open ? "true" : "false"); x.hidden = !open; btn.parentNode.classList.toggle("open", open);
  }
  function bindRows(root) {
    if (!root || root.__cbRows) return; root.__cbRows = 1;
    root.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest("[data-cbtog]") : null; if (b && root.contains(b)) toggleRow(b); });
  }
  var NOTE = "قیمت‌ها تومان برای هر واحد پایه. قیمت گواهی از ره‌آورد ۳۶۵: در ساعت بازار آخرین معامله امروز، بیرون از آن پایانی. حباب = (قیمت گواهی ÷ مرجع − ۱) × ۱۰۰. حباب ذاتی نسبت به مرجع هر کالا مثل حباب‌چک (طلا، سکه و نقره = اونس × دلار آزاد، سرب = LME، فلزات صنعتی/میلگرد/گندله = تالار اصلی بورس کالا، قیر = صادراتی کیش)؛ حباب کلی نسبت به قیمت جهانی × دلار آزاد. ▼ قرمز = حباب منفی (ارزان‌تر از مرجع)، ▲ سبز = حباب مثبت (گران‌تر). روی هر ردیف بزنید تا قیمت‌ها باز شود. توصیه سرمایه‌گذاری نیست.";
  function dashHTML() {
    var R = all();
    return '<section class="card cb-dash" id="cbDash" data-hook><h3>حباب گواهی‌های سپرده <i class="cb-t cb-ps" data-cbst></i></h3>' + '<div class="usdavg cb-ua" data-usdavg></div>' +
      '<div class="cb-rows">' + splitHTML(R, dashRow) + "</div>" +
      '<div class="cb-acts"><button type="button" class="cb-btn pri" data-cb-go>جزئیات کامل ←</button></div>' +
      '<details class="cb-help"><summary>راهنما و روش محاسبه</summary><p class="cb-note">' + NOTE + " داده ثبت‌شده: " + asOfFa() + "</p></details></section>";
  }
  function isWide(e) {
    if (!e || !e.classList) return true; if (!e.classList.contains("card")) return true; if (e.classList.contains("tp") || e.classList.contains("cb-full")) return true;
    return !!e.querySelector("table,canvas,.heat,.scroll,.istat");
  }
  function spans(card) {
    var k = 0, p = card.previousElementSibling; while (p && !isWide(p)) { k++; p = p.previousElementSibling; }
    var nx = card.nextElementSibling, nw = !nx || isWide(nx);
    card.setAttribute("data-s2", nw && k % 2 === 0 ? "2" : "1");
    card.setAttribute("data-s3", nw ? String(3 - (k % 3)) : "1");
  }
  function placeDash(el) {
    var card = el.querySelector("#cbDash");
    if (!card) {
      var t = D.createElement("template"); t.innerHTML = dashHTML(); card = t.content.firstElementChild;
      card.querySelector("[data-cb-go]").onclick = goDetail; bindRows(card);
    }
    var da = el.querySelector(":scope > .card.da"), anchor = da;
    if (da && da.nextElementSibling && da.nextElementSibling.classList.contains("rs-wl")) anchor = da.nextElementSibling;
    if (anchor) { if (anchor.nextElementSibling !== card) anchor.insertAdjacentElement("afterend", card); }
    else if (card.parentNode !== el) { var f = el.firstElementChild; if (f) f.insertAdjacentElement("afterend", card); else el.appendChild(card); }
    spans(card); paint(card);
  }
  function goDetail() {
    var b = D.querySelector('#tabs [data-tab="cert"]'); if (b) b.click();
    setTimeout(function () { var x = D.getElementById("cbDetail"); if (x) { try { x.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { x.scrollIntoView(); } } }, 80);
  }

  /* ---------- cert tab detail ---------- */
  var CAVEAT = {
    gold: "مرجع جهانی = قیمت لحظه‌ای اونس (spot) برای شمش ۹۹۵؛ هزینه حمل، بیمه و واردات لحاظ نشده.",
    silver: "مرجع جهانی = قیمت لحظه‌ای اونس نقره برای عیار ۹۹۹؛ هزینه واردات لحاظ نشده.",
    coin: "فقط طلای خالص سکه (۸٫۱۳۳ گرم × ۰٫۹۰۰ = ۰٫۲۳۵۳ اونس) حساب شده؛ اجرت ضرب و حباب سکه بازار در آن نیست.",
    copper: "LME قرارداد سه‌ماهه (tgju)؛ کرایه، تعرفه و هزینه ورود به ایران لحاظ نشده.",
    zinc: "LME قرارداد سه‌ماهه (tgju)؛ کرایه و هزینه واردات لحاظ نشده.",
    lead: "LME قرارداد سه‌ماهه (tgju)؛ کرایه و هزینه واردات لحاظ نشده.",
    pellet: "مرجع جهانی CFR چین (شامل کرایه دریایی) است و گندله داخلی تحویل درب کارخانه؛ پس اختلاف بزرگ تا حدی ساختاری است.",
    rebar: "مرجع جهانی FOB ترکیه است و میلگرد داخلی تحویل درب کارخانه با بازار و مالیات متفاوت.",
    bitumen: "ارزش ذاتی = قیر صادراتی کیش (دلاری) × دلار آزاد؛ مرجع جهانی FOB بندرعباس (قیمت شاخص هفتگی) است.",
    pista: "مرجع جهانی EXW رفسنجان (قیمت صادراتی پسته دهان‌بست) است.",
    cuco: "ارزش ناخالص فلز محتوی؛ کسور ذوب و پالایش (TC/RC) و ضریب پرداخت کسر نشده، پس ارزش واقعی کمتر است.",
    mox: "مرجع جهانی قیمت مولیبدن (دلار/پوند) × عیار ۶۲٪ گواهی است؛ مشخصات دقیق محموله ممکن است فرق کند.",
    saffron: "قیمت جهانی معتبر و هم‌مشخصات برای زعفران پیدا نشد؛ گواهی از نماد زعف0610پ08 (پرحجم‌ترین) است و حباب‌چک میانگین وزنی همه نمادها را می‌گیرد.",
    kmc: "مرجع = میانه قیمت صفر کیلومتر در سایت‌های خودرو ÷ ۱٫۱۰ (گواهی بدون ارزش افزوده است)."
  };
  function link(u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)) + "</a>"; }
  function detailOne(r) {
    var c = r.c, k = c.key, ref = c.ref || {}, g = c.global, u = unitFa(c.unit), h = "";
    h += '<details class="cb-det" data-cbk="' + k + '"><summary><span class="cb-sn">' + esc(c.name) + "</span>" +
      '<span class="cb-ss">ذاتی ' + cv(k, "bi") + "</span><span class=\"cb-ss\">کلی آزاد " + cv(k, "bf") + "</span><span class=\"cb-ss\">کلی توافقی " + cv(k, "bo") + "</span></summary><div class=\"cb-db\">";
    h += '<div class="cb-concl">' + cv(k, "concl") + lt(k, "concl") + "</div>";
    h += '<div class="cb-bars">' +
      '<div class="cb-bar"><span>قیمت گواهی</span><span class="tr"><i class="bp" data-cbar="' + k + '|P"></i></span>' + cv(k, "P") + "</div>" +
      '<div class="cb-bar"><span>ارزش ذاتی</span><span class="tr"><i class="bi" data-cbar="' + k + '|I"></i></span>' + cv(k, "I") + "</div>" +
      '<div class="cb-bar"><span>جهانی ($ آزاد)</span><span class="tr"><i class="bg" data-cbar="' + k + '|G"></i></span>' + cv(k, "Gf") + "</div></div>" +
      '<div class="cb-note">تومان، ' + u + (c.per_cert && c.per_cert !== 1 ? " · هر گواهی = " + fd(c.per_cert) + " " + (c.unit === "gram" ? "گرم" : c.unit === "coin" ? "سکه" : "") : "") + "</div>";
    h += "<h4>روش محاسبه (همان فرمول حباب‌چک)</h4>";
    h += '<div class="cb-f">قیمت گواهی ' + u + " = " + cv(k, "P") + " تومان" + lt(k, "P") + ' <small class="cb-src">' + cv(k, "Pk") + " · ثبت‌شده: " + num(c.cert.price_per_unit_toman) + " (" + (c.cert.kind === "last" ? "آخرین معامله" : "پایانی") + " " + fd(c.cert.date || "") + ")</small></div>";
    if (r.I != null) {
      h += '<div class="cb-f">ارزش ذاتی (' + esc(r.Ilabel) + ") = " + cv(k, "If") + " = <b>" + cv(k, "I") + "</b>" + lt(k, "I") + "</div>";
      h += '<div class="cb-f">حباب ذاتی = (قیمت گواهی ÷ ارزش ذاتی − ۱) × ۱۰۰ = (' + cv(k, "P") + " ÷ " + cv(k, "I") + " − ۱) × ۱۰۰ = <b>" + cv(k, "bi") + "</b>" + lt(k, "bi") + "</div>";
    } else h += '<div class="cb-f">حباب ذاتی: <b class="cb-na">داده یافت نشد</b> — ' + esc(r.Iwhy) + "</div>";
    if (g) {
      h += '<div class="cb-f">قیمت جهانی ' + u + " = " + cv(k, "Gfm") + " = " + cv(k, "Gu") + " × دلار آزاد " + cv(k, "free") + " = " + cv(k, "Gf") + lt(k, "Gf") + " · با دلار توافقی " + num(r.off) + " = " + cv(k, "Go") + "</div>";
      h += '<div class="cb-f">حباب کلی = (قیمت گواهی ÷ قیمت جهانی تومانی − ۱) × ۱۰۰ = ' + cv(k, "P") + " ÷ " + cv(k, "Gf") + " − ۱ = <b>" + cv(k, "bf") + "</b> (دلار آزاد) · <b>" + cv(k, "bo") + "</b> (دلار توافقی)</div>";
      if (ref.kind === "ime") h += '<div class="cb-f">تالار اصلی بورس کالا نسبت به جهانی = ' + cv(k, "I") + " ÷ " + cv(k, "Gf") + " − ۱ = <b>" + cv(k, "iv") + "</b> (آزاد) · <b>" + cv(k, "ivo") + "</b> (توافقی)</div>";
    } else h += '<div class="cb-f">حباب کلی: <b class="cb-na">داده یافت نشد</b> — قیمت جهانی معتبر و هم‌مشخصات پیدا نشد.</div>';
    h += '<div class="cb-f">مقایسه با حباب‌چک: ' + cv(k, "hb") + lt(k, "hb") + " · اختلاف " + cv(k, "dh") + ' <small class="cb-src">اختلاف معمولاً از نرخ دلار (حباب‌چک: بن‌بست، این صفحه: میانگین چند منبع دلار آزاد) و زمان قیمت اونس است.</small></div>';
    h += "<h4>مرجع ذاتی</h4><p>" + esc(ILBL[ref.kind] || "") + (ref.note ? " — " + esc(ref.note) : "") + (ref.src ? '<br><small class="cb-src">منبع: ' + esc(ref.src) + (ref.date ? " · " + fd(ref.date) : "") + "</small>" : "") + "</p>";
    h += "<h4>مرجع جهانی و شرایط تحویل</h4>";
    if (g) h += "<p>" + cv(k, "Gu") + lt(k, "Gu") + " " + u + ' — <span dir="ltr">' + esc(g.unit_note || "") + "</span> · " + fd(g.date || "") + "</p>";
    h += "<p>⚠ " + esc(CAVEAT[k] || "شرایط تحویل مرجع جهانی با گواهی یکسان نیست.") + "</p>";
    var refs = [c.cert.src.split(" ")[0], "https://hobabcheck.ir/"]; if (g && /^https?:/.test(g.src || "")) refs.push(g.src.split(" ")[0]);
    h += '<div class="cb-src">منابع: ' + refs.map(link).join(" · ") + "</div>";
    return h + "</div></details>";
  }
  function detailHTML() {
    var c = C(), R = all(), U = c.usd;
    var h = '<section class="card cb-full" id="cbDetail" data-hook><h3>ارزش ذاتی و حباب گواهی‌ها</h3>';
    h += '<div class="cb-sumbox" id="cbSum"><h4>جمع‌بندی: گواهی‌های با حباب منفی و مثبت <i class="cb-t cb-ps" data-cbst></i></h4>' + splitHTML(R, function (r) { return listRow(r, true); }) +
      '<p class="cb-note">منفی‌ترین حباب ذاتی اول، سپس حباب مثبت (بیشترین اول). روی هر ردیف بزنید تا خلاصه و قیمت‌ها باز شود. ▼ قرمز = ارزان‌تر از مرجع، ▲ سبز = گران‌تر.</p></div>' + '<div class="usdavg cb-ua" data-usdavg></div>';
    h += '<div class="cb-disc">⚠ این بخش توصیه سرمایه‌گذاری نیست. قیمت گواهی‌ها از ره‌آورد ۳۶۵ (در ساعت بازار آخرین معامله، بعد از آن پایانی). مقدارهای «زنده» با قیمت لحظه‌ای گواهی، اونس، LME و دلار دوباره محاسبه می‌شوند؛ مرجع‌های بورس کالا از حباب‌چک خوانده می‌شوند. داده ثبت‌شده: ' + asOfFa() + ".</div>";
    h += "<h4>نرخ‌های دلار و فلزات پایه</h4><div class=\"cb-rates\">" +
      '<div class="cb-rate">دلار آزاد<b><span class="cb-v" data-cr="free"></span> تومان</b><i class="cb-t" data-cr="freesrc"></i><small>میانگین منابع دلار آزاد (جزئیات بالا) · tgju ثبت‌شده: ' + num(U.free.toman) + " · " + fd(U.free.date) + "<br>" + link("https://call4.tgju.org/ajax.json") + "</small></div>" +
      '<div class="cb-rate">دلار توافقی (رسمی)<b>' + num(U.official.toman) + ' تومان</b><i class="cb-t off">ثبت‌شده</i><small>' + esc(U.official.kind || "") + " · " + fd(U.official.date || "") + "<br>" + link(U.official.src) + "</small></div>" +
      '<div class="cb-rate">اونس طلا<b><span class="cb-v" data-cr="oz"></span></b><i class="cb-t" data-cr="ozt"></i><small>ثبت‌شده: ' + usd(ozRec()) + "</small></div>" +
      '<div class="cb-rate">اونس نقره<b><span class="cb-v" data-cr="ag"></span></b><i class="cb-t" data-cr="agt"></i><small>ثبت‌شده: ' + usd(agRec()) + "</small></div></div>";
    h += "<h4>جدول خلاصه (تومان برای هر واحد پایه)</h4><div class=\"cbw\" style=\"--cbmin:1240px\"><table><thead><tr><th>گواهی</th><th>قیمت گواهی</th><th>مرجع ذاتی</th><th>ارزش ذاتی</th><th>جهانی (دلار)</th><th>جهانی (دلار آزاد)</th><th>جهانی (دلار توافقی)</th><th>حباب ذاتی</th><th>حباب کلی (آزاد)</th><th>حباب کلی (توافقی)</th><th>حباب‌چک</th></tr></thead><tbody>" +
      ord(R).map(function (r) {
        var k = r.c.key;
        return '<tr><td class="cb-name">' + esc(r.c.name) + "<small>" + unitFa(r.c.unit) + "</small></td><td>" + cv(k, "P") + lt(k, "P") + "<small>" + cv(k, "Pk") + "</small></td><td><small>" + esc(r.Ilabel) + "</small></td><td>" + cv(k, "I") + lt(k, "I") + "</td><td>" + cv(k, "Gu") + "</td><td>" + cv(k, "Gf") + lt(k, "Gf") + "</td><td>" + cv(k, "Go") + "</td><td>" + cv(k, "bi") + lt(k, "bi") +
          "</td><td>" + cv(k, "bf") + "</td><td>" + cv(k, "bo") + "</td><td>" + cv(k, "hb") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="cb-leg"><span><b class="cb-neg">قرمز ▼</b> = ارزان‌تر از مرجع (حباب منفی بیش از ۳٪)</span><span><b class="cb-pos">سبز ▲</b> = گران‌تر (حباب مثبت بیش از ۳٪)</span><span><i class="cb-t cb-ps close">پایانی</i>/<i class="cb-t cb-ps last">آخرین معامله</i> وضعیت قیمت گواهی</span><span><i class="cb-t on">زنده</i> با داده لحظه‌ای</span><span><i class="cb-t off">ثبت‌شده</i> از آخرین برداشت</span></div>';
    h += "<h4>جزئیات هر گواهی</h4>" + ord(R).map(detailOne).join("");
    h += "<h4>روش کلی</h4><p class=\"cb-note\" style=\"font-size:var(--fs-sm,13px)\">" + esc(c.method_fa) + "</p>";
    if (c.not_found && c.not_found.length) h += '<p class="cb-note">پیدا نشد: ' + esc(c.not_found.join(" · ")) + "</p>";
    h += '<div class="cb-src">منابع: rahavard365.com (قیمت گواهی) · hobabcheck.ir (مرجع‌های تالار فیزیکی و کیش به نقل از ime.co.ir، فهرست‌های عمده) · tgju.org / بن‌بست / الان‌چند (دلار آزاد، میانگین) · نوبیتکس/والکس/بیت‌پین (تتر، فقط مقایسه) · tgju.org (اونس، LME) · boursenews.ir (دلار توافقی) · beyondex.asia / homancorp.com / qitfoods.com / hellenicshippingnews.com (جهانی)</div>';
    h += '<div class="cb-disc">این محاسبات صرفاً آموزشی و تحلیلی است و توصیه خرید یا فروش نیست. پیش از هر تصمیم، تابلو رسمی بورس کالا را بررسی کنید. داده ثبت‌شده: ' + asOfFa() + ".</div>";
    return h + "</section>";
  }
  function placeDetail(el) {
    var sec = el.querySelector("#cbDetail");
    if (!sec) { var t = D.createElement("template"); t.innerHTML = detailHTML(); sec = t.content.firstElementChild; bindRows(sec); }
    if (sec.parentNode !== el || sec.nextElementSibling && !sec.nextElementSibling.hasAttribute("data-hook")) el.appendChild(sec);
    paint(sec);
  }

  /* ---------- live ---------- */
  function refresh() {
    var a = D.getElementById("cbDash"), b = D.getElementById("cbDetail");
    if (a) paint(a); if (b) paint(b);
  }
  function pollUsd() {
    if (typeof fetch !== "function" || D.hidden) return;
    var urls = ["https://call4.tgju.org/ajax.json", "https://call3.tgju.org/ajax.json"], i = 0;
    (function next() {
      if (i >= urls.length) return; var u = urls[i++];
      fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        var cur = (d && d.current) || {}, f = function (key) { var x = cur[key]; return x ? +String(x.p || "").replace(/[^\d.]/g, "") : NaN; };
        var v = f("price_dollar_rl") / 10;
        if (!v || v < 10000) throw 0; TG.usd = v; TG.at = Date.now();
        if (W.RUsd) { var tsx = cur.price_dollar_rl && Date.parse(String(cur.price_dollar_rl.ts || "").replace(" ", "T") + "+03:30"); W.RUsd.feed("tgju", v, tsx || Date.now(), "free", "tgju", "call4.tgju.org price_dollar_rl"); }
        if (f("ons") > 0) TG.xau = f("ons"); if (f("silver") > 0) TG.xag = f("silver");
        [["cu", "basemetal-london-copper"], ["zn", "basemetal-zinc"], ["pb", "basemetal-lead"]].forEach(function (p) { var y = f(p[1]); if (y > 100) TG.lme[p[0]] = y; });
        refresh();
      }).catch(function () { next(); });
    })();
  }
  W.CERT2 = { calc: calc, all: all, byKey: byKeyCalc, refresh: refresh, rateFree: rateFree, _tg: TG };

  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    if (!C() || !el) return;
    if (t === "boot") {
      css();
      var st = (W.S && W.S.tab) || "dash"; if (st === "dash") placeDash(el); else if (st === "cert") placeDetail(el);
      return;
    }
    css();
    if (t === "dash") placeDash(el);
    else if (t === "cert") placeDetail(el);
  });
  if (!W.__cb2Tick) { W.__cb2Tick = 1; D.addEventListener("tick", function () { try { refresh(); } catch (e) { console.error(e); } }); D.addEventListener("usdavg", function () { try { refresh(); } catch (e) { console.error(e); } }); setTimeout(pollUsd, 1500); setInterval(pollUsd, 60000); }
})();
