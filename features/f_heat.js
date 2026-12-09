/* ۵ — «نقشه حرارتی بازار»: treemap per market, colour = daily change, size = trade value (equal when missing). */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  /* squarified treemap (pure): items [{w}] in rect {x,y,w,h} → [{x,y,w,h,item}] */
  function squarify(items, rect) {
    var tot = items.reduce(function (s, i) { return s + i.w; }, 0), out = [];
    if (!(tot > 0)) return out;
    var scale = rect.w * rect.h / tot, rest = items.map(function (i) { return { a: i.w * scale, item: i }; }).sort(function (a, b) { return b.a - a.a; }), r = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    function worst(row, side) { var s = row.reduce(function (t, x) { return t + x.a; }, 0), mx = Math.max.apply(null, row.map(function (x) { return x.a; })), mn = Math.min.apply(null, row.map(function (x) { return x.a; })); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
    function lay(row) { var s = row.reduce(function (t, x) { return t + x.a; }, 0);
      if (r.w >= r.h) { var cw = s / r.h, y = r.y; row.forEach(function (x) { var hh = x.a / cw; out.push({ x: r.x, y: y, w: cw, h: hh, item: x.item }); y += hh; }); r.x += cw; r.w -= cw; }
      else { var ch = s / r.w, x0 = r.x; row.forEach(function (x) { var ww = x.a / ch; out.push({ x: x0, y: r.y, w: ww, h: ch, item: x.item }); x0 += ww; }); r.y += ch; r.h -= ch; } }
    var row = [];
    while (rest.length) { var side = Math.min(r.w, r.h), c = rest[0];
      if (!row.length || worst(row.concat([c]), side) <= worst(row, side)) { row.push(c); rest.shift(); } else { lay(row); row = []; } }
    if (row.length) lay(row);
    return out;
  }
  function color(ch, cap) {
    if (!FX.ok(ch)) return "var(--s3)"; var k = Math.min(1, Math.abs(ch) / cap), p = Math.round(25 + 65 * k);
    return "color-mix(in srgb," + (ch >= 0 ? "var(--up)" : "var(--dn)") + " " + p + "%,var(--s1))";
  }
  var GROUPS = [["cert", "گواهی‌های سپرده", 3, "cert"], ["fund", "صندوق‌های طلا", 3, "gfund"], ["crypto", "رمزارزها (۲۰ تای پرمعامله)", 6, "trade"], ["stock", "سهام", 4, "tse"]];
  function render(el) {
    var U = FX.universe(), h = "";
    GROUPS.forEach(function (g) {
      var items = U.filter(function (a) { return a.type === g[0] && FX.ok(a.price); });
      if (g[0] === "crypto") items = items.sort(function (a, b) { return (b.val || 0) - (a.val || 0); }).slice(0, 20);
      if (g[0] === "fund") items = items.filter(function (a) { return a.val > 0; }).sort(function (a, b) { return b.val - a.val; }).slice(0, 24);
      h += '<h4>' + g[1] + "</h4>";
      if (!items.length) { h += '<p class="fx-na">' + FX.NA + (g[0] === "crypto" ? " (قیمت‌های زنده رمزارز هنوز نرسیده)" : "") + "</p>"; return; }
      var hasVal = items.some(function (a) { return a.val > 0; });
      var tiles = squarify(items.map(function (a) { return { w: hasVal ? Math.max(a.val || 0, 1) : 1, a: a }; }), { x: 0, y: 0, w: 100, h: 100 });
      h += '<div class="fx-tm" style="height:' + (items.length > 12 ? 260 : 200) + 'px">' + tiles.map(function (t) {
        var a = t.item.a, small = t.w * t.h < 140;
        return '<button class="fx-tile" data-go="' + g[3] + '" data-id="' + FX.esc(a.id) + '" style="left:' + t.x.toFixed(2) + "%;top:" + t.y.toFixed(2) + "%;width:" + t.w.toFixed(2) + "%;height:" + t.h.toFixed(2) + "%;background:" + color(a.ch, g[2]) + '" title="' + FX.esc(a.name) + '" aria-label="' + FX.esc(a.short + " " + (FX.ok(a.ch) ? a.ch.toFixed(2) + "%" : "")) + '"><b>' + FX.esc(a.short) + "</b>" + (small ? "" : "<small>" + FX.pc(a.ch) + "</small>") + "</button>";
      }).join("") + "</div>" + (hasVal ? "" : '<p class="fx-note">ارزش معامله موجود نیست؛ اندازه خانه‌ها یکسان است.</p>');
    });
    h += '<p class="fx-note">رنگ: تغییر روزانه (سبز مثبت، قرمز منفی) · اندازه: ارزش معامله · لمس هر خانه بخش مربوط را باز می‌کند.</p>';
    el.innerHTML = h;
    [].forEach.call(el.querySelectorAll(".fx-tile"), function (b) { b.onclick = function () {
      var id = b.dataset.id;
      try { if (/^crypto:/.test(id) && typeof T !== "undefined") T.sym = id.slice(7) + "USDT"; } catch (e) {}
      var tb = document.querySelector('#tabs [data-tab="' + b.dataset.go + '"]'); if (tb) tb.click();
    }; });
  }
  FX.add({ id: "heat", ic: "🗺️", n: "نقشه حرارتی بازار", d: "گواهی‌ها، صندوق‌ها، رمزارز و سهام در یک نگاه", render: render, squarify: squarify });
})();
