/* ۱۰ — «خلاصه من»: one-glance briefing card at the top of the hub. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  function watchMovers() {
    var wl = []; try { wl = (window.RStore && window.RStore.get("watchlist", [])) || []; } catch (e) {}
    return wl.map(function (x) { var a = x.t === "token" ? FX.find("crypto:" + x.s) : FX.stock(x.s); return a && FX.ok(a.ch) ? { name: x.s, ch: a.ch } : null; }).filter(Boolean).sort(function (a, b) { return Math.abs(b.ch) - Math.abs(a.ch); });
  }
  function data() {
    var R = FX.reg, d = {};
    d.port = R.port ? R.port.movers().slice(0, 3) : []; d.hasPort = R.port ? R.port.list().length > 0 : false;
    d.portT = d.hasPort && R.port ? R.port.compute().T : null;
    d.watch = watchMovers().slice(0, 3);
    d.alerts = R.alerts ? R.alerts.recent(864e5) : [];
    d.gold = R.gold ? R.gold.winner() : null;
    d.bub = R.bubble ? R.bubble.mostNegative() : null;
    return d;
  }
  function chip(m) { return '<span class="fx-chip ' + FX.cls(m.ch) + '">' + FX.esc(m.name) + " " + FX.pc(m.ch) + "</span>"; }
  function html() {
    var d = data(), u = FX.usd();
    var line = function (ic, label, body, open) { return '<button class="fx-bl" data-open="' + open + '"><span class="fx-bi" aria-hidden="true">' + ic + '</span><span class="fx-bt"><small>' + label + "</small><span>" + body + "</span></span></button>"; };
    var h = '<div class="fx-brief-h"><b>خلاصه من</b><small class="mut">دلار مبنا ' + FX.num(u.v, 0) + " · " + FX.tehTime(Date.now()) + "</small></div>";
    h += line("💼", "پرتفوی امروز", d.hasPort ? (d.portT ? '<b class="' + FX.cls(d.portT.dayPnl) + '">' + FX.tm(d.portT.dayPnl) + "</b> " : "") + (d.port.length ? d.port.map(chip).join("") : '<span class="mut">بدون تغییر قیمت</span>') : '<span class="mut">هنوز پرتفوی نساخته‌ای</span>', "port");
    h += line("👁", "واچ‌لیست", d.watch.length ? d.watch.map(chip).join("") : '<span class="mut">' + FX.NA + "</span>", "heat");
    h += line("🔔", "هشدارهای ۲۴ ساعت اخیر", d.alerts.length ? d.alerts.slice(0, 2).map(function (a) { return '<span class="fx-chip">' + FX.esc(a.name) + "</span>"; }).join("") + (d.alerts.length > 2 ? "<small>+" + FX.faD(d.alerts.length - 2) + "</small>" : "") : '<span class="mut">هیچ هشداری فعال نشده</span>', "alerts");
    h += line("🥇", "ارزان‌ترین طلا", d.gold ? "<b>" + FX.esc(d.gold.name) + '</b> <small class="' + FX.cls(d.gold.effPrem) + '">' + FX.pc(d.gold.effPrem) + "</small>" : '<span class="mut">' + FX.NA + "</span>", "gold");
    h += line("🫧", "منفی‌ترین حباب", d.bub ? "<b>" + FX.esc(d.bub.name) + '</b> <small class="mut">' + d.bub.metric + '</small> <small class="' + FX.cls(d.bub.v) + '">' + FX.pc(d.bub.v) + "</small>" : '<span class="mut">' + FX.NA + "</span>", "bubble");
    return h;
  }
  FX.add({ id: "brief", ic: "☀️", n: "خلاصه من", d: "همه چیز مهم امروز در یک نگاه", html: html, data: data,
    render: function (el) { el.innerHTML = '<div class="fx-brief">' + html() + "</div>" + FX.disc(); [].forEach.call(el.querySelectorAll("[data-open]"), function (b) { b.onclick = function () { window.FXHub && window.FXHub.open(b.dataset.open); }; }); } });
})();
