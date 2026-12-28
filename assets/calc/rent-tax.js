/* 월세 세액공제(2026 vs 2027 지급분) · 고향사랑기부금 계산기 — 순수 계산 로직
   근거 1) 월세액에 대한 세액공제: 조세특례제한법 제95조의2, 시행령 제95조
        — 법률 제22152호(2026-12-22 공포) 부칙 제55조(지급일 기준), 국세청 2026-12-16 보도자료(nttSn=1356780)
        · 2026년 지급분(2027.1~2 정산): 연 1,000만 원 한도, 17%(총급여 5,500만 원 이하) / 15%(5,500만~8,000만 원)
        · 2027년 지급분(2028.1~2 정산): 연 1,400만 원 한도, 같은 공제율 + 2027~2029 청년 17% 특례(나이 범위 시행령 미확정)
        · 총급여 8,000만 원 초과면 대상 아님(0원)
        · 지방소득세 = 소득세 세액공제액의 10% (지방세 포함 총 절세 = 소득세 × 1.1)
   근거 2) 고향사랑기부금 세액공제: 조세특례제한법 제58조 제1항, 지방세특례제한법 제167조의2
        — 한국세무사회 2026-12-24 보도자료
        · 10만 원 이하: 국세 = 기부액 × 100/110 (지방세 포함 100%)
        · 10만 원 초과~20만 원 이하: 국세 40% (지방세 포함 44%)
        · 20만 원 초과: 국세 15% (지방세 포함 16.5%) / 특별재난지역 선포일부터 3개월 이내 기부는 초과분 30%(지방세 포함 33%)
        · 답례품 포인트 한도 30% (유효기간 5년)
  1원 미만은 각 구간별로 버림(fixture: 100,000원 → 국세 90,909 + 지방세 9,091 = 100,000원).
  참고용 추정치이며 실제 세액은 결정세액·회사 정산·세무 전문가 확인을 따른다. */
(function (root) {
  "use strict";

  var RENT = {
    salaryLimit: 80000000,        // 총급여 8,000만 원 이하 대상
    highRateLimit: 55000000,      // 총급여 5,500만 원 이하 17% / 초과 15%
    rateLowPct: 17,
    rateHighPct: 15,
    rateYouthPct: 17,             // 2027~2029 청년 17% 특례 (나이 범위 대통령령 미확정)
    caps: { 2026: 10000000, 2027: 14000000 },
    localTaxPct: 10,
    cashReceiptPct: 30,
    marginalPcts: [6, 15, 24],
    defaultMarginalPct: 15,
    maxAmount: 1000000000000
  };

  var DONATION = {
    maxAmount: 20000000,
    b1Limit: 100000,
    b2Limit: 200000,
    b1GrossPct: 100,
    b2GrossPct: 44,
    b2NationalPct: 40,
    b3GrossTenths: 165,           // 16.5% (1/1000 단위)
    b3NationalTenths: 150,        // 15%
    b3DisasterGrossTenths: 330,   // 33%
    b3DisasterNationalTenths: 300, // 30%
    rewardPct: 30,
    rewardYears: 5,
    presets: [100000, 200000, 300000, 500000, 1000000],
    deadline: "2026-12-31(목) 23:30"
  };

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function parseAmount(value, field, label, opts) {
    opts = opts || {};
    var n = toNumber(value, NaN);
    if (!isFinite(n)) {
      return { ok: false, field: field, error: label + "을(를) 숫자로 입력해 주세요." };
    }
    n = Math.floor(n);
    if (opts.requiredPositive && n <= 0) {
      return { ok: false, field: field, error: label + "을(를) 1원 이상 숫자로 입력해 주세요." };
    }
    if (n < 0) {
      return { ok: false, field: field, error: label + "은(는) 0원 이상이어야 합니다." };
    }
    if (n > (opts.max || RENT.maxAmount)) {
      if (opts.maxMessage) return { ok: false, field: field, error: opts.maxMessage };
      return { ok: false, field: field, error: label + "은(는) " + (opts.max || RENT.maxAmount).toLocaleString("en-US") + "원 이하로 입력해 주세요." };
    }
    return { ok: true, value: n };
  }

  function normalizeMarginal(value) {
    var n = Math.floor(toNumber(value, RENT.defaultMarginalPct));
    if (!isFinite(n) || RENT.marginalPcts.indexOf(n) === -1) return RENT.defaultMarginalPct;
    return n;
  }

  /* ---------- 탭 1: 월세 세액공제 ---------- */
  function rentYear(rent, cap, ratePct, eligible) {
    if (!eligible || ratePct <= 0) {
      return { cap: cap, base: 0, capped: false, ratePct: 0, incomeTax: 0, localTax: 0, total: 0 };
    }
    var base = Math.min(rent, cap);
    var incomeTax = Math.floor(base * ratePct / 100);
    var localTax = Math.floor(incomeTax * RENT.localTaxPct / 100);
    return {
      cap: cap,
      base: base,
      capped: rent > cap,
      ratePct: ratePct,
      incomeTax: incomeTax,
      localTax: localTax,
      total: incomeTax + localTax
    };
  }

  function computeRent(input) {
    input = input || {};
    var rentCheck = parseAmount(input.rent, "rent", "연간 순수 월세액", { requiredPositive: false });
    if (!rentCheck.ok) return rentCheck;
    var grossCheck = parseAmount(input.grossSalary, "grossSalary", "연간 총급여", { requiredPositive: true });
    if (!grossCheck.ok) return grossCheck;

    var rent = rentCheck.value;
    var gross = grossCheck.value;
    var youth = input.youth === true || input.youth === "true" || input.youth === "on" || input.youth === "1";
    var marginalPct = normalizeMarginal(input.marginalRate);

    var eligible = gross <= RENT.salaryLimit;
    var band = gross <= RENT.highRateLimit ? "low" : (eligible ? "high" : "out");
    var rate2026 = eligible ? (band === "low" ? RENT.rateLowPct : RENT.rateHighPct) : 0;
    // 2027~2029 청년 17% 특례 참고 토글: 2027년 지급분부터 적용(가정), 나이 범위는 시행령 미확정
    var youthApplied = youth && eligible && band === "high";
    var rate2027 = eligible ? ((band === "low" || youth) ? RENT.rateYouthPct : RENT.rateHighPct) : 0;

    var y2026 = rentYear(rent, RENT.caps[2026], rate2026, eligible);
    var y2027 = rentYear(rent, RENT.caps[2027], rate2027, eligible);
    y2026.year = 2026;
    y2027.year = 2027;

    var deduction = Math.floor(rent * RENT.cashReceiptPct / 100);
    var saving = Math.floor(deduction * marginalPct / 100);
    var savingWithLocal = Math.floor(saving * (100 + RENT.localTaxPct) / 100);

    return {
      ok: true,
      rent: rent,
      grossSalary: gross,
      eligible: eligible,
      band: band,
      youth: youth,
      youthApplied: youthApplied,
      marginalPct: marginalPct,
      rate2026: rate2026,
      rate2027: rate2027,
      y2026: y2026,
      y2027: y2027,
      diff: y2027.total - y2026.total,
      diffIncomeTax: y2027.incomeTax - y2026.incomeTax,
      cash: {
        ratePct: RENT.cashReceiptPct,
        deduction: deduction,
        marginalPct: marginalPct,
        saving: saving,
        savingWithLocal: savingWithLocal
      },
      advantage: eligible ? y2027.total - savingWithLocal : null
    };
  }

  /* ---------- 탭 2: 고향사랑기부금 ---------- */
  function computeDonation(input) {
    input = input || {};
    var amountCheck = parseAmount(input.amount, "amount", "연간 기부금액", {
      requiredPositive: false,
      max: DONATION.maxAmount,
      maxMessage: "고향사랑기부금은 연 한도 2,000만 원(20,000,000원)까지 기부할 수 있습니다."
    });
    if (!amountCheck.ok) return amountCheck;

    var g = amountCheck.value;
    var disaster = input.disaster === true || input.disaster === "true" || input.disaster === "on" || input.disaster === "1";

    var a1 = Math.min(g, DONATION.b1Limit);
    var a2 = Math.max(0, Math.min(g, DONATION.b2Limit) - DONATION.b1Limit);
    var a3 = Math.max(0, g - DONATION.b2Limit);

    // 구간 1: 10만 원 이하 — 지방세 포함 100%, 국세 = ×100/110
    var b1Gross = a1;
    var b1Nat = Math.floor(a1 * 100 / 110);
    var b1Loc = b1Gross - b1Nat;

    // 구간 2: 10만~20만 원 — 국세 40%, 지방세 포함 44%
    var b2Gross = Math.floor(a2 * DONATION.b2GrossPct / 100);
    var b2Nat = Math.floor(a2 * DONATION.b2NationalPct / 100);
    var b2Loc = b2Gross - b2Nat;

    // 구간 3: 20만 원 초과 — 국세 15%(특별재난지역 30%), 지방세 포함 16.5%(33%)
    var b3GrossTenths = disaster ? DONATION.b3DisasterGrossTenths : DONATION.b3GrossTenths;
    var b3NatTenths = disaster ? DONATION.b3DisasterNationalTenths : DONATION.b3NationalTenths;
    var b3Gross = Math.floor(a3 * b3GrossTenths / 1000);
    var b3Nat = Math.floor(a3 * b3NatTenths / 1000);
    var b3Loc = b3Gross - b3Nat;

    var national = b1Nat + b2Nat + b3Nat;
    var local = b1Loc + b2Loc + b3Loc;
    var credit = national + local;
    var reward = Math.floor(g * DONATION.rewardPct / 100);
    var benefit = credit + reward;
    var netBurden = g - benefit;

    return {
      ok: true,
      amount: g,
      disaster: disaster,
      brackets: [
        {
          key: "b1", label: "10만 원 이하", amount: a1,
          grossPct: DONATION.b1GrossPct, nationalPct: null,
          gross: b1Gross, national: b1Nat, local: b1Loc
        },
        {
          key: "b2", label: "10만~20만 원", amount: a2,
          grossPct: DONATION.b2GrossPct, nationalPct: DONATION.b2NationalPct,
          gross: b2Gross, national: b2Nat, local: b2Loc
        },
        {
          key: "b3", label: "20만 원 초과", amount: a3,
          grossPct: disaster ? 33 : 16.5, nationalPct: disaster ? 30 : 15,
          gross: b3Gross, national: b3Nat, local: b3Loc
        }
      ],
      national: national,
      local: local,
      credit: credit,
      reward: reward,
      benefit: benefit,
      netBurden: netBurden,
      isNetGain: benefit > g,
      exceedsMax: false
    };
  }

  function donationTable(disaster) {
    var rows = [];
    for (var i = 0; i < DONATION.presets.length; i++) {
      var r = computeDonation({ amount: DONATION.presets[i], disaster: disaster === true || disaster === "true" });
      if (r.ok) rows.push(r);
    }
    return rows;
  }

  var api = {
    computeRent: computeRent,
    computeDonation: computeDonation,
    donationTable: donationTable,
    RENT: RENT,
    DONATION: DONATION,
    _internal: {
      toNumber: toNumber,
      parseAmount: parseAmount,
      normalizeMarginal: normalizeMarginal
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.rentTax = api;
})(typeof window !== "undefined" ? window : globalThis);
