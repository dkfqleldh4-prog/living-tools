/* 월급 실수령액 간이 계산기 — 순수 계산 로직
   2027년 요율 기준 추정치 (2027-01-01 시행 시행령 반영).
   국민연금 10%(법률 제20903호 확정), 건강보험 7.19%(동결 확정),
   장기요양 0.9994%/건보료의 13.90%(2026-12-22 국무회의 의결 확정, 2027.1.1 시행),
   고용보험 실업급여 2.0%(근로자 1.0%, 대통령령 제37053호 2026-12-31 공포, 2027.1.1 시행 — 제12조제1항제2호 1천분의 20).
   실제 급여명세서와는 차이가 있을 수 있다. */
(function (root) {
  "use strict";

  var RATES = {
    year: 2027,
    pensionTotal: 0.10,        // 국민연금 10.0% (근로자 5.0%) — 법률 제20903호 확정
    pensionEmployee: 0.05,
    healthTotal: 0.0719,       // 건강보험 7.19% (근로자 3.595%) — 동결 확정
    healthEmployee: 0.03595,
    careTotal: 0.009994,       // 장기요양 0.9994% (건강보험료 대비 13.90%) — 2026-12-22 국무회의 의결(확정, 2027.1.1 시행)
    careRatio: 13.90,          // 장기요양 = 근로자 건강보험료 × 13.90% (원 단위 10원 미만 절사)
    employmentEmployee: 0.01,  // 고용보험(실업급여) 근로자 1.0% — 대통령령 제37053호 제12조제1항제2호(2027-01-01 시행)
    employmentTotal: 0.02,     // 실업급여 보험료율 2.0% (근로자 1.0% + 사업주 1.0%)
    pensionMinBase: 410000,    // 국민연금 기준소득월액 하한 (2026.7.1~2027.6.30)
    pensionMaxBase: 6590000,   // 기준소득월액 상한 (2026.7.1~2027.6.30)
    healthMinEmployee: 10080,  // 건강보험료 근로자분 하한 (2026년 고시 기준, 총액 20,160원의 절반)
    healthMaxEmployee: 4591740 // 건강보험료 근로자분 상한 (2026년 고시 기준, 총액 9,183,480원의 절반)
  };

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function floor10(n) {
    if (n <= 0) return 0;
    // 부동소수점 오차(예: 2,800,000 × 0.01)로 10원이 깎이지 않도록 센트 단위로 반올림 후 절사
    return Math.floor(Math.round(n * 100) / 100 / 10) * 10;
  }

  // 소득세법 제47조 근로소득공제
  function laborDeduction(gross) {
    var d;
    if (gross <= 5000000) d = gross * 0.7;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.4;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    if (d > 20000000) d = 20000000;
    if (d > gross) d = gross;
    return d;
  }

  // 소득세법 제55조 기본세율
  function baseTax(taxable) {
    if (taxable <= 0) return 0;
    if (taxable <= 14000000) return taxable * 0.06;
    if (taxable <= 50000000) return 840000 + (taxable - 14000000) * 0.15;
    if (taxable <= 88000000) return 6240000 + (taxable - 50000000) * 0.24;
    if (taxable <= 150000000) return 15360000 + (taxable - 88000000) * 0.35;
    if (taxable <= 300000000) return 37060000 + (taxable - 150000000) * 0.38;
    if (taxable <= 500000000) return 94060000 + (taxable - 300000000) * 0.4;
    if (taxable <= 1000000000) return 174060000 + (taxable - 500000000) * 0.42;
    return 384060000 + (taxable - 1000000000) * 0.45;
  }

  // 소득세법 제59조 근로소득세액공제 (공제액과 총급여별 한도 중 작은 값)
  function laborTaxCredit(computedTax, gross) {
    if (computedTax <= 0) return 0;
    var credit = computedTax <= 1300000
      ? computedTax * 0.55
      : 715000 + (computedTax - 1300000) * 0.3;
    var limit;
    if (gross <= 33000000) limit = 740000;
    else if (gross <= 70000000) limit = Math.max(660000, 740000 - (gross - 33000000) * 0.008);
    else if (gross <= 120000000) limit = Math.max(500000, 660000 - (gross - 70000000) * 0.5);
    else limit = Math.max(200000, 500000 - (gross - 120000000) * 0.5);
    return Math.min(credit, limit);
  }

  function compute(input) {
    input = input || {};
    var monthly = toNumber(input.monthly, NaN);
    var nonTaxable = toNumber(input.nonTaxable, 0);
    var family = toNumber(input.family, 1);

    if (!isFinite(monthly) || monthly < 0) {
      return { ok: false, error: "월급(세전)을 0 이상의 숫자로 입력해 주세요." };
    }
    if (monthly > 1e10) {
      return { ok: false, error: "월급은 100억 원 이하로 입력해 주세요." };
    }
    if (!isFinite(nonTaxable) || nonTaxable < 0) nonTaxable = 0;
    if (nonTaxable > monthly) {
      return { ok: false, error: "비과세액은 월급(세전)보다 클 수 없습니다." };
    }
    if (!isFinite(family) || family < 1) family = 1;
    if (family > 10) family = 10;
    family = Math.floor(family);

    var base = monthly - nonTaxable;

    var pension = 0, health = 0, care = 0, employment = 0;
    if (base > 0) {
      var pensionBase = Math.min(Math.max(base, RATES.pensionMinBase), RATES.pensionMaxBase);
      pension = floor10(pensionBase * RATES.pensionEmployee);
      health = Math.min(Math.max(floor10(base * RATES.healthEmployee), RATES.healthMinEmployee), RATES.healthMaxEmployee);
      care = floor10(health * RATES.careRatio / 100);
      employment = floor10(base * RATES.employmentEmployee);
    }
    var insuranceTotal = pension + health + care + employment;

    // 소득세: 연간 기준으로 계산해 12로 나눈 간이 추정
    var annualGross = base * 12;
    var laborIncome = annualGross - laborDeduction(annualGross);
    var basicDeduction = 1500000 * family;
    var pensionAnnual = pension * 12;
    var otherInsuranceAnnual = (health + care + employment) * 12;

    // 선택 A: 건강·고용보험료 소득공제 (표준세액공제 없음)
    var taxableA = Math.max(0, laborIncome - basicDeduction - pensionAnnual - otherInsuranceAnnual);
    var taxA = baseTax(taxableA);
    var finalA = Math.max(0, taxA - laborTaxCredit(taxA, annualGross));

    // 선택 B: 표준세액공제 13만 원 (건강·고용보험료 공제 없음)
    var taxableB = Math.max(0, laborIncome - basicDeduction - pensionAnnual);
    var taxB = baseTax(taxableB);
    var finalB = Math.max(0, taxB - laborTaxCredit(taxB, annualGross) - 130000);

    var annualIncomeTax = Math.min(finalA, finalB);
    var incomeTax = floor10(annualIncomeTax / 12);
    var localTax = floor10(incomeTax * 0.1);
    if (incomeTax === 0) localTax = 0;

    var totalDeduction = insuranceTotal + incomeTax + localTax;
    var net = monthly - totalDeduction;

    return {
      ok: true,
      year: RATES.year,
      monthly: monthly,
      nonTaxable: nonTaxable,
      base: base,
      family: family,
      pension: pension,
      health: health,
      care: care,
      employment: employment,
      insuranceTotal: insuranceTotal,
      incomeTax: incomeTax,
      localTax: localTax,
      totalDeduction: totalDeduction,
      net: net,
      effectiveRate: monthly > 0 ? Math.round((totalDeduction / monthly) * 1000) / 10 : 0,
      annualNet: net * 12
    };
  }

  var api = { compute: compute, RATES: RATES, _internal: { laborDeduction: laborDeduction, baseTax: baseTax, laborTaxCredit: laborTaxCredit } };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.salary = api;
})(typeof window !== "undefined" ? window : globalThis);
