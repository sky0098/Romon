/* cert_px.js — live prices + daily candles for IME deposit certificates (گواهی سپرده کالایی).
 * Primary source: rahavard365.com (same data hobabcheck.ir uses)
 *   price  : GET https://rahavard365.com/api/v2/market-data/assets/{id}/last-trade
 *            → data.close_price (قیمت پایانی), data.real_close_price (آخرین معامله), data.end_time (ISO, +03:30), rial per certificate
 *   candles: GET https://rahavard365.com/api/v2/chart/light-bars?symbol=exchange.asset:{id}:close
 *            → data[] {time(ms),open,high,low,close,volume}, ~100 daily bars, last-trade basis, rial per certificate
 * Fallbacks: hobabcheck.ir/data/bubbles.json (one request for all certificates + IME physical-hall / domestic references),
 *            then TGJU ajax.json (gold/silver/coin only; its certificate quotes are snapshots, labelled «تقریبی»).
 * rahavard365 and hobabcheck send no CORS headers, so browsers go through a relay: r.jina.ai (works, adds a text header that
 * parseLoose strips) → allorigins → corsproxy. The relay that worked last is tried first.
 * Price rule: during the IME session (Sat–Wed 12:00–18:00, Thu 12:00–15:00 Tehran; Friday closed) and when the last trade is
 * from today → «آخرین معامله»; otherwise → «پایانی». All prices are returned in TOMAN per certificate (rial ÷ 10).
 * Exposes window.RCertPx. Pure helpers are deterministic (accept `now`) so tests can use saved real responses. */
(function () {
  "use strict";
  var W = window;
  if (W.RCertPx) return;
  var IDS = { gold: "27501", silver: "35945", coin: "32300", copper: "44055", bitumen: "44056", rebar: "44059", pista: "50956", zinc: "44060",
    pellet: "44058", cuco: "53798", lead: "49920", mox: "53797", saffron: "53304", kmc: "44057" };
  var HOBAB_ID = { "27501": "gold", "35945": "silver", "32300": "coin", "44055": "copper", "44056": "bitumen", "44059": "rebar", "50956": "pista",
    "44060": "zinc", "44058": "pellet", "53798": "cuco", "49920": "lead", "53797": "mox", saffron: "saffron", "44057": "kmc" };
  var RV = "https://rahavard365.com/api/v2";
  var REDENOM = Date.parse("2026-12-05T00:00:00+03:30"); /* coin certificate ÷1000 from 1405/09/14 */

  /* ---------- Tehran clock / IME session ---------- */
  function teh(ms) {
    var p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(ms));
    var g = function (t) { var x = p.filter(function (y) { return y.type === t; })[0]; return x ? x.value : ""; };
    var h = +g("hour") % 24;
    return { day: g("year") + "-" + g("month") + "-" + g("day"), wd: g("weekday"), m: h * 60 + (+g("minute")) };
  }
  function session(now) {
    var t = teh(now == null ? Date.now() : now), end = t.wd === "Thu" ? 900 : 1080;
    var open = t.wd !== "Fri" && t.m >= 720 && t.m < end;
    return { open: open, day: t.day, wd: t.wd, min: t.m, end: end };
  }

  /* ---------- parsing ---------- */
  function parseLoose(text) {
    if (text && typeof text === "object") return text;
    var s = String(text == null ? "" : text);
    try { return JSON.parse(s); } catch (e) {}
    var mk = s.indexOf("Markdown Content:"); if (mk >= 0) s = s.slice(mk + 17);
    var a = s.search(/[\[{]/); if (a < 0) throw new Error("پاسخ JSON نیست");
    var close = s[a] === "{" ? "}" : "]", b = s.lastIndexOf(close);
    return JSON.parse(s.slice(a, b + 1));
  }
  function ts(v) { if (typeof v === "number") return v; var t = Date.parse(v); return isFinite(t) ? t : NaN; }
  function pick(close, last, end, now) {
    var s = session(now), today = isFinite(end) && teh(end).day === s.day;
    var useLast = s.open && today && last > 0;
    return { kind: useLast ? "last" : "close", kindFa: useLast ? "آخرین معامله" : "پایانی", open: s.open, today: today };
  }
  /* rahavard last-trade JSON → toman per certificate */
  function parseLastTrade(json, now) {
    var d = json && json.data; if (!d) throw new Error("ساختار last-trade");
    var close = +d.close_price / 10, last = +d.real_close_price / 10, end = ts(d.end_time);
    if (!(close > 0) && !(last > 0)) throw new Error("قیمت صفر");
    if (!(close > 0)) close = last;
    var k = pick(close, last, end, now), useLast = k.kind === "last";
    var chg = useLast ? d.real_close_price_change_percent : d.close_price_change_percent;
    return { price: useLast ? last : close, close: close, last: last || close, kind: k.kind, kindFa: k.kindFa, open: k.open, at: end,
      ch: isFinite(+chg) ? +chg * 100 : null, hi: +d.high_price / 10 || null, lo: +d.low_price / 10 || null, op: +d.open_price / 10 || null,
      vol: +d.volume || 0, val: +d.value / 10 || 0, n: +d.trade_count || 0 };
  }
  /* rahavard light-bars JSON → candles {t,o,h,l,c,v} (toman per certificate) */
  function parseBars(json, key) {
    var a = (json && json.data) || (Array.isArray(json) ? json : []);
    var out = [];
    a.forEach(function (b) {
      var t = ts(b.time != null ? b.time : b.utc), o = +b.open / 10, h = +b.high / 10, l = +b.low / 10, c = +b.close / 10, v = +b.volume || 0;
      if (!isFinite(t) || !(c > 0)) return;
      if (key === "coin" && t < REDENOM && v) v *= 1000; /* rahavard rescaled price, not volume */
      if (!(o > 0)) o = c; if (!(h > 0)) h = Math.max(o, c); if (!(l > 0)) l = Math.min(o, c);
      out.push({ t: t, o: o, h: Math.max(h, o, c), l: Math.min(l, o, c), c: c, v: v });
    });
    out.sort(function (x, y) { return x.t - y.t; });
    /* any un-rescaled bar (×1000 jump) → bring to the newest scale */
    for (var i = out.length - 1; i > 0; i--) {
      var r = out[i - 1].c / out[i].c;
      if (r > 50 || r < 0.02) { var f = Math.pow(10, Math.round(Math.log(out[i].c / out[i - 1].c) / Math.LN10)); for (var j = 0; j < i; j++) { out[j].o *= f; out[j].h *= f; out[j].l *= f; out[j].c *= f; } }
    }
    return out;
  }
  /* baked candles from cert_hist.js */
  function baked(key) {
    var H = W.CERT_HIST, a = H && H.bars && H.bars[key]; if (!a || !a.length) return null;
    return a.map(function (r) { return { t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], v: r[5] || 0 }; });
  }
  /* hobabcheck bubbles.json → per key prices + references (toman) */
  function parseHobab(json, now) {
    var b = json && (json.b || json); if (!b || !b.rows) throw new Error("ساختار hobabcheck");
    var out = { at: ts(b.computed_at), usd: b.usd_irr && b.usd_irr.rate ? b.usd_irr.rate / 10 : null, usdSrc: b.usd_irr && b.usd_irr.primary, rows: {} };
    b.rows.forEach(function (r) {
      var key = HOBAB_ID[r.id]; if (!key) return;
      var close = +r.close_price / 10, last = +r.last_price / 10, end = ts(r.trade_time), k = pick(close, last, end, now);
      var refs = {};
      Object.keys(r.references || {}).forEach(function (n) { var x = r.references[n]; refs[n] = { toman: +x.price_irr / 10, usd: x.price_usd, bench: x.benchmark, benchPrice: x.benchmark_price, date: x.as_of_jalali, src: x.source, pct: x.premium_pct }; });
      out.rows[key] = { price: k.kind === "last" ? last : close, close: close, last: last, kind: k.kind, kindFa: k.kindFa, at: end, ch: r.change_pct, premium: r.premium_pct, primary: r.primary, refs: refs, vol: r.volume || 0, val: +r.value_irr / 10 || 0 };
    });
    return out;
  }

  /* ---------- network with relays ---------- */
  var RELAYS = [
    ["مستقیم", function (u) { return u; }],
    ["jina", function (u) { return "https://r.jina.ai/" + u; }],
    ["allorigins", function (u) { return "https://api.allorigins.win/raw?url=" + encodeURIComponent(u); }],
    ["corsproxy", function (u) { return "https://corsproxy.io/?url=" + encodeURIComponent(u); }]
  ];
  var VIA = {}; /* host → relay index that worked last */
  function getText(u, ms) {
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch در دسترس نیست"));
    var c = typeof AbortController === "function" ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, ms || 12000);
    return fetch(u, c ? { signal: c.signal } : {}).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text ? r.text() : r.json(); })
      .then(function (x) { clearTimeout(t); return x; }, function (e) { clearTimeout(t); throw (e && e.name === "AbortError") ? new Error("زمان تمام شد") : e; });
  }
  function fetchJSON(url, ms) {
    var host = url.split("/")[2], first = VIA[host] || 0, order = [first].concat([0, 1, 2, 3].filter(function (i) { return i !== first; })), errs = [];
    var i = 0;
    function next() {
      if (i >= order.length) return Promise.reject(new Error(errs.join(" · ")));
      var j = order[i++], R = RELAYS[j];
      return getText(R[1](url), ms).then(function (x) { var d = parseLoose(x); VIA[host] = j; return { d: d, via: R[0] }; },
        function (e) { errs.push(R[0] + ": " + (e && e.message || "خطا")); return next(); });
    }
    return next();
  }

  /* ---------- polling ---------- */
  var ST = { px: {}, hobab: null, hobabAt: 0, rvAt: {}, lastPoll: 0, errs: {}, busy: null };
  function pool(keys, n, fn) {
    var i = 0, res = [];
    function worker() { if (i >= keys.length) return Promise.resolve(); var k = keys[i++]; return fn(k).then(function () { return worker(); }, function () { return worker(); }); }
    for (var w = 0; w < n; w++) res.push(worker());
    return Promise.all(res);
  }
  function fetchPrice(key, now) {
    return fetchJSON(RV + "/market-data/assets/" + IDS[key] + "/last-trade").then(function (r) {
      var p = parseLastTrade(r.d, now); p.src = "ره‌آورد ۳۶۵" + (r.via === "مستقیم" ? "" : " (" + r.via + ")"); p.fetched = Date.now();
      ST.px[key] = p; ST.rvAt[key] = Date.now(); delete ST.errs[key]; return p;
    }, function (e) { ST.errs[key] = e.message || "خطا"; throw e; });
  }
  function fetchHobab(now) {
    return fetchJSON("https://hobabcheck.ir/data/bubbles.json", 15000).then(function (r) { var h = parseHobab(r.d, now); h.via = r.via; ST.hobab = h; ST.hobabAt = Date.now(); return h; });
  }
  function fetchTgju(now) {
    var m = { gold: "ime_certificate_gold_bars", silver: "ime_certificate_silver_bars", coin: "ime_certificate_coin" };
    return getText("https://call4.tgju.org/ajax.json", 9000).then(function (x) {
      var c = parseLoose(x).current || {}, out = {};
      Object.keys(m).forEach(function (k) { var r = c[m[k]]; if (!r) return; var v = +String(r.p).replace(/,/g, "") / 10; if (!(v > 0)) return;
        out[k] = { price: v, close: v, last: v, kind: "last", kindFa: "تقریبی (TGJU)", at: Date.parse(String(r.ts).replace(" ", "T") + "+03:30"), ch: (r.dt === "low" ? -1 : 1) * (+r.dp || 0), src: "TGJU", approx: true }; });
      return out;
    });
  }
  /* one polling round; returns ST.px. Rahavard: every 60 s in session, every 15 min otherwise; hobabcheck: every 10 min (refs). */
  function poll(force) {
    if (ST.busy) return ST.busy;
    var now = Date.now(), s = session(now), due = s.open ? 60e3 : 15 * 60e3;
    var keys = Object.keys(IDS).filter(function (k) { return force || !ST.rvAt[k] || now - ST.rvAt[k] >= due; });
    ST.busy = pool(keys, 4, function (k) { return fetchPrice(k, now); }).then(function () {
      var miss = Object.keys(IDS).filter(function (k) { return !ST.px[k] || ST.errs[k]; });
      var needH = miss.length || !ST.hobabAt || now - ST.hobabAt >= 10 * 60e3;
      return (needH ? fetchHobab(now).catch(function (e) { ST.errs.hobab = e.message; return null; }) : Promise.resolve(ST.hobab)).then(function (h) {
        if (h) miss.forEach(function (k) { var r = h.rows[k]; if (!r || !(r.price > 0)) return; ST.px[k] = Object.assign({}, r, { src: "hobabcheck (ره‌آورد)", fetched: Date.now(), fallback: true }); delete ST.errs[k]; });
        var still = ["gold", "silver", "coin"].filter(function (k) { return !ST.px[k]; });
        if (!still.length) return null;
        return fetchTgju(now).then(function (t) { still.forEach(function (k) { if (t[k]) ST.px[k] = t[k]; }); }, function () {});
      });
    }).then(function () { ST.lastPoll = Date.now(); ST.busy = null; return ST.px; }, function (e) { ST.busy = null; throw e; });
    return ST.busy;
  }
  /* daily candles: rahavard light-bars (relay) → baked cert_hist.js */
  function history(key) {
    var id = IDS[key];
    if (!id) return Promise.reject(new Error("نماد گواهی ناشناخته"));
    return fetchJSON(RV + "/chart/light-bars?symbol=" + encodeURIComponent("exchange.asset:" + id + ":close"), 12000).then(function (r) {
      var k = parseBars(r.d, key); if (k.length < 2) throw new Error("داده کم");
      return { candles: k, src: "ره‌آورد ۳۶۵" + (r.via === "مستقیم" ? "" : " (" + r.via + ")"), live: true };
    }).catch(function (e) {
      var k = baked(key); if (!k) throw e;
      return { candles: k, src: "ذخیره‌شده (ره‌آورد ۳۶۵)", baked: true, err: e.message || "خطا" };
    });
  }

  W.RCertPx = { IDS: IDS, session: session, teh: teh, parseLoose: parseLoose, parseLastTrade: parseLastTrade, parseBars: parseBars, parseHobab: parseHobab,
    baked: baked, fetchJSON: fetchJSON, poll: poll, history: history, state: ST, relays: RELAYS };
})();
