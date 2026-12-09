/* features/f_core.js — shared core for the «ویژه‌ها» hub (window.FX).
   Reads only existing app globals (BCERT/CL/CERT2, GFUND/RGFund, S.tk/S.mk, BAKED, RMarket, USDAVG, CERT_HIST/RCertPx).
   Never invents numbers: a missing value is null and is printed as «داده موجود نیست». */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.FX && W.FX._v) return;
  var NA = "داده موجود نیست";
  var DISC = "تحلیل عددی است، توصیه سرمایه‌گذاری نیست";
  var FAD = "۰۱۲۳۴۵۶۷۸۹";
  function St() { return W.S || {}; }
  function ok(v) { return v != null && typeof v === "number" && isFinite(v); }
  function faD(x) { x = String(x); return St().en ? x : x.replace(/\d/g, function (d) { return FAD[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function iso(s) { return String(s == null ? "" : s); }
  function wrap(s) { return "\u2066" + s + "\u2069"; }
  /* number: fixed decimals (auto by magnitude when d==null) */
  function num(v, d) {
    if (!ok(v)) return NA;
    if (d == null) { var a = Math.abs(v); d = a >= 1000 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 6; }
    return wrap(faD(Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })));
  }
  /* signed percent; v is already in percent units */
  function pc(v, d) {
    if (!ok(v)) return NA; d = d == null ? 2 : d; var a = Math.abs(v), s = a < Math.pow(10, -d) / 2 ? "" : v > 0 ? "+" : "−";
    return wrap(s + faD(a.toFixed(d)) + "٪");
  }
  /* compact toman: 1.2 میلیارد … */
  function tm(v, unit) {
    if (!ok(v)) return NA; var a = Math.abs(v), s = v < 0 ? "−" : "", u = unit == null ? " تومان" : unit;
    if (a >= 1e12) return wrap(s + faD((a / 1e12).toFixed(2)) + " همت") + (u ? "" : "");
    if (a >= 1e9) return wrap(s + faD((a / 1e9).toFixed(2)) + " میلیارد") + u;
    if (a >= 1e7) return wrap(s + faD((a / 1e6).toFixed(1)) + " میلیون") + u;
    return wrap(s + faD(Math.round(a).toLocaleString("en-US"))) + u;
  }
  function cls(v) { return !ok(v) ? "" : v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* parse a user-typed number with Persian/Arabic digits and separators */
  function pnum(s) {
    if (typeof s === "number") return isFinite(s) ? s : null;
    s = String(s == null ? "" : s).replace(/[۰-۹]/g, function (d) { return FAD.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[٬,\s]/g, "").replace(/٫/g, ".").replace(/−/g, "-");
    if (s === "" || s === "-" || s === ".") return null; var v = Number(s); return isFinite(v) ? v : null;
  }
  /* "۱٫۵۱ هزار میلیارد" (toman) → number */
  function parseFaAmount(s) {
    if (s == null) return null; var t = String(s), n = pnum((t.match(/[\d۰-۹٫.,٬]+/) || [""])[0]); if (n == null) return null;
    var m = /هزار میلیارد|همت/.test(t) ? 1e12 : /میلیارد/.test(t) ? 1e9 : /میلیون/.test(t) ? 1e6 : /هزار/.test(t) ? 1e3 : 1;
    return n * m;
  }
  function tehDate(ts) { try { return new Date(ts).toLocaleDateString(St().en ? "en-GB" : "fa-IR-u-ca-persian", { timeZone: "Asia/Tehran" }); } catch (e) { return ""; } }
  function tehTime(ts) { try { return new Date(ts).toLocaleString(St().en ? "en-GB" : "fa-IR-u-ca-persian", { timeZone: "Asia/Tehran", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function toast(m) { try { if (typeof W.toast === "function") W.toast(m); } catch (e) {} }

  /* ---------- storage: RStore.ns("fx") (local + cloud sync when signed in), memory fallback ---------- */
  var MEM = {};
  var store = {
    get: function (k, d) { try { if (W.RStore) { var v = W.RStore.get("fx." + k); return v === undefined || v === null ? d : v; } } catch (e) {} return MEM[k] === undefined ? d : JSON.parse(JSON.stringify(MEM[k])); },
    set: function (k, v) { try { if (W.RStore) { W.RStore.set("fx." + k, v); return; } } catch (e) {} MEM[k] = JSON.parse(JSON.stringify(v)); },
    on: function (k, fn) { try { if (W.RStore) return W.RStore.on("fx." + k, fn); } catch (e) {} return function () {}; }
  };

  /* ---------- data adapters ---------- */
  var G = function (n) { try { return W[n] != null ? W[n] : (0, eval)("typeof " + n + "!=='undefined'?" + n + ":undefined"); } catch (e) { return undefined; } };
  function usd() {
    var A = W.USDAVG; if (A && ok(A.value)) return { v: A.value, src: A.manual ? "دلار دستی" : "میانگین دلار آزاد", live: !!A.live };
    var C = W.CERTI; if (C && C.usd && C.usd.free && ok(C.usd.free.toman)) return { v: C.usd.free.toman, src: "tgju (ثبت‌شده)", live: false };
    var B = W.BAKED; if (B && B.fx && ok(B.fx.usd)) return { v: B.fx.usd, src: "ثبت‌شده", live: false };
    return { v: null, src: NA, live: false };
  }
  function ounce() {
    var s = St(); if (ok(s.xau)) return { v: s.xau, live: true };
    var g = W.GFUND && W.GFUND.market; if (g && ok(g.ounce)) return { v: g.ounce, live: false };
    var B = W.BAKED; if (B && B.fx && ok(B.fx.ounce)) return { v: B.fx.ounce, live: false };
    return { v: null, live: false };
  }
  function certs() {
    var BC = W.BCERT, CLm = G("CL") || {}, out = [];
    if (!BC || !BC.list) return out;
    BC.list.forEach(function (c) {
      var L = CLm[c.k], R2 = null; try { R2 = W.CERT2 && W.CERT2.byKey ? W.CERT2.byKey(c.k) : null; } catch (e) {}
      var up = L && ok(L.up) ? L.up : c.up, pcp = L && ok(L.pc) ? L.pc : c.pc, ch = L && ok(L.ch) ? L.ch : c.ch;
      out.push({ id: "cert:" + c.k, key: c.k, type: "cert", typeFa: "گواهی سپرده", name: "گواهی " + c.n, short: c.n, sym: c.s,
        price: ok(pcp) ? pcp : null, unitPrice: ok(up) ? up : null, unitFa: c.ul, certUnit: c.u, ch: ok(ch) ? ch : null,
        val: parseFaAmount(c.val), live: !!(L && L.kind === "last"),
        bi: R2 && ok(R2.bi) ? R2.bi : null, bf: R2 && ok(R2.bf) ? R2.bf : null, bo: R2 && ok(R2.bo) ? R2.bo : null,
        I: R2 && ok(R2.I) ? R2.I : null, Ilabel: R2 ? R2.Ilabel : "", P: R2 && ok(R2.P) ? R2.P : null, usdLinked: true });
    });
    return out;
  }
  function funds() {
    var out = [], RG = W.RGFund, GF = W.GFUND; if (!GF || !GF.funds) return out;
    var list = GF.funds.map(function (b) { return RG && RG.F && RG.F[b.s] ? RG.F[b.s] : b; });
    var I = null; try { I = RG && RG.intr ? RG.intr() : null; } catch (e) {}
    list.forEach(function (f) {
      var c = null; try { c = RG && RG.calc ? RG.calc(f, I || undefined) : null; } catch (e) {}
      var P = c && ok(c.P) ? c.P : (f.close || f.last);
      out.push({ id: "fund:" + f.s, key: f.s, type: "fund", typeFa: "صندوق طلا", name: "صندوق " + f.s, short: f.s,
        price: ok(P) ? P / 10 : null, ch: ok(f.chC) ? f.chC : ok(f.chL) ? f.chL : null, val: ok(f.val) ? f.val / 10 : null,
        nav: ok(f.navR) ? f.navR / 10 : null, fb: c && ok(c.fb) ? c.fb * 100 : null, ob: c && ok(c.ob) ? c.ob * 100 : null,
        tot: c && ok(c.tot) ? c.tot * 100 : null, share: c && ok(c.share) ? c.share : null, assumed: !!(c && c.assumed),
        halted: !!(c && c.halted), spark: Array.isArray(f.spark) ? f.spark.map(function (x) { return x / 10; }) : null, usdLinked: true });
    });
    return out;
  }
  function crypto() {
    var s = St(), u = usd().v, out = [], tk = s.tk || {}, seen = {};
    Object.keys(tk).forEach(function (k) {
      if (!/USDT$/.test(k)) return; var t = tk[k]; if (!t || !ok(+t.c)) return; var b = k.replace(/USDT$/, "");
      if (seen[b]) return; seen[b] = 1;
      out.push({ id: "crypto:" + b, key: b, type: "crypto", typeFa: "رمزارز", name: b, short: b, usdPrice: +t.c, price: ok(u) ? +t.c * u : null,
        ch: ok(+t.ch) ? +t.ch : null, val: ok(+t.q) && ok(u) ? +t.q * u : null, live: true, usdLinked: true });
    });
    (s.mk || []).forEach(function (m) {
      var b = String(m.symbol || "").toUpperCase(); if (!b || seen[b] || !ok(+m.current_price)) return; seen[b] = 1;
      out.push({ id: "crypto:" + b, key: b, type: "crypto", typeFa: "رمزارز", name: b, short: b, usdPrice: +m.current_price, price: ok(u) ? +m.current_price * u : null,
        ch: ok(+m.price_change_percentage_24h) ? +m.price_change_percentage_24h : null, val: ok(+m.total_volume) && ok(u) ? +m.total_volume * u : null, live: true, usdLinked: true });
    });
    return out;
  }
  function stockSyms() {
    var B = W.BAKED || {}, set = {}, wl = [];
    (B.picks || []).forEach(function (p) { set[p.s] = 1; });
    try { wl = (W.RStore && W.RStore.get("watchlist", [])) || []; } catch (e) {}
    wl.forEach(function (x) { if (x && x.t === "stock" && x.s) set[x.s] = 1; });
    store.get("port", []).forEach(function (h) { if (h && /^stock:/.test(h.id)) set[h.id.slice(6)] = 1; });
    return Object.keys(set);
  }
  function stock(sym) {
    var q = null; try { q = W.RMarket && W.RMarket.quoteNow ? W.RMarket.quoteNow(sym) : null; } catch (e) {}
    if (!q) { var p = ((W.BAKED || {}).picks || []).filter(function (x) { return x.s === sym; })[0]; if (p) q = { sym: p.s, name: p.n, price: p.p, change: p.ch, closes: p.cl }; }
    if (!q || !ok(q.price)) return { id: "stock:" + sym, key: sym, type: "stock", typeFa: "سهام", name: sym, short: sym, price: null, ch: null, val: null, usdLinked: false };
    return { id: "stock:" + sym, key: sym, type: "stock", typeFa: "سهام", name: sym + (q.name ? " · " + q.name : ""), short: sym, price: q.price / 10, ch: ok(q.change) ? q.change : null,
      val: ok(q.value) ? q.value / 10 : null, closes: Array.isArray(q.closes) ? q.closes.map(function (x) { return x / 10; }) : null, live: q.src === "live", usdLinked: false };
  }
  function stocks() { return stockSyms().map(stock); }
  /* physical gold & cash quotes from the app's snapshot (BAKED.fx) — toman */
  var PHYS = [ // grams of pure gold per piece: Bahar Azadi 8.133 g × 0.900; half 4.0665 g; quarter 2.0333 g; 18k gram ×0.75; mesghal 4.6083 g ×0.705 (17-ayar آبشده)
    ["emami", "سکه امامی", 8.133 * 0.9], ["half", "نیم‌سکه", 4.0665 * 0.9], ["quarter", "ربع‌سکه", 2.0333 * 0.9], ["g18", "طلای ۱۸ عیار (گرم)", 0.75]];
  function phys() {
    var fx = (W.BAKED || {}).fx || {}, irt = St().irt || {}, out = [];
    PHYS.forEach(function (p) {
      var v = fx[p[0]]; out.push({ id: "phys:" + p[0], key: p[0], type: "phys", typeFa: "طلای فیزیکی", name: p[1], short: p[1], price: ok(v) ? v : null, pure: p[2], ch: null, val: null, usdLinked: true, live: false });
    });
    return out;
  }
  function cashAssets() {
    var u = usd();
    return [{ id: "cash:irr", key: "irr", type: "cash", typeFa: "نقد", name: "نقد تومانی", short: "نقد", price: 1, ch: 0, usdLinked: false },
      { id: "dep:irr", key: "dep", type: "dep", typeFa: "سپرده بانکی", name: "سپرده بانکی", short: "سپرده", price: 1, ch: 0, usdLinked: false },
      { id: "fx:usd", key: "usd", type: "fx", typeFa: "ارز", name: "دلار آزاد", short: "دلار", price: u.v, ch: null, usdLinked: true }];
  }
  var CACHE = { at: 0, list: null };
  function universe(force) {
    if (!force && CACHE.list && Date.now() - CACHE.at < 1500) return CACHE.list;
    var l = [].concat(certs(), funds(), crypto(), stocks(), phys(), cashAssets());
    CACHE = { at: Date.now(), list: l }; return l;
  }
  function find(id) { var l = universe(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    if (/^stock:/.test(id)) return stock(id.slice(6));
    if (/^crypto:/.test(id)) return { id: id, key: id.slice(7), type: "crypto", typeFa: "رمزارز", name: id.slice(7), short: id.slice(7), price: null, ch: null, usdLinked: true };
    return null; }
  /* history: [{t,c}] in toman per unit used by universe price (certs → per certificate) */
  function history(id) {
    if (/^cert:/.test(id)) {
      var k = id.slice(5), H = null;
      try { H = W.RCertPx && W.RCertPx.baked ? W.RCertPx.baked(k) : null; } catch (e) {}
      if (!H || !H.length) { var B = W.CERT_HIST && W.CERT_HIST.bars && W.CERT_HIST.bars[k]; if (B) H = B.map(function (r) { return { t: r[0], c: r[4] }; }); }
      return (H || []).filter(function (x) { return x && ok(x.t) && ok(x.c); }).map(function (x) { return { t: x.t, c: x.c }; });
    }
    return [];
  }
  var api = { _v: 1, NA: NA, DISC: DISC, ok: ok, faD: faD, num: num, pc: pc, tm: tm, cls: cls, esc: esc, pnum: pnum, parseFaAmount: parseFaAmount,
    tehDate: tehDate, tehTime: tehTime, toast: toast, store: store, usd: usd, ounce: ounce, certs: certs, funds: funds, crypto: crypto, stocks: stocks,
    stock: stock, phys: phys, cashAssets: cashAssets, universe: universe, find: find, history: history, reg: {}, order: [],
    add: function (def) { if (!api.reg[def.id]) api.order.push(def.id); api.reg[def.id] = def; } };
  /* small UI helpers */
  api.disc = function () { return '<p class="fx-disc">⚠︎ ' + DISC + "</p>"; };
  api.na = function () { return '<span class="fx-na">' + NA + "</span>"; };
  api.field = function (id, label, val, opt) { opt = opt || {};
    return '<label class="fx-f"><span>' + label + '</span><input id="' + id + '" inputmode="' + (opt.text ? "text" : "decimal") + '" ' + (opt.type ? 'type="' + opt.type + '"' : "") + ' value="' + esc(val == null ? "" : val) + '"' + (opt.ph ? ' placeholder="' + esc(opt.ph) + '"' : "") + "></label>"; };
  api.select = function (id, label, items, cur) {
    return '<label class="fx-f"><span>' + label + '</span><select id="' + id + '">' + items.map(function (it) { return '<option value="' + esc(it[0]) + '"' + (it[0] === cur ? " selected" : "") + ">" + esc(it[1]) + "</option>"; }).join("") + "</select></label>"; };
  api.assetOptions = function (filter) {
    var groups = {}, order = [];
    universe().forEach(function (a) { if (filter && !filter(a)) return; if (!groups[a.typeFa]) { groups[a.typeFa] = []; order.push(a.typeFa); } groups[a.typeFa].push(a); });
    return order.map(function (g) { return '<optgroup label="' + esc(g) + '">' + groups[g].map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + "</option>"; }).join("") + "</optgroup>"; }).join("");
  };
  /* SVG donut: parts [{v,label,color}] */
  var PAL = ["var(--acc)", "var(--acc2)", "var(--acc3)", "#f472b6", "#60a5fa", "#a3e635", "#fb923c", "#c084fc", "#2dd4bf", "#94a3b8"];
  api.PAL = PAL;
  api.donut = function (parts, center) {
    var tot = parts.reduce(function (s, p) { return s + (p.v > 0 ? p.v : 0); }, 0); if (!(tot > 0)) return "";
    var r = 52, C = 2 * Math.PI * r, off = 0;
    var segs = parts.filter(function (p) { return p.v > 0; }).map(function (p, i) { var L = p.v / tot * C; var s = '<circle r="' + r + '" cx="70" cy="70" fill="none" stroke="' + (p.color || PAL[i % PAL.length]) + '" stroke-width="20" stroke-dasharray="' + L.toFixed(2) + " " + (C - L).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>'; off += L; return s; }).join("");
    return '<svg class="fx-donut" viewBox="0 0 140 140" role="img" aria-label="نمودار ترکیب"><g transform="rotate(-90 70 70)">' + segs + '</g><text x="70" y="75" text-anchor="middle" font-size="13" fill="currentColor">' + esc(center || "") + "</text></svg>";
  };
  /* SVG multi-line chart: series [{pts:[{t,v}], color, name}] */
  api.lines = function (series, h) {
    h = h || 170; var Wd = 360, all = []; series.forEach(function (s) { s.pts.forEach(function (p) { if (ok(p.v)) all.push(p); }); });
    if (all.length < 2) return '<p class="fx-na">' + NA + "</p>";
    var t0 = Math.min.apply(null, all.map(function (p) { return p.t; })), t1 = Math.max.apply(null, all.map(function (p) { return p.t; }));
    var v0 = Math.min.apply(null, all.map(function (p) { return p.v; })), v1 = Math.max.apply(null, all.map(function (p) { return p.v; }));
    if (v1 === v0) v1 = v0 + 1; if (t1 === t0) t1 = t0 + 1;
    var X = function (t) { return 4 + (Wd - 8) * (t - t0) / (t1 - t0); }, Y = function (v) { return 8 + (h - 24) * (1 - (v - v0) / (v1 - v0)); };
    var paths = series.map(function (s) { var d = s.pts.filter(function (p) { return ok(p.v); }).map(function (p, i) { return (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1); }).join(""); return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="4 3"' : "") + "/>"; }).join("");
    var leg = series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + "</span>"; }).join("");
    return '<svg class="fx-chart" viewBox="0 0 ' + Wd + " " + h + '" preserveAspectRatio="none" role="img" aria-label="نمودار">' + paths + '</svg><div class="fx-leg">' + leg + "</div>";
  };
  W.FX = api;
})();
