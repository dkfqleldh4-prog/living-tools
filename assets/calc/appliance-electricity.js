/* 가전 1회·월 전기요금 계산기 (한전 주택용 저압 누진제) — 순수 계산 로직 */
(function (root) {
  "use strict";

  function toNumber(value) {
    if (value === "" || value === null || value === undefined) return NaN;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function calcBill(kwh, season) {
    var k = Math.max(0, Math.floor(kwh));
    var t1 = season === "summer" ? 300 : 200;
    var t2 = season === "summer" ? 450 : 400;

    var base = 910;
    var tier = 1;
    var energy = 0;

    if (k <= t1) {
      base = 910;
      tier = 1;
      energy = k * 120.0;
    } else if (k <= t2) {
      base = 1600;
      tier = 2;
      energy = t1 * 120.0 + (k - t1) * 214.6;
    } else {
      base = 7300;
      tier = 3;
      energy = t1 * 120.0 + (t2 - t1) * 214.6 + (k - t2) * 307.3;
    }

    var climate = k * 9.0;
    var fuel = k * 5.0;
    var subtotal = base + Math.floor(energy) + climate + fuel;
    var vat = Math.round(subtotal * 0.1);
    var fund = Math.floor((subtotal * 0.027) / 10) * 10;
    var total = Math.floor((subtotal + vat + fund) / 10) * 10;
    return { total: total, tier: tier };
  }

  function compute(input) {
    input = input || {};
    var wh = toNumber(input.wh);
    var times = toNumber(input.times);
    var baseKwh = toNumber(input.baseKwh);
    var season = input.season === "summer" ? "summer" : "other";

    if (!isFinite(wh) || wh < 0) wh = 0;
    if (!isFinite(times) || times < 0) times = 0;
    if (!isFinite(baseKwh) || baseKwh < 0) baseKwh = 0;

    times = Math.floor(times);

    var addKwh = (wh * times) / 1000;
    var before = calcBill(baseKwh, season);
    var after = calcBill(baseKwh + addKwh, season);
    var diff = Math.max(0, after.total - before.total);

    var bOther = calcBill(baseKwh, "other");
    var aOther = calcBill(baseKwh + addKwh, "other");
    var bSum = calcBill(baseKwh, "summer");
    var aSum = calcBill(baseKwh + addKwh, "summer");
    var year =
      Math.max(0, aOther.total - bOther.total) * 10 +
      Math.max(0, aSum.total - bSum.total) * 2;

    return {
      ok: true,
      wh: wh,
      times: times,
      baseKwh: baseKwh,
      season: season,
      addKwh: addKwh,
      before: before,
      after: after,
      diff: diff,
      perUseFee: times > 0 ? Math.round(diff / times) : 0,
      yearFee: year,
      tierJump: after.tier > before.tier,
      jumpFrom: before.tier,
      jumpTo: after.tier
    };
  }

  var api = { calcBill: calcBill, compute: compute };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.applianceElectricity = api;
})(typeof window !== "undefined" ? window : globalThis);
