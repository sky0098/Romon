/* ۴ — «اگه خریده بودم…»: lump-sum or monthly DCA from a past date, vs bank deposit and vs holding dollars. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var DAY = 864e5, MONTH = 30 * DAY;
  /* pure simulation. hist [{t,c}] ascending; opt {mode:"lump"|"dca", amount, startT, rate (annual %), endT?}
     → {invested, units, final, dep, profitPct, depPct, cagr, days, n, series:[{t,v,inv,dep}]} */
  function sim(hist, opt) {
    hist = (hist || []).filter(function (p) { return FX.ok(p.t) && FX.ok(p.c) && p.c > 0; }).sort(function (a, b) { return a.t - b.t; });
    if (hist.length < 2 || !(opt.amount > 0)) return null;
    var start = opt.startT || hist[0].t, i0 = 0; while (i0 < hist.length && hist[i0].t < start) i0++;
    if (i0 >= hist.length - 1) return null;
    var H = hist.slice(i0), r = (opt.rate || 0) / 100, units = 0, inv = 0, buys = [], nextBuy = H[0].t, series = [];
    function depAt(t) { return buys.reduce(function (s, b) { return s + b.amt * Math.pow(1 + r, (t - b.t) / (365 * DAY)); }, 0); }
    H.forEach(function (p, i) {
      var buy = opt.mode === "dca" ? p.t >= nextBuy : i === 0;
      if (buy) { units += opt.amount / p.c; inv += opt.amount; buys.push({ t: p.t, amt: opt.amount, px: p.c }); nextBuy += MONTH; while (nextBuy <= p.t) nextBuy += MONTH; }
      series.push({ t: p.t, v: units * p.c, inv: inv, dep: depAt(p.t) });
    });
    var last = H[H.length - 1], final = units * last.c, dep = depAt(last.t), days = (last.t - H[0].t) / DAY;
    var profitPct = inv ? (final / inv - 1) * 100 : null;
    /* CAGR on the lump sum; for DCA use money-weighted approximation via IRR-free simple method: (final/inv)^(365/avgHoldDays) */
    var avgHold = buys.reduce(function (s, b) { return s + (last.t - b.t) / DAY * b.amt; }, 0) / (inv || 1);
    var cagr = avgHold >= 1 ? (Math.pow(final / inv, 365 / avgHold) - 1) * 100 : null;
    return { invested: inv, units: units, final: final, dep: dep, profitPct: profitPct, depPct: inv ? (dep / inv - 1) * 100 : null, cagr: cagr, days: days, avgHold: avgHold, n: buys.length, buys: buys, series: series, startT: H[0].t, endT: last.t, startPx: H[0].c, endPx: last.c };
  }
  var UI = { id: "cert:gold", mode: "lump", amount: 100000000, start: null, rate: 23, usd0: "", crypto: {}, busy: false };
  function histFor(id, cb) {
    if (/^cert:/.test(id)) return cb(FX.history(id), "تاریخچه ثبت‌شده گواهی (ره‌آورد ۳۶۵)", false);
    if (/^crypto:/.test(id)) {
      var s = id.slice(7); if (UI.crypto[s]) return cb(UI.crypto[s].h, UI.crypto[s].src, true);
      if (!window.RCrypto || !window.RCrypto.klines) return cb([], "", true);
      UI.busy = true; window.RCrypto.klines(s, "1d", 400).then(function (r) { UI.crypto[s] = { h: (r.k || []).map(function (x) { return { t: x.t, c: x.c }; }), src: "کندل روزانه " + r.src + " (دلار)" }; UI.busy = false; cb(UI.crypto[s].h, UI.crypto[s].src, true); })
        .catch(function () { UI.busy = false; UI.crypto[s] = { h: [], src: "" }; cb([], "", true); });
      return;
    }
    cb([], "", false);
  }
  function render(el) {
    var opts = FX.universe().filter(function (a) { return a.type === "cert" && FX.history(a.id).length > 5; }).map(function (a) { return [a.id, a.name]; })
      .concat(["BTC", "ETH", "BNB", "SOL", "XRP", "DOGE", "TON", "TRX"].map(function (s) { return ["crypto:" + s, s + " (رمزارز، دلاری)"]; }));
    var h = '<div class="fx-grid2">' + FX.select("fxwA", "دارایی", opts, UI.id) + FX.select("fxwM", "روش", [["lump", "یک‌جا"], ["dca", "ماهانه (DCA)"]], UI.mode) +
      '<div id="fxwStartBox" class="fx-wide"></div>' + FX.field("fxwAmt", "مبلغ هر خرید", UI.amount) + FX.field("fxwR", "سود سپرده بانکی ٪ سالانه", UI.rate) +
      FX.field("fxwU", "دلار در تاریخ شروع (اختیاری، تومان)", UI.usd0, { ph: "برای بازده دلاری" }) + '</div><button class="fx-btn fx-pri" id="fxwGo">محاسبه</button><div id="fxwOut"></div>' + FX.disc();
    el.innerHTML = h;
    var $ = function (s) { return el.querySelector(s); };
    function go() {
      UI.id = $("#fxwA").value; UI.mode = $("#fxwM").value; UI.amount = FX.pnum($("#fxwAmt").value) || 0; UI.rate = FX.pnum($("#fxwR").value) || 0; UI.usd0 = $("#fxwU").value;
      var out = $("#fxwOut"); out.innerHTML = '<p class="fx-note">در حال دریافت تاریخچه…</p>';
      histFor(UI.id, function (H, src, isUsd) {
        var box = $("#fxwStartBox");
        if (!H.length) { box.innerHTML = ""; out.innerHTML = '<p class="fx-na">' + FX.NA + (isUsd ? " (تاریخچه رمزارز فقط آنلاین در دسترس است)" : "") + "</p>"; return; }
        var dates = []; for (var i = 0; i < H.length - 1; i += Math.max(1, Math.floor(H.length / 24))) dates.push(H[i].t);
        if (!UI.start || UI.start < H[0].t || UI.start > H[H.length - 2].t) UI.start = H[0].t;
        if (!box.querySelector("select")) box.innerHTML = FX.select("fxwS", "از تاریخ", dates.map(function (t) { return [String(t), FX.tehDate(t)]; }), String(UI.start));
        var ss = box.querySelector("select"); if (ss) { UI.start = +ss.value; ss.onchange = go; }
        var r = sim(H, { mode: UI.mode, amount: UI.amount, startT: UI.start, rate: isUsd ? 0 : UI.rate });
        if (!r) { out.innerHTML = '<p class="fx-na">' + FX.NA + "</p>"; return; }
        var cur = isUsd ? " $" : " تومان", u = FX.usd().v, u0 = FX.pnum(UI.usd0);
        var usdNowVal = !isUsd && FX.ok(u) ? r.final / u : null, usdInv = !isUsd && u0 > 0 && UI.mode === "lump" ? r.invested / u0 : null;
        var realPct = usdNowVal != null && usdInv ? (usdNowVal / usdInv - 1) * 100 : null;
        var keepUsd = usdInv && FX.ok(u) ? usdInv * u : null;
        var fmt = function (v) { return isUsd ? FX.num(v, 0) + " $" : FX.tm(v); };
        var rows = [["سرمایه‌گذاری‌شده", fmt(r.invested), ""], ["ارزش امروز", fmt(r.final), FX.cls(r.final - r.invested)], ["بازده کل", FX.pc(r.profitPct), FX.cls(r.profitPct)],
          ["بازده سالانه مرکب (CAGR)", r.days < 60 ? FX.pc(r.cagr) + " <small>(بازه کوتاه، سالانه‌سازی گمراه‌کننده است)</small>" : FX.pc(r.cagr), FX.cls(r.cagr)]];
        if (!isUsd) {
          rows.push(["اگر در سپرده " + FX.pc(UI.rate, 0).replace("+", "") + " بود", FX.tm(r.dep) + " (" + FX.pc(r.depPct) + ")", FX.cls(r.final - r.dep)]);
          rows.push(["اگر دلار نگه داشته بودی", keepUsd != null ? FX.tm(keepUsd) : FX.NA + (UI.mode === "dca" ? " (برای DCA تاریخچه دلار لازم است)" : " (دلار تاریخ شروع را وارد کن)"), keepUsd != null ? FX.cls(r.final - keepUsd) : ""]);
          rows.push(["بازده واقعی دلاری", realPct != null ? FX.pc(realPct) : FX.NA, FX.cls(realPct)]);
        } else rows.push(["ارزش امروز به تومان (دلار مبنا)", FX.ok(u) ? FX.tm(r.final * u) : FX.NA, ""]);
        var best = !isUsd ? (keepUsd != null ? [[r.final, "خرید این دارایی"], [r.dep, "سپرده بانکی"], [keepUsd, "نگه‌داشتن دلار"]] : [[r.final, "خرید این دارایی"], [r.dep, "سپرده بانکی"]]).sort(function (a, b) { return b[0] - a[0]; })[0][1] : null;
        out.innerHTML = '<div class="fx-kv fx-kv-big">' + rows.map(function (x) { return "<span>" + x[0] + '</span><b class="' + x[2] + '">' + x[1] + "</b>"; }).join("") + "</div>" +
          (best ? '<p class="fx-hl">برنده این بازه: <b>' + best + "</b></p>" : "") +
          FX.lines([{ name: "ارزش دارایی", color: "var(--acc2)", pts: r.series.map(function (p) { return { t: p.t, v: p.v }; }) }, { name: "سپرده بانکی", color: "var(--acc3)", pts: isUsd ? [] : r.series.map(function (p) { return { t: p.t, v: p.dep }; }) }, { name: "مبلغ واریزی", color: "var(--mut)", dash: true, pts: r.series.map(function (p) { return { t: p.t, v: p.inv }; }) }]) +
          '<p class="fx-note">' + FX.faD(r.n) + " خرید از " + FX.tehDate(r.startT) + " تا " + FX.tehDate(r.endT) + " · منبع: " + FX.esc(src) + (isUsd ? " · مبلغ به دلار" : " · مبلغ به تومان") + "</p>";
      });
    }
    $("#fxwGo").onclick = go; $("#fxwA").onchange = function () { $("#fxwStartBox").innerHTML = ""; UI.start = null; go(); }; $("#fxwM").onchange = go;
    go();
  }
  FX.add({ id: "whatif", ic: "⏳", n: "اگه خریده بودم…", d: "شبیه‌ساز یک‌جا و ماهانه در برابر سپرده و دلار", render: render, sim: sim });
})();
