/* m_daily.js — tab «تحلیل روز» (daily market analysis, educational).
   Data: window.DAILY from daily_data.js, baked sandbox-side by tools/gen_daily.py (t.me/s/pishrafte2h + roseoj.com).
   The browser never fetches those sources (blocked in Iran). Everything here is educational — not buy/sell advice.
   Sections: خلاصه امروز · معاملات بلوکی · سیگنال‌ها (آموزشی) · آموزش · منابع.
   Registers TABS/TAB_ORDER entry right after "ta", R.daily returns the whole card (static per data file; root has data-keep).
   Test hook: window.RDaily = {model, signals, lessons, html, nf}. */
(function () {
  "use strict";
  var W = window, D = document;
  var TAB = "daily", TITLE = "تحلیل روز";
  var DISC = "آموزشی — توصیه خرید/فروش نیست";
  var ATTR = "برگرفته از مجموعه آموزشی رز";
  var VID = "https://youtu.be/L9GQNwxOb2k";
  var SITE = "https://www.roseoj.com/";
  var TG = "https://t.me/pishrafte2h";

  function warn(e) { try { console.warn("[m_daily]", e && e.message || e); } catch (_) {} }

  /* ---------- registration (same pattern as m_gfund.js) ---------- */
  var RR = (typeof R !== "undefined" && R) || W.R;
  try { if (typeof TABS !== "undefined" && !TABS.some(function (t) { return t[0] === TAB; })) { var ti = -1; TABS.forEach(function (t, i) { if (t[0] === "ta") ti = i; }); TABS.splice(ti < 0 ? TABS.length : ti + 1, 0, [TAB, TITLE]); } } catch (e) { warn(e); }
  try { if (typeof TAB_ORDER !== "undefined" && TAB_ORDER.indexOf(TAB) < 0) { var oi = TAB_ORDER.indexOf("ta"); TAB_ORDER.splice(oi < 0 ? TAB_ORDER.length : oi + 1, 0, TAB); } } catch (e) { warn(e); }
  try { if (typeof FEAT !== "undefined" && FEAT.indexOf("تحلیل روز: گزارش بازار، معاملات بلوکی، سیگنال‌های آموزشی") < 0) FEAT.push("تحلیل روز: گزارش بازار، معاملات بلوکی، سیگنال‌های آموزشی"); } catch (e) { warn(e); }
  function ensureBtn() {
    var bar = D.getElementById("tabs"); if (!bar || bar.querySelector('[data-tab="' + TAB + '"]')) return;
    var b = D.createElement("button"); b.dataset.tab = TAB; b.textContent = TITLE;
    var ref = bar.querySelector('[data-tab="ta"]'); bar.insertBefore(b, ref ? ref.nextSibling : null);
    b.onclick = function () { W.S.tab = TAB; [].forEach.call(bar.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b); }); W.scrollTo(0, 0); if (typeof render === "function") render(); };
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(ensureBtn, 0); }); else setTimeout(ensureBtn, 0);

  /* ---------- formatting ---------- */
  function en() { return !!(W.S && W.S.en); }
  function fd(s) { s = String(s); return en() ? s : s.replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function nf(n, dec) {
    if (n == null || !isFinite(n)) return "—";
    dec = dec || 0; var a = Math.abs(n), s = a.toFixed(dec).split("."), i = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "\u2066" + fd((n < 0 ? "−" : "") + i + (s[1] ? "." + s[1] : "")) + "\u2069";
  }
  function sg(n, dec) { if (n == null || !isFinite(n)) return "—"; var v = nf(n, dec); return n > 0 ? "\u2066+" + v.slice(1) : v; }
  function pc(n, dec) { return n == null || !isFinite(n) ? "—" : sg(n, dec == null ? 2 : dec).replace(/\u2069$/, "٪\u2069"); }
  function cls(n) { return n > 0 ? "up" : n < 0 ? "dn" : "fl"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function jd(d) { if (!d) return ""; var p = String(d).split("/"); var M = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]; return p.length === 3 ? fd(+p[2]) + " " + M[+p[1] - 1] : fd(d); }
  function a(u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + "</a>"; }
  function normInd(s) { return String(s || "").replace(/\u200c/g, " ").replace(/^صنعت\s*/, "").replace(/\s+های\s+/g, " ").replace(/\s+/g, " ").trim(); }

  /* ---------- model ---------- */
  function model(DY) {
    DY = DY || W.DAILY;
    var days = (DY && DY.days || []).filter(function (d) { return d && d.rep && isFinite(d.rep.idx); });
    if (!days.length) return null;
    days = days.slice().sort(function (x, y) { return x.d < y.d ? -1 : 1; });
    var L = days[days.length - 1], P = days.length > 1 ? days[days.length - 2] : null;
    return { D: DY, days: days, L: L, P: P };
  }

  /* ---------- rule-based signals (transparent, educational) ---------- */
  function signals(M) {
    if (!M) return [];
    var out = [], ds = M.days, L = M.L.rep, P = M.P && M.P.rep, n = ds.length;
    var last = function (k) { return ds.slice(-k).map(function (d) { return d.rep; }); };
    function S(o) { o.src = o.src || M.L.repUrl || TG; out.push(o); }

    // 1. breadth
    var b2 = last(2);
    if (b2.length === 2 && b2.every(function (r) { return r.breadth >= 75; })) {
      var hot = last(5).filter(function (r) { return r.breadth >= 75; }).length;
      S({ id: "breadth-hot", dir: "up", hz: "کوتاه‌مدت", t: "رالی فراگیر" + (hot >= 4 ? " — احتیاط از داغ شدن" : ""),
        rule: "درصد نمادهای مثبت ≥ ۷۵٪ در دو روز آخر" + (hot >= 4 ? " و دست‌کم ۴ روز از ۵ روز اخیر" : ""),
        ev: "نمادهای مثبت: " + b2.map(function (r) { return nf(r.breadth) + "٪"; }).join(" ← ") + (hot >= 4 ? " · " + fd(hot) + " روز از ۵ روز ≥ ۷۵٪" : ""),
        note: "وقتی بیشتر نمادها با هم مثبت‌اند، رشد فقط به چند سهم بزرگ وابسته نیست. اما چند روز پیاپی رالی بسیار فراگیر معمولاً با هیجان همراه است؛ خریدِ دنبال‌کننده در این روزها ریسک اصلاح را بالا می‌برد." });
    }
    if (P && isFinite(P.breadth) && isFinite(L.breadth) && L.breadth - P.breadth <= -20) {
      S({ id: "breadth-drop", dir: "dn", hz: "کوتاه‌مدت", t: "افت محسوس مشارکت خریداران",
        rule: "کاهش درصد نمادهای مثبت ≥ ۲۰ واحد نسبت به روز قبل",
        ev: "نمادهای مثبت: " + nf(P.breadth) + "٪ ← " + nf(L.breadth) + "٪ (" + sg(L.breadth - P.breadth) + " واحد)",
        note: "کاهش ناگهانی تعداد نمادهای مثبت پس از روزهای داغ، اولین نشانهٔ خستگی تقاضاست. به‌تنهایی به معنی برگشت روند نیست؛ ادامهٔ آن در روزهای بعد مهم است." });
    } else if (isFinite(L.breadth) && L.breadth < 40) {
      S({ id: "breadth-weak", dir: "dn", hz: "کوتاه‌مدت", t: "اکثریت نمادها منفی", rule: "درصد نمادهای مثبت < ۴۰٪", ev: "نمادهای مثبت امروز: " + nf(L.breadth) + "٪",
        note: "وقتی بیش از نیمی از بازار منفی است، حتی اگر شاخص کل مثبت باشد، فضای عمومی ضعیف است." });
    }

    // 2. index vs equal-weight divergence
    if (isFinite(L.idxCh) && isFinite(L.eqwCh)) {
      if (L.idxCh < 0 && L.eqwCh > 0) S({ id: "rotation-small", dir: "nt", hz: "کوتاه‌مدت", t: "چرخش پول به سهم‌های کوچک‌تر",
        rule: "شاخص کل منفی و شاخص هم‌وزن مثبت در همان روز",
        ev: "شاخص کل " + pc(L.idxPct) + " · هم‌وزن " + pc(L.eqwPct),
        note: "شاخص کل با وزن ارزش بازار حساب می‌شود و سهم‌های بزرگ آن را می‌کشند؛ هم‌وزن به همه یک وزن می‌دهد. واگرایی یعنی بزرگ‌ها اصلاح می‌شوند و پول به سمت کوچک‌ترها می‌رود." });
      else if (L.idxCh > 0 && L.eqwCh < 0) S({ id: "rotation-large", dir: "nt", hz: "کوتاه‌مدت", t: "رشد متمرکز در سهم‌های بزرگ",
        rule: "شاخص کل مثبت و شاخص هم‌وزن منفی در همان روز", ev: "شاخص کل " + pc(L.idxPct) + " · هم‌وزن " + pc(L.eqwPct),
        note: "رشدی که فقط چند سهم بزرگ می‌سازند شکننده‌تر است؛ بیشتر سهامداران خرد آن را در پرتفوی خود حس نمی‌کنند." });
    }
    // index streak
    var st = 0; for (var i = n - 1; i >= 0 && ds[i].rep.idxCh > 0; i--) st++;
    var sd = 0; for (var j = n - 1; j >= 0 && ds[j].rep.idxCh < 0; j--) sd++;
    var up10 = ds.filter(function (d) { return d.rep.idxCh > 0; }).length, chg = (L.idx / ds[0].rep.idx - 1) * 100;
    if (n >= 5 && up10 >= Math.ceil(n * 0.7)) S({ id: "trend-up", dir: "up", hz: "میان‌مدت", t: "روند صعودی شاخص کل در بازهٔ اخیر",
      rule: "شاخص کل دست‌کم در ۷۰٪ روزهای بازه مثبت بسته شده",
      ev: fd(up10) + " روز مثبت از " + fd(n) + " روز · تغییر شاخص از " + jd(ds[0].d) + ": " + pc(chg, 1) + (sd ? " · امروز منفی" : st ? " · " + fd(st) + " روز مثبت پیاپی" : ""),
      note: "روند را با چند روز می‌سنجیم نه یک روز. یک روز منفی در دل روند صعودی، اصلاح طبیعی است تا وقتی که عمق و تکرارش بیشتر نشود." });
    else if (n >= 5 && n - up10 >= Math.ceil(n * 0.7)) S({ id: "trend-dn", dir: "dn", hz: "میان‌مدت", t: "روند نزولی شاخص کل در بازهٔ اخیر",
      rule: "شاخص کل دست‌کم در ۷۰٪ روزهای بازه منفی بسته شده", ev: fd(n - up10) + " روز منفی از " + fd(n) + " · تغییر: " + pc(chg, 1),
      note: "در روند نزولی، مدیریت ریسک و اندازهٔ موقعیت از انتخاب سهم مهم‌تر است." });

    // 3. real-money flows by industry
    var w5 = ds.slice(-5), cin = {}, cout = {}, nameIn = {}, nameOut = {};
    w5.forEach(function (d) { var r = d.rep, k;
      if (r.inInd) { k = normInd(r.inInd); cin[k] = (cin[k] || 0) + 1; nameIn[k] = r.inInd; }
      if (r.outInd) { k = normInd(r.outInd); cout[k] = (cout[k] || 0) + 1; nameOut[k] = r.outInd; } });
    Object.keys(cin).filter(function (k) { return cin[k] >= 2; }).sort(function (x, y) { return cin[y] - cin[x]; }).forEach(function (k) {
      S({ id: "inflow-" + k, dir: "up", hz: "میان‌مدت", t: "تکرار ورود پول حقیقی به «" + nameIn[k] + "»",
        rule: "یک صنعت دست‌کم ۲ بار در ۵ روز اخیر بیشترین ورود پول حقیقی را داشته",
        ev: fd(cin[k]) + " بار از " + fd(w5.length) + " روز اخیر",
        note: "ورود پول در یک روز می‌تواند اتفاقی باشد؛ تکرار آن نشان می‌دهد سرمایه‌گذاران خرد روی این صنعت تمرکز کرده‌اند. صنعت را زیر نظر بگیر و سهم‌هایش را با تحلیل بنیادی (مثل منطق FIS) جداگانه بسنج." });
    });
    Object.keys(cout).filter(function (k) { return cout[k] >= 2; }).forEach(function (k) {
      var fixed = /درآمد ثابت/.test(k);
      S({ id: "outflow-" + k, dir: fixed ? "up" : "dn", hz: "میان‌مدت", t: fixed ? "خروج مکرر پول از صندوق‌های درآمد ثابت" : "خروج مکرر پول حقیقی از «" + nameOut[k] + "»",
        rule: "یک صنعت دست‌کم ۲ بار در ۵ روز اخیر بیشترین خروج پول حقیقی را داشته", ev: fd(cout[k]) + " بار از " + fd(w5.length) + " روز اخیر",
        note: fixed ? "پول که از صندوق‌های کم‌ریسک بیرون می‌آید معمولاً به سمت سهام و صندوق‌های پرریسک‌تر می‌رود؛ یعنی اشتهای ریسک بالا رفته. این خودش سوخت رالی است، ولی وقتی همه وارد شده باشند سوخت تازه کم می‌شود."
          : "خروج پیاپی از یک صنعت یعنی سرمایه‌گذاران خرد در حال سبک کردن آن‌اند؛ قبل از خرید در این صنعت دلیل را بررسی کن." });
    });

    // 4. market dollar value vs history band
    var us = ds.map(function (d) { return d.rep.usdB; }).filter(isFinite);
    if (isFinite(L.usdB) && us.length) {
      var mn = Math.min.apply(null, us), mx = Math.max.apply(null, us), du = (L.usdB / us[0] - 1) * 100;
      var top = L.usdB >= 118, low = L.usdB <= 105;
      S({ id: "usd-value", dir: top ? "nt" : low ? "up" : du > 0 ? "up" : "dn", hz: "بلندمدت",
        t: top ? "ارزش دلاری بازار در سقف محدودهٔ مرجع" : low ? "ارزش دلاری بازار در کف بازهٔ اخیر" : "ارزش دلاری بازار در محدودهٔ مرجع",
        rule: "مقایسهٔ ارزش دلاری کل بازار با محدودهٔ مرجع ۱۱۳ تا ۱۱۸ میلیارد دلار (اعداد گزارش‌های اخیر کانال)",
        ev: "امروز " + nf(L.usdB) + " میلیارد دلار · بازهٔ " + fd(us.length) + " روز: " + nf(mn) + " تا " + nf(mx) + " · تغییر " + pc(du, 1),
        note: "ارزش دلاری، ارزش کل بازار تقسیم بر نرخ دلار آزاد است و اثر تورم ریالی را حذف می‌کند. مقایسهٔ آن با سقف‌ها و کف‌های تاریخی کمک می‌کند بفهمی بازار نسبت به گذشته گران است یا ارزان؛ این معیار بلندمدت است، نه نقطهٔ ورود روزانه." });
    }
    // 5. trade value vs average
    var tv = ds.map(function (d) { return d.rep.tradeB; }).filter(isFinite);
    if (isFinite(L.tradeB) && tv.length >= 3) {
      var av = tv.reduce(function (s, x) { return s + x; }, 0) / tv.length, dv = (L.tradeB / av - 1) * 100;
      if (Math.abs(dv) >= 15) S({ id: "liquidity", dir: dv > 0 ? "up" : "dn", hz: "کوتاه‌مدت", t: dv > 0 ? "ارزش معاملات بالاتر از میانگین" : "ارزش معاملات پایین‌تر از میانگین",
        rule: "اختلاف ارزش معاملات امروز با میانگین بازه ≥ ۱۵٪", ev: "امروز " + nf(L.tradeB) + " · میانگین " + nf(av) + " میلیارد تومان (" + pc(dv, 0) + ")",
        note: "حرکت شاخص با ارزش معاملات بالا معتبرتر است؛ رشد با نقدینگی کم زودتر از نفس می‌افتد." });
    }
    // 6. block trades
    var Lb = M.L.blk;
    if (Lb) {
      if (Lb.gap) S({ id: "block-gap", dir: "nt", hz: "کوتاه‌مدت", t: "نماد زیر نظر: " + fd(Lb.gap), src: M.L.blkUrl || TG,
        rule: "بیشترین اختلاف قیمت بلوک با نماد اصلی در معاملات بلوکی امروز",
        ev: "بیشترین اختلاف: " + fd(Lb.gap) + (Lb.val ? " · بیشترین ارزش بلوک: " + fd(Lb.val.s) + " (" + nf(Lb.val.b) + " میلیارد تومان)" : ""),
        note: "وقتی بلوکی با فاصلهٔ زیاد از قیمت تابلو جابه‌جا می‌شود، یک خریدار یا فروشندهٔ بزرگ قیمت دیگری برای سهم قائل است. جهت فاصله (بالاتر یا پایین‌تر از تابلو) را در سایت بورس ببین؛ این فقط دلیلی برای بررسی است، نه سیگنال خرید." });
      var bv = ds.map(function (d) { return d.blk && d.blk.valB; }).filter(isFinite);
      if (isFinite(Lb.valB) && bv.length >= 3) { var bav = bv.reduce(function (s, x) { return s + x; }, 0) / bv.length;
        if (Lb.valB >= 1.5 * bav) S({ id: "block-heavy", dir: "nt", hz: "کوتاه‌مدت", t: "معاملات بلوکی سنگین", src: M.L.blkUrl || TG, rule: "ارزش بلوکی امروز ≥ ۱٫۵ برابر میانگین بازه",
          ev: nf(Lb.valB) + " در برابر میانگین " + nf(bav) + " میلیارد تومان", note: "جابه‌جایی‌های بزرگ بلوکی یعنی سهامداران عمده در حال تغییر موقعیت‌اند." }); }
    }
    // 7. cross-reference: our own gold-certificate bubble (if the certificate module is loaded)
    try {
      var g = W.CERT2 && W.CERT2.byKey && W.CERT2.byKey("gold");
      if (g && isFinite(g.bi)) S({ id: "gold-bubble", dir: g.bi > 5 ? "dn" : g.bi < -2 ? "up" : "nt", hz: "کوتاه‌مدت", src: "#cert",
        t: "حباب ذاتی گواهی شمش طلا (دادهٔ خود جعبه‌ابزار)", rule: "حباب ذاتی > ۵٪ = گران نسبت به انس جهانی؛ < −۲٪ = زیر ارزش ذاتی",
        ev: "حباب ذاتی گواهی شمش: " + pc(g.bi, 1),
        note: "گزارش «جامع طلا و نقره» کانال را کنار حباب‌های تب گواهی سپرده بگذار: حباب بالا یعنی بخشی از قیمت به انتظار دلار گران‌تر بستگی دارد، نه به انس." });
    } catch (e) { warn(e); }
    return out;
  }

  /* ---------- lessons (our own words; video + channel + site) ---------- */
  var LESSONS = [
    { t: "ارزش دلاری بازار", s: "ارزش کل بازار ÷ نرخ دلار آزاد؛ دماسنج گرانی یا ارزانی بلندمدت بازار.", u: "https://t.me/pishrafte2h/23540", us: "کانال تلگرام",
      b: "ارزش ریالی بازار با تورم همیشه بزرگ‌تر می‌شود و برای مقایسه با سال‌های قبل گمراه‌کننده است. وقتی آن را به دلار حساب کنیم، می‌شود سقف‌ها و کف‌های چندساله را کنار هم گذاشت. کانال این نمودار را از ۱۳۹۹ تا امروز منتشر می‌کند؛ عدد امروز را با همان تاریخچه بسنج، نه با دیروز." },
    { t: "درصد نمادهای مثبت (پهنای بازار)", s: "چند درصد سهم‌ها مثبت بسته شدند؛ کیفیت رشد را نشان می‌دهد.", u: TG, us: "کانال تلگرام",
      b: "شاخص می‌تواند با رشد چند سهم بزرگ بالا برود در حالی که بیشتر بازار منفی است. پهنای بالا یعنی رشد همگانی؛ پهنای خیلی بالا و پیاپی یعنی هیجان. افت تند پهنا بعد از روزهای داغ، هشدار زودهنگام است." },
    { t: "شاخص کل در برابر شاخص هم‌وزن", s: "وزن بر اساس ارزش بازار در برابر وزن برابر؛ واگرایی یعنی چرخش پول.", u: TG, us: "کانال تلگرام",
      b: "شاخص کل را چند غول (فلزات، پتروشیمی، بانک) می‌کشند. شاخص هم‌وزن به هر شرکت یک سهم برابر می‌دهد و حال سهم‌های کوچک و متوسط را بهتر نشان می‌دهد. اگر یکی بالا و دیگری پایین برود، پول بین بزرگ‌ها و کوچک‌ها جابه‌جا شده است." },
    { t: "ورود و خروج پول حقیقی", s: "خرید و فروش اشخاص (حقیقی) در برابر نهادها (حقوقی)، به تفکیک صنعت.", u: TG, us: "کانال تلگرام",
      b: "وقتی خرید حقیقی‌ها در یک صنعت از فروششان بیشتر باشد، پول حقیقی وارد شده است. یک روز ورود معنای زیادی ندارد؛ تکرار چندروزه نشان‌دهندهٔ تمرکز بازار است. خروج پیاپی از صندوق‌های درآمد ثابت یعنی سرمایه از کم‌ریسک به پرریسک می‌رود." },
    { t: "معاملات بلوکی", s: "جابه‌جایی‌های عمده با توافق خریدار و فروشنده؛ نمادهایی که به «۲» ختم می‌شوند.", u: TG, us: "کانال تلگرام",
      b: "بلوک‌ها معمولاً بین سهامداران بزرگ معامله می‌شوند. سه عدد مهم است: ارزش کل بلوک‌ها، بزرگ‌ترین بلوک، و بیشترین فاصلهٔ قیمت بلوک با تابلو. فاصلهٔ زیاد یعنی خریدار بزرگ ارزش دیگری برای سهم قائل است؛ دلیلی برای بررسی، نه خریدِ کورکورانه." },
    { t: "ارزش معاملات و نقدینگی", s: "حرکت شاخص با حجم پول پشتش معتبر می‌شود.", u: TG, us: "کانال تلگرام",
      b: "ارزش معاملات نشان می‌دهد چقدر پول در بازار دست‌به‌دست شده است. رشد با ارزش معاملات رو به افزایش پایدارتر است؛ رشد با بازار کم‌حجم ممکن است با اولین فروش بزرگ برگردد. گروه‌های پیشرو در ارزش معاملات، جایی هستند که پول امروز آن‌جاست." },
    { t: "ایدهٔ FIS: امتیازدهی بنیادی", s: "قبل از خرید، شرکت را با چند متغیر بنیادی نمره بده، نه با شایعه.", u: "https://www.roseoj.com/product/introduction-to-fis", us: "سایت رز — دورهٔ مقدماتی رایگان FIS",
      b: "روش FIS مجموعهٔ رز یک سیستم امتیازدهی بنیادی است که شرکت را با چند متغیر (طبق معرفی سایت، ۱۱ متغیر) می‌سنجد. ایدهٔ کلی: به‌جای یک دلیل، چند معیار مستقل مثل سودآوری، ارزش‌گذاری و چشم‌انداز صنعت را جمع بزن. جزئیات روش در دوره‌های خودشان است و این‌جا بازتولید نمی‌شود." },
    { t: "خودت را با گذشتهٔ خودت مقایسه کن", s: "معیار پیشرفت، پرتفوی دیروز توست، نه سود دیگران.", u: VID, us: "ویدیو قانون گلدون (قسمت دوم)",
      b: "در ویدیو، اولین قانون این است که مقایسه با دیگران ممنوع است و مقایسه با گذشتهٔ خود، خط‌کش درستی است. در سرمایه‌گذاری هم مقایسهٔ بازده با دوست یا کانال دیگر به تصمیم‌های هیجانی می‌رسد؛ بازده را با برنامه و عملکرد قبلی خودت بسنج." },
    { t: "خاکت را پیدا کن", s: "هر گیاه خاک خودش را دارد؛ سبک سرمایه‌گذاری هم باید به تو بخورد.", u: VID, us: "ویدیو قانون گلدون (قسمت دوم)",
      b: "خاکی که برای یک گل عالی است برای کاکتوس کشنده است. اینکه کسی با نوسان‌گیری روزانه موفق شده، به این معنی نیست که آن سبک خاک تو است. بازار و روشی را انتخاب کن که با زمان، روحیه و دانشت جور باشد؛ کپی کردن موفقیت دیگران انتخاب خاک اشتباه است." },
    { t: "گلدان بزرگ‌تر، خاک بیشتر", s: "قبل از بزرگ کردن سرمایه، دانش و مهارت اضافه کن.", u: VID, us: "ویدیو قانون گلدون (قسمت دوم)",
      b: "گیاه برای رفتن به گلدان بزرگ‌تر به خاک بیشتر نیاز دارد. در بازار هم افزایش حجم معامله بدون افزایش دانش و تجربه، ریسک را بیشتر از سود بالا می‌برد. تغییر را آرام انجام بده تا ریشه آسیب نبیند؛ کل سبد را یک‌باره جابه‌جا نکن." },
    { t: "صبر یا خاک اشتباه؟", s: "روی فرایند قضاوت کن نه یک نتیجه؛ اشتباه را زود ببند.", u: VID, us: "ویدیو قانون گلدون (قسمت دوم)",
      b: "ویدیو می‌گوید هرچه زودتر بفهمی خاک اشتباه است، دستاورد بزرگ‌تر است. در معامله یعنی حد ضرر از پیش تعیین‌شده: اگر دلیل خرید از بین رفته، ماندن صبر نیست، لجبازی است. اما اگر دلیل سر جایش است، نوسان کوتاه‌مدت دلیل فروش نیست." },
    { t: "سیگنال آموزشی یعنی چه؟", s: "قاعده‌های این صفحه ابزار یادگیری‌اند، نه دستور خرید و فروش.", u: SITE, us: "مجموعه آموزشی رز",
      b: "هر سیگنال این تب از یک قاعدهٔ ساده و شفاف روی اعداد گزارش روزانه ساخته شده و قاعده‌اش کنارش نوشته شده است. هدف این است که یاد بگیری کدام عددها را دنبال کنی. تصمیم نهایی را با تحلیل خودت و مدیریت سرمایه بگیر (تب «مدیریت سرمایه»)." }
  ];

  /* ---------- rendering ---------- */
  function spark(vals, w, h) {
    vals = vals.filter(isFinite); if (vals.length < 2) return "";
    w = w || 120; h = h || 26; var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), r = mx - mn || 1;
    var pts = vals.map(function (v, i) { return [(i / (vals.length - 1)) * (w - 4) + 2, h - 3 - ((v - mn) / r) * (h - 6)]; });
    var c = vals[vals.length - 1] >= vals[0] ? "var(--up)" : "var(--dn)", lp = pts[pts.length - 1];
    // RTL page, but time runs left→right like every chart in the toolbox
    return '<svg class="dy-sp" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' + c + '" stroke-width="1.6" stroke-linejoin="round" points="' +
      pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '"/><circle cx="' + lp[0].toFixed(1) + '" cy="' + lp[1].toFixed(1) + '" r="2.4" fill="' + c + '"/></svg>';
  }
  function row(label, val, ch, chCls, more, open) {
    return '<div class="dy-r' + (more ? " dy-x" : "") + (open ? " open" : "") + '"' + (more ? ' role="button" tabindex="0" aria-expanded="' + !!open + '"' : "") + '><span class="dy-l">' + label + (more ? '<i class="dy-car">‹</i>' : "") +
      '</span><span class="dy-v">' + val + '</span><span class="dy-c ' + (chCls || "") + '">' + (ch || "") + "</span></div>" + (more ? '<div class="dy-more">' + more + "</div>" : "");
  }
  function badge(d) { var m = { up: ["صعودی", "up"], dn: ["نزولی", "dn"], nt: ["خنثی", "fl"] }[d] || ["خنثی", "fl"]; return '<b class="dy-bd ' + m[1] + '">' + m[0] + "</b>"; }

  function secSummary(M) {
    var L = M.L.rep, P = M.P && M.P.rep, ds = M.days;
    var col = function (k) { return ds.map(function (d) { return d.rep[k]; }); };
    var trendRow = function (lab, k, unit, dec) { var v = col(k).filter(isFinite); if (v.length < 2) return "";
      return '<div class="dy-tr"><span class="dy-l">' + lab + '</span>' + spark(v) + '<span class="dy-mm">' + nf(Math.min.apply(null, v), dec) + " تا " + nf(Math.max.apply(null, v), dec) + (unit ? unit : "") + "</span></div>"; };
    var dUsd = P && isFinite(P.usdB) ? L.usdB - P.usdB : null, dTr = P && isFinite(P.tradeB) ? (L.tradeB / P.tradeB - 1) * 100 : null;
    var bc = L.breadth >= 50 ? "up" : "dn";
    var g = (L.groups || []), gmax = Math.max.apply(null, g.map(function (x) { return x.v; }).concat([1]));
    var h = '<div class="dy-tbl">' +
      '<div class="dy-r dy-h"><span class="dy-l">شاخص</span><span class="dy-v">مقدار</span><span class="dy-c">تغییر</span></div>' +
      row("شاخص کل", nf(L.idx), sg(L.idxCh) + "<small>" + pc(L.idxPct) + "</small>", cls(L.idxCh), "شاخص کل بورس تهران با وزن ارزش بازار؛ " + (L.idxCh < 0 ? "امروز منفی بسته شد." : "امروز مثبت بسته شد.") + " بازهٔ " + fd(ds.length) + " روز: " + nf(ds[0].rep.idx) + " ← " + nf(L.idx)) +
      row("شاخص هم‌وزن", nf(L.eqw), sg(L.eqwCh) + "<small>" + pc(L.eqwPct) + "</small>", cls(L.eqwCh), "هر شرکت با وزن برابر؛ حال سهم‌های کوچک و متوسط." + (L.idxCh < 0 && L.eqwCh > 0 ? " امروز برخلاف شاخص کل مثبت بود." : "")) +
      row("درصد نمادهای مثبت", '<span class="' + bc + '">' + nf(L.breadth) + "٪</span>", P ? sg(L.breadth - P.breadth) + "<small>واحد</small>" : "", P ? cls(L.breadth - P.breadth) : "",
        '<div class="dy-bar"><i class="' + bc + '" style="width:' + Math.max(0, Math.min(100, L.breadth)) + '%"></i></div>بالای ۵۰٪ یعنی بیشتر نمادها مثبت بسته شده‌اند.') +
      row("ارزش دلاری بازار", nf(L.usdB) + "<small>میلیارد $</small>", dUsd == null ? "" : sg(dUsd) + "<small>میلیارد $</small>", cls(dUsd), "ارزش کل بورس و فرابورس به دلار آزاد. محدودهٔ مرجع اخیر: ۱۱۳ تا ۱۱۸ میلیارد دلار.") +
      row("ارزش معاملات", nf(L.tradeB) + "<small>میلیارد ت</small>", dTr == null ? "" : pc(dTr, 1), cls(dTr), "کل ارزش معاملات بازار (میلیارد تومان)، تغییر نسبت به روز معاملاتی قبل.") +
      '<div class="dy-r"><span class="dy-l">بیشترین ورود پول حقیقی</span><span class="dy-w up">' + esc(L.inInd || "—") + "</span></div>" +
      '<div class="dy-r"><span class="dy-l">بیشترین خروج پول حقیقی</span><span class="dy-w dn">' + esc(L.outInd || "—") + "</span></div>" +
      "</div>";
    if (g.length) h += '<h4 class="dy-h4">گروه‌های پیشرو در ارزش معاملات <small>میلیارد تومان</small></h4><div class="dy-tbl">' + g.map(function (x, i) {
      return '<div class="dy-r dy-g"><span class="dy-l">' + fd(i + 1) + ". " + esc(x.n) + '</span><span class="dy-gb"><i style="width:' + (x.v / gmax * 100).toFixed(0) + '%"></i></span><span class="dy-v">' + nf(x.v) + "</span></div>"; }).join("") + "</div>";
    h += '<h4 class="dy-h4">روند ' + fd(ds.length) + " روز معاملاتی <small>" + jd(ds[0].d) + " تا " + jd(M.L.d) + '</small></h4><p class="dy-src" style="margin:-2px 2px 6px">کمینه تا بیشینهٔ بازه · ارزش دلاری به میلیارد دلار، ارزش معاملات به میلیارد تومان</p><div class="dy-tbl">' +
      trendRow("شاخص کل", "idx") + trendRow("نمادهای مثبت", "breadth", "٪") + trendRow("ارزش دلاری", "usdB", "") + trendRow("ارزش معاملات", "tradeB", "") + "</div>";
    h += '<p class="dy-src">گزارش ' + jd(M.L.d) + " · " + a(M.L.repUrl || TG, "پست گزارش بازار") + "</p>";
    return h;
  }
  function secBlock(M) {
    var rows = M.days.filter(function (d) { return d.blk; }).slice().reverse();
    if (!rows.length) return '<p class="mut">گزارش معاملات بلوکی در داده‌ها نیست.</p>';
    return '<div class="dy-tbl dy-blk"><div class="dy-r dy-h"><span class="dy-l">روز</span><span class="dy-v">ارزش کل <small>میلیارد ت</small></span><span class="dy-c">بزرگ‌ترین بلوک <small>میلیارد ت</small></span></div>' +
      rows.map(function (d, i) { var b = d.blk;
        var more = '<div class="dy-kv"><span>بیشترین اختلاف قیمت بلوک و نماد اصلی</span><b><bdi>' + esc(fd(b.gap || "—")) + "</bdi></b></div>" +
          '<div class="dy-kv"><span>بیشترین حجم بلوک</span><b>' + (b.vol ? "<i>" + esc(fd(b.vol.s)) + "</i><i>" + nf(b.vol.m) + " میلیون سهم</i>" : "—") + "</b></div>" +
          '<div class="dy-kv"><span>بیشترین ارزش بلوک</span><b>' + (b.val ? "<i>" + esc(fd(b.val.s)) + "</i><i>" + nf(b.val.b) + " میلیارد ت</i>" : "—") + "</b></div>" + a(d.blkUrl || TG, "پست اصلی");
        return row(jd(d.d), nf(b.valB, 0), b.val ? "<bdi>" + esc(fd(b.val.s)) + "</bdi><small>" + nf(b.val.b) + "</small>" : "—", "", more, i === 0); }).join("") + "</div>";
  }
  function secSignals(M) {
    var sig = signals(M);
    if (!sig.length) return '<p class="mut">امروز هیچ‌کدام از قاعده‌ها فعال نشد.</p>';
    return '<p class="dy-disc">⚠︎ ' + DISC + '</p><div class="dy-sigs">' + sig.map(function (s) {
      return '<div class="dy-s dy-x" role="button" tabindex="0" aria-expanded="false" data-sig="' + esc(s.id) + '"><div class="dy-st">' + badge(s.dir) + '<span class="dy-stt">' + esc(s.t) + '</span><span class="dy-hz">' + s.hz + '</span><i class="dy-car">‹</i></div><div class="dy-se">' + esc(s.ev) + "</div></div>" +
        '<div class="dy-more"><div class="dy-kv"><span>قاعده</span><b>' + esc(s.rule) + "</b></div><p>📘 " + esc(s.note) + "</p>" + (s.src && s.src.charAt(0) !== "#" ? a(s.src, "منبع داده") : s.src ? '<span class="mut">منبع: دادهٔ تب گواهی سپرده</span>' : "") + "</div>";
    }).join("") + "</div>";
  }
  function secLessons(M) {
    var edu = (M && M.D.edu) || (W.DAILY && W.DAILY.edu) || [];
    return '<div class="dy-les">' + LESSONS.map(function (l, i) {
      return '<div class="dy-lc dy-x" role="button" tabindex="0" aria-expanded="false"><b>' + fd(i + 1) + ". " + l.t + '</b><i class="dy-car">‹</i><span>' + l.s + "</span></div>" +
        '<div class="dy-more"><p>' + l.b + '</p><small class="mut">' + ATTR + " · " + a(l.u, l.us) + "</small></div>"; }).join("") + "</div>" +
      (edu.length ? '<h4 class="dy-h4">ویدیوهای آموزشی تازهٔ کانال</h4><ul class="dy-ul">' + edu.map(function (e) { return "<li>" + a(e.u, esc(e.t.replace(/#\S+/g, "").trim() || "ویدیو")) + ' <small class="mut">' + jd(e.d) + "</small></li>"; }).join("") + "</ul>" : "") +
      '<p class="dy-src">درس‌های ۸ تا ۱۱ خلاصه‌ای به زبان خودمان از ویدیو «قانون گلدون، قسمت دوم — خاکت را پیدا کن» (دکتر بردیا خسروانی) است، از روی زیرنویس خودکار.</p>';
  }
  function secSources(M) {
    var DY = (M && M.D) || W.DAILY || {}, src = DY.sources || [
      { n: "کانال تلگرام پیشرفته (دکتر بردیا خسروانی)", u: TG }, { n: "وب‌سایت مجموعه آموزشی رز", u: SITE },
      { n: "یوتیوب: قانون گلدون، قسمت دوم — خاکت را پیدا کن", u: VID }, { n: "اینستاگرام ROSEOJ_COM", u: "https://www.instagram.com/roseoj_com/" }];
    var st = function (u) { return /instagram/.test(u) ? '<small class="dn">خوانده نشد (نیاز به ورود) — فقط لینک</small>' : /youtu/.test(u) ? '<small class="mut">زیرنویس خوانده شد</small>' : DY.fetched_at ? '<small class="up">خوانده شد</small>' : ""; };
    var h = '<div class="dy-tbl">' + src.map(function (s) { return '<div class="dy-r dy-sr"><span class="dy-l">' + a(s.u, esc(s.n)) + "</span>" + st(s.u) + "</div>"; }).join("") + "</div>";
    h += '<p class="dy-src">آخرین به‌روزرسانی داده: ' + (DY.fetched_at ? fd(DY.fetched_at) + " (تهران)" : "—") + " · داده‌ها روی سرور جمع می‌شوند؛ مرورگر تو به تلگرام وصل نمی‌شود.</p>";
    var im = DY.images || [];
    if (im.length) h += '<h4 class="dy-h4">گزارش‌های تصویری کانال</h4><ul class="dy-ul">' + im.map(function (x) { return "<li>" + a(x.u, esc(x.t)) + ' <small class="mut">' + jd(x.d) + "</small></li>"; }).join("") + "</ul>";
    var bl = DY.blog || [];
    if (bl.length) h += '<h4 class="dy-h4">تازه‌های وبلاگ رز</h4><ul class="dy-ul">' + bl.map(function (x) { return "<li>" + a(x.u, esc(x.t)) + "</li>"; }).join("") + "</ul>";
    return h;
  }
  function sec(id, title, body, sub) { return '<section class="dy-sec" id="' + id + '"><h3 class="dy-h3">' + title + (sub ? " <small>" + sub + "</small>" : "") + "</h3>" + body + "</section>"; }

  function html() {
    var M = null; try { M = model(); } catch (e) { warn(e); }
    var nav = '<nav class="dy-nav">' + [["dySum", "خلاصه امروز"], ["dyBlk", "معاملات بلوکی"], ["dySig", "سیگنال‌ها"], ["dyLes", "آموزش"], ["dySrc", "منابع"]].map(function (x) {
      return '<button type="button" data-dygo="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</nav>";
    var body;
    if (!M) body = '<div class="dy-empty" id="dyEmpty"><b>دادهٔ گزارش روزانه هنوز آماده نیست.</b><p>گزارش بازار هر روز بعد از بسته شدن بازار روی سرور جمع می‌شود و در به‌روزرسانی بعدی (۸:۳۰ و ۱۵:۳۰) این‌جا می‌آید. تا آن موقع درس‌ها و منابع در دسترس‌اند.</p></div>' +
      sec("dyLes", "آموزش", secLessons(null), ATTR) + sec("dySrc", "منابع", secSources(null));
    else body = sec("dySum", "خلاصه امروز", secSummary(M), jd(M.L.d)) + sec("dyBlk", "معاملات بلوکی", secBlock(M)) +
      sec("dySig", "سیگنال‌ها (آموزشی)", secSignals(M)) + sec("dyLes", "آموزش", secLessons(M), ATTR) + sec("dySrc", "منابع", secSources(M));
    var ask = "";
    try { if (M && typeof askBtn === "function") ask = askBtn("گزارش بازار بورس تهران " + M.L.d + ": شاخص کل " + M.L.rep.idx + " (" + M.L.rep.idxPct + "٪)، شاخص هم‌وزن " + M.L.rep.eqw + " (" + M.L.rep.eqwPct + "٪)، نمادهای مثبت " + M.L.rep.breadth + "٪، ارزش دلاری بازار " + M.L.rep.usdB + " میلیارد دلار، ارزش معاملات " + M.L.rep.tradeB + " میلیارد تومان، بیشترین ورود پول حقیقی " + (M.L.rep.inInd || "") + " و بیشترین خروج " + (M.L.rep.outInd || "") + ". این وضعیت را به زبان ساده و آموزشی تحلیل کن و بگو چه چیزهایی را باید در روزهای آینده زیر نظر بگیرم (توصیه خرید/فروش نده).", "تحلیل عمیق‌تر"); } catch (e) { warn(e); }
    return '<section class="card dy-host" id="dyHost" data-hook><h3>تحلیل روز <small class="mut">' + (M ? "گزارش " + jd(M.L.d) + " · " : "") + DISC + '</small></h3><div id="dyRoot" data-keep>' + (M ? nav : "") + body + "</div>" + ask + "</section>";
  }
  if (RR) RR[TAB] = html;

  /* ---------- interaction (delegated, bound once) ---------- */
  function toggle(x) { var m = x.nextElementSibling; if (!m || !m.classList.contains("dy-more")) return; var o = !x.classList.contains("open"); x.classList.toggle("open", o); x.setAttribute("aria-expanded", o); }
  D.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest("#dyRoot") || t.closest("a")) return;
    var go = t.closest("[data-dygo]"); if (go) { var s = D.getElementById(go.getAttribute("data-dygo")); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    var x = t.closest(".dy-x"); if (x) toggle(x);
  });
  D.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target && e.target.classList && e.target.classList.contains("dy-x")) { e.preventDefault(); toggle(e.target); } });

  /* ---------- styles ---------- */
  function css() {
    if (D.getElementById("dyCss")) return;
    var s = D.createElement("style"); s.id = "dyCss";
    s.textContent = [
      "#dyHost{grid-column:1/-1;min-width:0}",
      "#dyRoot{font-variant-numeric:tabular-nums}",
      ".dy-nav{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.dy-nav::-webkit-scrollbar{display:none}",
      ".dy-nav button{flex:0 0 auto;border:1px solid var(--line);background:var(--s2);color:var(--tx);border-radius:999px;padding:5px 11px;font:inherit;font-size:var(--fs-sm,13px);cursor:pointer}",
      ".dy-sec{margin-top:14px;scroll-margin-top:120px}.dy-h3{font-size:1.02em;margin:0 0 8px;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px}.dy-h3 small{font-weight:400;color:var(--mut);font-size:.78em}",
      ".dy-h4{font-size:.92em;margin:12px 0 6px}.dy-h4 small{color:var(--mut);font-weight:400}",
      ".dy-tbl{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--s1)}",
      ".dy-r{display:grid;grid-template-columns:minmax(0,1fr) auto 7.4em;gap:8px;align-items:center;padding:9px 11px;border-top:1px solid var(--line);min-height:40px;box-sizing:border-box}",
      ".dy-tbl>.dy-r:first-child{border-top:0}",
      ".dy-r.dy-h{min-height:0;padding:6px 11px;background:var(--s2);color:var(--mut);font-size:.78em;font-weight:600}",
      ".dy-l{min-width:0;font-weight:600;font-size:.92em;display:flex;align-items:center;gap:4px}",
      ".dy-v{text-align:left;font-weight:700;white-space:nowrap}",
      ".dy-c{text-align:left;white-space:nowrap;font-weight:600;font-size:.9em}",
      ".dy-v small,.dy-c small{font-weight:400;font-size:.78em;margin-inline-start:4px;color:var(--mut)}",
      ".dy-c.up small,.dy-c.dn small{color:inherit;opacity:.85}",
      "#dyRoot .up{color:var(--up)}#dyRoot .dn{color:var(--dn)}#dyRoot .fl{color:var(--mut)}",
      ".dy-w{grid-column:2/4;text-align:left;font-weight:700;font-size:.9em}",
      ".dy-x{cursor:pointer;-webkit-tap-highlight-color:transparent}.dy-x:hover{background:var(--s1b)}",
      ".dy-car{font-style:normal;color:var(--mut);transition:transform .15s;display:inline-block;margin-inline-start:2px}.dy-x.open .dy-car{transform:rotate(-90deg)}",
      ".dy-more{display:none;padding:8px 12px 10px;background:var(--s2);font-size:.86em;line-height:1.8;border-top:1px dashed var(--line)}.dy-x.open+.dy-more{display:block}",
      ".dy-more p{margin:4px 0}.dy-more a{color:var(--acc)}",
      ".dy-kv{display:flex;justify-content:space-between;gap:10px;padding:2px 0}.dy-kv span{color:var(--mut)}.dy-kv b{text-align:left;display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}.dy-kv b i{font-style:normal}",
      ".dy-bar{height:6px;border-radius:4px;background:var(--s3);margin:2px 0 6px;overflow:hidden}.dy-bar i{display:block;height:100%;background:currentColor}",
      ".dy-g{grid-template-columns:minmax(0,1fr) 34% 4.2em}.dy-gb{height:8px;border-radius:4px;background:var(--s3);overflow:hidden;direction:rtl}.dy-gb i{display:block;height:100%;background:var(--acc);opacity:.75}",
      ".dy-tr{display:grid;grid-template-columns:6.4em minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 11px;border-top:1px solid var(--line)}.dy-tbl>.dy-tr:first-child{border-top:0}",
      ".dy-sp{width:100%;height:26px;direction:ltr}.dy-mm{font-size:.78em;color:var(--mut);white-space:nowrap}",
      ".dy-blk .dy-r{grid-template-columns:4.6em minmax(0,1fr) minmax(0,1.3fr)}.dy-blk .dy-c{font-weight:700}",
      ".dy-disc{margin:0 0 8px;padding:7px 10px;border-radius:10px;background:var(--warn-soft);color:var(--warn);font-size:.85em;font-weight:600}",
      ".dy-sigs{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--s1)}",
      ".dy-s{padding:10px 11px;border-top:1px solid var(--line)}.dy-sigs>.dy-s:first-child{border-top:0}",
      ".dy-st{display:flex;align-items:center;gap:7px}.dy-stt{flex:1;min-width:0;font-weight:700;font-size:.92em;line-height:1.5}",
      ".dy-se{color:var(--mut);font-size:.8em;margin-top:3px;padding-inline-start:52px;line-height:1.6}",
      ".dy-bd{flex:0 0 auto;min-width:44px;text-align:center;font-size:.74em;padding:2px 6px;border-radius:999px;border:1px solid currentColor}",
      ".dy-bd.up{background:var(--up-soft)}.dy-bd.dn{background:var(--dn-soft)}.dy-bd.fl{background:var(--s2)}",
      ".dy-hz{flex:0 0 auto;font-size:.72em;color:var(--acc);background:var(--acc-soft);border-radius:6px;padding:1px 6px}",
      ".dy-les{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--s1)}",
      ".dy-lc{display:grid;grid-template-columns:minmax(0,1fr) auto;padding:10px 11px;border-top:1px solid var(--line);gap:2px 6px}.dy-les>.dy-lc:first-child{border-top:0}",
      ".dy-lc b{font-size:.92em}.dy-lc span{grid-column:1/-1;color:var(--mut);font-size:.82em;line-height:1.6}",
      ".dy-ul{margin:0;padding-inline-start:18px;font-size:.86em;line-height:1.9}.dy-ul a,.dy-sr a,.dy-src a{color:var(--acc)}",
      ".dy-sr{grid-template-columns:minmax(0,1fr) auto}",
      ".dy-src{color:var(--mut);font-size:.78em;margin:6px 2px 0;line-height:1.7}",
      ".dy-empty{padding:14px;border:1px dashed var(--line-strong);border-radius:12px;background:var(--s2);line-height:1.8}.dy-empty p{margin:4px 0 0;color:var(--mut);font-size:.9em}",
      "@media(max-width:380px){.dy-r{grid-template-columns:minmax(0,1fr) auto 6.6em;gap:6px;padding:8px 9px}.dy-l{font-size:.86em}.dy-se{padding-inline-start:0}.dy-g{grid-template-columns:minmax(0,1fr) 30% 3.8em}.dy-blk .dy-r{grid-template-columns:4.2em minmax(0,1fr) minmax(0,1.3fr)}.dy-sr{grid-template-columns:minmax(0,1fr) auto}}"
    ].join("\n");
    (D.head || D.documentElement).appendChild(s);
  }
  css();

  W.RDaily = { model: model, signals: signals, lessons: LESSONS, html: html, nf: nf, DISC: DISC, ATTR: ATTR };
})();
