/* ۱۱ — «تبدیل دارایی»: weight (گرم/اونس تروا/مثقال/کیلوگرم), purity (۲۴/۱۸ عیار/سکه ۹۰۰), ریال↔تومان,
   value of gold in toman from the live ounce × a chosen dollar rate (free-market USD or Tether, never mixed silently),
   or a manual rate clearly labelled «ورودی کاربر». Pure functions are exported for tests. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var G = { g: 1, oz: 31.1034768, mq: 4.6083, kg: 1000 };            // grams per unit (اونس تروا، مثقال صرافی)
  var GN = { g: "گرم", oz: "اونس تروا", mq: "مثقال", kg: "کیلوگرم" };
  var PUR = { "24": 0.995, "18": 0.75, "coin": 0.9, "999": 0.999 };  // fineness used for pure-gold content
  var PN = { "24": "۲۴ عیار (۹۹۵)", "999": "شمش ۹۹۹٫۹", "18": "۱۸ عیار (۷۵۰)", "coin": "سکه (۹۰۰)" };
  var MAX = 1e15;
  /* validate one user number → {v} or {err} */
  function val(raw, opt) {
    opt = opt || {}; var s = String(raw == null ? "" : raw).trim();
    if (!s) return { empty: true };
    var v = FX.pnum(s); if (v == null) return { err: "عدد معتبر وارد کنید (اعشار با «٫» یا «.»)" };
    if (v < 0) return { err: "مقدار منفی معتبر نیست" };
    if (!opt.zero && v === 0) return { err: "مقدار باید بزرگ‌تر از صفر باشد" };
    if (Math.abs(v) > MAX) return { err: "عدد خیلی بزرگ است" };
    return { v: v };
  }
  function weight(v, from, to) { if (!(v >= 0) || !G[from] || !G[to]) return null; return v * G[from] / G[to]; }
  function rialToToman(r) { return r >= 0 ? r / 10 : null; }
  function tomanToRial(t) { return t >= 0 ? t * 10 : null; }
  /* value in toman of `grams` of gold with fineness `pur`, from ounce (USD) × dollar (toman) */
  function goldValue(grams, pur, ounceUsd, usdToman) {
    if (!(grams > 0) || !(pur > 0) || !(ounceUsd > 0) || !(usdToman > 0)) return null;
    var perPureGram = ounceUsd * usdToman / G.oz; return { perPureGram: perPureGram, pure: grams * pur, toman: grams * pur * perPureGram };
  }
  function rateNow(kind) {
    var S = window.S || {}, ok = S.okAt || {};
    if (kind === "usd") { var U = window.USDAVG; if (U && FX.ok(U.value)) return { v: U.value, src: U.manual ? "ورودی دستی دلار" : "میانگین دلار آزاد (اسکناس)", at: U.at || null, live: !!U.live, manual: !!U.manual }; return null; }
    if (kind === "usdt") { if (FX.ok(S.usdtIrt)) return { v: S.usdtIrt, src: "تتر · " + ((S.src || {}).toman || ""), at: ok.toman || null, live: true }; return null; }
    if (kind === "oz") { if (FX.ok(S.xau)) return { v: S.xau, src: ((S.src || {}).gold || "انس جهانی") + (S.xauProxy ? " (پروکسی توکن طلا)" : ""), at: ok.gold || null, live: true }; return null; }
    return null;
  }
  function st() { return FX.store.get("conv", null) || { wv: "1", wf: "oz", wt: "g", rial: "", toman: "", gg: "", gp: "18", rk: "usd", mo: "", mu: "" }; }
  function badge(r) { if (!r) return '<span class="bdg fr-na">داده موجود نیست</span>'; if (r.manual) return '<span class="bdg fr-manual">ورودی دستی</span>';
    return window.RFresh ? window.RFresh.badge({ at: r.at, thr: 30 * 60000 }) : ""; }
  function render(el) {
    var s = st(), opt = function (m, cur) { return Object.keys(m).map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + m[k] + "</option>"; }).join(""); };
    el.innerHTML =
      '<section class="fx-sub"><h4>وزن</h4><div class="fx-grid2">' + FX.field("cv_wv", "مقدار", s.wv) +
      '<label class="fx-f"><span>از</span><select id="cv_wf">' + opt(GN, s.wf) + '</select></label><label class="fx-f"><span>به</span><select id="cv_wt">' + opt(GN, s.wt) + "</select></label></div>" +
      '<div id="cvW" class="fx-out" aria-live="polite"></div></section>' +
      '<section class="fx-sub"><h4>ریال و تومان</h4><div class="fx-grid2">' + FX.field("cv_rial", "ریال", s.rial) + FX.field("cv_toman", "تومان", s.toman) + '</div><div id="cvR" class="fx-out" aria-live="polite"></div></section>' +
      '<section class="fx-sub"><h4>ارزش طلا به تومان</h4><div class="fx-grid2">' + FX.field("cv_gg", "وزن (گرم)", s.gg) +
      '<label class="fx-f"><span>عیار</span><select id="cv_gp">' + opt(PN, s.gp) + '</select></label>' +
      '<label class="fx-f"><span>نرخ دلار</span><select id="cv_rk">' + opt({ usd: "دلار آزاد (اسکناس)", usdt: "تتر (USDT)", man: "ورود دستی" }, s.rk) + "</select></label>" +
      FX.field("cv_mo", "انس دستی ($) — اختیاری", s.mo) + FX.field("cv_mu", "دلار دستی (تومان) — اختیاری", s.mu) + '</div><div id="cvG" class="fx-out" aria-live="polite"></div>' +
      '<details class="fx-help"><summary>فرمول، واحدها و محدودیت‌ها</summary><p>ارزش = وزن × عیار × (انس دلاری × نرخ دلار ÷ ۳۱٫۱۰۳۵). یک اونس تروا = ۳۱٫۱۰۳۴۷۶۸ گرم، یک مثقال = ۴٫۶۰۸۳ گرم، یک تومان = ۱۰ ریال. ' +
      'این ارزش ذاتی است؛ قیمت بازار طلا و سکه حباب، اجرت و کارمزد دارد. دلار آزاد و تتر دو نرخ جدا هستند. اگر انس یا دلار دستی وارد کنی، نتیجه «ورودی کاربر» نشان داده می‌شود. گرد کردن: تومان به عدد صحیح، وزن تا ۴ رقم اعشار.</p></details></section>' + FX.disc();
    var $ = function (q) { return el.querySelector(q); };
    function err(m) { return '<p class="fx-err" role="alert">' + m + "</p>"; }
    function kv(rows) { return '<div class="fx-kv">' + rows.map(function (r) { return "<span>" + r[0] + "</span><b>" + r[1] + "</b>"; }).join("") + "</div>"; }
    function calc(e) {
      var ns = { wv: $("#cv_wv").value, wf: $("#cv_wf").value, wt: $("#cv_wt").value, rial: $("#cv_rial").value, toman: $("#cv_toman").value, gg: $("#cv_gg").value, gp: $("#cv_gp").value, rk: $("#cv_rk").value, mo: $("#cv_mo").value, mu: $("#cv_mu").value };
      FX.store.set("conv", ns);
      var w = val(ns.wv, { zero: true });
      $("#cvW").innerHTML = w.err ? err(w.err) : w.empty ? '<p class="fx-note">مقدار را وارد کن.</p>' : kv([[FX.num(w.v, null) + " " + GN[ns.wf], FX.num(weight(w.v, ns.wf, ns.wt), 4) + " " + GN[ns.wt]]]);
      /* rial ↔ toman: the field the user edited drives the other */
      var id = e && e.target && e.target.id, r = val(ns.rial, { zero: true }), t = val(ns.toman, { zero: true });
      if (id === "cv_toman" && !t.err && !t.empty) { $("#cv_rial").value = String(tomanToRial(t.v)); r = { v: tomanToRial(t.v) }; }
      else if (id === "cv_rial" && !r.err && !r.empty) { $("#cv_toman").value = String(rialToToman(r.v)); t = { v: rialToToman(r.v) }; }
      $("#cvR").innerHTML = r.err ? err("ریال: " + r.err) : t.err ? err("تومان: " + t.err) : (r.empty && t.empty) ? '<p class="fx-note">یکی از دو خانه را پر کن.</p>' : kv([["ریال", FX.num(r.v != null ? r.v : tomanToRial(t.v), 0)], ["تومان", FX.num(t.v != null ? t.v : rialToToman(r.v), 1)]]);
      var g = val(ns.gg), mo = val(ns.mo), mu = val(ns.mu);
      var oz = !mo.empty && !mo.err ? { v: mo.v, src: "ورودی کاربر", manual: true } : rateNow("oz");
      var dl = ns.rk === "man" ? (!mu.empty && !mu.err ? { v: mu.v, src: "ورودی کاربر", manual: true } : null) : (!mu.empty && !mu.err ? { v: mu.v, src: "ورودی کاربر", manual: true } : rateNow(ns.rk));
      var out;
      if (g.err) out = err(g.err); else if (mo.err) out = err("انس دستی: " + mo.err); else if (mu.err) out = err("دلار دستی: " + mu.err);
      else if (g.empty) out = '<p class="fx-note">وزن طلا را وارد کن.</p>';
      else if (!oz || !dl) out = err((!oz ? "انس جهانی" : "نرخ دلار") + ": داده موجود نیست — عدد دستی وارد کن.");
      else {
        var res = goldValue(g.v, PUR[ns.gp], oz.v, dl.v), mixed = oz.at && dl.at && Math.abs(oz.at - dl.at) > 15 * 60000;
        out = kv([["طلای خالص", FX.num(res.pure, 4) + " گرم"], ["هر گرم طلای خالص", FX.tm(res.perPureGram)], ["ارزش ذاتی", FX.tm(res.toman)]]) +
          '<p class="fx-src">انس: ' + FX.num(oz.v, 2) + " دلار · " + FX.esc(oz.src) + " " + badge(oz) + "<br>دلار: " + FX.num(dl.v, 0) + " تومان · " + FX.esc(dl.src) + " " + badge(dl) + "</p>" +
          (mixed ? '<p class="fx-note">زمان دریافت انس و دلار بیش از ۱۵ دقیقه فاصله دارد؛ نتیجه ترکیب دو زمان متفاوت است.</p>' : "") +
          (oz.manual || dl.manual ? '<p class="fx-note">این نتیجه با «ورودی کاربر» محاسبه شده، نه دادهٔ زنده.</p>' : "");
      }
      $("#cvG").innerHTML = out;
    }
    [].forEach.call(el.querySelectorAll("input,select"), function (i) { i.oninput = calc; i.onchange = calc; });
    calc();
  }
  FX.add({ id: "conv", ic: "⚖️", n: "تبدیل دارایی", d: "گرم، اونس، مثقال، ریال/تومان و ارزش ذاتی طلا", render: render, weight: weight, rialToToman: rialToToman, tomanToRial: tomanToRial, goldValue: goldValue, val: val, G: G });
})();
