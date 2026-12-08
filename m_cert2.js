/* m_cert2.js — ارزش ذاتی و حباب گواهی‌های سپرده کالایی
   Data: window.CERTI (cert_data.js, generated from cert_intrinsic.json).
   Live inputs: certificate prices from CL (tgju, pollCert in tabs2.js) or window.BCERT (when its values change after load),
   gold/silver ounce from S.xau / S.xag (core.js), free USD from tgju price_dollar_rl (own 60s poll) or USDT/IRT (S.usdtIrt).
   Hooks: "dash" → compact card #cbDash right after «✦ تحلیل امروز» (and the watchlist, if it sits there),
          "cert" → detailed section #cbDetail at the end of the cert tab. Values update in place on every "tick". */
(function () {
  "use strict";
  var W = window, D = document;
  var OZ = 31.1035, COIN_OZ = 0.2354;
  var FAD = "۰۱۲۳۴۵۶۷۸۹";
  var BCERT0 = {}; /* BCERT up-values at load: a later difference counts as a live update */
  var TG = { usd: null, at: 0 };

  /* ---------- helpers ---------- */
  function en() { return !!(W.S && W.S.en); }
  function fd(x) { x = String(x); if (en()) return x; return x.replace(/\d/g, function (d) { return FAD[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function num(v, d) { if (v == null || !isFinite(v)) return "—"; if (d == null) d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 10 ? 1 : 2; return fd(Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })); }
  function usd(v) { if (v == null || !isFinite(v)) return "—"; return "$" + num(v, v >= 100 ? 1 : v >= 1 ? 3 : 4); }
  function cmp(v) { if (v == null || !isFinite(v)) return "—"; var a = Math.abs(v); if (a >= 1e9) return num(v / 1e9, 2) + " میلیارد"; if (a >= 1e6) return num(v / 1e6, a >= 1e8 ? 1 : 2) + " م"; if (a >= 1e4) return num(v / 1e3, 1) + " هزار"; return num(v, 0); }
  function sp(v) { if (v == null || !isFinite(v)) return "—"; var s = Math.abs(v).toFixed(1); return (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + fd(s) + "٪"; }
  function cls(v) { if (v == null || !isFinite(v)) return "cb-na"; return v > 3 ? "cb-pos" : v < -3 ? "cb-neg" : "cb-flat"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function C() { return W.CERTI; }
  function bc() { try { return W.BCERT || (typeof BCERT !== "undefined" ? BCERT : null); } catch (e) { return W.BCERT || null; } }
  function cl() { try { return typeof CL !== "undefined" ? CL : null; } catch (e) { return null; } }
  function unitFa(u) { return u === "gram" ? "هر گرم" : u === "kg" ? "هر کیلو" : u === "coin" ? "هر سکه" : u; }
  function asOfFa() {
    var a = (C() || {}).asOf || ""; var m = a.match(/(\d{4}\/\d{2}\/\d{2})/), t = a.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return fd(a); var h = t ? (+t[1] % 12) + (/PM/i.test(t[3]) ? 12 : 0) : null;
    return fd(m[1] + (t ? " ساعت " + (h < 10 ? "0" : "") + h + ":" + t[2] : "")) + " (تهران)";
  }
  function byKey(k) { var l = (C() || {}).certs || []; for (var i = 0; i < l.length; i++) if (l[i].key === k) return l[i]; return null; }

  /* ---------- live inputs ---------- */
  function rateFree() {
    var c = C(), S = W.S || {};
    if (TG.usd && Date.now() - TG.at < 10 * 60000) return { v: TG.usd, live: true, src: "tgju · دلار آزاد" };
    var bk = W.BAKED && W.BAKED.fx && W.BAKED.fx.usdt;
    if (S.usdtIrt > 0 && S.usdtIrt !== bk) return { v: S.usdtIrt, live: true, src: "تتر/تومان (جایگزین دلار آزاد)" };
    return { v: c.usd.free.toman, live: false, src: "tgju" };
  }
  function rateOff() { var c = C(); return { v: c.usd.official.toman, live: false, src: "مرکز مبادله" }; }
  function ozRec() { var g = byKey("gold"); return g && g.global ? g.global.price_usd_per_unit * OZ / 0.995 : null; }
  function agRec() { var g = byKey("silver"); return g && g.global ? g.global.price_usd_per_unit * OZ / 0.999 : null; }
  function oz() { var S = W.S || {}; return S.xau > 0 ? { v: S.xau, live: true } : { v: ozRec(), live: false }; }
  function ag() { var S = W.S || {}; return S.xag > 0 ? { v: S.xag, live: true } : { v: agRec(), live: false }; }
  function certPrice(c) {
    var rec = c.cert.price_per_unit_toman, f = c.key === "coin" ? 1000 : 1, v = null, src = "";
    var L = cl(); if (L && L[c.key] && L[c.key].up > 0) { v = L[c.key].up * f; src = "TGJU"; }
    if (v == null) { var B = bc(), e = B && B.list && B.list.filter(function (x) { return x.k === c.key; })[0];
      if (e && e.up > 0 && BCERT0[c.key] != null && e.up !== BCERT0[c.key]) { v = e.up * f; src = "تابلو"; } }
    if (v != null && rec && (v / rec > 2 || v / rec < 0.5)) v = null; /* unit mismatch guard */
    return v != null ? { v: v, live: true, src: src } : { v: rec, live: false, src: "ثبت‌شده" };
  }

  /* ---------- model ---------- */
  function calc(c) {
    var fr = rateFree(), of = rateOff(), o = oz(), a = ag(), P = certPrice(c), g = c.global, im = c.ime_physical || {}, b = c.bubbles || {};
    var r = { c: c, P: P.v, Plive: P.live, Psrc: P.src, free: fr.v, off: of.v, frLive: fr.live, Gusd: null, Glive: false, I: null, Ilive: false, Iwhy: "", Ikind: "ime" };
    var metal = c.key === "gold" || c.key === "silver" || c.key === "coin";
    if (g) {
      r.Gusd = g.price_usd_per_unit;
      if (c.key === "gold" && o.v) { r.Gusd = o.v / OZ * 0.995; r.Glive = o.live; }
      else if (c.key === "silver" && a.v) { r.Gusd = a.v / OZ * 0.999; r.Glive = a.live; }
      else if (c.key === "coin" && o.v) { r.Gusd = COIN_OZ * o.v; r.Glive = o.live; }
      else if (c.key === "cuco" && o.v && a.v) { var cu = byKey("copper"); var cuUsd = cu && cu.global ? cu.global.price_usd_per_unit : 0;
        r.Gusd = 0.22 * cuUsd + 0.001 * o.v / OZ + 0.03 * a.v / OZ; r.Glive = o.live || a.live; }
    }
    r.Gf = r.Gusd != null ? r.Gusd * r.free : null; r.Go = r.Gusd != null ? r.Gusd * r.off : null;
    r.Gflive = r.Glive || (r.Gusd != null && fr.live);
    if (metal) { r.I = r.Gf; r.Ilive = r.Gflive; r.Ikind = "spot"; }
    else if (c.key === "cuco") {
      var cuc = byKey("copper"), vw = cuc && cuc.ime_physical && cuc.ime_physical.vwap_30d;
      if (vw && o.v && a.v) { r.I = 0.22 * vw + (0.001 * o.v / OZ + 0.03 * a.v / OZ) * r.free; r.Ilive = o.live || a.live || fr.live; }
      else r.I = b.intrinsic_ref_toman; r.Ikind = "derived";
    }
    else if (im.vwap_30d) { r.I = im.vwap_30d; }
    else { r.I = null; r.Iwhy = b.intrinsic_pct_reason || im.note || "معامله فیزیکی در بورس کالا پیدا نشد"; }
    r.bi = r.I ? (r.P / r.I - 1) * 100 : null;
    r.bf = r.Gf ? (r.P / r.Gf - 1) * 100 : null;
    r.bo = r.Go ? (r.P / r.Go - 1) * 100 : null;
    r.iv = im.vwap_30d && r.Gf ? (im.vwap_30d / r.Gf - 1) * 100 : null;
    r.ivo = im.vwap_30d && r.Go ? (im.vwap_30d / r.Go - 1) * 100 : null;
    r.biLive = r.Plive || r.Ilive; r.bfLive = r.Plive || r.Gflive; r.boLive = r.Plive || r.Glive;
    return r;
  }
  function all() { return ((C() || {}).certs || []).map(calc); }
  function ord(R) { return R.slice().sort(function (x, y) { var a = x.bf == null ? -1 : Math.abs(x.bf), b = y.bf == null ? -1 : Math.abs(y.bf); return b - a; }); }

  /* ---------- in-place writer: every value node has data-cv="key|field" ---------- */
  function tag(live) { return live ? "زنده" : "ثبت‌شده"; }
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
      case "bf": return [sp(r.bf), cls(r.bf), r.bfLive];
      case "bo": return [sp(r.bo), cls(r.bo), r.boLive];
      case "iv": return [sp(r.iv), cls(r.iv), r.Gflive];
      case "ivo": return [sp(r.ivo), cls(r.ivo), false];
      case "free": return [num(r.free), "", r.frLive];
      case "concl": return [concl(r), "", r.biLive || r.bfLive];
    }
    return ["—", "", false];
  }
  function cv(k, f, extra) { return '<span class="cb-v' + (extra ? " " + extra : "") + '" data-cv="' + k + "|" + f + '"></span>'; }
  function lt(k, f) { return '<i class="cb-t" data-ct="' + k + "|" + f + '"></i>'; }
  function paint(root) {
    if (!root || !C()) return;
    var R = {}; all().forEach(function (r) { R[r.c.key] = r; });
    root.querySelectorAll("[data-cv]").forEach(function (n) {
      var p = n.getAttribute("data-cv").split("|"), r = R[p[0]]; if (!r) return; var o = field(r, p[1]);
      if (n.textContent !== o[0]) n.textContent = o[0];
      var cn = "cb-v" + (n.classList.contains("cb-big") ? " cb-big" : "") + (o[1] ? " " + o[1] : "") + (o[2] ? " cb-live" : "");
      if (n.className !== cn) n.className = cn;
    });
    root.querySelectorAll("[data-ct]").forEach(function (n) {
      var p = n.getAttribute("data-ct").split("|"), r = R[p[0]]; if (!r) return; var live = field(r, p[1])[2], t = tag(live);
      if (n.textContent !== t) n.textContent = t; var cn = "cb-t " + (live ? "on" : "off"); if (n.className !== cn) n.className = cn;
    });
    root.querySelectorAll("[data-cbar]").forEach(function (n) {
      var p = n.getAttribute("data-cbar").split("|"), r = R[p[0]]; if (!r) return;
      var vals = { P: r.P, I: r.I, G: r.Gf }, mx = Math.max(r.P || 0, r.I || 0, r.Gf || 0) || 1, v = vals[p[1]];
      var w = v ? Math.max(2, v / mx * 100).toFixed(1) + "%" : "0%"; if (n.style.width !== w) n.style.width = w;
    });
    var rf = rateFree(), ozv = oz(), agv = ag();
    root.querySelectorAll("[data-cr]").forEach(function (n) {
      var k = n.getAttribute("data-cr"), t = k === "free" ? num(rf.v) : k === "freesrc" ? (rf.live ? "زنده · " + rf.src : "ثبت‌شده · " + C().usd.free.date) :
        k === "oz" ? usd(ozv.v) : k === "ozt" ? tag(ozv.live) : k === "ag" ? usd(agv.v) : k === "agt" ? tag(agv.live) : "";
      if (n.textContent !== t) n.textContent = t;
      if (/t$|src$/.test(k)) { var live = k === "freesrc" ? rf.live : k === "ozt" ? ozv.live : agv.live; var cn = "cb-t " + (live ? "on" : "off"); if (n.className !== cn) n.className = cn; }
    });
  }
  function concl(r) {
    var n = r.c.name, s = [];
    function dir(v) { return Math.abs(v) < 0.5 ? "تقریباً بدون حباب (" + sp(v) + ")" : fd(Math.abs(v).toFixed(1)) + "٪ حباب " + (v > 0 ? "مثبت" : "منفی"); }
    if (r.bi != null) s.push("نسبت به ارزش ذاتی" + (r.Ikind === "spot" ? " (اونس × دلار آزاد)" : r.Ikind === "derived" ? " (ارزش فلز محتوی)" : " (بورس کالا)") + " " + dir(r.bi));
    if (r.bf != null) s.push("نسبت به قیمت جهانی با دلار آزاد " + dir(r.bf) + (r.bo != null ? " و با دلار توافقی " + dir(r.bo) : ""));
    var pre = r.bi == null ? "ارزش ذاتی بورس کالا برای " + n + " پیدا نشد" + (s.length ? "؛ گواهی " : "") : "گواهی " + n + " ";
    return s.length ? pre + s.join(" و ") + " دارد." : pre + " و قیمت جهانی معتبر هم پیدا نشد.";
  }

  /* ---------- styles ---------- */
  function css() {
    if (D.getElementById("cbCss")) return; var s = D.createElement("style"); s.id = "cbCss";
    s.textContent = [
      ".cb-pos{color:var(--dn)}.cb-neg{color:var(--up)}.cb-flat{color:var(--tx)}.cb-na{color:var(--mut)}",
      ".cb-v{font-variant-numeric:tabular-nums;white-space:nowrap}",
      ".cb-t{font-style:normal;font-size:12px;line-height:1;padding:2px 5px;border-radius:999px;margin-inline-start:4px;vertical-align:middle;white-space:nowrap;display:inline-block;min-width:3.6em;text-align:center}",
      ".cb-t.on{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up)}.cb-t.off{background:var(--s2);color:var(--mut)}",
      /* dashboard card */
      ".cb-dash .cb-rows{display:flex;flex-direction:column;margin-top:var(--sp2,8px)}",
      ".cb-dash .cb-r{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}",
      ".cb-dash .cb-r:last-child{border-bottom:0}.cb-dash .cb-r.cb-more{display:none}.cb-dash.cb-open .cb-r.cb-more{display:grid}",
      ".cb-dash .cb-n{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".cb-dash .cb-b{font-size:var(--fs-sm,13px);text-align:left;min-width:4.6em}.cb-dash .cb-b small{display:block;color:var(--mut);font-size:12px;font-weight:400}",
      ".cb-dash .cb-p{grid-column:1/-1;font-size:var(--fs-cap,12px);color:var(--mut);display:flex;flex-wrap:wrap;gap:2px 10px}.cb-dash .cb-p b{color:var(--tx);font-weight:500}",
      ".cb-dash .cb-hd{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;font-size:12px;color:var(--mut);border-bottom:1px solid var(--line);padding-bottom:4px}.cb-dash .cb-hd span:not(:first-child){min-width:4.6em;text-align:left}",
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
  var DASH_N = 6;
  function dashHTML() {
    var R = ord(all()), more = R.length - DASH_N;
    var rows = R.map(function (r, i) {
      var k = r.c.key;
      return '<div class="cb-r' + (i >= DASH_N ? " cb-more" : "") + '"><span class="cb-n" title="' + esc(r.c.name) + '">' + esc(r.c.name) + "</span>" +
        '<span class="cb-b">' + cv(k, "bi") + "<small>ذاتی</small></span>" +
        '<span class="cb-b">' + cv(k, "bf") + "<small>کلی ($ آزاد)</small></span>" +
        '<div class="cb-p"><span>گواهی <b>' + cv(k, "Pc") + "</b>" + lt(k, "P") + "</span><span>ذاتی (بورس کالا) <b>" + cv(k, "Ic") + "</b></span><span>جهانی <b>" + cv(k, "Gfc") + "</b></span></div></div>";
    }).join("");
    return '<section class="card cb-dash" id="cbDash" data-hook><h3>حباب گواهی‌های سپرده</h3>' +
      '<div class="cb-hd"><span>گواهی · قیمت‌ها به تومان (' + "هر واحد" + ")</span><span>حباب ذاتی</span><span>حباب کلی</span></div>" +
      '<div class="cb-rows">' + rows + "</div>" +
      '<div class="cb-acts"><button type="button" class="cb-btn pri" data-cb-go>جزئیات کامل ←</button>' +
      (more > 0 ? '<button type="button" class="cb-btn" data-cb-more>' + "نمایش همه (" + fd(R.length) + ")</button>" : "") + "</div>" +
      '<p class="cb-note">مرتب‌شده بر اساس اندازه حباب کلی. ارزش ذاتی = میانگین موزون ۳۰ روزه تالار فیزیکی بورس کالا (برای طلا، نقره و سکه: اونس × دلار آزاد). قرمز = گران‌تر از مرجع، سبز = ارزان‌تر. داده ثبت‌شده: ' + asOfFa() + ". توصیه سرمایه‌گذاری نیست.</p></section>";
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
      card.querySelector("[data-cb-go]").onclick = goDetail;
      var mb = card.querySelector("[data-cb-more]"); if (mb) mb.onclick = function () { var o = card.classList.toggle("cb-open"); mb.textContent = o ? "نمایش کمتر" : "نمایش همه (" + fd(card.querySelectorAll(".cb-r").length) + ")"; };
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
    coin: "فقط طلای خالص سکه (۰٫۲۳۵۴ اونس) حساب شده؛ اجرت ضرب و حباب سکه بازار در آن نیست.",
    copper: "LME نقدی (تحویل در انبار LME)؛ کرایه، تعرفه و هزینه ورود به ایران لحاظ نشده.",
    zinc: "LME نقدی (تحویل در انبار LME)؛ کرایه و هزینه واردات لحاظ نشده.",
    lead: "LME نقدی (تحویل در انبار LME)؛ کرایه و هزینه واردات لحاظ نشده.",
    pellet: "مرجع جهانی CFR چین (شامل کرایه دریایی) است و گندله داخلی تحویل درب کارخانه؛ پس اختلاف بزرگ تا حدی ساختاری است.",
    rebar: "مرجع جهانی FOB ترکیه است و میلگرد داخلی تحویل درب کارخانه با بازار و مالیات متفاوت.",
    bitumen: "مرجع جهانی FOB بندرعباس (قیمت شاخص هفتگی) است؛ قیر صادراتی کیش هم به‌عنوان مرجع دوم آمده.",
    pista: "مرجع جهانی EXW رفسنجان (قیمت صادراتی پسته دهان‌بست) است.",
    cuco: "ارزش ناخالص فلز محتوی؛ کسور ذوب و پالایش (TC/RC) و ضریب پرداخت کسر نشده، پس ارزش واقعی کمتر است.",
    mox: "مرجع جهانی قیمت مولیبدن (دلار/پوند) × عیار ۶۲٪ گواهی است؛ مشخصات دقیق محموله ممکن است فرق کند.",
    saffron: "قیمت جهانی معتبر و هم‌مشخصات برای زعفران پیدا نشد."
  };
  function link(u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)) + "</a>"; }
  function detailOne(r) {
    var c = r.c, k = c.key, im = c.ime_physical || {}, g = c.global, b = c.bubbles || {}, u = unitFa(c.unit), h = "";
    h += '<details class="cb-det" data-cbk="' + k + '"><summary><span class="cb-sn">' + esc(c.name) + "</span>" +
      '<span class="cb-ss">ذاتی ' + cv(k, "bi") + "</span><span class=\"cb-ss\">کلی آزاد " + cv(k, "bf") + "</span><span class=\"cb-ss\">کلی رسمی " + cv(k, "bo") + "</span></summary><div class=\"cb-db\">";
    h += '<div class="cb-concl">' + cv(k, "concl") + lt(k, "concl") + "</div>";
    /* bars */
    h += '<div class="cb-bars">' +
      '<div class="cb-bar"><span>قیمت گواهی</span><span class="tr"><i class="bp" data-cbar="' + k + '|P"></i></span>' + cv(k, "P") + "</div>" +
      '<div class="cb-bar"><span>ارزش ذاتی</span><span class="tr"><i class="bi" data-cbar="' + k + '|I"></i></span>' + cv(k, "I") + "</div>" +
      '<div class="cb-bar"><span>جهانی ($ آزاد)</span><span class="tr"><i class="bg" data-cbar="' + k + '|G"></i></span>' + cv(k, "Gf") + "</div></div>" +
      '<div class="cb-note">تومان، ' + u + "</div>";
    /* method + formulas */
    h += "<h4>روش محاسبه</h4>";
    if (c.method_note) h += "<p>" + esc(c.method_note) + "</p>";
    h += '<div class="cb-f">قیمت گواهی (' + u + ") = " + cv(k, "P") + " تومان" + lt(k, "P") + ' <small class="cb-src">ثبت‌شده: ' + num(c.cert.price_per_unit_toman) + " · " + esc(c.cert.unit_note || "") + " · " + fd(c.cert.date || "") + " · " + esc(c.cert.src || "") + "</small></div>";
    var Ilabel = r.Ikind === "spot" ? "قیمت جهانی × دلار آزاد" : r.Ikind === "derived" ? "ارزش فلز محتوی" : "میانگین موزون ۳۰ روزه بورس کالا";
    if (r.I != null) h += '<div class="cb-f">حباب ذاتی = قیمت گواهی ÷ ' + Ilabel + " − ۱ = " + cv(k, "P") + " ÷ " + cv(k, "I") + " − ۱ = <b>" + cv(k, "bi") + "</b>" + lt(k, "bi") + "</div>";
    else h += '<div class="cb-f">حباب ذاتی: <b class="cb-na">داده یافت نشد</b> — ' + esc(r.Iwhy) + "</div>";
    if (g) {
      h += '<div class="cb-f">قیمت جهانی تومانی = ' + cv(k, "Gu") + " × دلار آزاد " + cv(k, "free") + " = " + cv(k, "Gf") + lt(k, "Gf") + " · با دلار توافقی " + num(r.off) + " = " + cv(k, "Go") + "</div>";
      h += '<div class="cb-f">حباب کلی = قیمت گواهی ÷ قیمت جهانی تومانی − ۱ = ' + cv(k, "P") + " ÷ " + cv(k, "Gf") + " − ۱ = <b>" + cv(k, "bf") + "</b> (دلار آزاد) · <b>" + cv(k, "bo") + "</b> (دلار توافقی)</div>";
      if (im.vwap_30d) h += '<div class="cb-f">بورس کالا نسبت به جهانی = ' + num(im.vwap_30d) + " ÷ " + cv(k, "Gf") + " − ۱ = <b>" + cv(k, "iv") + "</b> (آزاد) · <b>" + cv(k, "ivo") + "</b> (توافقی)</div>";
    } else h += '<div class="cb-f">حباب کلی: <b class="cb-na">داده یافت نشد</b> — قیمت جهانی معتبر و هم‌مشخصات پیدا نشد.</div>';
    /* IME physical */
    h += "<h4>معاملات تالار فیزیکی بورس کالا</h4>";
    if (im.vwap_30d) {
      h += "<p>میانگین موزون ۳۰ روزه: <b>" + num(im.vwap_30d) + "</b> · ۹۰ روزه: <b>" + num(im.vwap_90d) + "</b> تومان " + u +
        " · " + fd(im.n_trades_30d != null ? im.n_trades_30d : "—") + " معامله در ۳۰ روز (" + num(im.sold_t_30d, 0) + " تن)، " + fd(im.n_trades) + " معامله در ۹۰ روز (" + num(im.sold_t_90d, 0) + " تن) · آخرین معامله " + fd(im.last_trade_date || "—") + "</p>";
      if (im.trades && im.trades.length) {
        h += '<div class="cbw" style="--cbmin:520px"><table><thead><tr><th>تاریخ</th><th>عرضه‌کننده</th><th>فروش (تن)</th><th>قیمت (تومان ' + u + ")</th></tr></thead><tbody>" +
          im.trades.slice().reverse().map(function (t) { return "<tr><td>" + fd(t[0]) + "</td><td>" + esc(t[1]) + "</td><td>" + num(t[2], 0) + "</td><td>" + num(t[3], 0) + "</td></tr>"; }).join("") +
          "</tbody></table></div><div class=\"cb-note\">" + fd(im.trades.length) + " معامله آخر · " + esc(im.src || "") + "</div>";
      }
    } else {
      h += '<p class="cb-na">داده یافت نشد — ' + esc(im.note || r.Iwhy || "") + "</p>";
    }
    if (im.derived_value_toman_per_kg) h += '<p>ارزش مشتق‌شده ثبت‌شده: <b>' + num(im.derived_value_toman_per_kg) + "</b> تومان " + u + " — " + esc(im.derived_basis || "") + "</p>";
    if (im.domestic_market_ref) { var dm = im.domestic_market_ref, dv = dm.toman_per_gram_995 || dm.toman_per_kg || dm.toman_per_gram || dm.toman;
      h += "<p>مرجع بازار داخلی: <b>" + num(dv) + "</b> تومان — " + esc(dm.basis || "") + (b.vs_domestic_market_pct != null ? " · حباب گواهی نسبت به بازار داخلی: " + sp(b.vs_domestic_market_pct) : b.vs_domestic_wholesale_pct != null ? " · نسبت به عمده‌فروشی داخلی: " + sp(b.vs_domestic_wholesale_pct) : "") + " <small class=\"cb-na\">(ثبت‌شده)</small></p>"; }
    if (im.kish) h += "<p>تالار صادراتی کیش (قیر ۶۰/۷۰، دلاری): میانگین موزون ۳۰ روزه <b>" + usd(im.kish.vwap_30d_usd_per_t) + "</b>/تن (" + fd(im.kish.n_trades_30d) + " معامله، " + num(im.kish.sold_t_30d, 0) + " تن) ≈ " + num(im.kish.vwap_30d_toman_per_kg_free) + " تومان/کیلو با دلار آزاد" +
      (b.vs_kish_export_free_pct != null ? " · حباب گواهی نسبت به آن " + sp(b.vs_kish_export_free_pct) + " (آزاد) / " + sp(b.vs_kish_export_official_pct) + " (توافقی)" : "") + " <small class=\"cb-na\">(ثبت‌شده)</small></p>";
    /* global */
    h += "<h4>مرجع جهانی و شرایط تحویل</h4>";
    if (g) h += "<p>" + cv(k, "Gu") + lt(k, "Gu") + " " + u + ' — <span dir="ltr">' + esc(g.unit_note || "") + "</span> · " + fd(g.date || "") + "</p>";
    h += "<p>⚠ " + esc(CAVEAT[k] || "شرایط تحویل مرجع جهانی با گواهی یکسان نیست.") + "</p>";
    h += '<div class="cb-src">منابع: ' + (c.refs || []).map(link).join(" · ") + "</div>";
    return h + "</div></details>";
  }
  function detailHTML() {
    var c = C(), R = all(), U = c.usd;
    var h = '<section class="card cb-full" id="cbDetail" data-hook><h3>ارزش ذاتی و حباب گواهی‌ها</h3>';
    h += '<div class="cb-disc">⚠ این بخش توصیه سرمایه‌گذاری نیست. داده‌های ثبت‌شده مربوط به ' + asOfFa() + " است؛ مقدارهای «زنده» با قیمت لحظه‌ای گواهی، اونس و دلار دوباره محاسبه می‌شوند. داده تالار فیزیکی (msdata) با چند روز تأخیر به‌روز می‌شود.</div>";
    /* rates */
    h += "<h4>نرخ‌های دلار و فلزات پایه</h4><div class=\"cb-rates\">" +
      '<div class="cb-rate">دلار آزاد<b><span class="cb-v" data-cr="free"></span> تومان</b><i class="cb-t" data-cr="freesrc"></i><small>ثبت‌شده: ' + num(U.free.toman) + " · " + fd(U.free.date) + "<br>" + (U.free.src || "").split(" ; ").map(function (s) { var m = s.match(/https?:\/\/\S+/); return m ? link(m[0]) : esc(s); }).join("<br>") + "</small></div>" +
      '<div class="cb-rate">دلار توافقی (رسمی)<b>' + num(U.official.toman) + ' تومان</b><i class="cb-t off">ثبت‌شده</i><small>' + esc(U.official.kind || "") + " · " + fd(U.official.date || "") + "<br>" + link(U.official.src) + "</small></div>" +
      '<div class="cb-rate">اونس طلا<b><span class="cb-v" data-cr="oz"></span></b><i class="cb-t" data-cr="ozt"></i><small>زنده از فید اونس صفحه؛ ثبت‌شده: ' + usd(ozRec()) + "</small></div>" +
      '<div class="cb-rate">اونس نقره<b><span class="cb-v" data-cr="ag"></span></b><i class="cb-t" data-cr="agt"></i><small>زنده از فید نقره صفحه؛ ثبت‌شده: ' + usd(agRec()) + "</small></div></div>";
    /* summary table */
    h += "<h4>جدول خلاصه (تومان برای هر واحد پایه)</h4><div class=\"cbw\" style=\"--cbmin:1180px\"><table><thead><tr><th>گواهی</th><th>قیمت گواهی</th><th>VWAP ۳۰ روزه بورس کالا</th><th>VWAP ۹۰ روزه</th><th>جهانی (دلار)</th><th>جهانی (دلار آزاد)</th><th>جهانی (دلار توافقی)</th><th>حباب ذاتی</th><th>حباب کلی (آزاد)</th><th>حباب کلی (توافقی)</th><th>بورس کالا / جهانی</th></tr></thead><tbody>" +
      ord(R).map(function (r) {
        var k = r.c.key, im = r.c.ime_physical || {};
        var ime30 = im.vwap_30d ? num(im.vwap_30d) + "<small>" + fd(im.n_trades_30d != null ? im.n_trades_30d : im.n_trades) + " معامله · ۳۰ روز</small>" :
          r.Ikind === "spot" ? '<span class="cb-na">—</span><small>ذاتی = اونس × دلار</small>' : r.Ikind === "derived" ? '<span class="cb-na">—</span><small>مشتق: ' + cv(k, "I") + "</small>" : '<span class="cb-na">داده یافت نشد</span><small>' + esc((r.Iwhy || "").slice(0, 40)) + "</small>";
        return '<tr><td class="cb-name">' + esc(r.c.name) + "<small>" + unitFa(r.c.unit) + "</small></td><td>" + cv(k, "P") + lt(k, "P") + "</td><td>" + ime30 + "</td><td>" +
          (im.vwap_90d ? num(im.vwap_90d) + "<small>" + fd(im.n_trades) + " معامله · ۹۰ روز</small>" : '<span class="cb-na">—</span>') + "</td><td>" + cv(k, "Gu") + "</td><td>" + cv(k, "Gf") + lt(k, "Gf") + "</td><td>" + cv(k, "Go") + "</td><td>" + cv(k, "bi") + lt(k, "bi") +
          "</td><td>" + cv(k, "bf") + lt(k, "bf") + "</td><td>" + cv(k, "bo") + "</td><td>" + cv(k, "iv") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="cb-leg"><span><b class="cb-pos">قرمز</b> = گواهی گران‌تر از مرجع (حباب مثبت بیش از ۳٪)</span><span><b class="cb-neg">سبز</b> = ارزان‌تر (حباب منفی)</span><span><i class="cb-t on">زنده</i> با داده لحظه‌ای</span><span><i class="cb-t off">ثبت‌شده</i> از آخرین برداشت</span></div>';
    /* per-cert detail */
    h += "<h4>جزئیات هر گواهی</h4>" + ord(R).map(detailOne).join("");
    /* method & sources */
    var all_src = []; (c.certs || []).forEach(function (x) { (x.refs || []).forEach(function (u) { var d = u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]; if (all_src.indexOf(d) < 0) all_src.push(d); }); });
    h += "<h4>روش کلی</h4><p class=\"cb-note\" style=\"font-size:var(--fs-sm,13px)\">" + esc(c.method_fa) + "</p>";
    if (c.not_found && c.not_found.length) h += '<p class="cb-note">پیدا نشد: ' + esc(c.not_found.join(" · ")) + "</p>";
    h += '<div class="cb-src">منابع: ' + all_src.map(esc).join(" · ") + " (msdata.ir بازنشر داده رسمی بورس کالا؛ westmetall.com برای LME؛ tgju.org؛ bourseeye.com؛ boursenews.ir؛ beyondex.asia و دیگران)</div>";
    h += '<div class="cb-disc">این محاسبات صرفاً آموزشی و تحلیلی است و توصیه خرید یا فروش نیست. قیمت‌ها و حباب‌ها ممکن است با تأخیر یا خطا همراه باشند؛ پیش از هر تصمیم، تابلو رسمی بورس کالا را بررسی کنید. داده ثبت‌شده: ' + asOfFa() + ".</div>";
    return h + "</section>";
  }
  function placeDetail(el) {
    var sec = el.querySelector("#cbDetail");
    if (!sec) { var t = D.createElement("template"); t.innerHTML = detailHTML(); sec = t.content.firstElementChild; }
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
        var x = d && d.current && d.current.price_dollar_rl, v = x && +String(x.p || "").replace(/[^\d.]/g, "") / 10;
        if (!v || v < 10000) throw 0; TG.usd = v; TG.at = Date.now(); refresh();
      }).catch(function () { next(); });
    })();
  }
  W.CERT2 = { calc: calc, all: all, refresh: refresh, rateFree: rateFree };

  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) {
    if (!C() || !el) return;
    if (t === "boot") {
      css(); snap();
      var st = (W.S && W.S.tab) || "dash"; if (st === "dash") placeDash(el); else if (st === "cert") placeDetail(el);
      return;
    }
    css();
    if (t === "dash") placeDash(el);
    else if (t === "cert") placeDetail(el);
  });
  function snap() { var B = bc(); if (B && B.list) B.list.forEach(function (x) { if (BCERT0[x.k] == null) BCERT0[x.k] = x.up; }); }
  snap();
  if (!W.__cb2Tick) { W.__cb2Tick = 1; D.addEventListener("tick", function () { try { refresh(); } catch (e) { console.error(e); } }); setTimeout(pollUsd, 1500); setInterval(pollUsd, 60000); }
})();
