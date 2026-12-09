/* ۷ — «دفترچه معاملات»: trade journal, FIFO-matched stats, by-emotion analysis, CSV export. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var TAGS = ["برنامه‌ریزی‌شده", "ترس از جاماندن (FOMO)", "ترس", "طمع", "انتقام از بازار", "خونسرد", "عجله"];
  function list() { var a = FX.store.get("journal", []); return Array.isArray(a) ? a : []; }
  /* pure: FIFO match sells against earlier buys per symbol → closed trades + stats */
  function stats(entries) {
    var E = (entries || []).slice().sort(function (a, b) { return (a.d || 0) - (b.d || 0); }), lots = {}, closed = [], unmatched = 0;
    E.forEach(function (e) {
      var s = e.s, q = +e.q, p = +e.p; if (!s || !(q > 0) || !(p > 0)) return;
      if (e.side === "buy") { (lots[s] = lots[s] || []).push({ q: q, p: p, tag: e.tag, d: e.d }); return; }
      var L = lots[s] || [], rem = q;
      while (rem > 1e-12 && L.length) { var l = L[0], m = Math.min(rem, l.q); closed.push({ s: s, q: m, buy: l.p, sell: p, pnl: (p - l.p) * m, pct: (p / l.p - 1) * 100, tag: l.tag || "—", d: e.d }); l.q -= m; rem -= m; if (l.q <= 1e-12) L.shift(); }
      if (rem > 1e-12) unmatched++;
    });
    /* merge partial fills that came from one sell into one trade per (sell,lot) — kept separate: each lot slice is a trade */
    var wins = closed.filter(function (t) { return t.pnl > 0; }), losses = closed.filter(function (t) { return t.pnl <= 0; });
    var sum = function (a, k) { return a.reduce(function (s, t) { return s + t[k]; }, 0); };
    var n = closed.length, wr = n ? wins.length / n : null;
    var aw = wins.length ? sum(wins, "pnl") / wins.length : 0, al = losses.length ? -sum(losses, "pnl") / losses.length : 0;
    var awp = wins.length ? sum(wins, "pct") / wins.length : 0, alp = losses.length ? -sum(losses, "pct") / losses.length : 0;
    var byTag = {}; closed.forEach(function (t) { var b = byTag[t.tag] || (byTag[t.tag] = { tag: t.tag, n: 0, w: 0, pnl: 0 }); b.n++; if (t.pnl > 0) b.w++; b.pnl += t.pnl; });
    var srt = closed.slice().sort(function (a, b) { return b.pnl - a.pnl; });
    return { n: n, winRate: wr == null ? null : wr * 100, avgWin: wins.length ? aw : null, avgLoss: losses.length ? al : null, avgWinPct: wins.length ? awp : null, avgLossPct: losses.length ? alp : null,
      expectancy: n ? wr * aw - (1 - wr) * al : null, expectancyPct: n ? wr * awp - (1 - wr) * alp : null, total: sum(closed, "pnl"), best: srt[0] || null, worst: srt[srt.length - 1] || null,
      byTag: Object.keys(byTag).map(function (k) { var b = byTag[k]; b.wr = b.w / b.n * 100; return b; }).sort(function (a, b) { return b.pnl - a.pnl; }), closed: closed, unmatched: unmatched,
      open: Object.keys(lots).reduce(function (s, k) { return s + lots[k].length; }, 0) };
  }
  function csv(entries) {
    var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return "\uFEFF" + ["date,symbol,side,price_toman,qty,reason,emotion"].concat((entries || []).map(function (e) { return [new Date(e.d).toISOString().slice(0, 10), e.s, e.side, e.p, e.q, e.why, e.tag].map(q).join(","); })).join("\n");
  }
  function render(el) {
    var J = list(), S = stats(J);
    var h = '<details class="fx-set"' + (J.length ? "" : " open") + '><summary>＋ ثبت معامله</summary><div class="fx-grid2">' + FX.field("fxjS", "نماد", "", { text: true, ph: "مثلاً فولاد یا BTC" }) +
      FX.select("fxjSide", "نوع", [["buy", "خرید"], ["sell", "فروش"]], "buy") + FX.field("fxjP", "قیمت (تومان)", "") + FX.field("fxjQ", "تعداد", "") +
      FX.field("fxjD", "تاریخ", new Date().toISOString().slice(0, 10), { type: "date", text: true }) + FX.select("fxjT", "حس هنگام معامله", TAGS.map(function (t) { return [t, t]; }), TAGS[0]) +
      '<label class="fx-f fx-wide"><span>دلیل ورود/خروج</span><input id="fxjW" inputmode="text" placeholder="سیگنال، خبر، حد ضرر…"></label></div><button class="fx-btn fx-pri" id="fxjAdd">ثبت</button><p class="fx-note" id="fxjMsg"></p></details>';
    if (S.n) {
      h += '<div class="fx-sum fx-sum3"><div><small>نرخ برد</small><b>' + FX.pc(S.winRate, 0).replace("+", "") + '</b><small class="mut">' + FX.faD(S.n) + ' معامله بسته</small></div><div><small>امید ریاضی هر معامله</small><b class="' + FX.cls(S.expectancy) + '">' + FX.tm(S.expectancy) + '</b><small class="' + FX.cls(S.expectancyPct) + '">' + FX.pc(S.expectancyPct) + '</small></div><div><small>سود/زیان کل</small><b class="' + FX.cls(S.total) + '">' + FX.tm(S.total) + "</b></div></div>";
      h += '<div class="fx-kv"><span>میانگین سود</span><b class="up">' + (S.avgWin != null ? FX.tm(S.avgWin) + " (" + FX.pc(S.avgWinPct) + ")" : FX.NA) + '</b><span>میانگین زیان</span><b class="dn">' + (S.avgLoss != null ? FX.tm(-S.avgLoss) + " (" + FX.pc(-S.avgLossPct) + ")" : FX.NA) + "</b>" +
        '<span>بهترین</span><b class="up">' + (S.best ? FX.esc(S.best.s) + " " + FX.tm(S.best.pnl) : "—") + '</b><span>بدترین</span><b class="' + FX.cls(S.worst && S.worst.pnl) + '">' + (S.worst ? FX.esc(S.worst.s) + " " + FX.tm(S.worst.pnl) : "—") + "</b>" +
        "<span>موقعیت‌های باز</span><b>" + FX.faD(S.open) + "</b>" + (S.unmatched ? "<span>فروش بدون خرید قبلی</span><b>" + FX.faD(S.unmatched) + "</b>" : "") + "</div>";
      h += "<h4>بر اساس حس هنگام خرید</h4><div class=\"fx-list\">" + S.byTag.map(function (b) { return '<div class="fx-line"><span class="fx-nm">' + FX.esc(b.tag) + '<small class="mut">' + FX.faD(b.n) + " معامله · برد " + FX.pc(b.wr, 0).replace("+", "") + '</small></span><b class="' + FX.cls(b.pnl) + '">' + FX.tm(b.pnl, "") + "</b></div>"; }).join("") + "</div>";
    } else h += '<p class="fx-na">' + (J.length ? "هنوز معامله بسته‌ای نیست (فروش بعد از خرید همان نماد)." : "دفترچه خالی است. هر خرید و فروش را با دلیل و حس آن لحظه ثبت کن تا الگوهایت را ببینی.") + "</p>";
    if (J.length) h += "<h4>همه ثبت‌ها</h4><div class=\"fx-list\">" + J.map(function (e, i) { return { e: e, i: i }; }).sort(function (a, b) { return b.e.d - a.e.d; }).slice(0, 50).map(function (x) { var e = x.e;
      return '<details class="fx-row"><summary><span class="fx-nm">' + FX.esc(e.s) + '<small class="mut">' + FX.tehDate(e.d) + " · " + FX.esc(e.tag || "") + '</small></span><span class="fx-v"><b class="' + (e.side === "buy" ? "up" : "dn") + '">' + (e.side === "buy" ? "خرید" : "فروش") + "</b><small>" + FX.num(+e.q) + " × " + FX.num(+e.p) + "</small></span></summary>" +
        '<div class="fx-kv"><span>دلیل</span><b>' + FX.esc(e.why || "—") + '</b></div><button class="fx-btn fx-danger" data-del="' + x.i + '">حذف</button></details>'; }).join("") + '</div><button class="fx-btn" id="fxjCsv">خروجی CSV</button>';
    el.innerHTML = h;
    var $ = function (s) { return el.querySelector(s); };
    $("#fxjAdd").onclick = function () {
      var e = { s: ($("#fxjS").value || "").trim(), side: $("#fxjSide").value, p: FX.pnum($("#fxjP").value), q: FX.pnum($("#fxjQ").value), d: Date.parse($("#fxjD").value) || Date.now(), tag: $("#fxjT").value, why: $("#fxjW").value || "" };
      if (!e.s || !(e.p > 0) || !(e.q > 0)) { $("#fxjMsg").textContent = "نماد، قیمت و تعداد را کامل کن."; return; }
      var a = list(); a.push(e); FX.store.set("journal", a); FX.toast("ثبت شد"); render(el); };
    [].forEach.call(el.querySelectorAll("[data-del]"), function (b) { b.onclick = function () { var a = list(); a.splice(+b.dataset.del, 1); FX.store.set("journal", a); render(el); }; });
    if ($("#fxjCsv")) $("#fxjCsv").onclick = function () { try { var blob = new Blob([csv(list())], { type: "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "trading-journal.csv"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { FX.toast("خروجی ساخته نشد"); } };
  }
  FX.add({ id: "journal", ic: "📓", n: "دفترچه معاملات", d: "نرخ برد، امید ریاضی و تحلیل احساسات", render: render, stats: stats, csv: csv });
})();
