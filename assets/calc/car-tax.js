/* 2027 자동차세 연납 계산기 — 순수 계산 로직
   기준: 지방세법 제127조(과세표준과 세율)·제128조(납기와 징수방법)·제151조(지방교육세),
   지방세법 시행령 제125조 제6항(이자율 연 5%, 현행 대통령령 제36878호, 시행 2026. 12. 3.),
   지방세기본법 제24조(기한의 특례). 2026-12-26 확인.
   비영업용 승용차 표준세율 기준 추정치이며, 실제 고지서·지자체 조례·감면이 우선한다. */
(function (root) {
  "use strict";

  var RULES = {
    year: 2027,
    ccBrackets: [
      { max: 1000, rate: 80 },
      { max: 1600, rate: 140 },
      { max: Infinity, rate: 200 }
    ],
    evBase: 100000,          // 비영업용 전기·수소 승용차 자동차세 정액(연)
    eduRate: 0.30,           // 지방교육세 = 자동차세의 30%
    annualRate: 0.05,        // 시행령 제125조 제6항 이자율 연 5%
    tinyThreshold: 100000,   // 연세액(자동차세) 10만 원 이하 → 6월·9월 연납 대상 아님
    minRegYear: 1990,
    maxCc: 10000
  };

  /* 연납 시기별 공제
     - 1월·3월: 연세액 × (납부기한 다음 날 ~ 12월 31일 일수 / 365) × 5%
     - 6월: 제2기분(연세액의 1/2) × 5%
     - 9월: 제2기분 × (92일 / 184일) × 5% */
  var PERIODS = [
    { month: 1, label: "1월", window: "1월 16일 ~ 2월 1일", target: "2월~12월분 (334일)", days: 334, denom: 365, share: 1, flat: false },
    { month: 3, label: "3월", window: "3월 16일 ~ 3월 31일", target: "4월~12월분 (275일)", days: 275, denom: 365, share: 1, flat: false },
    { month: 6, label: "6월", window: "6월 16일 ~ 6월 30일", target: "제2기분 7월~12월분", days: 0, denom: 1, share: 0.5, flat: true },
    { month: 9, label: "9월", window: "9월 16일 ~ 9월 30일", target: "제2기분 중 10월~12월분 (92일)", days: 92, denom: 184, share: 0.5, flat: false }
  ];

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function bracketRateFor(cc) {
    for (var i = 0; i < RULES.ccBrackets.length; i++) {
      if (cc <= RULES.ccBrackets[i].max) return RULES.ccBrackets[i].rate;
    }
    return RULES.ccBrackets[RULES.ccBrackets.length - 1].rate;
  }

  function reductionRateFor(age) {
    if (age === null || age === undefined) return 0;
    if (age <= 2) return 0;
    return Math.min(50, (age - 2) * 5);
  }

  function factorOf(p) {
    if (p.flat) return p.share * RULES.annualRate;
    return p.share * (p.days / p.denom) * RULES.annualRate;
  }

  function formulaOf(p) {
    if (p.flat) return "제2기분 세액 × 5%";
    if (p.share === 1) return "연세액 × " + p.days + "/" + p.denom + " × 5%";
    return "제2기분 세액 × " + p.days + "/" + p.denom + " × 5%";
  }

  function discountOf(total, p) {
    if (p.flat) return Math.round(total * p.share * RULES.annualRate);
    return Math.round(total * p.share * (p.days / p.denom) * RULES.annualRate);
  }

  /* 차령(년차) = 2027 − 최초 등록연도 + 1 (1~6월 등록 차량 기준) */
  function ageFor(regYear) {
    return RULES.year - regYear + 1;
  }

  function compute(input) {
    input = input || {};
    var type = input.type === "ev" ? "ev" : "ice";
    var month = toNumber(input.month, 1);

    var cc = null, bracketRate = null, regYear = null, age = null, reductionRate = 0, grossBase = 0;

    if (type === "ev") {
      grossBase = RULES.evBase;
    } else {
      cc = toNumber(input.cc, NaN);
      if (!isFinite(cc) || cc <= 0) {
        return { ok: false, error: "배기량(cc)을 1~10,000 사이 숫자로 입력해 주세요." };
      }
      if (cc > RULES.maxCc) {
        return { ok: false, error: "배기량(cc)은 10,000cc 이하로 입력해 주세요." };
      }
      cc = Math.floor(cc);
      bracketRate = bracketRateFor(cc);
      grossBase = cc * bracketRate;

      regYear = toNumber(input.regYear, NaN);
      if (!isFinite(regYear) || regYear < RULES.minRegYear || regYear > RULES.year) {
        return { ok: false, error: "최초 등록연도를 1990~2027년 사이에서 고르세요." };
      }
      regYear = Math.floor(regYear);
      age = ageFor(regYear);
      reductionRate = reductionRateFor(age);
    }

    // 차령 경감: 기분세액(A/2) × (100 − 경감률)% × 2
    var base;
    if (reductionRate > 0) {
      var half = grossBase / 2;
      base = Math.floor((half * (100 - reductionRate)) / 100) * 2;
    } else {
      base = grossBase;
    }

    var edu = Math.floor((base * 3) / 10); // 지방교육세 = 자동차세의 30% (원 미만 절사)
    var total = base + edu;
    var tiny = base <= RULES.tinyThreshold;

    var periods = PERIODS.map(function (p) {
      var f = factorOf(p);
      var d = discountOf(total, p);
      return {
        month: p.month,
        label: p.label,
        window: p.window,
        target: p.target,
        formula: formulaOf(p),
        factor: f,
        ratePct: Math.round(f * 10000) / 100,
        discount: d,
        pay: total - d,
        eligible: !(tiny && (p.month === 6 || p.month === 9))
      };
    });

    var picked = null;
    for (var i = 0; i < periods.length; i++) {
      if (periods[i].month === month) picked = periods[i];
    }
    if (!picked) {
      return { ok: false, error: "연납 신청 월은 1월·3월·6월·9월 중에서 고르세요." };
    }

    var fellBack = false;
    if (!picked.eligible) {
      picked = periods[0];
      fellBack = true;
    }

    return {
      ok: true,
      year: RULES.year,
      type: type,
      cc: cc,
      bracketRate: bracketRate,
      regYear: regYear,
      age: age,
      reductionRate: reductionRate,
      grossBase: grossBase,
      base: base,
      edu: edu,
      total: total,
      tiny: tiny,
      period: picked,
      periods: periods,
      fellBack: fellBack
    };
  }

  var api = {
    compute: compute,
    RULES: RULES,
    PERIODS: PERIODS,
    _internal: {
      bracketRateFor: bracketRateFor,
      reductionRateFor: reductionRateFor,
      factorOf: factorOf,
      discountOf: discountOf,
      ageFor: ageFor
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.carTax = api;
})(typeof window !== "undefined" ? window : globalThis);
