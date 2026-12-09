/* ۱ — «ارزان‌ترین طلا امروز»: every way to own 1 g of pure (24k) gold, ranked by effective price vs intrinsic. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var GOZ = 31.1035;
  var DEF_FEES = { cert: 0.3, fund: 0.25, coin: 2, g18: 3 }; // round-trip estimates in %, user-editable
  function fees() { var f = FX.store.get("goldFees", null) || {}; var o = {}; for (var k in DEF_FEES) o[k] = FX.ok(f[k]) ? f[k] : DEF_FEES[k]; return o; }
  /* pure math (tested): rows [{name, pricePerPure, fee}] + intrinsic pure-gram price → ranked */
  function rank(rows, intr) {
    return rows.filter(function (r) { return FX.ok(r.pricePerPure) && r.pricePerPure > 0; }).map(function (r) {
      var eff = r.pricePerPure * (1 + (r.fee || 0) / 100);
      var o = {}; for (var k in r) o[k] = r[k]; o.eff = eff; o.prem = FX.ok(intr) && intr > 0 ? (r.pricePerPure / intr - 1) * 100 : null; o.effPrem = FX.ok(intr) && intr > 0 ? (eff / intr - 1) * 100 : null; return o;
    }).sort(function (a, b) { return a.eff - b.eff; });
  }
  function intrinsic() { var o = FX.ounce().v, u = FX.usd().v; return FX.ok(o) && FX.ok(u) ? o * u / GOZ : null; }
  function rows() {
    var F = fees(), I = intrinsic(), out = [], miss = [];
    FX.certs().forEach(function (c) {
      if (c.key === "gold") { if (FX.ok(c.unitPrice)) out.push({ id: c.id, name: "گواهی شمش طلا", how: "هر گرم شمش ۹۹۵ ÷ ۰٫۹۹۵", pricePerPure: c.unitPrice / 0.995, fee: F.cert, feeKey: "cert", live: c.live }); else miss.push("گواهی شمش طلا"); }
      if (c.key === "coin") { if (FX.ok(c.price)) out.push({ id: c.id, name: "گواهی سکه طلا", how: "هر سکه (۱۰۰۰ گواهی) ÷ ۷٫۳۲ گرم طلای خالص", pricePerPure: c.price * 1000 / (8.133 * 0.9), fee: F.cert, feeKey: "cert", live: c.live }); else miss.push("گواهی سکه طلا"); }
    });
    FX.funds().forEach(function (f) {
      if (f.halted) return;
      if (FX.ok(f.tot) && FX.ok(I)) out.push({ id: f.id, name: "صندوق طلا " + f.short, how: "حباب کل " + "(صندوق × دارایی پایه)" + (f.assumed ? " · سهم طلا فرضی" : ""), pricePerPure: I * (1 + f.tot / 100), fee: F.fund, feeKey: "fund", fund: true });
      else miss.push("صندوق " + f.short);
    });
    FX.phys().forEach(function (p) {
      var k = p.key === "g18" ? "g18" : "coin";
      if (FX.ok(p.price)) out.push({ id: p.id, name: p.name + " (بازار)", how: "قیمت ÷ " + FX.num(p.pure, 2) + " گرم طلای خالص · ثبت‌شده", pricePerPure: p.price / p.pure, fee: F[k], feeKey: k, phys: true });
      else miss.push(p.name);
    });
    return { I: I, list: rank(out, I), miss: miss };
  }
  function winner() { var r = rows(); return r.list[0] ? { name: r.list[0].name, eff: r.list[0].eff, effPrem: r.list[0].effPrem } : null; }
  function render(el) {
    var R = rows(), F = fees(), u = FX.usd(), o = FX.ounce();
    var best = R.list[0];
    var h = '<div class="fx-sum">' +
      '<div><small>طلای خالص (۲۴ عیار) هر گرم، ذاتی</small><b>' + FX.tm(R.I) + '</b><small class="mut">اونس ' + FX.num(o.v, 0) + "$ × دلار " + FX.num(u.v, 0) + " ÷ ۳۱٫۱</small></div>" +
      (best ? '<div class="fx-win"><small>ارزان‌ترین راه امروز</small><b>' + FX.esc(best.name) + '</b><small>هر گرم خالص ' + FX.tm(best.eff) + ' · <span class="' + FX.cls(best.effPrem) + '">' + FX.pc(best.effPrem) + " نسبت به ذاتی</span></small></div>" : '<div>' + FX.na() + "</div>") + "</div>";
    h += '<div class="fx-list">' + R.list.map(function (r, i) {
      return '<details class="fx-row' + (i === 0 ? " fx-best" : "") + '"><summary><span class="fx-rk">' + FX.faD(i + 1) + '</span><span class="fx-nm">' + FX.esc(r.name) + (i === 0 ? ' <em class="fx-tag">برنده</em>' : "") + '</span><span class="fx-v"><b>' + FX.tm(r.eff, "") + '</b><small class="' + FX.cls(r.effPrem) + '">' + FX.pc(r.effPrem) + "</small></span></summary>" +
        '<div class="fx-kv"><span>قیمت هر گرم خالص بدون کارمزد</span><b>' + FX.tm(r.pricePerPure) + '</b><span>حباب نسبت به ذاتی</span><b class="' + FX.cls(r.prem) + '">' + FX.pc(r.prem) + '</b><span>کارمزد رفت‌وبرگشت (برآورد)</span><b>' + FX.pc(r.fee) + '</b><span>روش</span><b>' + FX.esc(r.how) + "</b></div></details>";
    }).join("") + "</div>";
    if (!R.list.length) h += '<p class="fx-na">' + FX.NA + "</p>";
    if (R.miss.length) h += '<p class="fx-note">بدون داده کافی: ' + FX.esc(R.miss.slice(0, 8).join("، ")) + (R.miss.length > 8 ? " و " + FX.faD(R.miss.length - 8) + " مورد دیگر" : "") + "</p>";
    h += '<details class="fx-set"><summary>کارمزدهای برآوردی (قابل تغییر)</summary><div class="fx-grid2">' +
      FX.field("fxgF_cert", "گواهی سپرده ٪", F.cert) + FX.field("fxgF_fund", "صندوق طلا ٪", F.fund) + FX.field("fxgF_coin", "سکه فیزیکی ٪", F.coin) + FX.field("fxgF_g18", "طلای ۱۸ عیار ٪", F.g18) +
      '</div><p class="fx-note">قیمت سکه و طلای ۱۸ عیار بازار از آخرین داده ثبت‌شده برنامه است. صندوق‌ها با «حباب کل» (قیمت به NAV × حباب دارایی پایه) سنجیده شده‌اند.</p></details>' + FX.disc();
    el.innerHTML = h;
    ["cert", "fund", "coin", "g18"].forEach(function (k) {
      var i = el.querySelector("#fxgF_" + k); if (!i) return;
      i.onchange = function () { var f = fees(), v = FX.pnum(i.value); if (v != null && v >= 0 && v < 50) { f[k] = v; FX.store.set("goldFees", f); render(el); } };
    });
  }
  FX.add({ id: "gold", ic: "🥇", n: "ارزان‌ترین طلا امروز", d: "مقایسه همه راه‌های خرید یک گرم طلا", render: render, rank: rank, rows: rows, winner: winner, intrinsic: intrinsic });
})();
