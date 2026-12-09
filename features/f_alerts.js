/* ۳ — «هشدارها»: user rules on any symbol the app prices; checked on each data refresh ("tick"); toast + Notification. */
(function () {
  "use strict";
  var FX = window.FX; if (!FX) return;
  var KINDS = [["above", "قیمت بالای"], ["below", "قیمت زیر"], ["bubBelow", "حباب زیر ٪"], ["bubAbove", "حباب بالای ٪"], ["chUp", "رشد روزانه بیش از ٪"], ["chDn", "افت روزانه بیش از ٪"]];
  var KF = {}; KINDS.forEach(function (k) { KF[k[0]] = k[1]; });
  function rules() { var a = FX.store.get("alerts", []); return Array.isArray(a) ? a : []; }
  function logs() { var a = FX.store.get("alertLog", []); return Array.isArray(a) ? a : []; }
  /* bubble metric of an asset (percent) */
  function bubble(a) { if (!a) return null; if (a.type === "cert") return a.bi; if (a.type === "fund") return a.tot; return null; }
  /* pure: does rule r fire for asset a? returns observed value or null */
  function test(r, a) {
    if (!a || !r) return null; var v;
    switch (r.k) {
      case "above": v = a.type === "crypto" && FX.ok(a.usdPrice) && r.usd ? a.usdPrice : a.price; return FX.ok(v) && v >= r.v ? v : null;
      case "below": v = a.type === "crypto" && FX.ok(a.usdPrice) && r.usd ? a.usdPrice : a.price; return FX.ok(v) && v <= r.v ? v : null;
      case "bubBelow": v = bubble(a); return FX.ok(v) && v <= r.v ? v : null;
      case "bubAbove": v = bubble(a); return FX.ok(v) && v >= r.v ? v : null;
      case "chUp": v = a.ch; return FX.ok(v) && v >= Math.abs(r.v) ? v : null;
      case "chDn": v = a.ch; return FX.ok(v) && v <= -Math.abs(r.v) ? v : null;
    } return null;
  }
  function check(find) {
    find = find || FX.find; var rs = rules(), fired = [], changed = false;
    rs.forEach(function (r) { if (!r.on) return; var a = find(r.id); var v = test(r, a); if (v == null) return;
      r.on = false; r.hit = Date.now(); changed = true; fired.push({ t: Date.now(), id: r.id, name: a.name, k: r.k, v: r.v, obs: v }); });
    if (changed) {
      FX.store.set("alerts", rs); var L = fired.concat(logs()).slice(0, 100); FX.store.set("alertLog", L);
      fired.forEach(function (f) { var m = "هشدار: " + f.name + " — " + KF[f.k] + " " + FX.num(f.v) + " (اکنون " + FX.num(f.obs) + ")"; FX.toast(m.replace(/[\u2066\u2069]/g, ""));
        try { if (window.Notification && Notification.permission === "granted") new Notification("هشدار بازار", { body: m.replace(/[\u2066\u2069]/g, ""), lang: "fa", dir: "rtl" }); } catch (e) {} });
    }
    return fired;
  }
  document.addEventListener("tick", function () { try { if (rules().some(function (r) { return r.on; })) check(); } catch (e) {} });
  function render(el) {
    var rs = rules(), L = logs();
    var h = '<div class="fx-grid2"><label class="fx-f fx-wide"><span>نماد</span><select id="fxaA">' + FX.assetOptions(function (a) { return a.type !== "cash" && a.type !== "dep"; }) + "</select></label>" +
      FX.select("fxaK", "شرط", KINDS, "below") + FX.field("fxaV", "مقدار (تومان یا ٪)", "") +
      '</div><label class="fx-chk"><input type="checkbox" id="fxaUsd"> برای رمزارز، قیمت به دلار</label><div class="fx-row2"><button class="fx-btn fx-pri" id="fxaAdd">افزودن هشدار</button>' +
      (window.Notification && Notification.permission !== "granted" ? '<button class="fx-btn" id="fxaN">فعال‌سازی اعلان مرورگر</button>' : "") + '</div><p class="fx-note" id="fxaMsg">فقط داخل همین صفحه و فقط وقتی باز است، با هر به‌روزرسانی داده بررسی می‌شود؛ اعلان پس‌زمینه یا پیامک وجود ندارد. هر هشدار یک‌بار فعال می‌شود و می‌توانی دوباره مسلحش کنی. هشدارها فقط در مرورگر خودت ذخیره می‌شوند.</p>';
    h += "<h4>هشدارهای من</h4>" + (rs.length ? '<div class="fx-list">' + rs.map(function (r, i) {
      var a = FX.find(r.id), cur = r.k === "bubBelow" || r.k === "bubAbove" ? bubble(a) : r.k === "chUp" || r.k === "chDn" ? (a && a.ch) : (a ? (r.usd && FX.ok(a.usdPrice) ? a.usdPrice : a.price) : null);
      var pctK = /bub|ch/.test(r.k);
      return '<div class="fx-line"><span class="fx-nm">' + FX.esc(a ? a.name : r.id) + '<small class="mut">' + KF[r.k] + " " + (pctK ? FX.pc(r.v) : FX.num(r.v) + (r.usd ? " $" : "")) + " · اکنون " + (pctK ? FX.pc(cur) : FX.num(cur)) + '</small></span><span class="fx-st ' + (r.on ? "on" : "off") + '">' + (r.on ? "منتظر" : "فعال شد") + '</span>' +
        (r.on ? "" : '<button class="fx-btn fx-sm" data-arm="' + i + '">دوباره</button>') + '<button class="fx-btn fx-sm fx-danger" data-rm="' + i + '" aria-label="حذف">✕</button></div>';
    }).join("") + "</div>" : '<p class="fx-na">هنوز هشداری نساخته‌ای.</p>');
    h += "<h4>تاریخچه فعال‌شده‌ها</h4>" + (L.length ? '<div class="fx-list">' + L.slice(0, 20).map(function (f) { return '<div class="fx-line"><span class="fx-nm">' + FX.esc(f.name) + '<small class="mut">' + KF[f.k] + " " + (/bub|ch/.test(f.k) ? FX.pc(f.v) : FX.num(f.v)) + " · مقدار " + (/bub|ch/.test(f.k) ? FX.pc(f.obs) : FX.num(f.obs)) + '</small></span><small class="mut">' + FX.tehTime(f.t) + "</small></div>"; }).join("") + '</div><button class="fx-btn fx-sm" id="fxaClr">پاک کردن تاریخچه</button>' : '<p class="fx-na">چیزی فعال نشده.</p>');
    el.innerHTML = h;
    var $ = function (s) { return el.querySelector(s); };
    $("#fxaAdd").onclick = function () { var v = FX.pnum($("#fxaV").value); if (v == null) { $("#fxaMsg").textContent = "مقدار را وارد کن."; return; }
      var r = { id: $("#fxaA").value, k: $("#fxaK").value, v: v, usd: $("#fxaUsd").checked, on: true, at: Date.now() };
      var a = rules(); a.push(r); FX.store.set("alerts", a); check(); render(el); };
    if ($("#fxaN")) $("#fxaN").onclick = function () { try { Notification.requestPermission().then(function () { render(el); }); } catch (e) {} };
    [].forEach.call(el.querySelectorAll("[data-rm]"), function (b) { b.onclick = function () { var a = rules(); a.splice(+b.dataset.rm, 1); FX.store.set("alerts", a); render(el); }; });
    [].forEach.call(el.querySelectorAll("[data-arm]"), function (b) { b.onclick = function () { var a = rules(); a[+b.dataset.arm].on = true; FX.store.set("alerts", a); check(); render(el); }; });
    if ($("#fxaClr")) $("#fxaClr").onclick = function () { FX.store.set("alertLog", []); render(el); };
  }
  function recent(ms) { var t = Date.now() - (ms || 864e5); return logs().filter(function (f) { return f.t >= t; }); }
  FX.add({ id: "alerts", ic: "🔔", n: "هشدارها", d: "قیمت، حباب و درصد تغییر روی هر نماد", render: render, test: test, check: check, recent: recent, bubble: bubble });
})();
