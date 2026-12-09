/* ۹ — «امتیاز سلامت پرتفوی»: HHI diversification, dollar-linked vs rial exposure, volatility from history, concentration → 0–100. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  function hhi(weights) { var t = weights.reduce(function (s, w) { return s + (w > 0 ? w : 0); }, 0); if (!(t > 0)) return null; return weights.reduce(function (s, w) { var x = w > 0 ? w / t : 0; return s + x * x; }, 0); }
  function vol(closes) { var c = (closes || []).filter(function (x) { return x > 0; }); if (c.length < 10) return null; var r = []; for (var i = 1; i < c.length; i++) r.push(Math.log(c[i] / c[i - 1]));
    var m = r.reduce(function (s, x) { return s + x; }, 0) / r.length; var v = r.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (r.length - 1); return Math.sqrt(v) * Math.sqrt(240) * 100; }
  function assetVol(a) { if (!a) return null; if (a.type === "cash" || a.type === "dep") return 0;
    if (a.type === "cert") return vol(FX.history(a.id).map(function (p) { return p.c; })); if (a.type === "fund") return vol(a.spark); if (a.type === "stock") return vol(a.closes); return null; }
  /* pure scoring from [{w (value), usd:bool, vol:number|null}] */
  function score(rows) {
    var tot = rows.reduce(function (s, r) { return s + (r.w > 0 ? r.w : 0); }, 0); if (!(tot > 0)) return null;
    var H = hhi(rows.map(function (r) { return r.w; })), effN = 1 / H, maxW = Math.max.apply(null, rows.map(function (r) { return r.w / tot; }));
    var usdShare = rows.reduce(function (s, r) { return s + (r.usd ? r.w : 0); }, 0) / tot;
    var covered = rows.filter(function (r) { return FX.ok(r.vol); }), cw = covered.reduce(function (s, r) { return s + r.w; }, 0);
    var pv = cw > 0 ? covered.reduce(function (s, r) { return s + r.w * r.vol; }, 0) / cw : null; // weighted (ρ=1, upper bound)
    var sDiv = Math.max(0, Math.min(40, (effN - 1) / 5 * 40));
    var sCur = usdShare >= 0.3 && usdShare <= 0.7 ? 25 : usdShare < 0.3 ? 25 * usdShare / 0.3 : 25 * (1 - usdShare) / 0.3;
    var sVol = pv == null ? null : Math.max(0, Math.min(20, 20 * (60 - pv) / 45));
    var sCon = maxW <= 0.25 ? 15 : maxW >= 0.6 ? 0 : 15 * (0.6 - maxW) / 0.35;
    var parts = [sDiv, sCur, sCon], maxp = 80; if (sVol != null) { parts.push(sVol); maxp = 100; }
    var sc = parts.reduce(function (s, x) { return s + x; }, 0) / maxp * 100;
    return { score: Math.round(sc), hhi: H, effN: effN, maxW: maxW, usdShare: usdShare, vol: pv, volCover: cw / tot, sDiv: sDiv, sCur: sCur, sVol: sVol, sCon: sCon };
  }
  function tips(S, rows) {
    var t = [];
    if (S.maxW > 0.4) t.push("بیش از " + FX.pc(S.maxW * 100, 0).replace("+", "") + " دارایی‌ات در یک قلم است؛ یک اتفاق بد برای همان قلم کل پرتفوی را می‌لرزاند.");
    if (S.effN < 3) t.push("عملاً در کمتر از سه دارایی مستقل سرمایه‌گذاری کرده‌ای؛ تنوع بیشتر ریسک را کم می‌کند.");
    if (S.usdShare < 0.3) t.push("بیشتر دارایی‌ات ریالی است؛ در برابر جهش دلار محافظت کمی داری.");
    if (S.usdShare > 0.8) t.push("تقریباً همه دارایی‌ات دلاری‌شده است؛ در دوره‌های افت دلار یا ثبات ارز بازده‌ات عقب می‌ماند.");
    if (S.vol != null && S.vol > 40) t.push("نوسان برآوردی سالانه بالاست؛ اندازه هر پوزیشن را با ماشین‌حساب ریسک تنظیم کن.");
    if (S.volCover < 0.6) t.push("برای بخشی از دارایی‌ها تاریخچه قیمت در برنامه نیست، پس نوسان برآوردی کامل نیست.");
    if (!t.length) t.push("ترکیب پرتفوی متعادل به نظر می‌رسد؛ مرتب بازبینی کن.");
    return t;
  }
  function compute() {
    var P = FX.reg.port ? FX.reg.port.compute() : null; if (!P || !P.rows.length) return null;
    var rows = P.rows.filter(function (r) { return r.v.val > 0; }).map(function (r) { return { name: r.a ? r.a.short : r.h.id, w: r.v.val, usd: !!(r.a && r.a.usdLinked), vol: assetVol(r.a) }; });
    var S = score(rows); return S ? { S: S, rows: rows } : null;
  }
  function render(el) {
    var C = compute();
    if (!C) { el.innerHTML = '<div class="fx-empty"><b>اول پرتفوی بساز</b><p>امتیاز سلامت از دارایی‌های «پرتفوی من» حساب می‌شود.</p><button class="fx-btn fx-pri" data-open="port">رفتن به پرتفوی من</button></div>'; bindOpen(el); return; }
    var S = C.S, g = typeof window.gauge === "function" ? window.gauge(S.score, 100, "امتیاز") : '<b class="fx-big">' + FX.faD(S.score) + "</b>";
    var bar = function (v, m) { return v == null ? FX.NA : '<span class="fx-bar"><i style="width:' + (v / m * 100).toFixed(0) + '%"></i></span>' + FX.faD(Math.round(v)) + "/" + FX.faD(m); };
    el.innerHTML = '<div class="fx-score">' + g + '<p>' + (S.score >= 75 ? "پرتفوی سالم و متنوع" : S.score >= 50 ? "قابل قبول، با چند نقطه ضعف" : "نیاز به توجه") + "</p></div>" +
      '<div class="fx-kv"><span>تنوع (HHI ' + FX.num(S.hhi, 3) + "، معادل " + FX.num(S.effN, 1) + " دارایی)</span><b>" + bar(S.sDiv, 40) + "</b><span>تعادل ارزی (دلاری " + FX.pc(S.usdShare * 100, 0).replace("+", "") + ")</span><b>" + bar(S.sCur, 25) + "</b>" +
      "<span>نوسان برآوردی سالانه " + (S.vol != null ? FX.pc(S.vol, 0).replace("+", "") : "") + "</span><b>" + bar(S.sVol, 20) + "</b><span>تمرکز (بزرگ‌ترین قلم " + FX.pc(S.maxW * 100, 0).replace("+", "") + ")</span><b>" + bar(S.sCon, 15) + "</b></div>" +
      "<h4>پیشنهادها به زبان ساده</h4><ul class=\"fx-tips\">" + tips(S, C.rows).map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" +
      '<p class="fx-note">دلاری: گواهی‌ها، صندوق‌های طلا، طلای فیزیکی، رمزارز و دلار. ریالی: سهام، نقد و سپرده. نوسان از تاریخچه قیمت‌های برنامه و با فرض همبستگی کامل (حد بالا)' + (S.volCover < 1 ? "؛ پوشش " + FX.pc(S.volCover * 100, 0).replace("+", "") + " ارزش پرتفوی" : "") + ".</p>" + FX.disc();
  }
  function bindOpen(el) { [].forEach.call(el.querySelectorAll("[data-open]"), function (b) { b.onclick = function () { if (window.FXHub) window.FXHub.open(b.dataset.open); }; }); }
  FX.add({ id: "health", ic: "🩺", n: "امتیاز سلامت پرتفوی", d: "تنوع، تعادل ارزی، نوسان و تمرکز", render: render, hhi: hhi, vol: vol, score: score, compute: compute });
})();
