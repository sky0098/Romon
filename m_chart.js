/* m_chart.js — shared professional chart component (window.RKChart) on top of KLineChart v9 (Apache-2.0,
 * vendored at vendor/klinecharts.min.js and lazy-loaded the first time a chart mounts; license in vendor/klinecharts.LICENSE.txt).
 * Used by the TA tab (certificates, TSE, crypto, file import). Features:
 *  - candles / hollow / OHLC bars / line / area; normal · log · percent scale; Jalali time axis + Persian crosshair readout
 *  - grouped TradingView-style drawing toolbar (Persian labels + icons), magnet, lock/hide all, delete, undo, style edit
 *  - indicator sheet (search, params, multiple sub-pane instances, remove) — 27 built-ins + 14 custom = 41
 *  - compare overlay (% from first visible bar), date-range presets, PNG export, fullscreen, theme from app CSS vars
 *  - per-symbol layout (drawings, indicators, chart type, scale) in localStorage "romon.kc.v1"
 *  - forecast cone overlay (RForecast path) as a dashed projection with 50% / 80% bands
 * API: RKChart.mount(el, {tfs:[[v,label]], tf, onTf(v), loadCompare(q)→Promise<{name,candles}>, compareHint})
 *   → handle {setData(candles,{key,market,tf,closeOnly,name}), setForecast(F,key|null), setTf(v), theme(), state, chart, ...}
 *   RKChart.ready() → Promise<klinecharts>; RKChart.IND (catalogue); RKChart.TOOLS (groups); RKChart.jal(t) Jalali. */
(function () {
  "use strict";
  var W = window, D = document;
  var SRC = "vendor/klinecharts.min.js?v=9.8.12";
  var LSK = "romon.kc.v1";
  var log = function (e) { try { console.warn("[m_chart]", e && e.message || e); } catch (_) {} };
  var ESC = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var fin = function (x) { return x != null && isFinite(x); };

  /* ---------- digits / numbers ---------- */
  var PREF = loadPref();
  function loadPref() { try { return JSON.parse(localStorage.getItem(LSK + ".pref") || "{}") || {}; } catch (e) { return {}; } }
  function savePref() { try { localStorage.setItem(LSK + ".pref", JSON.stringify(PREF)); } catch (e) {} }
  function faOn() { if (PREF.digits === "fa") return true; if (PREF.digits === "en") return false; return !(W.S && W.S.en); }
  function fd(s) { s = String(s); return faOn() ? s.replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }).replace(/\./g, "٫").replace(/,/g, "٬") : s; }
  function nf(v, dec) {
    if (!fin(v)) return "—"; var a = Math.abs(v); if (dec == null) dec = a >= 1000 ? 0 : a >= 10 ? 2 : a >= 1 ? 3 : 5;
    var s = v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); return fd(s);
  }
  function vf(v) { if (!fin(v)) return "—"; var a = Math.abs(v); return a >= 1e9 ? fd((v / 1e9).toFixed(2)) + " B" : a >= 1e6 ? fd((v / 1e6).toFixed(2)) + " M" : a >= 1e3 ? fd((v / 1e3).toFixed(1)) + " K" : fd(Math.round(v)); }
  function pf(v) { if (!fin(v)) return "—"; return (v > 0 ? "+" : v < 0 ? "−" : "") + fd(Math.abs(v).toFixed(2)) + "٪"; }

  /* ---------- Jalali (jalaali algorithm) ---------- */
  var div = function (a, b) { return ~~(a / b); }, mod = function (a, b) { return a - ~~(a / b) * b; };
  function jalCal(jy) { var br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178], bl = br.length, gy = jy + 621, lp = -14, jp = br[0], jm, jump = 0, n, i;
    for (i = 1; i < bl; i++) { jm = br[i]; jump = jm - jp; if (jy < jm) break; lp = lp + div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
    n = jy - jp; lp = lp + div(n, 33) * 8 + div(mod(n, 33) + 3, 4); if (mod(jump, 33) === 4 && jump - n === 4) lp += 1;
    var gl = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150, march = 20 + lp - gl; return { gy: gy, march: march }; }
  function g2d(gy, gm, gd) { var d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408; return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752; }
  function d2g(jdn) { var j = 4 * jdn + 139361631; j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908; var i = div(mod(j, 1461), 4) * 5 + 308, gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1, gy = div(j, 1461) - 100100 + div(8 - gm, 6); return { gy: gy, gm: gm, gd: gd }; }
  function g2j(gy, gm, gd) { var jdn = g2d(gy, gm, gd), g = d2g(jdn), jy = g.gy - 621, r = jalCal(jy), k = jdn - g2d(g.gy, 3, r.march), jm, jd;
    if (k >= 0) { if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy: jy, jm: jm, jd: jd }; } k -= 186; } else { jy -= 1; k += 179; if (jalCal(jy).march === 0) k += 1; }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1; return { jy: jy, jm: jm, jd: jd }; }
  var JM = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
  var TEH = 3.5 * 3600e3;
  function jal(t) { var d = new Date(t + TEH), j = g2j(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); j.hh = d.getUTCHours(); j.mi = d.getUTCMinutes(); return j; }
  var p2 = function (x) { return String(x).padStart(2, "0"); };
  function jFull(t, intra) { var j = jal(t); return fd(j.jy + "/" + p2(j.jm) + "/" + p2(j.jd) + (intra ? " " + p2(j.hh) + ":" + p2(j.mi) : "")); }

  /* ---------- library load + registration ---------- */
  var kcP = null, REG = false;
  function ready() {
    if (W.klinecharts) { reg(W.klinecharts); return Promise.resolve(W.klinecharts); }
    if (kcP) return kcP;
    kcP = new Promise(function (res, rej) {
      var s = D.createElement("script"); s.src = SRC; s.async = true;
      s.onload = function () { if (W.klinecharts) { try { reg(W.klinecharts); } catch (e) { log(e); } res(W.klinecharts); } else { kcP = null; rej(new Error("KLineChart بارگذاری نشد")); } };
      s.onerror = function () { kcP = null; rej(new Error("فایل موتور نمودار (klinecharts) بارگذاری نشد")); };
      (D.head || D.documentElement).appendChild(s);
    });
    return kcP;
  }

  /* ---------- geometry helpers for custom overlays ---------- */
  function L(a, b, dashed, key) { var f = { type: "line", attrs: { coordinates: [a, b] } }; if (dashed) f.styles = { style: "dashed" }; if (key) f.key = key; return f; }
  function extend(a, b, bd, both) { /* extend segment a→b to the pane's edges */
    var dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) < 1e-6) return [{ x: a.x, y: both ? 0 : a.y }, { x: a.x, y: dy > 0 ? bd.height : 0 }];
    var k = dy / dx, xr = dx > 0 ? bd.width : 0, end = { x: xr, y: a.y + k * (xr - a.x) };
    if (!both) return [a, end]; var xl = dx > 0 ? 0 : bd.width; return [{ x: xl, y: a.y + k * (xl - a.x) }, end];
  }
  function T(x, y, text, opt) { opt = opt || {}; return { type: "text", ignoreEvent: true, attrs: { x: x, y: y, text: text, align: opt.align || "left", baseline: opt.base || "bottom" }, styles: Object.assign({ color: opt.color || "#e8edf5", size: 11, backgroundColor: opt.bg || "rgba(0,0,0,0)", paddingLeft: 3, paddingRight: 3, paddingTop: 2, paddingBottom: 2, borderSize: 0 }, opt.st || {}) }; }
  function poly(pts, fill, stroke) { return { type: "polygon", attrs: { coordinates: pts }, styles: { style: "stroke_fill", color: fill || "rgba(99,102,241,.14)", borderColor: stroke || "#6366f1", borderSize: 1 } }; }
  function val(ov, i) { var p = ov.points[i]; return p && fin(p.value) ? p.value : null; }
  var FIBR = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1], FIBX = [0, 0.382, 0.618, 1, 1.272, 1.618, 2, 2.618], FIBC = ["#94a3b8", "#f87171", "#fb923c", "#facc15", "#34d399", "#22d3ee", "#94a3b8", "#c084fc"];
  var UPC = "#34d399", DNC = "#f87171";

  function overlays(kc) {
    var R = function (o) { kc.registerOverlay(o); };
    R({ name: "arrow", totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (c.length < 2) return []; var a = c[0], b = c[1], ang = Math.atan2(b.y - a.y, b.x - a.x), s = 12;
        var h1 = { x: b.x - s * Math.cos(ang - 0.45), y: b.y - s * Math.sin(ang - 0.45) }, h2 = { x: b.x - s * Math.cos(ang + 0.45), y: b.y - s * Math.sin(ang + 0.45) };
        return [L(a, b), { type: "line", attrs: { coordinates: [h1, b, h2] } }]; } });
    R({ name: "rect", totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (c.length < 2) return []; var a = c[0], b = c[1]; return [poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], "rgba(99,102,241,.14)", (p.overlay.styles && p.overlay.styles.line && p.overlay.styles.line.color) || "#6366f1")]; } });
    R({ name: "circle", totalStep: 3, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (c.length < 2) return []; var r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y); return [{ type: "circle", attrs: { x: c[0].x, y: c[0].y, r: r }, styles: { style: "stroke_fill", color: "rgba(34,211,238,.12)", borderColor: (p.overlay.styles && p.overlay.styles.line && p.overlay.styles.line.color) || "#22d3ee", borderSize: 1 } }]; } });
    R({ name: "triangle", totalStep: 4, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (c.length < 2) return []; if (c.length === 2) return [L(c[0], c[1])]; return [poly(c, "rgba(244,114,182,.13)", (p.overlay.styles && p.overlay.styles.line && p.overlay.styles.line.color) || "#f472b6")]; } });
    R({ name: "fibExt", totalStep: 4, needDefaultPointFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, ov = p.overlay, bd = p.bounding; if (c.length < 2) return []; var out = [L(c[0], c[1], true)]; if (c.length < 3) return out; out.push(L(c[1], c[2], true));
        var va = val(ov, 0), vb = val(ov, 1), vc = val(ov, 2), dy = c[1].y - c[0].y;
        FIBX.forEach(function (r, i) { var y = c[2].y + dy * r; out.push({ type: "line", attrs: { coordinates: [{ x: c[2].x, y: y }, { x: bd.width, y: y }] }, styles: { color: FIBC[i % FIBC.length] } }); if (fin(va) && fin(vb) && fin(vc)) out.push(T(c[2].x + 2, y, fd(r) + " (" + nf(vc + (vb - va) * r) + ")", { color: FIBC[i % FIBC.length] })); });
        return out; } });
    R({ name: "fibFan", totalStep: 3, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, bd = p.bounding; if (c.length < 2) return []; var a = c[0], b = c[1], out = [L(a, b, true)];
        [0.382, 0.5, 0.618].forEach(function (r, i) { var q = { x: b.x, y: a.y + (b.y - a.y) * r }, e = extend(a, q, bd); out.push({ type: "line", attrs: { coordinates: e }, styles: { color: FIBC[i + 2] } }); out.push(T(q.x + 2, q.y, fd(r), { color: FIBC[i + 2] })); });
        return out; } });
    R({ name: "fibTime", totalStep: 3, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, bd = p.bounding; if (c.length < 2) return []; var d = c[1].x - c[0].x, out = [];
        [0, 1, 2, 3, 5, 8, 13, 21, 34, 55].forEach(function (f, i) { var x = c[0].x + d * f; if (x < -2 || x > bd.width + 2) return; out.push({ type: "line", attrs: { coordinates: [{ x: x, y: 0 }, { x: x, y: bd.height }] }, styles: { color: FIBC[i % FIBC.length], style: "dashed" } }); out.push(T(x + 2, 14, fd(f), { color: FIBC[i % FIBC.length] })); });
        return out; } });
    R({ name: "gannFan", totalStep: 3, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, bd = p.bounding; if (c.length < 2) return []; var a = c[0], dx = c[1].x - a.x, dy = c[1].y - a.y, out = [];
        [[1, 8], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [8, 1]].forEach(function (r, i) { var q = { x: a.x + dx * r[1] / Math.max(r[0], r[1]) * (r[0] >= r[1] ? 1 : 1), y: a.y + dy * r[0] / r[1] };
          if (r[0] < r[1]) q = { x: a.x + dx, y: a.y + dy * r[0] / r[1] }; else q = { x: a.x + dx * r[1] / r[0], y: a.y + dy };
          out.push({ type: "line", attrs: { coordinates: extend(a, q, bd) }, styles: { color: i === 4 ? "#facc15" : FIBC[i % FIBC.length] } }); out.push(T(q.x + 2, q.y, fd(r[0] + "×" + r[1]), { color: "#9aa6b8" })); });
        return out; } });
    R({ name: "gannBox", totalStep: 3, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (c.length < 2) return []; var a = c[0], b = c[1], out = [poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], "rgba(250,204,21,.06)", "#facc15")];
        [0.25, 0.382, 0.5, 0.618, 0.75].forEach(function (r) { var x = a.x + (b.x - a.x) * r, y = a.y + (b.y - a.y) * r; out.push(L({ x: x, y: a.y }, { x: x, y: b.y }, true)); out.push(L({ x: a.x, y: y }, { x: b.x, y: y }, true)); });
        out.push(L(a, b)); out.push(L({ x: a.x, y: b.y }, { x: b.x, y: a.y })); return out; } });
    R({ name: "pitchfork", totalStep: 4, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, bd = p.bounding; if (c.length < 2) return []; if (c.length === 2) return [L(c[0], c[1])];
        var a = c[0], b = c[1], d = c[2], m = { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2 }, dx = m.x - a.x, dy = m.y - a.y;
        var med = extend(a, m, bd), u = extend(b, { x: b.x + dx, y: b.y + dy }, bd), l = extend(d, { x: d.x + dx, y: d.y + dy }, bd);
        return [{ type: "line", attrs: { coordinates: med }, styles: { color: "#facc15" } }, { type: "line", attrs: { coordinates: u } }, { type: "line", attrs: { coordinates: l } }, L(b, d, true)]; } });
    R({ name: "priceRange", totalStep: 3, needDefaultPointFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, ov = p.overlay; if (c.length < 2) return []; var a = c[0], b = c[1], v0 = val(ov, 0), v1 = val(ov, 1), up = fin(v0) && fin(v1) && v1 >= v0;
        var col = up ? UPC : DNC, out = [poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], up ? "rgba(52,211,153,.13)" : "rgba(248,113,113,.13)", col)], mx = (a.x + b.x) / 2;
        out.push(L({ x: mx, y: a.y }, { x: mx, y: b.y }));
        if (fin(v0) && fin(v1)) out.push(T(mx, Math.min(a.y, b.y) - 4, nf(v1 - v0) + " (" + pf((v1 / v0 - 1) * 100) + ")", { align: "center", color: "#fff", bg: col }));
        return out; } });
    R({ name: "dateRange", totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true,
      createPointFigures: function (p) { var c = p.coordinates, ov = p.overlay; if (c.length < 2) return []; var a = c[0], b = c[1], my = (a.y + b.y) / 2;
        var out = [poly([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], "rgba(96,165,250,.12)", "#60a5fa"), L({ x: a.x, y: my }, { x: b.x, y: my })];
        var i0 = ov.points[0].dataIndex, i1 = ov.points[1] && ov.points[1].dataIndex, t0 = ov.points[0].timestamp, t1 = ov.points[1] && ov.points[1].timestamp;
        if (fin(i0) && fin(i1)) { var s = fd(Math.abs(i1 - i0)) + " کندل"; if (fin(t0) && fin(t1)) s += " · " + fd(Math.round(Math.abs(t1 - t0) / 864e5)) + " روز"; out.push(T((a.x + b.x) / 2, Math.min(a.y, b.y) - 4, s, { align: "center", color: "#fff", bg: "#3b82f6" })); }
        return out; } });
    function pos(name, long) {
      R({ name: name, totalStep: 4, needDefaultPointFigure: true, needDefaultYAxisFigure: true,
        createPointFigures: function (p) { var c = p.coordinates, ov = p.overlay; if (c.length < 2) return []; var e = c[0], s = c[1], xr = Math.max(e.x + 40, (c[2] || c[1]).x);
          var tg = c[2] || { x: xr, y: e.y - (s.y - e.y) * 2 };
          var ve = val(ov, 0), vs = val(ov, 1), vt = c[2] ? val(ov, 2) : (fin(ve) && fin(vs) ? ve + (ve - vs) * 2 : null);
          var out = [poly([{ x: e.x, y: e.y }, { x: xr, y: e.y }, { x: xr, y: tg.y }, { x: e.x, y: tg.y }], "rgba(52,211,153,.18)", UPC),
            poly([{ x: e.x, y: e.y }, { x: xr, y: e.y }, { x: xr, y: s.y }, { x: e.x, y: s.y }], "rgba(248,113,113,.18)", DNC), L({ x: e.x, y: e.y }, { x: xr, y: e.y })];
          if (fin(ve) && fin(vs) && fin(vt)) { var risk = Math.abs(ve - vs), rew = Math.abs(vt - ve), rr = risk ? rew / risk : 0, mx = (e.x + xr) / 2;
            var tp = (vt / ve - 1) * 100, sp = (vs / ve - 1) * 100;
            out.push(T(mx, tg.y + (tg.y < e.y ? -3 : 14), "هدف " + nf(vt) + " (" + pf(tp) + ")", { align: "center", color: "#fff", bg: "#059669" }));
            out.push(T(mx, s.y + (s.y > e.y ? 14 : -3), "حد ضرر " + nf(vs) + " (" + pf(sp) + ")", { align: "center", color: "#fff", bg: "#dc2626" }));
            out.push(T(mx, e.y - 3, (long ? "خرید " : "فروش ") + nf(ve) + " · R:R " + fd("1:" + rr.toFixed(2)), { align: "center", color: "#fff", bg: "#475569" })); }
          return out; } });
    }
    pos("longPos", true); pos("shortPos", false);
    R({ name: "note", totalStep: 2, needDefaultPointFigure: true,
      createPointFigures: function (p) { var c = p.coordinates; if (!c.length) return []; var t = (p.overlay.extendData && p.overlay.extendData.text) || "یادداشت";
        return [{ type: "text", attrs: { x: c[0].x, y: c[0].y, text: t, align: "center", baseline: "bottom" }, styles: { color: "#fff", size: 12, backgroundColor: (p.overlay.styles && p.overlay.styles.line && p.overlay.styles.line.color) || "#6366f1", paddingLeft: 6, paddingRight: 6, paddingTop: 4, paddingBottom: 4, borderRadius: 4 } }]; } });
    /* forecast cone: extendData = {pts:[{i,mid,lo50,hi50,lo80,hi80}], up:bool, label} */
    R({ name: "fcCone", totalStep: 2, lock: true, needDefaultPointFigure: false,
      createPointFigures: function (p) { var X = p.xAxis, Y = p.yAxis, e = p.overlay.extendData; if (!X || !Y || !e || !e.pts || !e.pts.length) return [];
        var px = function (i, v) { return { x: X.convertToPixel(i), y: Y.convertToPixel(v) }; }, P = e.pts, col = e.up ? UPC : DNC;
        var hi80 = P.map(function (q) { return px(q.i, q.hi80); }), lo80 = P.map(function (q) { return px(q.i, q.lo80); }).reverse();
        var hi50 = P.map(function (q) { return px(q.i, q.hi50); }), lo50 = P.map(function (q) { return px(q.i, q.lo50); }).reverse();
        var mid = P.map(function (q) { return px(q.i, q.mid); }), end = mid[mid.length - 1];
        return [{ type: "polygon", ignoreEvent: true, attrs: { coordinates: hi80.concat(lo80) }, styles: { style: "fill", color: e.up ? "rgba(52,211,153,.10)" : "rgba(248,113,113,.10)" } },
          { type: "polygon", ignoreEvent: true, attrs: { coordinates: hi50.concat(lo50) }, styles: { style: "fill", color: e.up ? "rgba(52,211,153,.18)" : "rgba(248,113,113,.18)" } },
          { type: "line", ignoreEvent: true, attrs: { coordinates: mid }, styles: { style: "dashed", color: col, size: 2, dashedValue: [6, 4] } },
          { type: "line", ignoreEvent: true, attrs: { coordinates: hi80 }, styles: { style: "dashed", color: col, size: 1, dashedValue: [3, 3] } },
          { type: "line", ignoreEvent: true, attrs: { coordinates: lo80.slice().reverse() }, styles: { style: "dashed", color: col, size: 1, dashedValue: [3, 3] } },
          T(end.x - 4, end.y - 4, e.label || "", { align: "right", color: "#fff", bg: col })]; } });
  }

  /* ---------- custom indicators ---------- */
  function sma(a, n) { var o = new Array(a.length).fill(null), s = 0; for (var i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
  function ema(a, n) { var k = 2 / (n + 1), p = null; return a.map(function (v, i) { return p = i ? v * k + p * (1 - k) : v; }); }
  function tr(k) { return k.map(function (c, i) { return i ? Math.max(c.high - c.low, Math.abs(c.high - k[i - 1].close), Math.abs(c.low - k[i - 1].close)) : c.high - c.low; }); }
  function rma(a, n) { var o = new Array(a.length).fill(null), p = null; for (var i = 0; i < a.length; i++) { if (i < n - 1) continue; if (i === n - 1) { var s = 0; for (var j = 0; j < n; j++) s += a[j]; p = s / n; } else p = (p * (n - 1) + a[i]) / n; o[i] = p; } return o; }
  function hh(k, i, n, f) { var m = -Infinity; for (var j = Math.max(0, i - n + 1); j <= i; j++) m = Math.max(m, k[j][f]); return m; }
  function ll(k, i, n, f) { var m = Infinity; for (var j = Math.max(0, i - n + 1); j <= i; j++) m = Math.min(m, k[j][f]); return m; }
  function rsiA(a, n) { var o = new Array(a.length).fill(null), g = 0, l = 0; for (var i = 1; i < a.length; i++) { var d = a[i] - a[i - 1]; if (i <= n) { g += Math.max(d, 0); l += Math.max(-d, 0); if (i === n) { g /= n; l /= n; o[i] = l ? 100 - 100 / (1 + g / l) : 100; } } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = l ? 100 - 100 / (1 + g / l) : 100; } } return o; }
  function smaN(a, n) { return a.map(function (v, i) { if (v == null || i < n - 1) return null; var s = 0; for (var j = i - n + 1; j <= i; j++) { if (a[j] == null) return null; s += a[j]; } return s / n; }); }
  function indicators(kc) {
    var line = function (key, title) { return { key: key, title: title + ": ", type: "line" }; };
    var R = function (o) { kc.registerIndicator(o); };
    R({ name: "WMA", shortName: "WMA", series: "price", precision: 2, calcParams: [20], shouldOhlc: true, figures: [line("wma", "WMA")],
      calc: function (k, ind) { var n = ind.calcParams[0], den = n * (n + 1) / 2; return k.map(function (_, i) { if (i < n - 1) return {}; var s = 0; for (var j = 0; j < n; j++) s += k[i - j].close * (n - j); return { wma: s / den }; }); } });
    R({ name: "ICHI", shortName: "Ichimoku", series: "price", precision: 2, calcParams: [9, 26, 52], figures: [line("ten", "Tenkan"), line("kij", "Kijun"), line("sa", "SpanA"), line("sb", "SpanB"), line("chi", "Chikou")],
      calc: function (k, ind) { var p = ind.calcParams, a = p[0], b = p[1], c = p[2], mid = function (i, n) { return i < n - 1 ? null : (hh(k, i, n, "high") + ll(k, i, n, "low")) / 2; };
        return k.map(function (x, i) { var j = i - b, t = mid(i, a), kj = mid(i, b), o = { ten: t, kij: kj };
          if (j >= 0) { var tj = mid(j, a), kjj = mid(j, b); if (tj != null && kjj != null) o.sa = (tj + kjj) / 2; o.sb = mid(j, c); }
          if (i + b < k.length) o.chi = k[i + b].close; return o; }); } });
    R({ name: "VWAP", shortName: "VWAP", series: "price", precision: 2, calcParams: [20], figures: [line("vwap", "VWAP")],
      calc: function (k, ind) { var n = ind.calcParams[0], pv = 0, v = 0; return k.map(function (x, i) { var tp = (x.high + x.low + x.close) / 3, vi = x.volume || 0; pv += tp * vi; v += vi;
        if (i >= n) { var o = k[i - n]; pv -= (o.high + o.low + o.close) / 3 * (o.volume || 0); v -= (o.volume || 0); } return i >= n - 1 && v > 0 ? { vwap: pv / v } : {}; }); } });
    R({ name: "ST", shortName: "Supertrend", series: "price", precision: 2, calcParams: [10, 3], figures: [{ key: "up", title: "▲: ", type: "line", styles: function () { return { color: UPC }; } }, { key: "dn", title: "▼: ", type: "line", styles: function () { return { color: DNC }; } }],
      calc: function (k, ind) { var n = ind.calcParams[0], m = ind.calcParams[1], a = rma(tr(k), n), fu = null, fl = null, d = 1;
        return k.map(function (x, i) { if (a[i] == null) return {}; var hl = (x.high + x.low) / 2, bu = hl + m * a[i], bl = hl - m * a[i], pc = i ? k[i - 1].close : x.close;
          fu = fu == null || bu < fu || pc > fu ? bu : fu; fl = fl == null || bl > fl || pc < fl ? bl : fl; if (d === 1 && x.close < fl) d = -1; else if (d === -1 && x.close > fu) d = 1; return d === 1 ? { up: fl } : { dn: fu }; }); } });
    R({ name: "DC", shortName: "Donchian", series: "price", precision: 2, calcParams: [20], figures: [line("up", "UP"), line("mid", "MID"), line("dn", "DN")],
      calc: function (k, ind) { var n = ind.calcParams[0]; return k.map(function (_, i) { if (i < n - 1) return {}; var u = hh(k, i, n, "high"), d = ll(k, i, n, "low"); return { up: u, mid: (u + d) / 2, dn: d }; }); } });
    R({ name: "KC", shortName: "Keltner", series: "price", precision: 2, calcParams: [20, 2], figures: [line("up", "UP"), line("mid", "MID"), line("dn", "DN")],
      calc: function (k, ind) { var n = ind.calcParams[0], m = ind.calcParams[1], e = ema(k.map(function (x) { return x.close; }), n), a = rma(tr(k), n); return k.map(function (_, i) { return a[i] == null ? {} : { up: e[i] + m * a[i], mid: e[i], dn: e[i] - m * a[i] }; }); } });
    R({ name: "ZZ", shortName: "ZigZag", series: "price", precision: 2, calcParams: [5], figures: [line("zz", "ZZ")],
      calc: function (k, ind) { var th = ind.calcParams[0] / 100, piv = [], dir = 0, ei = 0; if (!k.length) return [];
        for (var i = 1; i < k.length; i++) { var hi = k[i].high, lo = k[i].low;
          if (dir >= 0 && hi >= k[ei].high) { if (dir === 0) dir = 1; ei = i; }
          if (dir <= 0 && lo <= k[ei].low) { if (dir === 0) dir = -1; ei = i; }
          if (dir === 1 && lo < k[ei].high * (1 - th)) { piv.push([ei, k[ei].high]); dir = -1; ei = i; }
          else if (dir === -1 && hi > k[ei].low * (1 + th)) { piv.push([ei, k[ei].low]); dir = 1; ei = i; } }
        piv.unshift([0, k[0].close]); piv.push([ei, dir === 1 ? k[ei].high : k[ei].low]); var out = k.map(function () { return {}; });
        for (var j = 1; j < piv.length; j++) { var a = piv[j - 1], b = piv[j]; for (var x = a[0]; x <= b[0]; x++) out[x] = { zz: a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0])) }; }
        return out; } });
    R({ name: "PIVOT", shortName: "Pivot", series: "price", precision: 2, calcParams: [20], figures: [line("r2", "R2"), line("r1", "R1"), line("p", "P"), line("s1", "S1"), line("s2", "S2")],
      calc: function (k, ind) { var n = ind.calcParams[0]; return k.map(function (_, i) { var b = Math.floor(i / n) * n; if (b < n) return {}; var H = hh(k, b - 1, n, "high"), Lw = ll(k, b - 1, n, "low"), C = k[b - 1].close, P = (H + Lw + C) / 3;
        return { p: P, r1: 2 * P - Lw, s1: 2 * P - H, r2: P + (H - Lw), s2: P - (H - Lw) }; }); } });
    R({ name: "STOCH", shortName: "Stoch", precision: 2, calcParams: [14, 3, 3], minValue: 0, maxValue: 100, figures: [line("k", "K"), line("d", "D")],
      calc: function (k, ind) { var p = ind.calcParams, raw = k.map(function (x, i) { if (i < p[0] - 1) return null; var H = hh(k, i, p[0], "high"), Lw = ll(k, i, p[0], "low"); return H > Lw ? (x.close - Lw) / (H - Lw) * 100 : 50; });
        var K = smaN(raw, p[1]), Dd = smaN(K, p[2]); return k.map(function (_, i) { return { k: K[i], d: Dd[i] }; }); } });
    R({ name: "STOCHRSI", shortName: "StochRSI", precision: 2, calcParams: [14, 14, 3, 3], minValue: 0, maxValue: 100, figures: [line("k", "K"), line("d", "D")],
      calc: function (k, ind) { var p = ind.calcParams, r = rsiA(k.map(function (x) { return x.close; }), p[0]);
        var raw = r.map(function (v, i) { if (v == null || i < p[0] + p[1] - 1) return null; var H = -Infinity, Lw = Infinity; for (var j = i - p[1] + 1; j <= i; j++) { H = Math.max(H, r[j]); Lw = Math.min(Lw, r[j]); } return H > Lw ? (v - Lw) / (H - Lw) * 100 : 50; });
        var K = smaN(raw, p[2]), Dd = smaN(K, p[3]); return k.map(function (_, i) { return { k: K[i], d: Dd[i] }; }); } });
    R({ name: "ATR", shortName: "ATR", precision: 2, calcParams: [14], figures: [line("atr", "ATR")],
      calc: function (k, ind) { var a = rma(tr(k), ind.calcParams[0]); return a.map(function (v) { return { atr: v }; }); } });
    R({ name: "ADX", shortName: "ADX", precision: 2, calcParams: [14], figures: [line("adx", "ADX"), line("pdi", "+DI"), line("mdi", "−DI")],
      calc: function (k, ind) { var n = ind.calcParams[0], t = tr(k), pd = [0], md = [0]; for (var i = 1; i < k.length; i++) { var up = k[i].high - k[i - 1].high, dn = k[i - 1].low - k[i].low; pd.push(up > dn && up > 0 ? up : 0); md.push(dn > up && dn > 0 ? dn : 0); }
        var sT = rma(t, n), sP = rma(pd, n), sM = rma(md, n), dx = k.map(function (_, i) { if (sT[i] == null || !sT[i]) return null; var P = 100 * sP[i] / sT[i], M = 100 * sM[i] / sT[i]; return P + M ? 100 * Math.abs(P - M) / (P + M) : 0; });
        var first = dx.findIndex(function (v) { return v != null; }), ax = new Array(k.length).fill(null); if (first >= 0) { var a = rma(dx.slice(first), n); a.forEach(function (v, j) { ax[first + j] = v; }); }
        return k.map(function (_, i) { return sT[i] ? { adx: ax[i], pdi: 100 * sP[i] / sT[i], mdi: 100 * sM[i] / sT[i] } : {}; }); } });
    R({ name: "MFI", shortName: "MFI", precision: 2, calcParams: [14], minValue: 0, maxValue: 100, figures: [line("mfi", "MFI")],
      calc: function (k, ind) { var n = ind.calcParams[0], tp = k.map(function (x) { return (x.high + x.low + x.close) / 3; }); return k.map(function (_, i) { if (i < n) return {}; var p = 0, m = 0; for (var j = i - n + 1; j <= i; j++) { var f = tp[j] * (k[j].volume || 0); if (tp[j] > tp[j - 1]) p += f; else if (tp[j] < tp[j - 1]) m += f; } return { mfi: m ? 100 - 100 / (1 + p / m) : (p ? 100 : 50) }; }); } });
    R({ name: "CMF", shortName: "CMF", precision: 3, calcParams: [20], figures: [{ key: "cmf", title: "CMF: ", type: "bar", baseValue: 0, styles: function (d) { var v = d.current.indicatorData && d.current.indicatorData.cmf; return { color: v >= 0 ? UPC : DNC }; } }],
      calc: function (k, ind) { var n = ind.calcParams[0], mfv = k.map(function (x) { var r = x.high - x.low; return r ? ((x.close - x.low) - (x.high - x.close)) / r * (x.volume || 0) : 0; });
        return k.map(function (_, i) { if (i < n - 1) return {}; var a = 0, v = 0; for (var j = i - n + 1; j <= i; j++) { a += mfv[j]; v += k[j].volume || 0; } return { cmf: v ? a / v : 0 }; }); } });
    /* compare overlay: extendData {map:{ts:close}, name}; drawn rebased to the first visible bar (percent-comparable) */
    R({ name: "CMP", shortName: "مقایسه", series: "price", precision: 2, calcParams: [], figures: [],
      calc: function (k, ind) { var e = ind.extendData || {}, m = e.map || {}, keys = e.keys || [], last = null, j = 0;
        return k.map(function (x) { while (j < keys.length && keys[j] <= x.timestamp + (e.tol || 0)) { last = m[keys[j]]; j++; } return { cmp: last }; }); },
      createTooltipDataSource: function (p) { var e = p.indicator.extendData || {}; return { name: "مقایسه: " + (e.name || ""), calcParamsText: "", icons: [], values: [] }; },
      draw: function (p) { var ctx = p.ctx, r = p.indicator.result, k = p.kLineDataList, vr = p.visibleRange, X = p.xAxis, Y = p.yAxis; if (!r || !r.length) return true;
        var from = vr.from, base = null, mb = null; for (var i = from; i < vr.to; i++) { if (r[i] && fin(r[i].cmp) && k[i]) { base = r[i].cmp; mb = k[i].close; break; } } if (!base) return true;
        ctx.save(); ctx.strokeStyle = (p.indicator.extendData && p.indicator.extendData.color) || "#f59e0b"; ctx.lineWidth = 1.6; ctx.beginPath(); var st = false;
        for (var j = from; j < vr.to; j++) { if (!r[j] || !fin(r[j].cmp)) continue; var x = X.convertToPixel(j), y = Y.convertToPixel(mb * r[j].cmp / base); if (!st) { ctx.moveTo(x, y); st = true; } else ctx.lineTo(x, y); }
        ctx.stroke(); ctx.restore(); return true; } });
  }
  function reg(kc) {
    if (REG) return; REG = true;
    try { kc.registerLocale("fa", { time: "زمان", open: "باز", high: "بالا", low: "پایین", close: "پایانی", volume: "حجم", change: "تغییر", turnover: "ارزش" }); } catch (e) { log(e); }
    try { kc.registerYAxis({ name: "fa", createTicks: function (p) { return p.defaultTicks.map(function (t) { return { coord: t.coord, value: t.value, text: fd(t.text) }; }); } }); } catch (e) { log(e); }
    try { overlays(kc); } catch (e) { log(e); }
    try { indicators(kc); } catch (e) { log(e); }
  }

  /* ---------- catalogues ---------- */
  var IND = [
    ["MA", "میانگین متحرک ساده (MA)", "main", [5, 10, 30, 60]], ["EMA", "میانگین متحرک نمایی (EMA)", "main", [21, 50, 200]], ["WMA", "میانگین وزنی (WMA)", "main", [20]],
    ["SMA", "میانگین هموار (SMA)", "main", [12, 2]], ["BOLL", "باند بولینگر", "main", [20, 2]], ["SAR", "پارابولیک SAR", "main", [2, 2, 20]], ["ICHI", "ابر ایچیموکو", "main", [9, 26, 52]],
    ["VWAP", "VWAP غلتان", "main", [20]], ["ST", "سوپرترند", "main", [10, 3]], ["DC", "کانال دانچیان", "main", [20]], ["KC", "کانال کلتنر", "main", [20, 2]],
    ["ZZ", "زیگزاگ (٪)", "main", [5]], ["PIVOT", "پیوت پوینت کلاسیک", "main", [20]], ["BBI", "BBI (میانگین چندگانه)", "main", [3, 6, 12, 24]],
    ["VOL", "حجم + میانگین حجم", "sub", [5, 10, 20]], ["RSI", "شاخص قدرت نسبی (RSI)", "sub", [14]], ["MACD", "مکدی (MACD)", "sub", [12, 26, 9]],
    ["STOCH", "استوکاستیک", "sub", [14, 3, 3]], ["STOCHRSI", "استوکاستیک RSI", "sub", [14, 14, 3, 3]], ["KDJ", "KDJ", "sub", [9, 3, 3]], ["CCI", "CCI", "sub", [20]],
    ["ATR", "میانگین دامنه واقعی (ATR)", "sub", [14]], ["ADX", "ADX", "sub", [14]], ["DMI", "DMI (+DI/−DI/ADX)", "sub", [14, 6]], ["OBV", "حجم تعادلی (OBV)", "sub", [30]],
    ["MFI", "شاخص جریان پول (MFI)", "sub", [14]], ["WR", "ویلیامز ‎%R", "sub", [6, 10, 14]], ["ROC", "نرخ تغییر (ROC)", "sub", [12, 6]], ["MTM", "مومنتوم", "sub", [12, 6]],
    ["TRIX", "TRIX", "sub", [12, 9]], ["CMF", "جریان پول چایکین (CMF)", "sub", [20]], ["AO", "اوسیلاتور شگفت‌انگیز (AO)", "sub", [5, 34]], ["BIAS", "انحراف از میانگین (BIAS)", "sub", [6, 12, 24]],
    ["BRAR", "BRAR (احساسات)", "sub", [26]], ["CR", "CR (انرژی)", "sub", [26, 10, 20, 40, 60]], ["DMA", "DMA (تفاضل میانگین‌ها)", "sub", [10, 50, 10]], ["EMV", "سهولت حرکت (EMV)", "sub", [14, 9]],
    ["PSY", "خط روانی (PSY)", "sub", [12, 6]], ["PVT", "روند قیمت-حجم (PVT)", "sub", []], ["VR", "نسبت حجم (VR)", "sub", [26, 6]], ["AVP", "میانگین قیمت (AVP)", "main", []]
  ].map(function (x) { return { id: x[0], fa: x[1], pane: x[2], params: x[3] }; });
  var INDBY = {}; IND.forEach(function (x) { INDBY[x.id] = x; });
  var SV = function (p) { return '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>"; };
  var ICO = {
    segment: '<path d="M3.5 16.5L16.5 3.5"/><circle cx="3.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="3.5" r="1.5"/>', rayLine: '<path d="M4 16L18 2"/><circle cx="4" cy="16" r="1.5"/>',
    straightLine: '<path d="M1 19L19 1"/>', horizontalStraightLine: '<path d="M1 10h18"/>', horizontalRayLine: '<path d="M5 10h14"/><circle cx="4" cy="10" r="1.5"/>',
    verticalStraightLine: '<path d="M10 1v18"/>', priceLine: '<path d="M2 12h10"/><path d="M12 9h6v6h-6z"/>', arrow: '<path d="M3 17L16 4"/><path d="M9 4h7v7"/>',
    parallelStraightLine: '<path d="M2 13L13 2M7 18L18 7"/>', priceChannelLine: '<path d="M2 14L14 2M2 18L18 6"/><path d="M6 16l10-10" stroke-dasharray="2 2"/>', pitchfork: '<path d="M2 10h4M6 10l12-6M6 10h12M6 10l12 6"/>',
    fibonacciLine: '<path d="M2 3h16M2 7h16M2 11h16M2 16h16"/>', fibExt: '<path d="M2 16l5-8 4 5M10 4h8M10 8h8M10 12h8"/>', fibFan: '<path d="M2 18L18 2M2 18L18 8M2 18L18 13"/>', fibTime: '<path d="M3 2v16M6 2v16M10 2v16M17 2v16"/>',
    gannFan: '<path d="M2 18L18 2M2 18L18 10M2 18L10 2M2 18h16"/>', gannBox: '<path d="M2 2h16v16H2zM2 18L18 2M2 2l16 16"/>',
    rect: '<rect x="3" y="5" width="14" height="10" rx="1"/>', circle: '<circle cx="10" cy="10" r="7"/>', triangle: '<path d="M10 3l7.5 13h-15z"/>',
    priceRange: '<path d="M10 2v16M6 5l4-3 4 3M6 15l4 3 4-3"/>', dateRange: '<path d="M2 10h16M5 6l-3 4 3 4M15 6l3 4-3 4"/>',
    longPos: '<path d="M2 10h16"/><path d="M3 9V3h14v6" fill="rgba(52,211,153,.35)"/><path d="M3 11v4h14v-4" fill="rgba(248,113,113,.35)"/>',
    shortPos: '<path d="M2 10h16"/><path d="M3 9V5h14v4" fill="rgba(248,113,113,.35)"/><path d="M3 11v6h14v-6" fill="rgba(52,211,153,.35)"/>',
    note: '<path d="M4 4h12v9H9l-4 3v-3H4z"/>', simpleTag: '<path d="M2 10l4-4h12v8H6z"/>',
    magnet: '<path d="M5 3v7a5 5 0 0010 0V3M5 6h3M12 6h3"/>', lock: '<rect x="4" y="9" width="12" height="9" rx="1.5"/><path d="M7 9V6a3 3 0 016 0v3"/>', eye: '<path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="10" cy="10" r="2.5"/>',
    undo: '<path d="M7 5L3 9l4 4"/><path d="M3 9h9a5 5 0 010 10h-2"/>', trash: '<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11"/>', clear: '<path d="M3 17h14M6 13l7-9 4 3-7 9H6z"/>',
    cursor: '<path d="M5 2.5l10 7.2-4.4 1 2.6 5.3-2 .9-2.6-5.3L5 15z"/>', ind: '<path d="M2 15l4-5 4 3 7-8"/><path d="M2 18h16"/>', fs: '<path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/>',
    png: '<rect x="2" y="5" width="16" height="12" rx="2"/><circle cx="10" cy="11" r="3"/><path d="M7 5l1.5-2h3L13 5"/>', cmp: '<path d="M2 14l5-5 3 3 8-8"/><path d="M2 17l6-3 4 1 6-5" stroke-dasharray="2 2"/>'
  };
  var TOOLS = [
    ["lines", "خطوط", "segment", [["segment", "خط روند"], ["rayLine", "اشعه"], ["straightLine", "خط ممتد"], ["horizontalStraightLine", "خط افقی"], ["horizontalRayLine", "اشعه افقی"], ["verticalStraightLine", "خط عمودی"], ["priceLine", "خط قیمت"], ["arrow", "فلش"]]],
    ["chan", "کانال", "parallelStraightLine", [["parallelStraightLine", "کانال موازی"], ["priceChannelLine", "کانال قیمت"], ["pitchfork", "چنگال اندروز"]]],
    ["fib", "فیبو/گن", "fibonacciLine", [["fibonacciLine", "فیبوناچی اصلاحی"], ["fibExt", "فیبوناچی گسترشی"], ["fibFan", "بادبزن فیبوناچی"], ["fibTime", "مناطق زمانی فیبو"], ["gannFan", "بادبزن گن"], ["gannBox", "جعبه گن"]]],
    ["shape", "اشکال", "rect", [["rect", "مستطیل"], ["circle", "دایره"], ["triangle", "مثلث"]]],
    ["meas", "پوزیشن", "longPos", [["longPos", "پوزیشن خرید"], ["shortPos", "پوزیشن فروش"], ["priceRange", "محدوده قیمت"], ["dateRange", "محدوده زمان"]]],
    ["text", "متن", "note", [["note", "یادداشت"], ["simpleTag", "برچسب قیمت"]]]
  ];
  var TOOLN = {}; TOOLS.forEach(function (g) { g[3].forEach(function (t) { TOOLN[t[0]] = t[1]; }); });
  var CTYPES = [["candle_solid", "کندل"], ["candle_stroke", "کندل توخالی"], ["ohlc", "میله OHLC"], ["line", "خطی"], ["area", "ناحیه"]];
  var RANGES = [["1M", "۱م", 30], ["3M", "۳م", 91], ["6M", "۶م", 182], ["1Y", "۱س", 365], ["5Y", "۵س", 1826], ["ALL", "همه", 0]];
  var COLORS = ["#6366f1", "#22d3ee", "#facc15", "#f472b6", "#34d399", "#f87171", "#e8edf5", "#fb923c"];

  /* ---------- storage ---------- */
  function lsAll() { try { return JSON.parse(localStorage.getItem(LSK) || "{}") || {}; } catch (e) { return {}; } }
  function lsGet(key) { var a = lsAll(); return a[key] || null; }
  function lsSet(key, v) { try { var a = lsAll(); if (v) a[key] = v; else delete a[key]; localStorage.setItem(LSK, JSON.stringify(a)); } catch (e) { log(e); } }

  /* ---------- CSS ---------- */
  function css() {
    if (D.getElementById("kc-css")) return; var s = D.createElement("style"); s.id = "kc-css"; s.textContent = [
      ".kc{display:flex;flex-direction:column;gap:6px;min-width:0;position:relative}",
      ".kc-row{display:flex;gap:4px;align-items:center;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:1px}.kc-row::-webkit-scrollbar{display:none}",
      ".kc-row .sp{flex:1 0 4px}",
      ".kc button{font:inherit;cursor:pointer}",
      ".kc-b{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:40px;min-width:40px;padding:0 9px;border-radius:9px;border:1px solid var(--line,#222b3a);background:var(--s2,#1a2230);color:var(--tx,#e8edf5);font-size:13px;white-space:nowrap}",
      ".kc-b.on,.kc-b[aria-pressed=true]{border-color:var(--acc,#a5b4fc);color:var(--acc,#a5b4fc);background:var(--acc-soft,rgba(99,102,241,.16))}",
      ".kc-b small{font-size:11px;color:var(--mut,#9aa6b8)}.kc-b .cnt{background:var(--acc-fill,#6366f1);color:#fff;border-radius:9px;padding:0 6px;font-size:11px}",
      ".kc-tf .kc-b,.kc-rng .kc-b{min-width:44px}",
      ".kc-draw{border:1px solid var(--line,#222b3a);border-radius:11px;padding:3px;background:var(--s1,#121924)}",
      ".kc-draw .kc-b{border-color:transparent;background:none;flex-direction:column;gap:1px;min-width:46px;padding:2px 6px;font-size:10.5px;min-height:46px}",
      ".kc-draw .kc-b.on{background:var(--acc-soft,rgba(99,102,241,.16))}.kc-draw .sep{width:1px;align-self:stretch;background:var(--line);margin:4px 2px;flex:0 0 1px}",
      ".kc-pop{position:absolute;z-index:60;inset-inline:0;top:auto;background:var(--s1,#121924);border:1px solid var(--line-strong,#334155);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4);padding:6px;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:4px}",
      ".kc-pop[hidden]{display:none}.kc-pop button{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 10px;border:0;border-radius:8px;background:none;color:var(--tx);font-size:13px;text-align:start}.kc-pop button:hover,.kc-pop button.on{background:var(--s2)}",
      ".kc-pop .hd{grid-column:1/-1;font-size:12px;color:var(--mut);padding:4px 8px}",
      ".kc-wrap{position:relative;border:1px solid var(--line,#222b3a);border-radius:12px;overflow:hidden;background:var(--bg,#0b0f17)}",
      ".kc-cv{height:clamp(360px,58vh,560px);width:100%;direction:ltr;touch-action:none}",
      "@media(min-width:768px){.kc-cv{height:560px}}@media(min-width:1200px){.kc-cv{height:600px}}",
      ".kc-read{position:absolute;top:4px;inset-inline-start:6px;inset-inline-end:70px;z-index:5;pointer-events:none;font-size:11.5px;line-height:1.5;display:flex;flex-wrap:wrap;gap:2px 8px;color:var(--mut,#9aa6b8);direction:rtl}",
      ".kc-read b{color:var(--tx,#e8edf5);font-weight:600}.kc-read .up{color:var(--up,#34d399)}.kc-read .dn{color:var(--dn,#f87171)}.kc-read .nm{color:var(--tx);font-weight:700}",
      ".kc-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:var(--mut);font-size:14px;pointer-events:none}.kc-msg:empty{display:none}",
      ".kc-style{position:absolute;bottom:34px;inset-inline:6px;z-index:8;display:flex;flex-wrap:wrap;gap:4px;align-items:center;background:var(--s1,#121924);border:1px solid var(--line-strong,#334155);border-radius:10px;padding:4px 6px;box-shadow:0 6px 18px rgba(0,0,0,.35)}",
      ".kc-style[hidden]{display:none}.kc-style .sw{width:28px;height:28px;min-width:28px;border-radius:50%;border:2px solid var(--line);padding:0}.kc-style .sw.on{border-color:var(--tx)}.kc-style b{font-size:12px;color:var(--mut);margin-inline-end:4px}",
      ".kc-sheet{position:fixed;inset:0;z-index:1200;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}.kc-sheet[hidden]{display:none}",
      ".kc-sheet .in{background:var(--s1,#121924);color:var(--tx);width:min(720px,100%);max-height:86vh;overflow:auto;border-radius:16px 16px 0 0;padding:12px 12px 20px;direction:rtl}",
      "@media(min-width:768px){.kc-sheet{align-items:center}.kc-sheet .in{border-radius:16px}}",
      ".kc-sheet h4{margin:4px 0 8px;font-size:15px}.kc-sheet input[type=search]{width:100%;min-height:44px;font-size:16px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:10px;padding:0 12px;box-sizing:border-box}",
      ".kc-il{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px;margin-top:8px}.kc-il button{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:9px;background:var(--s2);color:var(--tx);font-size:13px;text-align:start}",
      ".kc-il button small{color:var(--mut);font-size:11px;direction:ltr}.kc-act{display:grid;gap:6px;margin-bottom:10px}.kc-act .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--s2)}",
      ".kc-act .r b{flex:1 1 120px;font-size:13px}.kc-act input{width:62px;min-height:38px;font-size:15px;background:var(--s1);color:var(--tx);border:1px solid var(--line);border-radius:8px;text-align:center}",
      ".kc-cmpbox{display:flex;gap:6px;align-items:center}.kc-cmpbox[hidden]{display:none}.kc-cmpbox input{flex:1 1 auto;min-width:0;min-height:40px;font-size:16px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:9px;padding:0 10px}",
      ".kc.kc-fs{position:fixed;inset:0;z-index:1100;background:var(--bg,#0b0f17);padding:6px;overflow:auto}.kc.kc-fs .kc-cv{height:calc(100vh - 170px);height:calc(100dvh - 170px)}",
      "body.kc-noscroll{overflow:hidden}",
      ".kc-hint{font-size:12px;color:var(--mut);min-height:18px}"
    ].join("\n"); D.head.appendChild(s);
  }

  /* ---------- theme ---------- */
  function cvar(n, d) { try { var v = getComputedStyle(D.body).getPropertyValue(n).trim(); return v || d; } catch (e) { return d; } }
  function themeStyles(type, axis) {
    var up = cvar("--up", "#34d399"), dn = cvar("--dn", "#f87171"), tx = cvar("--tx", "#e8edf5"), mut = cvar("--mut", "#9aa6b8"), line = cvar("--line", "#222b3a"), bg = cvar("--bg", "#0b0f17"), acc = cvar("--acc", "#a5b4fc");
    UPC = up; DNC = dn; var light = D.body && !D.body.classList.contains("dark");
    var ct = type === "line" ? "area" : type || "candle_solid";
    return {
      grid: { horizontal: { color: line, style: "dashed", dashedValue: [2, 3] }, vertical: { color: line, style: "dashed", dashedValue: [2, 3] } },
      candle: { type: ct, bar: { upColor: up, downColor: dn, noChangeColor: mut, upBorderColor: up, downBorderColor: dn, noChangeBorderColor: mut, upWickColor: up, downWickColor: dn, noChangeWickColor: mut },
        area: { lineSize: 2, lineColor: acc, value: "close", backgroundColor: type === "line" ? [{ offset: 0, color: "rgba(0,0,0,0)" }, { offset: 1, color: "rgba(0,0,0,0)" }] : [{ offset: 0, color: light ? "rgba(99,102,241,.02)" : "rgba(165,180,252,.02)" }, { offset: 1, color: light ? "rgba(99,102,241,.25)" : "rgba(165,180,252,.28)" }] },
        priceMark: { high: { color: tx }, low: { color: tx }, last: { upColor: up, downColor: dn, noChangeColor: mut } },
        tooltip: { showRule: "none" } },
      indicator: { bars: [{ upColor: up.length === 7 ? up + "aa" : up, downColor: dn.length === 7 ? dn + "aa" : dn, noChangeColor: mut }], tooltip: { text: { color: mut, size: 11 } },
        lines: [{ color: "#f59e0b" }, { color: "#22d3ee" }, { color: "#c084fc" }, { color: "#60a5fa" }, { color: "#f472b6" }].map(function (x) { return { style: "solid", smooth: false, size: 1.4, dashedValue: [2, 2], color: x.color }; }) },
      xAxis: { axisLine: { color: line }, tickLine: { color: line }, tickText: { color: mut, size: 11 } },
      yAxis: { type: axis || "normal", axisLine: { color: line }, tickLine: { color: line }, tickText: { color: mut, size: 11 } },
      separator: { color: line },
      crosshair: { horizontal: { line: { color: mut }, text: { backgroundColor: light ? "#334155" : "#475569" } }, vertical: { line: { color: mut }, text: { backgroundColor: light ? "#334155" : "#475569" } } },
      overlay: { line: { color: "#6366f1" }, point: { color: "#6366f1", borderColor: "rgba(99,102,241,.35)", activeColor: "#6366f1", activeBorderColor: "rgba(99,102,241,.35)" }, text: { color: "#fff", backgroundColor: "#6366f1" } },
      _bg: bg
    };
  }

  /* ---------- mount ---------- */
  function mount(el, opt) {
    opt = opt || {}; css();
    var root = D.createElement("div"); root.className = "kc"; root.setAttribute("data-keep", "");
    var drawBtns = TOOLS.map(function (g) { return '<button type="button" class="kc-b" data-kc-grp="' + g[0] + '" title="' + g[1] + '">' + SV(ICO[g[2]]) + "<span>" + g[1] + "</span></button>"; }).join("");
    root.innerHTML =
      '<div class="kc-row kc-tf" role="group" aria-label="تایم‌فریم"></div>' +
      '<div class="kc-row kc-bar">' +
        '<button type="button" class="kc-b" data-kc="type" aria-haspopup="true" title="نوع نمودار">' + SV('<path d="M5 3v14M15 3v14"/><rect x="3" y="6" width="4" height="7"/><rect x="13" y="8" width="4" height="5"/>') + '<span class="kc-tn">کندل</span></button>' +
        '<button type="button" class="kc-b" data-kc="ind" title="اندیکاتورها">' + SV(ICO.ind) + '<span>اندیکاتور</span><span class="cnt" hidden></span></button>' +
        '<button type="button" class="kc-b" data-kc="axis-log" aria-pressed="false" title="مقیاس لگاریتمی">log</button>' +
        '<button type="button" class="kc-b" data-kc="axis-pct" aria-pressed="false" title="مقیاس درصدی">٪</button>' +
        '<button type="button" class="kc-b" data-kc="cmp" aria-pressed="false" title="مقایسه با نماد دیگر">' + SV(ICO.cmp) + '<span>مقایسه</span></button>' +
        '<button type="button" class="kc-b" data-kc="digits" title="ارقام فارسی/انگلیسی روی نمودار">۱۲۳</button>' +
        '<button type="button" class="kc-b" data-kc="png" title="ذخیره تصویر PNG">' + SV(ICO.png) + "</button>" +
        '<button type="button" class="kc-b" data-kc="fs" aria-pressed="false" title="تمام‌صفحه">' + SV(ICO.fs) + "</button>" +
      "</div>" +
      '<div class="kc-cmpbox" hidden><input type="search" class="kc-cmpq" placeholder="' + ESC(opt.compareHint || "نماد برای مقایسه…") + '" aria-label="نماد مقایسه"><button type="button" class="kc-b" data-kc="cmp-go">افزودن</button><button type="button" class="kc-b" data-kc="cmp-x">حذف مقایسه</button></div>' +
      '<div class="kc-row kc-rng" role="group" aria-label="بازه زمانی">' + RANGES.map(function (r) { return '<button type="button" class="kc-b" data-kc-rng="' + r[0] + '">' + r[1] + "</button>"; }).join("") + "</div>" +
      '<div class="kc-row kc-draw" role="toolbar" aria-label="ابزار ترسیم">' +
        '<button type="button" class="kc-b on" data-kc-tool="" title="نشانگر">' + SV(ICO.cursor) + "<span>نشانگر</span></button>" + drawBtns + '<span class="sep"></span>' +
        '<button type="button" class="kc-b" data-kc="magnet" aria-pressed="false" title="آهنربا (چسبیدن به OHLC)">' + SV(ICO.magnet) + "<span>آهنربا</span></button>" +
        '<button type="button" class="kc-b" data-kc="lock" aria-pressed="false" title="قفل همه ترسیم‌ها">' + SV(ICO.lock) + "<span>قفل</span></button>" +
        '<button type="button" class="kc-b" data-kc="hide" aria-pressed="false" title="پنهان کردن همه">' + SV(ICO.eye) + "<span>پنهان</span></button>" +
        '<button type="button" class="kc-b" data-kc="undo" title="واگرد">' + SV(ICO.undo) + "<span>واگرد</span></button>" +
        '<button type="button" class="kc-b" data-kc="del" title="حذف انتخاب‌شده">' + SV(ICO.trash) + "<span>حذف</span></button>" +
        '<button type="button" class="kc-b" data-kc="clear" title="پاک کردن همه ترسیم‌ها">' + SV(ICO.clear) + "<span>پاک‌کن</span></button>" +
      "</div>" +
      '<div class="kc-pop" hidden></div>' +
      '<small class="kc-hint" aria-live="polite"></small>' +
      '<div class="kc-wrap"><div class="kc-read"></div><div class="kc-cv"></div><div class="kc-msg">در حال بارگذاری موتور نمودار…</div><div class="kc-style" hidden></div></div>' +
      '<div class="kc-sheet" hidden role="dialog" aria-label="اندیکاتورها"><div class="in"><div style="display:flex;justify-content:space-between;align-items:center"><h4>اندیکاتورها <small class="mut kc-shk"></small></h4><button type="button" class="kc-b" data-kc="sheet-x">✕ بستن</button></div><div class="kc-act"></div><input type="search" class="kc-iq" placeholder="جستجوی اندیکاتور: RSI، ایچیموکو، حجم…" aria-label="جستجوی اندیکاتور"><div class="kc-il"></div></div></div>';
    el.innerHTML = ""; el.appendChild(root);
    var q = function (s) { return root.querySelector(s); };
    var H = { el: root, chart: null, kc: null, k: [], meta: {}, key: "", ids: {}, sel: null, inds: [], hist: [], prev: "[]", fcId: null, cmp: null,
      state: { type: "candle_solid", axis: "normal", magnet: false, lock: false, hidden: false, tool: "", fs: false, fc: null },
      opt: opt, ready: null };

    function msg(t) { q(".kc-msg").textContent = t || ""; }
    function hint(t) { q(".kc-hint").textContent = t || ""; }

    H.ready = ready().then(function (kc) {
      H.kc = kc; msg("");
      var st = themeStyles(H.state.type, H.state.axis);
      H.chart = kc.init(q(".kc-cv"), { locale: "fa", styles: st, layout: [{ type: "candle", options: { id: "candle_pane", axisOptions: { name: "fa" } } }, { type: "xAxis" }],
        customApi: { formatDate: function (dtf, t, fmt, type) { return fmtDate(t, fmt, type); }, formatBigNumber: function (v) { return vf(+v); } } });
      if (!H.chart) throw new Error("نمودار ساخته نشد");
      try { H.chart.setOffsetRightDistance(60); H.chart.setBarSpace(8); } catch (e) {}
      H.chart.subscribeAction("onCrosshairChange", function (d) { readout(d && d.kLineData ? d : null); });
      if (H.k.length) apply(true);
      try { if (W.ResizeObserver) { H.ro = new W.ResizeObserver(function () { try { H.chart.resize(); } catch (e) {} }); H.ro.observe(q(".kc-cv")); } } catch (e) {}
      return H;
    }).catch(function (e) { msg((e && e.message) || "موتور نمودار در دسترس نیست"); log(e); });

    function intra() { var m = H.meta || {}; return m.market === "crypto" && !/^(1d|1w|1M|D|W|M)$/.test(m.tf || ""); }
    function fmtDate(t, fmt, type) {
      if (!fin(t)) return ""; var j = jal(t), I = intra();
      if (type === 2) { /* x axis */
        if (fmt === "YYYY") return fd(String(j.jy));
        if (fmt === "YYYY-MM") return JM[j.jm - 1] + (j.jm === 1 ? " " + fd(j.jy) : "");
        if (fmt === "MM-DD") return I ? fd(j.jd) + " " + JM[j.jm - 1] : fd(j.jd) + " " + JM[j.jm - 1].slice(0, 3);
        if (fmt === "HH:mm") return I ? fd(p2(j.hh) + ":" + p2(j.mi)) : fd(j.jd) + " " + JM[j.jm - 1].slice(0, 3);
        return jFull(t, I);
      }
      return jFull(t, I);
    }
    function readout(d) {
      var r = q(".kc-read"); if (!H.k.length) { r.innerHTML = ""; return; }
      var i = d && fin(d.dataIndex) ? d.dataIndex : H.k.length - 1; if (i < 0 || i >= H.k.length) i = H.k.length - 1;
      var x = H.k[i], p = i ? H.k[i - 1].c : x.o, ch = p ? (x.c / p - 1) * 100 : 0, c = ch > 0 ? "up" : ch < 0 ? "dn" : "";
      var m = H.meta || {};
      r.innerHTML = '<span class="nm">' + ESC(m.name || "") + "</span><span>" + jFull(x.t, intra()) + "</span>" +
        (H.meta.closeOnly ? "" : "<span>باز <b>" + nf(x.o) + "</b></span><span>بالا <b>" + nf(x.h) + "</b></span><span>پایین <b>" + nf(x.l) + "</b></span>") +
        "<span>پایانی <b class=\"" + c + "\">" + nf(x.c) + "</b></span><span class=\"" + c + "\">" + pf(ch) + "</span>" + (x.v > 0 ? "<span>حجم <b>" + vf(x.v) + "</b></span>" : "");
    }
    H.readout = readout;

    /* ---- data ---- */
    function toKC(k) { return k.map(function (x) { return { timestamp: x.t, open: fin(x.o) ? x.o : x.c, high: fin(x.h) ? x.h : x.c, low: fin(x.l) ? x.l : x.c, close: x.c, volume: x.v || 0 }; }); }
    function apply(newKey) {
      var C = H.chart; if (!C) return;
      var dl = toKC(H.k), mx = 0; dl.forEach(function (x) { mx = Math.max(mx, Math.abs(x.close)); });
      var pp = mx >= 10000 ? 0 : mx >= 100 ? 2 : mx >= 1 ? 3 : 6; try { C.setPriceVolumePrecision(pp, 0); } catch (e) {}
      C.applyNewData(dl);
      if (newKey) restore(); else { redrawAll(); }
      paintFc(); readout(null); paintBtns();
    }
    H.setData = function (candles, meta) {
      meta = meta || {}; var nk = (meta.key || "") !== H.key;
      if (nk && H.key) persist();
      H.k = (candles || []).filter(function (x) { return x && fin(x.c) && fin(x.t); }); H.meta = meta; H.key = meta.key || "";
      if (meta.closeOnly && !lsGet(H.key)) H.state.type = "line";
      H.state.fc = null; H.cmp = nk ? null : H.cmp;
      msg(H.k.length ? "" : (meta.empty || "داده‌ای برای رسم نیست"));
      if (H.chart) apply(nk); return H.ready;
    };
    H.setMessage = function (t) { msg(t); };

    /* ---- drawings ---- */
    function ser(id) { var o = H.chart && H.chart.getOverlayById(id); if (!o) return null; var n = H.k.length;
      return { name: o.name, pts: o.points.map(function (p) { return fin(p.timestamp) && (!fin(p.dataIndex) || p.dataIndex < n) ? { t: p.timestamp, v: p.value } : { o: (p.dataIndex || 0) - (n - 1), v: p.value }; }),
        st: o.styles || null, x: o.extendData || null, lock: !!o.lock }; }
    function serAll() { return Object.keys(H.ids).map(ser).filter(Boolean); }
    function cbs() { return {
      onDrawEnd: function (e) { var o = e.overlay; if (o.name === "note" && !(o.extendData && o.extendData.text)) { var t = askText("متن یادداشت:"); H.chart.overrideOverlay({ id: o.id, extendData: { text: t || "یادداشت" } }); }
        setTool(""); changed(); select(o.id); return false; },
      onPressedMoveEnd: function () { changed(); return false; },
      onSelected: function (e) { select(e.overlay.id); return false; },
      onDeselected: function (e) { if (H.sel === e.overlay.id) select(null); return false; },
      onRemoved: function (e) { if (H.ids[e.overlay.id]) { delete H.ids[e.overlay.id]; if (!H.restoring) changed(); } if (H.sel === e.overlay.id) select(null); return false; } }; }
    function askText(m) { try { return (opt.askText || W.prompt).call(W, m, "") || ""; } catch (e) { return ""; } }
    function create(name, pts, extra) {
      var C = H.chart; if (!C) return null; extra = extra || {};
      var o = Object.assign({ name: name, groupId: "user", mode: H.state.magnet ? "weak_magnet" : "normal", lock: H.state.lock, visible: !H.state.hidden }, cbs());
      if (pts) o.points = pts; if (extra.st) o.styles = extra.st; if (extra.x) o.extendData = extra.x; if (extra.lock) o.lock = true;
      var id = C.createOverlay(o); if (id) H.ids[id] = 1; return id;
    }
    function restorePts(d) { var n = H.k.length; return d.pts.map(function (p) { return fin(p.t) ? { timestamp: p.t, value: p.v } : { dataIndex: n - 1 + (p.o || 0), value: p.v }; }); }
    function loadDrawings(list) { H.restoring = true; try { if (H.chart) H.chart.removeOverlay({ groupId: "user" }); } catch (e) {} H.ids = {};
      (list || []).forEach(function (d) { try { if (d && d.name && d.pts && d.pts.length) create(d.name, restorePts(d), { st: d.st, x: d.x, lock: d.lock }); } catch (e) { log(e); } }); H.restoring = false; select(null); }
    function redrawAll() { loadDrawings(serAllCache()); }
    function serAllCache() { return JSON.parse(H.prev || "[]"); }
    function changed() { var now = JSON.stringify(serAll()); if (now === H.prev) return; H.hist.push(H.prev); if (H.hist.length > 50) H.hist.shift(); H.prev = now; persist(); paintBtns(); if (opt.onDraw) try { opt.onDraw(JSON.parse(now)); } catch (e) {} }
    function setTool(name) {
      H.state.tool = name || ""; root.querySelectorAll("[data-kc-tool]").forEach(function (b) { b.classList.toggle("on", b.dataset.kcTool === H.state.tool); });
      root.querySelectorAll("[data-kc-grp]").forEach(function (b) { var g = TOOLS.find(function (x) { return x[0] === b.dataset.kcGrp; }); b.classList.toggle("on", !!name && g[3].some(function (t) { return t[0] === name; })); });
      if (name && H.chart) { create(name); hint("«" + TOOLN[name] + "»: روی نمودار ضربه بزنید/کلیک کنید تا نقاط ثبت شود."); } else hint("");
      pop(null);
    }
    H.setTool = setTool;
    function select(id) { H.sel = id; var sb = q(".kc-style"); if (!id) { sb.hidden = true; return; }
      var o = H.chart && H.chart.getOverlayById(id), cur = o && o.styles && o.styles.line || {};
      sb.innerHTML = "<b>" + ESC(TOOLN[o && o.name] || "ترسیم") + "</b>" + COLORS.map(function (c) { return '<button type="button" class="sw' + (cur.color === c ? " on" : "") + '" data-kc-col="' + c + '" style="background:' + c + '" aria-label="رنگ ' + c + '"></button>'; }).join("") +
        [1, 2, 3].map(function (w) { return '<button type="button" class="kc-b' + ((cur.size || 1) === w ? " on" : "") + '" data-kc-w="' + w + '">' + fd(w) + "px</button>"; }).join("") +
        '<button type="button" class="kc-b' + (cur.style === "dashed" ? " on" : "") + '" data-kc="dash">خط‌چین</button>' +
        '<button type="button" class="kc-b" data-kc="sel-lock">' + (o && o.lock ? "باز کردن قفل" : "قفل") + '</button><button type="button" class="kc-b" data-kc="del">حذف</button>';
      sb.hidden = false; }
    H.select = select;
    function styleSel(patch) { if (!H.sel || !H.chart) return; var o = H.chart.getOverlayById(H.sel); if (!o) return; var s = JSON.parse(JSON.stringify(o.styles || {})); s.line = Object.assign({}, s.line || {}, patch);
      if (patch.color) { s.point = { color: patch.color, borderColor: patch.color + "55", activeColor: patch.color, activeBorderColor: patch.color + "55" }; s.text = Object.assign({}, s.text || {}, { backgroundColor: patch.color }); }
      H.chart.overrideOverlay({ id: H.sel, styles: s }); changed(); select(H.sel); }
    function delSel() { if (!H.sel || !H.chart) { hint("ابتدا یک ترسیم را با ضربه انتخاب کنید."); return; } var id = H.sel; H.chart.removeOverlay(id); delete H.ids[id]; select(null); changed(); }
    function undo() { if (!H.hist.length) { hint("مرحله‌ای برای واگرد نیست."); return; } var s = H.hist.pop(); H.prev = s; loadDrawings(JSON.parse(s)); persist(); paintBtns(); }
    function clearAll() { if (!Object.keys(H.ids).length) return; H.restoring = true; H.chart.removeOverlay({ groupId: "user" }); H.restoring = false; H.ids = {}; select(null); changed(); }
    function setAll(prop, v) { H.state[prop === "lock" ? "lock" : "hidden"] = v; Object.keys(H.ids).forEach(function (id) { var o = { id: id }; if (prop === "lock") o.lock = v; else o.visible = !v; H.chart.overrideOverlay(o); }); paintBtns(); persist(); }
    function setMagnet(v) { H.state.magnet = v; Object.keys(H.ids).forEach(function (id) { H.chart.overrideOverlay({ id: id, mode: v ? "weak_magnet" : "normal" }); }); paintBtns(); persist(); }
    H.drawings = serAll; H.loadDrawings = function (l) { loadDrawings(l); H.prev = JSON.stringify(serAll()); persist(); };
    H.addDrawing = function (name, pts, extra) { var n = H.k.length; var id = create(name, pts.map(function (p) { return fin(p.t) ? { timestamp: p.t, value: p.v } : { dataIndex: n - 1 + (p.o || 0), value: p.v }; }), extra); changed(); return id; };
    H.undo = undo; H.deleteSelected = delSel; H.clearDrawings = clearAll; H.setLockAll = function (v) { setAll("lock", v); }; H.setHideAll = function (v) { setAll("hide", v); }; H.setMagnet = setMagnet; H.styleSelected = styleSel;

    /* ---- indicators ---- */
    function addInd(id, params, silent) {
      var d = INDBY[id]; if (!d || !H.chart) return null; params = params && params.length ? params : d.params.slice();
      var main = d.pane === "main", paneId;
      if (main) { if (H.inds.some(function (x) { return x.id === id && x.pane === "candle_pane"; })) { if (!silent) hint("«" + d.fa + "» روی نمودار قیمت هست؛ پارامترهایش را ویرایش کنید یا نسخه دوم را در پنل جدا ندارد."); return null; }
        paneId = H.chart.createIndicator({ name: id, calcParams: params }, true, { id: "candle_pane" }); paneId = "candle_pane"; }
      else paneId = H.chart.createIndicator({ name: id, calcParams: params }, false, { height: 96, minHeight: 60, axisOptions: { name: "fa" } });
      if (!paneId) return null; var x = { uid: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), id: id, pane: paneId, params: params.slice() }; H.inds.push(x);
      if (!silent) persist(); paintBtns(); paintSheet(); return x;
    }
    function delInd(uid) { var x = H.inds.find(function (y) { return y.uid === uid; }); if (!x) return; try { H.chart.removeIndicator(x.pane, x.id); } catch (e) { log(e); } H.inds = H.inds.filter(function (y) { return y !== x; }); persist(); paintBtns(); paintSheet(); }
    function setParam(uid, j, v) { var x = H.inds.find(function (y) { return y.uid === uid; }); if (!x) return; var n = parseFloat(String(v).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }));
      if (!isFinite(n) || n <= 0) return; x.params[j] = n; try { H.chart.overrideIndicator({ name: x.id, calcParams: x.params.slice() }, x.pane); } catch (e) { log(e); } persist(); }
    function clearInds() { H.inds.slice().forEach(function (x) { try { H.chart.removeIndicator(x.pane, x.id); } catch (e) {} }); H.inds = []; }
    H.addIndicator = function (id, p) { return addInd(id, p); }; H.removeIndicator = delInd; H.setIndicatorParam = setParam; H.indicators = function () { return H.inds.map(function (x) { return { uid: x.uid, id: x.id, pane: x.pane, params: x.params.slice() }; }); };
    function paintSheet(all) {
      var sh = q(".kc-sheet"); if (sh.hidden) return; q(".kc-shk").textContent = (H.meta && H.meta.name) || "";
      q(".kc-act").innerHTML = H.inds.length ? H.inds.map(function (x) { var d = INDBY[x.id]; return '<div class="r"><b>' + ESC(d.fa) + ' <small class="mut">' + (x.pane === "candle_pane" ? "روی قیمت" : "پنل جدا") + "</small></b>" +
        x.params.map(function (v, j) { return '<input inputmode="decimal" value="' + v + '" data-kc-p="' + x.uid + "|" + j + '" aria-label="پارامتر ' + (j + 1) + '">'; }).join("") + '<button type="button" class="kc-b" data-kc-idel="' + x.uid + '" aria-label="حذف">✕</button></div>'; }).join("")
        : '<p class="mut" style="margin:0;font-size:13px">اندیکاتوری فعال نیست. از فهرست زیر اضافه کنید (هر اندیکاتور پنلی را می‌توان چند بار با پارامتر متفاوت افزود).</p>';
      if (all !== false) { var s = (q(".kc-iq").value || "").trim().toLowerCase();
        q(".kc-il").innerHTML = IND.filter(function (d) { return !s || d.id.toLowerCase().indexOf(s) >= 0 || d.fa.toLowerCase().indexOf(s) >= 0; }).map(function (d) { return '<button type="button" data-kc-iadd="' + d.id + '"><span>' + ESC(d.fa) + "</span><small>" + d.id + (d.pane === "main" ? " · قیمت" : "") + "</small></button>"; }).join(""); }
    }
    H.openSheet = function () { var sh = q(".kc-sheet"); sh.hidden = false; paintSheet(); };
    H.closeSheet = function () { q(".kc-sheet").hidden = true; };

    /* ---- type / axis / range / compare / png / fs ---- */
    function restyle() { if (!H.chart) return; var st = themeStyles(H.state.type, H.state.axis); H.bg = st._bg; delete st._bg; H.chart.setStyles(st); }
    H.theme = function () { restyle(); paintFc(); };
    H.setType = function (t) { H.state.type = t; restyle(); paintBtns(); persist(); };
    H.setAxis = function (a) { H.state.axis = a; restyle(); paintBtns(); persist(); };
    H.setRange = function (r) { var C = H.chart, n = H.k.length; if (!C || !n) return; var R = RANGES.find(function (x) { return x[0] === r; }) || RANGES[5], bars = n;
      if (R[2]) { var from = H.k[n - 1].t - R[2] * 864e5, i = 0; while (i < n && H.k[i].t < from) i++; bars = Math.max(10, n - i); }
      var w = (q(".kc-cv").clientWidth || 400) - 70 - (C.getOffsetRightDistance() || 0); C.setBarSpace(Math.max(1, Math.min(40, w / bars))); C.scrollToRealTime(); H.state.range = R[0]; paintBtns(); };
    H.setCompare = function (name, candles) { var C = H.chart; if (!C) return; try { C.removeIndicator("candle_pane", "CMP"); } catch (e) {}
      if (!candles || !candles.length) { H.cmp = null; paintBtns(); return; } var m = {}, keys = []; candles.forEach(function (x) { if (fin(x.t) && fin(x.c)) { m[x.t] = x.c; keys.push(x.t); } }); keys.sort(function (a, b) { return a - b; });
      var tol = intra() ? 0 : 20 * 3600e3; H.cmp = { name: name, n: keys.length };
      C.createIndicator({ name: "CMP", extendData: { map: m, keys: keys, name: name, tol: tol, color: "#f59e0b" } }, true, { id: "candle_pane" });
      if (H.state.axis !== "percentage") H.setAxis("percentage"); paintBtns(); };
    H.png = function () { var C = H.chart; if (!C) return null; var url = ""; try { url = C.getConvertPictureUrl(true, "png", H.bg || cvar("--bg", "#0b0f17")); } catch (e) { log(e); }
      if (url) { try { var a = D.createElement("a"); a.href = url; a.download = (String(H.key || "chart").replace(/[^\w\u0600-\u06FF-]+/g, "_")) + ".png"; D.body.appendChild(a); a.click(); a.remove(); } catch (e) {} } return url; };
    H.fullscreen = function (on) { on = on == null ? !H.state.fs : !!on; H.state.fs = on; root.classList.toggle("kc-fs", on); D.body.classList.toggle("kc-noscroll", on);
      try { if (on && root.requestFullscreen && !D.fullscreenElement) { var pr = root.requestFullscreen({ navigationUI: "hide" }); if (pr && pr.catch) pr.catch(function () {}); } else if (!on && D.fullscreenElement === root && D.exitFullscreen) { var p2_ = D.exitFullscreen(); if (p2_ && p2_.catch) p2_.catch(function () {}); } } catch (e) {}
      paintBtns(); [50, 300].forEach(function (ms) { setTimeout(function () { try { H.chart && H.chart.resize(); } catch (e) {} }, ms); }); };

    /* ---- forecast cone ---- */
    H.setForecast = function (F, key) { H.state.fc = F && key ? { F: F, key: key } : null; paintFc(); };
    function paintFc() { var C = H.chart; if (!C) return; try { C.removeOverlay({ groupId: "fc" }); } catch (e) {} H.fcId = null;
      var s = H.state.fc, n = H.k.length; if (!s || !n || !W.RForecast) { try { C.setOffsetRightDistance(60); } catch (e) {} return; }
      var path = W.RForecast.path(s.F, s.key), row = s.F.rows.find(function (r) { return r.key === s.key; }); if (!path.length || !row) return;
      var pts = path.map(function (p) { return { i: n - 1 + p.h, mid: p.mid, lo50: p.lo50, hi50: p.hi50, lo80: p.lo80, hi80: p.hi80 }; });
      var bs = C.getBarSpace ? (typeof C.getBarSpace() === "number" ? C.getBarSpace() : (C.getBarSpace().bar || 8)) : 8, w = q(".kc-cv").clientWidth || 400;
      try { C.setOffsetRightDistance(Math.min(w * 0.45, Math.max(60, row.bars * bs + 40))); } catch (e) {}
      H.fcId = C.createOverlay({ name: "fcCone", groupId: "fc", lock: true, points: [{ dataIndex: n - 1, value: s.F.last }], extendData: { pts: pts, up: row.E >= 0, label: row.fa + " " + pf(row.pct) } });
    }
    H.paintForecast = paintFc;

    /* ---- persistence ---- */
    function persist() { if (!H.key) return; var v = { d: serAll().slice(-100), i: H.inds.map(function (x) { return { id: x.id, p: x.params, m: x.pane === "candle_pane" ? 1 : 0 }; }), type: H.state.type, axis: H.state.axis, mag: H.state.magnet ? 1 : 0, lock: H.state.lock ? 1 : 0, hide: H.state.hidden ? 1 : 0, at: Date.now() }; lsSet(H.key, v); }
    function restore() {
      var v = lsGet(H.key); H.hist = []; clearInds();
      if (!v && opt.legacy) { try { var lg = opt.legacy(H.key); if (lg) v = lg; } catch (e) { log(e); } }
      if (v) { H.state.type = v.type || (H.meta.closeOnly ? "line" : "candle_solid"); H.state.axis = v.axis || "normal"; H.state.magnet = !!v.mag; H.state.lock = !!v.lock; H.state.hidden = !!v.hide; }
      else { H.state.type = H.meta.closeOnly ? "line" : "candle_solid"; H.state.axis = "normal"; H.state.lock = false; H.state.hidden = false; }
      restyle();
      var inds = v && v.i ? v.i : (opt.defaultInds ? opt.defaultInds(H.meta) : [{ id: "EMA", p: [21, 50, 200], m: 1 }].concat(H.k.some(function (x) { return x.v > 0; }) ? [{ id: "VOL", p: [5, 10, 20] }] : []).concat([{ id: "RSI", p: [14] }]));
      inds.forEach(function (x) { addInd(x.id, x.p, true); });
      loadDrawings(v && v.d || []); H.prev = JSON.stringify(serAll());
      if (!v && opt.legacy) persist();
      H.state.range = null; try { H.chart.scrollToRealTime(); } catch (e) {}
    }
    H.persist = persist; H.layout = function () { return lsGet(H.key); };

    /* ---- UI ---- */
    function paintBtns() {
      var b = function (s) { return root.querySelector(s); }, set = function (s, on) { var e = b(s); if (e) { e.setAttribute("aria-pressed", String(!!on)); e.classList.toggle("on", !!on); } };
      set('[data-kc="axis-log"]', H.state.axis === "log"); set('[data-kc="axis-pct"]', H.state.axis === "percentage"); set('[data-kc="magnet"]', H.state.magnet); set('[data-kc="lock"]', H.state.lock); set('[data-kc="hide"]', H.state.hidden);
      set('[data-kc="fs"]', H.state.fs); set('[data-kc="cmp"]', !!H.cmp);
      var tn = (CTYPES.find(function (x) { return x[0] === H.state.type; }) || CTYPES[0])[1]; b(".kc-tn").textContent = tn;
      var c = b('[data-kc="ind"] .cnt'); c.hidden = !H.inds.length; c.textContent = fd(H.inds.length);
      b('[data-kc="digits"]').textContent = faOn() ? "۱۲۳" : "123";
      root.querySelectorAll("[data-kc-rng]").forEach(function (x) { x.classList.toggle("on", x.dataset.kcRng === H.state.range); });
    }
    H.paintBtns = paintBtns;
    H.setTfs = function (tfs, cur) { q(".kc-tf").innerHTML = (tfs || []).map(function (t) { return '<button type="button" class="kc-b' + (t[0] === cur ? " on" : "") + '" data-kc-tf="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '">' + t[1] + "</button>"; }).join(""); };
    H.setTfs(opt.tfs, opt.tf);
    function pop(kind, anchor) {
      var p = q(".kc-pop"); if (!kind || (p.dataset.k === kind && !p.hidden)) { p.hidden = true; p.dataset.k = ""; return; }
      if (kind === "type") p.innerHTML = '<div class="hd">نوع نمودار</div>' + CTYPES.map(function (t) { return '<button type="button" data-kc-type="' + t[0] + '" class="' + (t[0] === H.state.type ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
      else { var g = TOOLS.find(function (x) { return x[0] === kind; }); p.innerHTML = '<div class="hd">' + g[1] + "</div>" + g[3].map(function (t) { return '<button type="button" data-kc-tool="' + t[0] + '" class="' + (H.state.tool === t[0] ? "on" : "") + '">' + SV(ICO[t[0]] || ICO.segment) + "<span>" + t[1] + "</span></button>"; }).join(""); }
      p.dataset.k = kind; p.hidden = false;
      try { var ar = anchor.getBoundingClientRect(), rr = root.getBoundingClientRect(); p.style.top = (ar.bottom - rr.top + 4) + "px"; } catch (e) {}
    }
    root.addEventListener("click", function (ev) {
      var t = ev.target, b;
      try {
        if ((b = t.closest("[data-kc-tf]"))) { root.querySelectorAll("[data-kc-tf]").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); }); if (opt.onTf) opt.onTf(b.dataset.kcTf); return; }
        if ((b = t.closest("[data-kc-grp]"))) { pop(b.dataset.kcGrp, b); return; }
        if ((b = t.closest("[data-kc-tool]"))) { if (H.chart && H.state.tool) { /* cancel unfinished */ Object.keys(H.ids).forEach(function (id) { var o = H.chart.getOverlayById(id); if (o && o.currentStep > 0 && o.currentStep < o.totalStep) { H.restoring = true; H.chart.removeOverlay(id); H.restoring = false; delete H.ids[id]; } }); } setTool(b.dataset.kcTool); return; }
        if ((b = t.closest("[data-kc-type]"))) { H.setType(b.dataset.kcType); pop(null); return; }
        if ((b = t.closest("[data-kc-rng]"))) { H.setRange(b.dataset.kcRng); return; }
        if ((b = t.closest("[data-kc-col]"))) { styleSel({ color: b.dataset.kcCol }); return; }
        if ((b = t.closest("[data-kc-w]"))) { styleSel({ size: +b.dataset.kcW }); return; }
        if ((b = t.closest("[data-kc-iadd]"))) { var x = addInd(b.dataset.kcIadd); if (x) hint("«" + INDBY[x.id].fa + "» اضافه شد"); return; }
        if ((b = t.closest("[data-kc-idel]"))) { delInd(b.dataset.kcIdel); return; }
        if (t.classList && t.classList.contains("kc-sheet")) { H.closeSheet(); return; }
        if (!(b = t.closest("[data-kc]"))) return;
        var k = b.dataset.kc;
        if (k === "type") pop("type", b);
        else if (k === "ind") H.openSheet();
        else if (k === "sheet-x") H.closeSheet();
        else if (k === "axis-log") H.setAxis(H.state.axis === "log" ? "normal" : "log");
        else if (k === "axis-pct") H.setAxis(H.state.axis === "percentage" ? "normal" : "percentage");
        else if (k === "cmp") { var bx = q(".kc-cmpbox"); bx.hidden = !bx.hidden; if (!bx.hidden) try { q(".kc-cmpq").focus(); } catch (e) {} }
        else if (k === "cmp-x") { H.setCompare(null); q(".kc-cmpbox").hidden = true; }
        else if (k === "cmp-go") { var qq = q(".kc-cmpq").value.trim(); if (!qq || !opt.loadCompare) return; hint("در حال دریافت داده مقایسه…");
          Promise.resolve(opt.loadCompare(qq)).then(function (r) { if (!r || !r.candles || !r.candles.length) { hint("داده‌ای برای «" + qq + "» پیدا نشد"); return; } H.setCompare(r.name || qq, r.candles); hint("مقایسه با «" + (r.name || qq) + "» (درصد تغییر از اولین کندل دیده‌شده)"); })
            .catch(function (e) { hint("مقایسه ناموفق: " + ((e && e.message) || "خطا")); }); }
        else if (k === "digits") { PREF.digits = faOn() ? "en" : "fa"; savePref(); paintBtns(); readout(null); try { H.chart && H.chart.resize(); } catch (e) {} if (H.sel) select(H.sel); }
        else if (k === "png") H.png();
        else if (k === "fs") H.fullscreen();
        else if (k === "magnet") setMagnet(!H.state.magnet);
        else if (k === "lock") setAll("lock", !H.state.lock);
        else if (k === "hide") setAll("hide", !H.state.hidden);
        else if (k === "undo") undo();
        else if (k === "del") delSel();
        else if (k === "clear") { if (!Object.keys(H.ids).length) return; var okc = true; try { okc = (opt.confirm || W.confirm).call(W, "همه ترسیم‌های این نماد پاک شود؟"); } catch (e) {} if (okc) clearAll(); }
        else if (k === "dash") { var o = H.chart.getOverlayById(H.sel), cur = o && o.styles && o.styles.line && o.styles.line.style; styleSel({ style: cur === "dashed" ? "solid" : "dashed", dashedValue: [5, 4] }); }
        else if (k === "sel-lock") { var o2 = H.chart.getOverlayById(H.sel); if (o2) { H.chart.overrideOverlay({ id: H.sel, lock: !o2.lock }); changed(); select(H.sel); } }
      } catch (e) { log(e); }
    });
    root.addEventListener("input", function (ev) { var t = ev.target; if (t.classList.contains("kc-iq")) paintSheet(); });
    root.addEventListener("change", function (ev) { var t = ev.target; if (t.dataset && t.dataset.kcP) { var s = t.dataset.kcP.split("|"); setParam(s[0], +s[1], t.value); } });
    root.addEventListener("keydown", function (ev) { if (ev.target && ev.target.dataset && ev.target.dataset.kcP && ev.key === "Enter") { var s = ev.target.dataset.kcP.split("|"); setParam(s[0], +s[1], ev.target.value); }
      if (ev.target && ev.target.classList && ev.target.classList.contains("kc-cmpq") && ev.key === "Enter") { var g = root.querySelector('[data-kc="cmp-go"]'); if (g) g.click(); } });
    H.onKey = function (ev) { if (!root.isConnected) return; if (ev.key === "Escape") { if (!q(".kc-sheet").hidden) H.closeSheet(); else if (H.state.fs) H.fullscreen(false); else if (H.state.tool) setTool(""); }
      if ((ev.key === "Delete" || ev.key === "Backspace") && H.sel && !/input|textarea|select/i.test((ev.target && ev.target.tagName) || "")) { delSel(); ev.preventDefault(); }
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "z" && !/input|textarea/i.test((ev.target && ev.target.tagName) || "")) { undo(); ev.preventDefault(); } };
    D.addEventListener("keydown", H.onKey);
    try { var mo = new MutationObserver(function () { restyle(); }); mo.observe(D.body, { attributes: true, attributeFilter: ["class"] }); H.mo = mo; } catch (e) {}
    H.destroy = function () { try { D.removeEventListener("keydown", H.onKey); if (H.mo) H.mo.disconnect(); if (H.ro) H.ro.disconnect(); if (H.kc && H.chart) H.kc.dispose(q(".kc-cv")); } catch (e) {} root.remove(); };
    H.resize = function () { try { H.chart && H.chart.resize(); } catch (e) {} };
    return H;
  }

  W.RKChart = { mount: mount, ready: ready, IND: IND, TOOLS: TOOLS, TOOLN: TOOLN, CTYPES: CTYPES, RANGES: RANGES, jal: jal, jFull: jFull, fmt: { nf: nf, pf: pf, fd: fd }, LSK: LSK, version: "1.0 (KLineChart 9.8.12)" };
})();
