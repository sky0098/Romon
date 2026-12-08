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
    var out = { at: ts(b.computed_at), usd: b.usd_irr && b.usd_irr.rate ? b.usd_irr.rate / 10 : null, usdSrc: b.usd_irr && b.usd_irr.primary, usdSources: hobUsd(b.usd_irr), rows: {} };
    b.rows.forEach(function (r) {
      var key = HOBAB_ID[r.id]; if (!key) return;
      var close = +r.close_price / 10, last = +r.last_price / 10, end = ts(r.trade_time), k = pick(close, last, end, now);
      var refs = {};
      Object.keys(r.references || {}).forEach(function (n) { var x = r.references[n]; refs[n] = { toman: +x.price_irr / 10, usd: x.price_usd, bench: x.benchmark, benchPrice: x.benchmark_price, date: x.as_of_jalali, src: x.source, pct: x.premium_pct }; });
      out.rows[key] = { price: k.kind === "last" ? last : close, close: close, last: last, kind: k.kind, kindFa: k.kindFa, at: end, ch: r.change_pct, premium: r.premium_pct, primary: r.primary, refs: refs, vol: r.volume || 0, val: +r.value_irr / 10 || 0 };
    });
    return out;
  }

  /* hobabcheck usd_irr.sources → [{id,name,value(toman),at,kind:"free"|"tether"}] (its own tgju copy is skipped: we read tgju directly) */
  function hobUsd(u) {
    var out = []; if (!u || !u.sources) return out;
    u.sources.forEach(function (x) {
      var n = String(x.name || ""), v = +x.rate / 10; if (!(v > 10000) || /tgju/i.test(n)) return;
      var teth = /usdt|تتر/i.test(n), id = n.split(/[ .(]/)[0].toLowerCase();
      out.push({ id: id, name: USD_NAMES[id] || n, value: v, at: ts(x.as_of) || ts(u.as_of), kind: teth ? "tether" : "free", via: "hobabcheck" });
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
  function fetchText(url, ms) {
    var host = url.split("/")[2], first = VIA[host] || 0, order = [first].concat([0, 1, 2, 3].filter(function (i) { return i !== first; })), errs = [], i = 0;
    function next() {
      if (i >= order.length) return Promise.reject(new Error(errs.join(" · ")));
      var j = order[i++], R = RELAYS[j];
      return getText(R[1](url), ms).then(function (x) { if (typeof x !== "string" || !x) throw new Error("خالی"); VIA[host] = j; return { d: x, via: R[0] }; },
        function (e) { errs.push(R[0] + ": " + (e && e.message || "خطا")); return next(); });
    }
    return next();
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
    return fetchJSON("https://hobabcheck.ir/data/bubbles.json", 15000).then(function (r) { var h = parseHobab(r.d, now); h.via = r.via; ST.hobab = h; ST.hobabAt = Date.now(); try { (h.usdSources || []).forEach(function (q) { usdFeed(q.id, q.value, q.at, q.kind, q.name, "hobabcheck.ir"); }); } catch (e) {} return h; });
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

  /* ---------- free-market USD (دلار آزاد): several sources → median-filtered average (shared by m_cert2.js and m_gfund.js) ----------
   * Rule (Romon, 1405/09/17): average the free-dollar quotes; drop any quote more than 3% from the median; tether (USDT/IRT)
   * is shown as a reference and averaged only when fewer than 2 free-dollar quotes are available. A manual dollar set by the
   * user (localStorage "usd_manual") overrides the average. Result: window.USDAVG = {value, avg, sources, spreadPct, at, live, manual}. */
  var USD_NAMES = { tgju: "tgju", bonbast: "بن‌بست", alanchand: "الان‌چند", navasan: "نوسان", "nobitex": "نوبیتکس (تتر)", "wallex": "والکس (تتر)",
    "bitpin": "بیت‌پین (تتر)", "tetherland": "تترلند (تتر)", crypto: "تتر بازار کریپتو" };
  /* baked snapshot, fetched from the sandbox Tue 1405/09/17 (2026-12-08) 22:03 Tehran. at = quote time (Tehran). */
  var USD_BAKED = { at: Date.parse("2026-12-08T22:03:00+03:30"), atFa: "۱۷ آذر ۱۴۰۵ ساعت ۲۲:۰۳",
    quotes: [
      { id: "tgju", value: 289500, at: Date.parse("2026-12-08T19:59:57+03:30"), kind: "free", src: "https://call4.tgju.org/ajax.json (price_dollar_rl 2,895,000 ریال)" },
      { id: "bonbast", value: 292500, at: Date.parse("2026-12-08T22:03:00+03:30"), kind: "free", src: "bonbast.com به نقل از hobabcheck.ir/data/bubbles.json (usd_irr)" },
      { id: "alanchand", value: 293300, at: Date.parse("2026-12-08T22:02:00+03:30"), kind: "free", src: "https://alanchand.com/currencies-price/usd (بازار آزاد، فروش)" },
      { id: "wallex", value: 299214, at: Date.parse("2026-12-08T22:03:00+03:30"), kind: "tether", src: "https://api.wallex.ir/v1/markets USDTTMN (خرید ۲۹۹٬۱۹۹ / فروش ۲۹۹٬۲۱۴)" },
      { id: "nobitex", value: 298002, at: Date.parse("2026-12-08T22:03:00+03:30"), kind: "tether", src: "nobitex.ir USDT/IRT به نقل از hobabcheck" },
      { id: "tetherland", value: 298250, at: Date.parse("2026-12-08T22:03:00+03:30"), kind: "tether", src: "tetherland.ir به نقل از hobabcheck" },
      { id: "bitpin", value: 296886, at: Date.parse("2026-12-08T22:03:00+03:30"), kind: "tether", src: "https://api.bitpin.ir/v1/mkt/markets/ USDT_IRT" }
    ],
    unavailable: ["navasan.net (قیمت‌ها با جاوااسکریپت پر می‌شود، API کلید می‌خواهد)", "bonbast.com مستقیم (/json پاسخ خالی؛ از hobabcheck خوانده شد)", "hobabcheck دلار مستقل ندارد (همان بن‌بست)"] };
  var USDLIVE_MIN = 30, USDBAKED_H = 6;
  var USD = { live: {}, manual: null, last: null };
  try { var mv = +JSON.parse(W.localStorage.getItem("usd_manual")); if (mv > 10000) USD.manual = mv; } catch (e) {}
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return !n ? null : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  /* pure: quotes [{id,name,value,at,kind}] → average model */
  function usdAvg(quotes) {
    quotes = (quotes || []).filter(function (q) { return q && q.value > 10000 && isFinite(q.value); });
    var free = quotes.filter(function (q) { return q.kind !== "tether"; }), teth = quotes.filter(function (q) { return q.kind === "tether"; });
    var withT = free.length < 2, pool = withT ? free.concat(teth) : free;
    if (!pool.length) return null;
    var med = median(pool.map(function (q) { return q.value; }));
    var used = pool.filter(function (q) { return Math.abs(q.value / med - 1) <= 0.03; }); if (!used.length) used = pool;
    var sum = 0, mn = Infinity, mx = -Infinity; used.forEach(function (q) { sum += q.value; mn = Math.min(mn, q.value); mx = Math.max(mx, q.value); });
    var avg = sum / used.length, ids = {}; used.forEach(function (q) { ids[q.id] = 1; });
    var src = quotes.map(function (q) {
      return { id: q.id, name: q.name || USD_NAMES[q.id] || q.id, value: q.value, at: q.at || null, kind: q.kind === "tether" ? "tether" : "free", live: !!q.live, src: q.src || "",
        used: !!ids[q.id], dev: (q.value / med - 1) * 100, why: ids[q.id] ? "" : q.kind === "tether" && !withT ? "تتر؛ فقط مقایسه" : "بیش از ۳٪ دور از میانه" };
    }).sort(function (a, b) { return (a.kind === b.kind ? 0 : a.kind === "free" ? -1 : 1) || (b.used - a.used); });
    return { value: Math.round(avg / 100) * 100, avg: avg, median: med, spreadPct: (mx - mn) / avg * 100, n: used.length, withTether: withT, sources: src,
      at: Math.max.apply(null, used.map(function (q) { return q.at || 0; })) || null, live: used.some(function (q) { return q.live; }) };
  }
  /* feed a live quote (toman) — m_cert2 / m_gfund call this with their own tgju reads */
  function usdFeed(id, value, at, kind, name, src) {
    if (!(value > 10000)) return; USD.live[id] = { id: id, value: +value, at: at || Date.now(), kind: kind || "free", name: name || USD_NAMES[id] || id, src: src || "", live: true, fetched: Date.now() };
  }
  function usdQuotes(now) {
    now = now == null ? Date.now() : now; var out = {}, S = W.S || {};
    Object.keys(USD.live).forEach(function (k) { var q = USD.live[k]; if (now - q.fetched <= USDLIVE_MIN * 60e3) out[k] = q; });
    var bk = W.BAKED && W.BAKED.fx && W.BAKED.fx.usdt;
    if (!out.crypto && !out.nobitex && !out.bitpin && S.usdtIrt > 10000 && S.usdtIrt !== bk) out.crypto = { id: "crypto", value: +S.usdtIrt, at: now, kind: "tether", name: USD_NAMES.crypto, src: "core.js S.usdtIrt", live: true };
    var bakedOk = now - USD_BAKED.at <= USDBAKED_H * 3600e3, anyFree = Object.keys(out).some(function (k) { return out[k].kind === "free"; });
    if (bakedOk || !anyFree) USD_BAKED.quotes.forEach(function (q) { if (!out[q.id]) out[q.id] = Object.assign({ name: USD_NAMES[q.id], baked: true }, q); });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  /* current resolved dollar; also publishes window.USDAVG */
  function usdGet(now) {
    var m = usdAvg(usdQuotes(now)) || { value: null, sources: [], spreadPct: null };
    m.manual = USD.manual || null; m.auto = m.value; if (USD.manual) m.value = USD.manual;
    m.baked = !m.live; W.USDAVG = m; USD.last = m; return m;
  }
  /* ---- shared UI: «دلار مبنای محاسبه» line with expandable source list + manual override ---- */
  var FAD = "۰۱۲۳۴۵۶۷۸۹";
  function fdg(x) { x = String(x); if (W.S && W.S.en) return x; return x.replace(/\d/g, function (d) { return FAD[d]; }).replace(/\./g, "٫").replace(/,/g, "٬"); }
  function n0(v) { return v == null || !isFinite(v) ? "—" : fdg(Math.round(v).toLocaleString("en-US")); }
  function p1(v) { return v == null || !isFinite(v) ? "—" : fdg(Math.abs(v).toFixed(1)) + "٪"; }
  function tAt(ms) { if (!ms) return ""; try { return new Date(ms).toLocaleString(W.S && W.S.en ? "en-GB" : "fa-IR", { timeZone: "Asia/Tehran", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function escH(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function usdText(m) {
    m = m || usdGet(); if (m.auto == null) return "دلار مبنای محاسبه: —";
    var used = m.sources.filter(function (q) { return q.used; }).map(function (q) { return q.name + " " + n0(q.value); }).join("، ");
    var core = (m.n > 1 ? "میانگین " : "") + used + "؛ اختلاف منابع " + p1(m.spreadPct) + (m.withTether ? "؛ با تتر چون دلار آزاد کافی نبود" : "");
    if (m.manual) return "دلار مبنای محاسبه: " + n0(m.manual) + " تومان (دستی؛ میانگین منابع " + n0(m.auto) + ": " + used + ")";
    return "دلار مبنای محاسبه: " + n0(m.value) + " تومان (" + core + ")";
  }
  function usdListHTML(m) {
    var rows = m.sources.map(function (q) {
      return '<li class="' + (q.used ? "on" : "off") + '"><b>' + escH(q.name) + "</b> " + n0(q.value) + " ت" +
        ' <small>' + (q.kind === "tether" ? "تتر" : "دلار آزاد") + " · " + (q.live ? "زنده" : "ثبت‌شده") + (q.at ? " · " + tAt(q.at) : "") +
        " · " + (q.dev >= 0 ? "+" : "−") + p1(q.dev) + " از میانه" + (q.used ? " · در میانگین" : " · " + q.why) + "</small></li>";
    }).join("");
    return "<ul>" + rows + "</ul><small>قاعده: میانگین قیمت‌های دلار آزاد؛ قیمتی که بیش از ۳٪ با میانه فاصله دارد کنار می‌رود؛ تتر فقط برای مقایسه است مگر کمتر از دو قیمت دلار آزاد در دسترس باشد. ثبت‌شده: " +
      USD_BAKED.atFa + ". در دسترس نبود: " + escH(USD_BAKED.unavailable.join(" · ")) + "</small>";
  }
  function usdCSS() {
    if (!W.document || W.document.getElementById("usdavgCss")) return; var s = W.document.createElement("style"); s.id = "usdavgCss";
    s.textContent = ".usdavg{margin:6px 0 10px;font-size:var(--fs-sm,13px);line-height:1.8}.usdavg>details{background:var(--s2,rgba(127,127,127,.08));border-radius:8px;padding:6px 10px}" +
      ".usdavg summary{cursor:pointer;min-height:32px}.usdavg .ua-ok{font-weight:600}.usdavg ul{margin:6px 0;padding-inline-start:18px}.usdavg li.off{opacity:.7}" +
      ".usdavg li small,.usdavg>details>small{color:var(--mut,#9aa6b8)}.usdavg .ua-man{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}" +
      ".usdavg .ua-man input{width:9em;min-height:32px}.usdavg .ua-man button{min-height:32px;border-radius:8px;cursor:pointer}";
    W.document.head.appendChild(s);
  }
  /* fill/refresh a [data-usdavg] host in place (skeleton built once so <details> open state and the input survive) */
  function usdMount(host) {
    if (!host) return; usdCSS(); var m = usdGet();
    if (!host.querySelector(".ua-d")) host.innerHTML = '<details class="ua-d"><summary><span class="ua-ok"></span> <small class="ua-st"></small></summary><div class="ua-list"></div>' +
      '<div class="ua-man"><label>دلار دستی (تومان) <input type="number" inputmode="numeric" min="10000" step="100" data-usdman aria-label="دلار دستی برای محاسبه"></label>' +
      '<button type="button" data-usdclr>حذف دلار دستی (بازگشت به میانگین)</button></div></details>';
    var ok = "با دلار " + n0(m.value) + " تومان محاسبه شد", st = usdText(m) + (m.live ? " · زنده" : " · ثبت‌شده");
    var a = host.querySelector(".ua-ok"), b = host.querySelector(".ua-st"), l = host.querySelector(".ua-list"), inp = host.querySelector("[data-usdman]"), clr = host.querySelector("[data-usdclr]");
    if (a.textContent !== ok) a.textContent = ok; if (b.textContent !== st) b.textContent = st;
    var lh = usdListHTML(m); if (l.innerHTML !== lh) l.innerHTML = lh;
    if (inp && W.document.activeElement !== inp) inp.value = USD.manual || ""; if (clr) clr.style.display = USD.manual ? "" : "none";
  }
  function usdChanged() { usdGet(); try { W.document.dispatchEvent(new W.Event("usdavg")); } catch (e) {} }
  function usdSetManual(v) {
    v = +v; USD.manual = v > 10000 ? v : null;
    try { if (USD.manual) W.localStorage.setItem("usd_manual", JSON.stringify(USD.manual)); else W.localStorage.removeItem("usd_manual"); } catch (e) {}
    usdChanged();
  }
  if (W.document && W.document.addEventListener) {
    W.document.addEventListener("change", function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute("data-usdman")) usdSetManual(t.value); });
    W.document.addEventListener("click", function (e) { var t = e.target && e.target.closest ? e.target.closest("[data-usdclr]") : null; if (t) usdSetManual(null); });
  }
  /* live poll: tgju (direct, CORS) · hobabcheck (bonbast + USDT exchanges) · alanchand (HTML via relay) · wallex USDT (relay) */
  function parseAlan(text) {
    var t = String(text || "").replace(/[۰-۹]/g, function (d) { return FAD.indexOf(d); }).replace(/[٬,]/g, ",");
    var m = t.match(/در بازار\s*([\d,]{6,9})\s*تومان/) || t.match(/\*\*([\d,]{6,9})\*\*\s*تومان/) || t.match(/"price":"?(\d{6})"?/);
    var v = m ? +m[1].replace(/,/g, "") : NaN; return v > 10000 && v < 1e7 ? v : null;
  }
  var USDBUSY = null;
  function usdPoll() {
    if (USDBUSY) return USDBUSY; if (W.document && W.document.hidden) return Promise.resolve(usdGet());
    var jobs = [
      getText("https://call4.tgju.org/ajax.json", 9000).then(function (x) { var c = parseLoose(x).current || {}, r = c.price_dollar_rl; var v = r && +String(r.p).replace(/,/g, "") / 10; if (v > 10000) usdFeed("tgju", v, Date.parse(String(r.ts).replace(" ", "T") + "+03:30") || Date.now(), "free", "tgju", "call4.tgju.org price_dollar_rl"); }),
      (ST.hobab && Date.now() - ST.hobabAt < 10 * 60e3 ? Promise.resolve(ST.hobab) : fetchHobab()).then(function (h) { (h.usdSources || []).forEach(function (q) { usdFeed(q.id, q.value, q.at, q.kind, q.name, "hobabcheck.ir"); }); }),
      fetchText("https://alanchand.com/currencies-price/usd", 15000).then(function (r) { var v = parseAlan(r.d); if (v) usdFeed("alanchand", v, Date.now(), "free", USD_NAMES.alanchand, "alanchand.com"); }),
      fetchJSON("https://api.wallex.ir/v1/markets", 15000).then(function (r) { var s = r.d && r.d.result && r.d.result.symbols && r.d.result.symbols.USDTTMN; var v = s && +s.stats.lastPrice; if (v > 10000) usdFeed("wallex", v, Date.now(), "tether", USD_NAMES.wallex, "api.wallex.ir"); })
    ].map(function (p) { return p.catch(function () {}); });
    USDBUSY = Promise.all(jobs).then(function () { USDBUSY = null; usdChanged(); return USD.last; });
    return USDBUSY;
  }
  usdGet();
  if (typeof fetch === "function" && !W.__usdPoll) { W.__usdPoll = 1; setTimeout(usdPoll, 2000); setInterval(usdPoll, 5 * 60e3); }
  W.RUsd = { avg: usdAvg, get: usdGet, feed: usdFeed, quotes: usdQuotes, poll: usdPoll, mount: usdMount, text: usdText, setManual: usdSetManual, parseAlan: parseAlan,
    baked: USD_BAKED, state: USD };

  W.RCertPx = { IDS: IDS, session: session, teh: teh, parseLoose: parseLoose, parseLastTrade: parseLastTrade, parseBars: parseBars, parseHobab: parseHobab,
    baked: baked, fetchJSON: fetchJSON, poll: poll, history: history, state: ST, relays: RELAYS };
})();
