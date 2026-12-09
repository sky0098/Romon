/* ۸ — «ماشین‌حساب‌ها»: position size / risk, gold, deposit vs inflation, TSE break-even after fees. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var GOZ = 31.1035, COIN_PURE = 8.133 * 0.9;
  /* pure math (tested) */
  function posSize(o) {
    var cap = o.capital, risk = o.riskPct, e = o.entry, s = o.stop, t = o.target;
    if (!(cap > 0) || !(risk > 0) || !(e > 0) || !(s > 0) || e === s) return null;
    var per = Math.abs(e - s), riskAmt = cap * risk / 100, qty = Math.floor(riskAmt / per), maxQ = Math.floor(cap / e), capped = qty > maxQ;
    if (capped) qty = maxQ;
    var long = e > s, rr = t > 0 ? (long ? (t - e) : (e - t)) / per : null;
    return { qty: qty, riskAmt: riskAmt, perUnit: per, value: qty * e, valuePct: qty * e / cap * 100, actualRisk: qty * per, rr: rr, capped: capped, long: long, stopPct: per / e * 100 };
  }
  function gold(ounce, usd) { if (!(ounce > 0) || !(usd > 0)) return null; var g24 = ounce * usd / GOZ; return { g24: g24, g18: g24 * 0.75, coin: g24 * COIN_PURE, mesghal18: g24 * 0.75 * 4.6083 }; }
  function realReturn(nominal, infl) { if (!FX.ok(nominal) || !FX.ok(infl)) return null; return ((1 + nominal / 100) / (1 + infl / 100) - 1) * 100; }
  function breakEven(buy, fb, fs) { if (!(buy > 0)) return null; var be = buy * (1 + fb / 100) / (1 - fs / 100); return { price: be, pct: (be / buy - 1) * 100 }; }
  var DEF = { qty: "", sc: "", cap: "", risk: 1, entry: "", stop: "", target: "", fb: 0.3712, fs: 0.88, dep: 23, inf: "" };
  function st() { var s = FX.store.get("calc", null) || {}; var o = {}; for (var k in DEF) o[k] = s[k] !== undefined ? s[k] : DEF[k]; return o; }
  function render(el) {
    var s = st(), o = FX.ounce(), u = FX.usd();
    var h = '<section class="fx-sub"><h4>اندازه پوزیشن و ریسک</h4><div class="fx-grid2">' + FX.field("fxc_cap", "سرمایه (تومان)", s.cap) + FX.field("fxc_risk", "ریسک هر معامله ٪", s.risk) +
      FX.field("fxc_entry", "قیمت ورود", s.entry) + FX.field("fxc_stop", "حد ضرر", s.stop) + FX.field("fxc_target", "هدف (اختیاری)", s.target) + '</div><div id="fxcPos" class="fx-out"></div></section>' +
      '<section class="fx-sub"><h4>طلا</h4><div class="fx-grid2">' + FX.field("fxc_oz", "اونس جهانی ($)", FX.ok(o.v) ? o.v : "") + FX.field("fxc_usd", "دلار (تومان)", FX.ok(u.v) ? Math.round(u.v) : "") + '</div><div id="fxcGold" class="fx-out"></div></section>' +
      '<section class="fx-sub"><h4>سپرده در برابر تورم</h4><div class="fx-grid2">' + FX.field("fxc_dep", "سود سپرده ٪ سالانه", s.dep) + FX.field("fxc_inf", "تورم سالانه ٪", s.inf, { ph: "مثلاً از مرکز آمار" }) + '</div><div id="fxcReal" class="fx-out"></div></section>' +
      '<section class="fx-sub"><h4>نقطه سربه‌سر سهام بورس تهران</h4><div class="fx-grid2">' + FX.field("fxc_buy", "قیمت خرید (ریال یا تومان)", "") + FX.field("fxc_fb", "کارمزد خرید ٪", s.fb) + FX.field("fxc_fs", "کارمزد فروش و مالیات ٪", s.fs) + FX.field("fxc_qty", "تعداد (اختیاری)", s.qty) + FX.field("fxc_sc", "قیمت‌های سناریو (با «،» یا فاصله جدا کن)", s.sc, { text: true, ph: "مثلاً ۶۰۰۰۰ ۶۵۰۰۰ ۷۰۰۰۰" }) + '</div><div id="fxcBe" class="fx-out" aria-live="polite"></div><div id="fxcSc" class="fx-out" aria-live="polite"></div>' +
      '<details class="fx-help"><summary>فرمول، گرد کردن و محدودیت‌ها</summary><p>قیمت سربه‌سر = قیمت خرید × (۱ + کارمزد خرید) ÷ (۱ − کارمزد فروش). سود یا زیان هر سناریو = تعداد × [قیمت فروش × (۱ − کارمزد فروش) − قیمت خرید × (۱ + کارمزد خرید)]. واحد خروجی همان واحد ورودی است (ریال یا تومان؛ یکی را برای همه به کار ببر). نتیجه به عدد صحیح گرد می‌شود. مالیات، حداقل کارمزد و تیک قیمت لحاظ نشده‌اند. این محاسبه است، نه توصیهٔ خرید یا فروش.</p></details></section>' + FX.disc();
    el.innerHTML = h;
    var $ = function (q) { return el.querySelector(q); }, V = function (id) { return FX.pnum($("#fxc_" + id).value); };
    function kv(rows) { return '<div class="fx-kv">' + rows.map(function (r) { return "<span>" + r[0] + '</span><b class="' + (r[2] || "") + '">' + r[1] + "</b>"; }).join("") + "</div>"; }
    function calc() {
      var ns = { cap: $("#fxc_cap").value, risk: $("#fxc_risk").value, entry: $("#fxc_entry").value, stop: $("#fxc_stop").value, target: $("#fxc_target").value, fb: $("#fxc_fb").value, fs: $("#fxc_fs").value, dep: $("#fxc_dep").value, inf: $("#fxc_inf").value, qty: $("#fxc_qty").value, sc: $("#fxc_sc").value };
      FX.store.set("calc", ns);
      var p = posSize({ capital: V("cap"), riskPct: V("risk"), entry: V("entry"), stop: V("stop"), target: V("target") });
      $("#fxcPos").innerHTML = p ? kv([["تعداد قابل خرید", FX.num(p.qty, 0), ""], ["ارزش پوزیشن", FX.tm(p.value) + " (" + FX.pc(p.valuePct, 1).replace("+", "") + " سرمایه)"], ["ریسک واقعی", FX.tm(p.actualRisk), "dn"], ["فاصله حد ضرر", FX.pc(p.stopPct).replace("+", "")], ["نسبت سود به ضرر (R:R)", p.rr != null ? FX.num(p.rr, 2) + " : ۱" : FX.NA, p.rr != null ? (p.rr >= 2 ? "up" : p.rr < 1 ? "dn" : "") : ""], ["جهت", p.long ? "خرید (لانگ)" : "فروش (شورت)"]]) + (p.capped ? '<p class="fx-note">تعداد با سرمایه محدود شد (بدون اهرم).</p>' : "") : '<p class="fx-note">سرمایه، ریسک، ورود و حد ضرر را وارد کن.</p>';
      var g = gold(V("oz"), V("usd"));
      $("#fxcGold").innerHTML = g ? kv([["هر گرم طلای ۲۴ عیار", FX.tm(g.g24)], ["هر گرم طلای ۱۸ عیار", FX.tm(g.g18)], ["ارزش ذاتی سکه امامی", FX.tm(g.coin)], ["مثقال ۱۸ عیار (۴٫۶۰۸ گرم)", FX.tm(g.mesghal18)]]) : '<p class="fx-na">' + FX.NA + "</p>";
      var r = realReturn(V("dep"), V("inf"));
      $("#fxcReal").innerHTML = r != null ? kv([["بازده واقعی سالانه", FX.pc(r), FX.cls(r)], ["قدرت خرید ۱۰۰ میلیون پس از یک سال", FX.tm(1e8 * (1 + r / 100))]]) : '<p class="fx-note">نرخ تورم را وارد کن.</p>';
      var fbv = V("fb") || 0, fsv = V("fs") || 0, feeErr = fbv < 0 || fsv < 0 || fbv >= 100 || fsv >= 100, buyv = V("buy");
      var be = feeErr || (buyv != null && buyv <= 0) ? null : breakEven(buyv, fbv, fsv);
      var scl = scenarios(buyv, fbv, fsv, V("qty"), $("#fxc_sc").value);
      $("#fxcSc").innerHTML = feeErr ? '<p class="fx-err" role="alert">کارمزد باید بین ۰ و کمتر از ۱۰۰ درصد باشد.</p>' : buyv != null && buyv <= 0 ? '<p class="fx-err" role="alert">قیمت خرید باید بزرگ‌تر از صفر باشد.</p>' : scl.err ? '<p class="fx-err" role="alert">' + scl.err + "</p>" : scl.rows.length ?
        '<div class="fx-tblw"><table class="fx-tbl"><thead><tr><th>قیمت فروش</th><th>سود/زیان هر واحد</th><th>سود/زیان کل</th><th>درصد</th></tr></thead><tbody>' + scl.rows.map(function (r) { var c = FX.cls(r.pl); return "<tr><td>" + FX.num(r.p, 0) + '</td><td class="' + c + '">' + (r.pu > 0 ? "+" : "") + FX.num(r.pu, 0) + '</td><td class="' + c + '">' + (r.pl > 0 ? "+" : "") + FX.num(r.pl, 0) + '</td><td class="' + c + '">' + FX.pc(r.pct) + "</td></tr>"; }).join("") + "</tbody></table></div>" + (scl.q === 1 && !(V("qty") > 0) ? '<p class="fx-note">تعداد وارد نشده؛ برای ۱ واحد محاسبه شد.</p>' : "") : "";
      $("#fxcBe").innerHTML = be ? kv([["حداقل قیمت فروش برای سربه‌سر", FX.num(be.price, 0)], ["رشد لازم", FX.pc(be.pct), "dn"]]) : '<p class="fx-note">قیمت خرید را وارد کن. کارمزدهای پیش‌فرض: خرید ۰٫۳۷۱۲٪، فروش ۰٫۸۸٪ (با مالیات ۰٫۵٪)؛ قابل تغییر.</p>';
    }
    [].forEach.call(el.querySelectorAll("input"), function (i) { i.oninput = calc; });
    calc();
  }
  /* scenario table (pure): sell prices from a free-text list; P/L after both fees */
  function scenarios(buy, fb, fs, qty, txt) {
    var q = qty > 0 ? qty : 1, parts = String(txt || "").split(/[،,;\s]+/).filter(function (x) { return x.trim(); });
    if (!parts.length) return { rows: [], q: q };
    if (!(buy > 0)) return { rows: [], q: q, err: "برای سناریو، قیمت خرید را وارد کن." };
    if (parts.length > 12) return { rows: [], q: q, err: "حداکثر ۱۲ قیمت سناریو." };
    var rows = [];
    for (var i = 0; i < parts.length; i++) { var p = FX.pnum(parts[i]); if (p == null || p < 0 || p > 1e15) return { rows: [], q: q, err: "«" + FX.esc(parts[i]) + "» عدد معتبر نیست." };
      var cost = buy * (1 + fb / 100), net = p * (1 - fs / 100), pu = net - cost; rows.push({ p: p, pu: pu, pl: pu * q, pct: pu / cost * 100 }); }
    return { rows: rows, q: q };
  }
  FX.add({ id: "calc", ic: "🧮", n: "ماشین‌حساب‌ها", d: "اندازه پوزیشن، طلا، تورم، سربه‌سر و سناریو", render: render, posSize: posSize, gold: gold, realReturn: realReturn, breakEven: breakEven, scenarios: scenarios });
})();
