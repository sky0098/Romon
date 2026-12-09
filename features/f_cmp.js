/* ۱۲ — «مقایسهٔ نمادها»: 2–4 assets the app already prices, side by side. Only assets of the SAME price type
   (same market → same unit and same kind of quote) are compared; mixing types shows a warning and no return math.
   No historical series is fabricated: change is only what the source reported (with its basis). A manual
   start/end mode computes simple return from numbers the user types, labelled «ورودی کاربر». */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var UNIT = { cert: "تومان/گواهی", fund: "تومان/واحد", crypto: "دلار", stock: "تومان/سهم", phys: "تومان", fx: "تومان", cash: "تومان", dep: "تومان" };
  var BASIS = { crypto: "تغییر ۲۴ ساعته گزارش‌شده", cert: "تغییر روزانه نسبت به پایانی دیروز", fund: "تغییر روزانه", stock: "تغییر روزانه نسبت به پایانی دیروز" };
  function src(a) {
    if (a.type === "crypto") return { t: "جریان قیمت زنده کریپتو", live: true };
    if (a.type === "cert") return { t: a.live ? "آخرین معامله" : "پایانی/ثبت‌شده", live: !!a.live };
    if (a.type === "stock") return { t: a.live ? "آخرین معامله TSETMC" : "پایانی ذخیره‌شده", live: !!a.live };
    return { t: a.live ? "زنده" : "ثبت‌شده", live: !!a.live };
  }
  /* compare rows: same type required for any return comparison */
  function compare(list) {
    list = (list || []).filter(Boolean);
    var types = list.map(function (a) { return a.type; }).filter(function (t, i, x) { return x.indexOf(t) === i; });
    var same = types.length === 1;
    return { same: same, types: types, rows: list.map(function (a) { var p = a.type === "crypto" ? a.usdPrice : a.price; return { id: a.id, name: a.name, type: a.typeFa, unit: UNIT[a.type] || "", price: FX.ok(p) ? p : null, ch: same && FX.ok(a.ch) ? a.ch : null, basis: BASIS[a.type] || "", src: src(a) }; }) };
  }
  function manualReturn(p0, p1) { if (!(p0 > 0) || !(p1 >= 0)) return null; return (p1 / p0 - 1) * 100; }
  function st() { return FX.store.get("cmp", null) || { ids: [], m: [{ n: "", a: "", b: "" }, { n: "", a: "", b: "" }] }; }
  function render(el) {
    var s = st(), uni = FX.universe().filter(function (a) { return a.type !== "cash" && a.type !== "dep"; });
    var sel = function (i) { var cur = s.ids[i] || ""; return '<label class="fx-f"><span>دارایی ' + FX.faD(String(i + 1)) + (i > 1 ? " (اختیاری)" : "") + '</span><select id="cm_' + i + '"><option value="">—</option>' +
      FX.assetOptions(function (a) { return a.type !== "cash" && a.type !== "dep"; }).replace('value="' + FX.esc(cur) + '"', 'value="' + FX.esc(cur) + '" selected') + "</select></label>"; };
    el.innerHTML = '<section class="fx-sub"><h4>مقایسه با دادهٔ موجود</h4><div class="fx-grid2">' + [0, 1, 2, 3].map(sel).join("") + '</div><div id="cmOut" class="fx-out" aria-live="polite"></div>' +
      '<details class="fx-help"><summary>قواعد مقایسه</summary><p>فقط دارایی‌های یک نوع (مثلاً چند رمزارز یا چند گواهی) با هم مقایسه می‌شوند تا واحد و نوع قیمت یکی باشد. «تغییر» همان عددی است که منبع گزارش داده و مبنای آن کنارش نوشته شده؛ بازده یا نمودار تاریخی ساخته نمی‌شود چون سری تاریخی هم‌زمان برای همهٔ دارایی‌ها در دسترس نیست.</p></details></section>' +
      '<section class="fx-sub"><h4>مقایسهٔ دستی (ورودی کاربر)</h4><p class="fx-note">قیمت شروع و پایان یک بازهٔ یکسان را خودت وارد کن؛ بازدهٔ ساده = (پایان ÷ شروع − ۱) × ۱۰۰.</p>' +
      [0, 1, 2].map(function (i) { var m = s.m[i] || { n: "", a: "", b: "" }; return '<div class="fx-grid3">' + FX.field("cmn_" + i, "نام " + FX.faD(String(i + 1)), m.n, { text: true }) + FX.field("cma_" + i, "قیمت شروع", m.a) + FX.field("cmb_" + i, "قیمت پایان", m.b) + "</div>"; }).join("") +
      '<div id="cmMan" class="fx-out" aria-live="polite"></div></section>' + FX.disc();
    var $ = function (q) { return el.querySelector(q); };
    function calc() {
      var ids = [0, 1, 2, 3].map(function (i) { return $("#cm_" + i).value; });
      var m = [0, 1, 2].map(function (i) { return { n: $("#cmn_" + i).value, a: $("#cma_" + i).value, b: $("#cmb_" + i).value }; });
      FX.store.set("cmp", { ids: ids, m: m });
      var picked = ids.filter(Boolean).map(function (id) { return uni.filter(function (a) { return a.id === id; })[0] || FX.find(id); }).filter(Boolean);
      var out;
      if (picked.length < 2) out = '<p class="fx-note">دست‌کم دو دارایی انتخاب کن.</p>';
      else {
        var c = compare(picked);
        out = (c.same ? "" : '<p class="fx-err" role="alert">نوع قیمت این دارایی‌ها یکی نیست (' + c.rows.map(function (r) { return FX.esc(r.type); }).filter(function (t, i, x) { return x.indexOf(t) === i; }).join("، ") + ')؛ فقط کنار هم نمایش داده می‌شوند و تغییر یا بازده مقایسه نمی‌شود.</p>') +
          '<div class="fx-tblw"><table class="fx-tbl"><thead><tr><th>دارایی</th><th>قیمت</th><th>واحد</th><th>نوع قیمت</th>' + (c.same ? "<th>تغییر</th>" : "") + "</tr></thead><tbody>" +
          c.rows.map(function (r) { return "<tr><td>" + FX.esc(r.name) + "</td><td>" + (r.price != null ? FX.num(r.price, null) : FX.NA) + "</td><td>" + r.unit + "</td><td>" + FX.esc(r.src.t) + (r.src.live ? ' <span class="bdg fr-live">زنده</span>' : ' <span class="bdg fr-baked">ثبت‌شده</span>') + "</td>" +
            (c.same ? '<td class="' + FX.cls(r.ch) + '">' + (r.ch != null ? FX.pc(r.ch) + ' <small class="mut">' + r.basis + "</small>" : FX.NA) + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>";
      }
      $("#cmOut").innerHTML = out;
      var rows = m.map(function (x) { var a = FX.pnum(x.a), b = FX.pnum(x.b); if (!x.a && !x.b) return ""; if (a == null || b == null) return '<p class="fx-err">' + FX.esc(x.n || "ردیف") + ": هر دو قیمت را به‌صورت عدد وارد کن.</p>";
        if (a <= 0 || b < 0) return '<p class="fx-err">' + FX.esc(x.n || "ردیف") + ": قیمت شروع باید مثبت و قیمت پایان نامنفی باشد.</p>";
        var r = manualReturn(a, b); return '<div class="fx-kv"><span>' + FX.esc(x.n || "بدون نام") + ' <small class="mut">ورودی کاربر</small></span><b class="' + FX.cls(r) + '">' + FX.pc(r) + "</b></div>"; }).join("");
      $("#cmMan").innerHTML = rows || '<p class="fx-note">برای مقایسهٔ دستی، دست‌کم یک ردیف را پر کن.</p>';
    }
    [].forEach.call(el.querySelectorAll("input,select"), function (i) { i.oninput = calc; i.onchange = calc; });
    calc();
  }
  FX.add({ id: "cmp", ic: "⚖", n: "مقایسهٔ نمادها", d: "مقایسهٔ هم‌نوع با منبع و نوع قیمت؛ بدون بازده ساختگی", render: render, compare: compare, manualReturn: manualReturn });
})();
