/* features/index_features.js — registers the «ویژه‌ها» tab (hub of 10 features) at runtime.
   Does not modify core files: pushes into TABS / TAB_ORDER / R (top-level consts of tabs1.js / tabs2.js),
   adds its own #tabs button and fills its card through ROMON_HOOKS. Load after f_core.js and f_*.js. */
(function () {
  "use strict";
  var W = window, D = document, FX = W.FX; if (!FX || W.FXHub) return;
  var TAB = "fx", TITLE = "ابزارها", AFTER = "dash";
  var ORDER = ["brief", "port", "calc", "conv", "cmp", "alerts", "gold", "whatif", "heat", "bubble", "journal", "health"];
  var RR = (typeof R !== "undefined" && R) || W.R;
  try { if (typeof TABS !== "undefined" && !TABS.some(function (t) { return t[0] === TAB; })) { var gi = -1; TABS.forEach(function (t, i) { if (t[0] === AFTER) gi = i; }); TABS.splice(gi + 1, 0, [TAB, TITLE]); } } catch (e) {}
  try { if (typeof TAB_ORDER !== "undefined" && TAB_ORDER.indexOf(TAB) < 0) TAB_ORDER.splice(TAB_ORDER.indexOf(AFTER) + 1, 0, TAB); } catch (e) {}
  try { if (typeof FEAT !== "undefined") ORDER.forEach(function (id) { var f = FX.reg[id]; if (f) { var s = "ابزارها: " + f.n + " — " + f.d; if (FEAT.indexOf(s) < 0) FEAT.push(s); } }); } catch (e) {}
  if (RR) RR[TAB] = function () { return '<section class="card fx-host" id="fxHost"><div id="fxRoot" class="fx-root" data-keep></div></section>'; };
  function ensureBtn() {
    var bar = D.getElementById("tabs"); if (!bar || bar.querySelector('[data-tab="' + TAB + '"]')) return;
    var b = D.createElement("button"); b.dataset.tab = TAB; b.textContent = TITLE;
    var ref = bar.querySelector('[data-tab="' + AFTER + '"]'); bar.insertBefore(b, ref ? ref.nextSibling : bar.firstChild);
    b.onclick = function () { W.S.tab = TAB; [].forEach.call(bar.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b); }); W.scrollTo(0, 0); if (typeof render === "function") render(); };
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(ensureBtn, 0); }); else ensureBtn();
  /* bar may be rebuilt by orderTabBar at boot — re-ensure then */
  (W.ROMON_HOOKS = W.ROMON_HOOKS || []).push(function (t, el) { if (t === "boot") ensureBtn(); if (t === TAB) mount(el); });

  var H = { cur: null, at: 0 };
  function openDetails(root) { var o = []; [].forEach.call(root.querySelectorAll("details"), function (d, i) { if (d.open) o.push(i); }); return o; }
  function restoreDetails(root, o) { var ds = root.querySelectorAll("details"); o.forEach(function (i) { if (ds[i]) ds[i].open = true; }); }
  function hubHTML() {
    var b = FX.reg.brief;
    return '<div class="fx-hub"><div class="fx-hero"><h3>ابزارها و ماشین‌حساب‌ها</h3><p class="mut">ابزارهای محاسبه روی داده‌های همین برنامه؛ هر عدد منبع و وضعیت تازگی خودش را دارد</p></div>' +
      (b ? '<div class="fx-brief" id="fxBrief">' + b.html() + "</div>" : "") +
      '<div class="fx-tiles">' + ORDER.map(function (id, i) { var f = FX.reg[id]; if (!f) return ""; return '<button class="fx-tl" data-open="' + id + '"><span class="fx-ic" aria-hidden="true">' + f.ic + '</span><b>' + f.n + "</b><small>" + f.d + '</small><i class="fx-no">' + FX.faD(i + 1) + "</i></button>"; }).join("") + "</div></div>";
  }
  function bindHub(root) { [].forEach.call(root.querySelectorAll("[data-open]"), function (b) { b.onclick = function () { open(b.dataset.open); }; }); }
  function paint(root, keep) {
    if (!root) return; var od = keep ? openDetails(root) : [];
    if (!H.cur || !FX.reg[H.cur]) { root.innerHTML = hubHTML(); bindHub(root); }
    else {
      var f = FX.reg[H.cur];
      root.innerHTML = '<div class="fx-top"><button class="fx-back" id="fxBack" aria-label="بازگشت به فهرست ابزارها">→ همهٔ ابزارها</button><h3><span aria-hidden="true">' + f.ic + "</span> " + f.n + '</h3></div><div class="fx-body" id="fxBody"></div>';
      root.querySelector("#fxBack").onclick = function () { open(null); };
      try { f.render(root.querySelector("#fxBody")); } catch (e) { console.error(e); root.querySelector("#fxBody").innerHTML = '<p class="fx-na">' + FX.NA + "</p>"; }
    }
    if (keep) restoreDetails(root, od);
    H.at = Date.now();
  }
  function mount(el) { var root = (el || D).querySelector ? D.getElementById("fxRoot") : null; if (root) paint(root); }
  function open(id) { H.cur = id || null; var root = D.getElementById("fxRoot"); if (root) { paint(root); try { (root.closest(".card") || root).scrollIntoView({ block: "start" }); } catch (e) {} W.scrollTo(0, 0); } }
  /* live refresh: read-only views repaint on data ticks (throttled, keeps expanded rows, never while typing) */
  var LIVE = { hub: 1, gold: 1, heat: 1, bubble: 1, port: 1, health: 1, brief: 1 };
  D.addEventListener("tick", function () {
    if (!W.S || W.S.tab !== TAB) return; var root = D.getElementById("fxRoot"); if (!root) return;
    var ae = D.activeElement; if (ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.nodeName) && root.contains(ae)) return;
    if (Date.now() - H.at < 15000) return; if (!LIVE[H.cur || "hub"]) return;
    if (H.cur === "port" && root.querySelector(".fx-set[open]")) return;
    paint(root, true);
  });
  W.FXHub = { open: open, paint: function () { var r = D.getElementById("fxRoot"); if (r) paint(r, true); }, state: H, ORDER: ORDER, TAB: TAB };
})();
