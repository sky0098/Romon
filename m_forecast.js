/* m_forecast.js — «پیش‌بینی» آماری for the TA tab (window.RForecast). Pure functions, no DOM.
 * Ensemble of four transparent methods, all computed on LOG prices and only from bars ≤ t (causal, no look-ahead):
 *   1) trend   — OLS slope of ln(close) over the last ≤120 bars, shrunk by R² and damped for long horizons
 *   2) momentum — ln(EMA12/EMA26)/7 ≈ drift per bar (EMA lag difference is ~7 bars for a constant drift)
 *   3) mean-reversion — pull toward SMA20, stronger when RSI14 is in an extreme regime (>70 / <30)
 *   4) volatility — σ per bar = ½·stdev(log returns, 60) + ½·ATR14%/1.25 → 50% / 80% cone = E ± z·σ·√h
 * Horizons: TSE / certificates = trading days (۳ روز=3, ۱ هفته=5, ۱ ماه=21, ۱ سال=240 bars on a daily chart);
 * crypto = calendar days converted with the bar length (3, 7, 30, 365 days).
 * Walk-forward backtest on the symbol's own history → direction hit-rate, MAE (pp), 80% band coverage per horizon.
 * hit-rate ≤ 52% or < 20 samples → «کم‌اعتماد». */
(function (root) {
  "use strict";
  var LN = Math.log, EXP = Math.exp, SQ = Math.sqrt, AB = Math.abs;
  var Z50 = 0.6745, Z80 = 1.2816;
  var W_TREND = 0.4, W_MOM = 0.35, W_MR = 0.25;
  var DISC = "پیش‌بینی آماری است، توصیه سرمایه‌گذاری نیست";
  var HZ = [
    { key: "3d", fa: "۳ روز", td: 3, cd: 3 },
    { key: "1w", fa: "۱ هفته", td: 5, cd: 7 },
    { key: "1m", fa: "۱ ماه", td: 21, cd: 30 },
    { key: "1y", fa: "۱ سال", td: 240, cd: 365 }
  ];
  var TFMIN = { "1m": 1, "5m": 5, "15m": 15, "30m": 30, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080, "1M": 43200 };

  function fin(x) { return x != null && isFinite(x); }
  /* bars per horizon for the chart's timeframe. TSE/cert: D/W/M (aggregated trading days); crypto: tf string */
  function horizons(market, tf) {
    var crypto = market === "crypto";
    return HZ.map(function (h) {
      var bars;
      if (crypto) { var m = TFMIN[tf] || 1440; bars = h.cd * 1440 / m; }
      else bars = tf === "W" ? h.td / 5 : tf === "M" ? h.td / 21 : h.td;
      var ok = bars >= 0.99; bars = Math.max(1, Math.round(bars));
      return { key: h.key, fa: h.fa, bars: ok ? bars : 0, unit: crypto ? "calendar" : "trading" };
    });
  }

  /* ---- causal indicator series (value at i uses only 0..i) ---- */
  function prep(k) {
    var n = k.length, y = new Array(n), r = new Array(n), e12 = new Array(n), e26 = new Array(n), s20 = new Array(n), rsi = new Array(n), atr = new Array(n), sd = new Array(n);
    var a12 = 2 / 13, a26 = 2 / 27, sum = 0, g = 0, l = 0, tr0 = 0, hasHL = false;
    for (var i = 0; i < n; i++) {
      var c = k[i].c; y[i] = LN(c); r[i] = i ? y[i] - y[i - 1] : 0;
      e12[i] = i ? c * a12 + e12[i - 1] * (1 - a12) : c; e26[i] = i ? c * a26 + e26[i - 1] * (1 - a26) : c;
      sum += c; if (i >= 20) sum -= k[i - 20].c; s20[i] = i >= 19 ? sum / 20 : null;
      if (i) { var d = c - k[i - 1].c; if (i <= 14) { g += Math.max(d, 0); l += Math.max(-d, 0); if (i === 14) { g /= 14; l /= 14; } } else { g = (g * 13 + Math.max(d, 0)) / 14; l = (l * 13 + Math.max(-d, 0)) / 14; } }
      rsi[i] = i >= 14 ? (l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l)) : null;
      var h = fin(k[i].h) ? k[i].h : c, lo = fin(k[i].l) ? k[i].l : c; if (h > lo * 1.0000001) hasHL = true;
      var tr = i ? Math.max(h - lo, AB(h - k[i - 1].c), AB(lo - k[i - 1].c)) : h - lo;
      if (i < 14) { tr0 += tr; atr[i] = i === 13 ? tr0 / 14 : null; } else atr[i] = (atr[i - 1] * 13 + tr) / 14;
      /* rolling stdev of log returns, window 60 */
      var w = Math.min(60, i); if (w >= 5) { var m = 0, j; for (j = i - w + 1; j <= i; j++) m += r[j]; m /= w; var v = 0; for (j = i - w + 1; j <= i; j++) v += (r[j] - m) * (r[j] - m); sd[i] = SQ(v / (w - 1)); } else sd[i] = null;
    }
    return { n: n, k: k, y: y, r: r, e12: e12, e26: e26, s20: s20, rsi: rsi, atr: atr, sd: sd, hasHL: hasHL };
  }

  /* model state at bar t (uses P.* ≤ t only) */
  function stateAt(P, t) {
    var L = Math.min(120, t + 1), sx = 0, sy = 0, sxx = 0, sxy = 0, i0 = t - L + 1, i;
    for (i = 0; i < L; i++) { var yy = P.y[i0 + i]; sx += i; sy += yy; sxx += i * i; sxy += i * yy; }
    var den = L * sxx - sx * sx, b = den ? (L * sxy - sx * sy) / den : 0, a = (sy - b * sx) / L, ss = 0, st = 0, my = sy / L;
    for (i = 0; i < L; i++) { var f = a + b * i, d = P.y[i0 + i]; ss += (d - f) * (d - f); st += (d - my) * (d - my); }
    var r2 = st > 0 ? Math.max(0, Math.min(1, 1 - ss / st)) : 0;
    var sdv = P.sd[t], atrp = P.hasHL && fin(P.atr[t]) ? P.atr[t] / P.k[t].c / 1.25 : null;
    var sig = fin(sdv) && fin(atrp) ? 0.5 * sdv + 0.5 * atrp : fin(sdv) ? sdv : fin(atrp) ? atrp : 0.02;
    sig = Math.max(sig, 1e-4);
    var mom = (LN(P.e12[t]) - LN(P.e26[t])) / 7;
    var R = P.rsi[t], dev = fin(P.s20[t]) ? P.y[t] - LN(P.s20[t]) : 0, mrw = R == null ? 0.5 : (R > 70 || R < 30) ? 1 : 0.5;
    return { t: t, L: L, slope: b, r2: r2, sigma: sig, mom: mom, rsi: R, dev: dev, mrw: mrw };
  }
  function damp(h, tau) { return tau * (1 - EXP(-h / tau)); }
  function comps(S, h) {
    var trend = S.slope * S.r2 * damp(h, S.L), mom = S.mom * damp(h, 20), mr = -S.dev * S.mrw * (1 - EXP(-h / 10));
    return { trend: trend, mom: mom, mr: mr, E: W_TREND * trend + W_MOM * mom + W_MR * mr };
  }
  function phi(x) { /* standard normal CDF (Abramowitz-Stegun 7.1.26) */
    var s = x < 0 ? -1 : 1; x = AB(x) / SQ(2); var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * EXP(-x * x);
    return 0.5 * (1 + s * y);
  }
  function predictAt(S, c, h) {
    var C = comps(S, h), s = S.sigma * SQ(h), E = C.E, pUp = phi(E / s);
    return { bars: h, E: E, pct: (EXP(E) - 1) * 100, mid: c * EXP(E), pUp: pUp, dir: pUp > 0.53 ? 1 : pUp < 0.47 ? -1 : 0, sign: E > 0 ? 1 : E < 0 ? -1 : 0,
      lo50: c * EXP(E - Z50 * s), hi50: c * EXP(E + Z50 * s), lo80: c * EXP(E - Z80 * s), hi80: c * EXP(E + Z80 * s), comps: C };
  }

  /* walk-forward backtest: forecast made at t with data ≤ t, compared with close at t+h */
  function backtest(P, hs, opt) {
    opt = opt || {}; var minH = opt.minHist || 60, maxS = opt.maxSamples || 250, out = {};
    hs.forEach(function (H) {
      var h = H.bars || H, last = P.n - 1 - h, res = { n: 0, hit: null, mae: null, maeNaive: null, cover80: null, samples: [] };
      if (!(h > 0) || last < minH) { out[H.key || h] = res; return; }
      var span = last - minH + 1, step = Math.max(1, Math.ceil(span / maxS)), hits = 0, cnt = 0, ae = 0, an = 0, cov = 0;
      for (var t = last; t >= minH; t -= step) {
        var S = stateAt(P, t), p = predictAt(S, P.k[t].c, h), real = P.y[t + h] - P.y[t], rp = (EXP(real) - 1) * 100;
        if (p.sign !== 0 && real !== 0) { cnt++; if ((real > 0) === (p.sign > 0)) hits++; }
        ae += AB(p.pct - rp); an += AB(rp); var z = AB(real - p.E) / (S.sigma * SQ(h)); if (z <= Z80) cov++;
        res.n++; if (res.samples.length < 400) res.samples.push({ t: t, pred: p.pct, real: rp });
      }
      res.hit = cnt ? hits / cnt : null; res.dirN = cnt; res.mae = res.n ? ae / res.n : null; res.maeNaive = res.n ? an / res.n : null; res.cover80 = res.n ? cov / res.n : null;
      out[H.key || h] = res;
    });
    return out;
  }

  /* main entry: k = candles [{t,o,h,l,c,v}] ascending; market tse|cert|crypto|file; tf D|W|M or crypto tf */
  function run(k, market, tf, opt) {
    opt = opt || {};
    k = (k || []).filter(function (x) { return x && fin(x.c) && x.c > 0; });
    var n = k.length; if (n < 30) return { ok: false, n: n, why: "برای پیش‌بینی دست‌کم ۳۰ کندل لازم است" };
    var P = prep(k), S = stateAt(P, n - 1), c = k[n - 1].c, hs = horizons(market, tf);
    var bt = opt.noBacktest ? {} : backtest(P, hs.filter(function (h) { return h.bars > 0; }), opt);
    var rows = hs.map(function (H) {
      if (!H.bars) return { key: H.key, fa: H.fa, bars: 0, na: "در این تایم‌فریم معنا ندارد" };
      var p = predictAt(S, c, H.bars), b = bt[H.key] || { n: 0 };
      var low = !(b.n >= 20 && b.dirN >= 10 && b.hit != null && b.hit > 0.52);
      return Object.assign({ key: H.key, fa: H.fa, unit: H.unit, bt: b, lowConf: low, longVsData: H.bars > n / 2 }, p);
    });
    return { ok: true, n: n, last: c, lastT: k[n - 1].t, sigma: S.sigma, state: S, rows: rows, market: market, tf: tf, disc: DISC,
      weights: { trend: W_TREND, mom: W_MOM, mr: W_MR } };
  }
  /* cone path for one horizon: [{h, mid, lo50, hi50, lo80, hi80}] for h = 0..H (step-thinned to ≤ 60 points) */
  function path(F, key) {
    var R = F && F.rows && F.rows.find(function (r) { return r.key === key; }); if (!R || !R.bars) return [];
    var H = R.bars, step = Math.max(1, Math.ceil(H / 60)), out = [], c = F.last;
    for (var h = 0; h <= H; h += step) { if (h === 0) { out.push({ h: 0, mid: c, lo50: c, hi50: c, lo80: c, hi80: c }); continue; } var p = predictAt(F.state, c, h); out.push({ h: h, mid: p.mid, lo50: p.lo50, hi50: p.hi50, lo80: p.lo80, hi80: p.hi80 }); }
    if (out[out.length - 1].h !== H) { var q = predictAt(F.state, c, H); out.push({ h: H, mid: q.mid, lo50: q.lo50, hi50: q.hi50, lo80: q.lo80, hi80: q.hi80 }); }
    return out;
  }
  var api = { HZ: HZ, DISC: DISC, horizons: horizons, prep: prep, stateAt: stateAt, comps: comps, predictAt: predictAt, backtest: backtest, run: run, path: path, phi: phi, Z50: Z50, Z80: Z80 };
  root.RForecast = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
