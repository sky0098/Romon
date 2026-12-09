/* ۶ — «فرصت‌یاب حباب»: every bubble metric in one ranking; z-score vs its own history where history exists. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var MINH = 10;
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a) { var m = mean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
  /* pure: z of v vs history array; null when history is too short or flat */
  function z(v, hist) { if (!FX.ok(v) || !hist || hist.length < MINH) return null; var s = sd(hist); return s > 0 ? (v - mean(hist)) / s : null; }
  function day(t) { return new Date((t || Date.now()) + 3.5 * 36e5).toISOString().slice(0, 10); }
  /* bubble snapshots recorded once per Tehran day (history builds from first use) */
  function record(items) {
    var H = FX.store.get("bhist", {}) || {}, d = day(), ch = false;
    items.forEach(function (it) { if (!FX.ok(it.v)) return; var a = H[it.key] || (H[it.key] = []); var l = a[a.length - 1];
      if (l && l[0] === d) { if (l[1] !== +it.v.toFixed(3)) { l[1] = +it.v.toFixed(3); ch = true; } } else { a.push([d, +it.v.toFixed(3)]); if (a.length > 250) a.shift(); ch = true; } });
    if (ch) FX.store.set("bhist", H); return H;
  }
  /* coin certificate premium over bar certificate per gram of pure gold, from baked daily history (real data) */
  function coinVsBar() {
    var c = FX.history("cert:coin"), g = FX.history("cert:gold"); if (c.length < 5 || g.length < 5) return null;
    var gm = {}; g.forEach(function (p) { gm[day(p.t)] = p.c; });
    var ser = c.map(function (p) { var gv = gm[day(p.t)]; return gv ? { t: p.t, v: ((p.c * 1000 / 7.3197) / (gv * 10 / 0.995) - 1) * 100 } : null; }).filter(Boolean);
    if (ser.length < MINH + 1) return null;
    var now = ser[ser.length - 1], past = ser.slice(0, -1).map(function (x) { return x.v; });
    return { v: now.v, z: z(now.v, past), n: past.length, min: Math.min.apply(null, past), max: Math.max.apply(null, past) };
  }
  function items() {
    var out = [];
    FX.certs().forEach(function (c) {
      if (FX.ok(c.bi)) out.push({ key: c.id + ":bi", id: c.id, name: c.name, metric: "حباب ذاتی", ref: c.Ilabel, v: c.bi });
      if (FX.ok(c.bf) && Math.abs(c.bf - c.bi) > 0.01) out.push({ key: c.id + ":bf", id: c.id, name: c.name, metric: "حباب کلی", ref: "دلار آزاد", v: c.bf });
    });
    FX.funds().forEach(function (f) {
      if (f.halted) return;
      if (FX.ok(f.tot)) out.push({ key: f.id + ":tot", id: f.id, name: f.name, metric: "حباب کل", ref: "قیمت به NAV × دارایی پایه", v: f.tot, sub: [["صندوق (قیمت/NAV)", f.fb], ["دارایی پایه", f.ob]] });
    });
    var H = record(items.cacheSkip ? [] : out);
    out.forEach(function (it) { var a = (H[it.key] || []).filter(function (x) { return x[0] !== day(); }).map(function (x) { return x[1]; }); it.hn = a.length; it.z = z(it.v, a);
      it.rare = it.z != null && Math.abs(it.z) >= 2; });
    return out.sort(function (a, b) { return a.v - b.v; });
  }
  function mostNegative() { var a = items(); return a[0] || null; }
  var UI = { f: "all" };
  function render(el) {
    var L = items(), cv = coinVsBar();
    var F = UI.f === "all" ? L : L.filter(function (x) { return x.id.indexOf(UI.f) === 0; });
    var h = '<div class="fx-seg" role="tablist">' + [["all", "همه"], ["cert:", "گواهی‌ها"], ["fund:", "صندوق‌ها"]].map(function (s) { return '<button data-f="' + s[0] + '" class="' + (UI.f === s[0] ? "on" : "") + '">' + s[1] + "</button>"; }).join("") + "</div>";
    if (cv) h += '<div class="fx-hl">سکه در برابر شمش (هر گرم طلای خالص، گواهی‌ها): <b class="' + FX.cls(cv.v) + '">' + FX.pc(cv.v) + "</b> · z = " + FX.num(cv.z, 2) + " نسبت به " + FX.faD(cv.n) + " روز" + (cv.z != null && Math.abs(cv.z) >= 2 ? ' <em class="fx-tag">کم‌سابقه</em>' : "") + "<small> (بازه " + FX.pc(cv.min) + " تا " + FX.pc(cv.max) + ")</small></div>";
    h += '<div class="fx-list">' + F.map(function (it, i) {
      return '<details class="fx-row"><summary><span class="fx-rk">' + FX.faD(i + 1) + '</span><span class="fx-nm">' + FX.esc(it.name) + '<small class="mut">' + it.metric + (it.rare ? ' · <em class="fx-tag">کم‌سابقه</em>' : "") + '</small></span><span class="fx-v"><b class="' + FX.cls(it.v) + '">' + FX.pc(it.v) + '</b><small class="mut">' + (it.z != null ? "z " + FX.num(it.z, 2) : "z: سابقه کم") + "</small></span></summary>" +
        '<div class="fx-kv"><span>مرجع</span><b>' + FX.esc(it.ref || "—") + "</b>" + (it.sub || []).map(function (s) { return "<span>" + s[0] + '</span><b class="' + FX.cls(s[1]) + '">' + FX.pc(s[1]) + "</b>"; }).join("") +
        '<span>سابقه ثبت‌شده</span><b>' + FX.faD(it.hn) + " روز" + (it.hn < MINH ? " (z از " + FX.faD(MINH) + " روز به بعد)" : "") + "</b></div></details>";
    }).join("") + "</div>";
    if (!F.length) h += '<p class="fx-na">' + FX.NA + "</p>";
    h += '<p class="fx-note">منفی‌ترین حباب‌ها بالای فهرست‌اند. z-score حباب از روزی که این ابزار را باز می‌کنی ثبت می‌شود؛ سابقه حباب در داده‌های برنامه نیست. «کم‌سابقه» یعنی |z| ≥ ۲.</p>' + FX.disc();
    el.innerHTML = h;
    [].forEach.call(el.querySelectorAll("[data-f]"), function (b) { b.onclick = function () { UI.f = b.dataset.f; render(el); }; });
  }
  FX.add({ id: "bubble", ic: "🫧", n: "فرصت‌یاب حباب", d: "رتبه‌بندی حباب گواهی‌ها و صندوق‌ها", render: render, z: z, items: items, mostNegative: mostNegative, coinVsBar: coinVsBar });
})();
