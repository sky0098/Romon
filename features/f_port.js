/* ۲ — «پرتفوی من»: holdings across every asset the app prices; value & P&L in toman and in dollars (app's averaged free USD). */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var CLASS = { cert: "گواهی سپرده", fund: "صندوق طلا", crypto: "رمزارز", stock: "سهام", phys: "طلای فیزیکی", cash: "نقد", dep: "سپرده بانکی", fx: "ارز" };
  function list() { var a = FX.store.get("port", []); return Array.isArray(a) ? a.filter(function (h) { return h && h.id; }) : []; }
  function save(a) { FX.store.set("port", a); }
  /* deposit value with annual compound rate */
  function depValue(principal, ratePct, startT, now) {
    if (!FX.ok(principal)) return null; var days = Math.max(0, ((now || Date.now()) - (startT != null ? startT : Date.now())) / 864e5);
    return principal * Math.pow(1 + (ratePct || 0) / 100, days / 365);
  }
  /* pure: value one holding h with asset a (price toman/unit) and current usd */
  function valueOf(h, a, usdNow, now) {
    var qty = +h.qty, price = a && FX.ok(a.price) ? a.price : null, val = null;
    if (h.id === "dep:irr") val = depValue(qty, h.rate, h.start, now);
    else if (h.id === "cash:irr") val = qty;
    else if (price != null && FX.ok(qty)) val = qty * price;
    var cost = h.id === "cash:irr" || h.id === "dep:irr" ? qty : (FX.ok(+h.cost) && FX.ok(qty) ? qty * h.cost : null);
    var pnl = val != null && cost != null ? val - cost : null;
    var usd0 = FX.ok(+h.usd0) ? +h.usd0 : null;
    var valUsd = val != null && FX.ok(usdNow) ? val / usdNow : null, costUsd = cost != null && usd0 ? cost / usd0 : null;
    var pnlUsd = valUsd != null && costUsd != null ? valUsd - costUsd : null;
    return { val: val, cost: cost, pnl: pnl, pnlPct: pnl != null && cost ? pnl / cost * 100 : null, valUsd: valUsd, costUsd: costUsd, pnlUsd: pnlUsd, pnlUsdPct: pnlUsd != null && costUsd ? pnlUsd / costUsd * 100 : null, dayCh: a && FX.ok(a.ch) ? a.ch : null };
  }
  function compute(hold, find, usdNow, now) {
    find = find || FX.find; hold = hold || list(); usdNow = usdNow == null ? FX.usd().v : usdNow;
    var rows = hold.map(function (h, i) { var a = find(h.id); return { i: i, h: h, a: a, v: valueOf(h, a, usdNow, now) }; });
    var T = { val: 0, cost: 0, valUsd: 0, costUsd: 0, missing: 0, usdMissing: 0 };
    rows.forEach(function (r) { if (r.v.val == null) { T.missing++; return; } T.val += r.v.val; if (r.v.cost != null) T.cost += r.v.cost;
      if (r.v.valUsd != null && r.v.costUsd != null) { T.valUsd += r.v.valUsd; T.costUsd += r.v.costUsd; } else T.usdMissing++; });
    T.pnl = T.val - T.cost; T.pnlPct = T.cost ? T.pnl / T.cost * 100 : null; T.pnlUsd = T.valUsd - T.costUsd; T.pnlUsdPct = T.costUsd ? T.pnlUsd / T.costUsd * 100 : null;
    var cls = {}; rows.forEach(function (r) { if (r.v.val > 0) { var t = r.a ? r.a.type : (r.h.id.split(":")[0]); cls[t] = (cls[t] || 0) + r.v.val; } });
    T.byClass = Object.keys(cls).map(function (k) { return { k: k, label: CLASS[k] || k, v: cls[k], w: T.val ? cls[k] / T.val : 0 }; }).sort(function (a, b) { return b.v - a.v; });
    T.dayPnl = rows.reduce(function (s, r) { return r.v.val != null && r.v.dayCh != null ? s + r.v.val - r.v.val / (1 + r.v.dayCh / 100) : s; }, 0);
    return { rows: rows, T: T, usd: usdNow };
  }
  var UI = { form: false };
  function render(el) {
    var P = compute(), T = P.T, u = FX.usd();
    var h = "";
    if (!P.rows.length) h += '<div class="fx-empty"><b>هنوز دارایی‌ای ثبت نکرده‌ای</b><p>گواهی، صندوق طلا، سهم، رمزارز، دلار، نقد یا سپرده را با مقدار و میانگین قیمت خرید اضافه کن تا ارزش زنده و سود و زیان تومانی و دلاری را ببینی. با ورود به حساب، روی همه دستگاه‌ها همگام می‌شود.</p></div>';
    else {
      var parts = T.byClass.map(function (c, i) { return { v: c.v, label: c.label, color: FX.PAL[i % FX.PAL.length] }; });
      h += '<div class="fx-sum fx-sum3"><div><small>ارزش کل</small><b>' + FX.tm(T.val) + '</b><small class="mut">≈ ' + FX.num(T.valUsd || (FX.ok(u.v) ? T.val / u.v : null), 0) + ' دلار</small></div>' +
        '<div><small>سود/زیان تومانی</small><b class="' + FX.cls(T.pnl) + '">' + FX.tm(T.pnl) + '</b><small class="' + FX.cls(T.pnlPct) + '">' + FX.pc(T.pnlPct) + "</small></div>" +
        '<div><small>سود/زیان دلاری</small><b class="' + FX.cls(T.pnlUsd) + '">' + (T.costUsd ? FX.num(T.pnlUsd, 0) + " $" : FX.NA) + '</b><small class="' + FX.cls(T.pnlUsdPct) + '">' + (T.costUsd ? FX.pc(T.pnlUsdPct) : "") + "</small></div></div>";
      h += '<div class="fx-alloc">' + FX.donut(parts, "ترکیب") + '<ul class="fx-leg2">' + T.byClass.map(function (c, i) { return '<li><i style="background:' + FX.PAL[i % FX.PAL.length] + '"></i>' + FX.esc(c.label) + "<b>" + FX.pc(c.w * 100, 1).replace("+", "") + "</b></li>"; }).join("") + "</ul></div>";
      h += '<p class="fx-note">تغییر امروز پرتفوی: <b class="' + FX.cls(T.dayPnl) + '">' + FX.tm(T.dayPnl) + "</b> · دلار مبنا " + FX.num(u.v, 0) + " تومان (" + FX.esc(u.src) + ")" + (T.missing ? " · " + FX.faD(T.missing) + " ردیف بدون قیمت" : "") + "</p>";
      h += '<div class="fx-list">' + P.rows.map(function (r) {
        var a = r.a, v = r.v, nm = a ? a.name : r.h.id;
        return '<details class="fx-row"><summary><span class="fx-nm">' + FX.esc(nm) + '<small class="mut">' + FX.esc(a ? a.typeFa : "") + '</small></span><span class="fx-v"><b>' + FX.tm(v.val, "") + '</b><small class="' + FX.cls(v.pnlPct) + '">' + (v.pnlPct != null ? FX.pc(v.pnlPct) : (v.val == null ? FX.NA : "")) + "</small></span></summary>" +
          '<div class="fx-kv"><span>مقدار</span><b>' + FX.num(+r.h.qty) + "</b>" + (r.h.id === "dep:irr" ? '<span>سود سالانه</span><b>' + FX.pc(r.h.rate, 1).replace("+", "") + "</b>" : '<span>میانگین خرید (تومان)</span><b>' + FX.num(+r.h.cost) + '</b><span>قیمت فعلی (تومان)</span><b>' + (a && FX.ok(a.price) ? FX.num(a.price) : FX.NA) + "</b>") +
          '<span>تغییر امروز</span><b class="' + FX.cls(v.dayCh) + '">' + FX.pc(v.dayCh) + '</b><span>سود/زیان تومانی</span><b class="' + FX.cls(v.pnl) + '">' + FX.tm(v.pnl) + '</b><span>سود/زیان دلاری</span><b class="' + FX.cls(v.pnlUsd) + '">' + (v.pnlUsd != null ? FX.num(v.pnlUsd, 0) + " $ (" + FX.pc(v.pnlUsdPct) + ")" : FX.NA) + '</b><span>دلار روز خرید</span><b>' + FX.num(+r.h.usd0, 0) + '</b></div><button class="fx-btn fx-danger" data-del="' + r.i + '">حذف این ردیف</button></details>';
      }).join("") + "</div>";
    }
    h += '<details class="fx-set"' + (UI.form || !P.rows.length ? " open" : "") + '><summary>＋ افزودن دارایی</summary><div class="fx-grid2">' +
      '<label class="fx-f fx-wide"><span>دارایی</span><select id="fxpA">' + FX.assetOptions() + '</select></label>' +
      FX.field("fxpQ", "مقدار (تعداد / مبلغ تومان برای نقد و سپرده)", "") + FX.field("fxpC", "میانگین قیمت خرید هر واحد (تومان)", "") +
      FX.field("fxpU", "دلار روز خرید (تومان)", FX.ok(u.v) ? Math.round(u.v) : "") + FX.field("fxpR", "سود سالانه سپرده ٪", 23) +
      FX.field("fxpS", "تاریخ شروع سپرده", new Date().toISOString().slice(0, 10), { type: "date", text: true }) +
      '</div><button class="fx-btn fx-pri" id="fxpAdd">افزودن</button><p class="fx-note" id="fxpMsg">قیمت گواهی‌ها هر گواهی، صندوق‌ها هر واحد، سهام هر سهم (تومان)، رمزارز هر واحد به دلار × دلار مبنا.</p></details>';
    el.innerHTML = h;
    [].forEach.call(el.querySelectorAll("[data-del]"), function (b) { b.onclick = function () { var a = list(); a.splice(+b.dataset.del, 1); save(a); render(el); }; });
    var add = el.querySelector("#fxpAdd"); if (add) add.onclick = function () {
      var id = el.querySelector("#fxpA").value, q = FX.pnum(el.querySelector("#fxpQ").value), c = FX.pnum(el.querySelector("#fxpC").value), us = FX.pnum(el.querySelector("#fxpU").value);
      var msg = el.querySelector("#fxpMsg");
      if (!(q > 0)) { msg.textContent = "مقدار را وارد کن."; return; }
      var hh = { id: id, qty: q, usd0: us || null, at: Date.now() };
      if (id === "dep:irr") { hh.rate = FX.pnum(el.querySelector("#fxpR").value) || 0; var sd = Date.parse(el.querySelector("#fxpS").value); hh.start = isFinite(sd) ? sd : Date.now(); hh.cost = 1; }
      else if (id === "cash:irr") hh.cost = 1;
      else { if (!(c > 0)) { var a0 = FX.find(id); if (a0 && FX.ok(a0.price)) c = a0.price; else { msg.textContent = "میانگین قیمت خرید را وارد کن."; return; } } hh.cost = c; }
      var a = list(); a.push(hh); save(a); UI.form = false; FX.toast("به پرتفوی اضافه شد"); render(el);
    };
  }
  /* movers for the briefing */
  function movers() { return compute().rows.filter(function (r) { return r.v.dayCh != null && r.v.dayCh !== 0 && r.v.val > 0; }).map(function (r) { return { name: r.a.short || r.a.name, ch: r.v.dayCh, val: r.v.val }; }).sort(function (a, b) { return Math.abs(b.ch) - Math.abs(a.ch); }); }
  FX.add({ id: "port", ic: "💼", n: "پرتفوی من", d: "ارزش زنده، سود و زیان تومانی و دلاری", render: render, compute: compute, valueOf: valueOf, depValue: depValue, movers: movers, list: list });
})();
