/* 2027 청년미래적금 3차 만기 수령액 · 소급 신청 · 중도해지 재가입 계산기 — 순수 계산 로직
   근거) 조세특례제한법 제91조의25(법률 제22152호), 금융위원회 카드뉴스 cnId=3604(2026-12-23),
        금융위원회 보도참고 88309(2026-12-03), 서민금융진흥원 25% 소급 신청 안내(2026-12-23~2027-01-08)
   · 유형별 정부기여금: 일반형 6% / 기존 우대형 12% / 3차 우대형 15% / 3차 지방 중소기업 25%
     — 월 기여금 = 월 납입액 × 기여금율(월 50만 원 기준 3.0만 / 6.0만 / 7.5만 / 12.5만 원)
   · 은행 이자(비과세): 월 적금 단리 = 월 납입액 × 적용 연금리/100 ÷ 12 × n(n+1)/2
   · 예상 만기 수령액 = 원금 + 은행 이자(비과세) + 정부기여금 (기여금 이자 미포함)
   · 일반 과세(15.4%) 적금 대비 절세액 = 정부기여금 + 이자 비과세 절감액(이자 × 15.4%)
   · 환산 연 단리 수익률 = (만기 수령액 − 원금) ÷ 원금 ÷ (가입 개월/12) × 100
   · 우대금리 구조: 기본 5.00% + 공통우대(총급여 3,600만 원 이하 0.5%p + 청년재무상담 0.2%p)
     + 은행 거래우대 1.3~2.3%p → 최고 연 8.00%
   · 기존 가입자 소급: 1·2차 비수도권(지방) 중소기업 우대형 25% 직접 신청 2027-01-08(금) 마감,
     기한 도과 시 15%만 적용. 일반형(6%)·수도권 우대형(12%→15%)은 자동 반영(2027년 3월 차액 지급 예정)
   · 중도해지 후 재가입: 2개월 대기, 재가입 시 정부기여금 인정 비율 (36 − 기존가입개월) ÷ 36,
     일반 중도해지 시 비과세 추징(이자 × 15.4%)
  참고용 추정치이며 실제 만기 수령액·기여금은 서민금융진흥원·취급기관 공고와 계좌 약정을 따른다. */
(function (root) {
  "use strict";

  var YS = {
    monthlyMin: 1000,
    monthlyMax: 500000,
    defaultMonthly: 500000,
    monthsMin: 1,
    monthsMax: 36,
    defaultMonths: 36,
    rateMin: 5.0,
    rateMax: 8.0,
    defaultRate: 7.0,
    baseRate: 5.0,
    commonLowPct: 0.5,      // 공통우대: 총급여 3,600만 원 이하
    consultPct: 0.2,        // 공통우대: 서민금융진흥원 청년재무상담 이수
    bankPrefMin: 1.3,       // 은행별 거래우대 1.3~2.3%p
    bankPrefMax: 2.3,
    defaultBankPref: 2.0,   // 기본 5.0 + 거래우대 2.0 = 7.0%
    taxPct: 15.4,           // 일반 과세 이자소득세(소득세 14% + 지방소득세 1.4%)
    maxAmount: 1000000000,
    types: [
      { key: "general",  label: "일반형",           short: "일반형 6%",        contribPct: 6,  tag: "소득요건 폐지" },
      { key: "existing", label: "기존 우대형",       short: "기존 우대형 12%",   contribPct: 12, tag: "2026년 이전 가입" },
      { key: "third",    label: "3차 우대형",        short: "3차 우대형 15%",    contribPct: 15, tag: "중소기업 청년" },
      { key: "local",    label: "3차 지방 중소기업", short: "3차 지방 중소기업 25%", contribPct: 25, tag: "비수도권 중소기업" }
    ],
    defaultType: "third",
    compareMonthly: 500000,
    compareMonths: 36,
    compareRates: [7.0, 8.0],
    retro: {
      deadline: "2027-01-08",
      deadlineLabel: "2027년 1월 8일(금)",
      waitMonths: 2,
      maxPrevMonths: 35,
      monthly: 500000,
      defaultPrevMonths: 12,
      defaultType: "third",
      taxPct: 15.4,
      illusRatePct: 7.0
    },
    banks: {
      asOf: "2026-12-22",
      basicPct: 5.0,
      high8: ["KB국민", "신한", "하나", "우리", "NH농협", "IBK기업", "우체국"],
      high7: ["Sh수협", "iM", "BNK부산", "광주", "전북", "BNK경남", "카카오뱅크"],
      upcoming: ["토스뱅크"]
    }
  };

  function typeByKey(key) {
    for (var i = 0; i < YS.types.length; i++) {
      if (YS.types[i].key === key) return YS.types[i];
    }
    return null;
  }

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function parseInteger(value, field, label, min, max, rangeMessage) {
    var n = toNumber(value, NaN);
    if (!isFinite(n)) {
      return { ok: false, field: field, error: label + "을(를) 숫자로 입력해 주세요." };
    }
    n = Math.floor(n);
    if (n < min || n > max) {
      return { ok: false, field: field, error: rangeMessage };
    }
    return { ok: true, value: n };
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  /* ---------- 탭 1: 3년 만기 수령액 ---------- */
  function computeSavings(input) {
    input = input || {};

    var monthlyCheck = parseInteger(
      input.monthly, "monthly", "월 납입액", YS.monthlyMin, YS.monthlyMax,
      "월 납입액은 1,000원 이상 500,000원 이하로 입력해 주세요."
    );
    if (!monthlyCheck.ok) return monthlyCheck;

    var monthsCheck = parseInteger(
      input.months, "months", "가입 기간", YS.monthsMin, YS.monthsMax,
      "가입 기간은 1개월 이상 36개월 이하로 입력해 주세요."
    );
    if (!monthsCheck.ok) return monthsCheck;

    var type = typeByKey(input.type || YS.defaultType);
    if (!type) {
      return { ok: false, field: "type", error: "가입 유형을 선택해 주세요." };
    }

    var rate = toNumber(input.rate, YS.defaultRate);
    if (!isFinite(rate)) {
      return { ok: false, field: "rate", error: "연 금리를 숫자로 입력해 주세요." };
    }
    rate = Math.round(rate * 10) / 10;
    if (rate < YS.rateMin || rate > YS.rateMax) {
      return { ok: false, field: "rate", error: "연 금리는 5.0% 이상 8.0% 이하로 입력해 주세요." };
    }

    var low = input.low === true || input.low === "true" || input.low === "on" || input.low === "1";
    var consult = input.consult === true || input.consult === "true" || input.consult === "on" || input.consult === "1";

    var commonPct = (low ? YS.commonLowPct : 0) + (consult ? YS.consultPct : 0);
    var appliedRate = round1(rate + commonPct);   // 0.1%p 단위
    var rateTenths = Math.round(appliedRate * 10);

    var monthly = monthlyCheck.value;
    var months = monthsCheck.value;

    var principal = monthly * months;
    // 단리: 월 납입액 × 연금리/100 ÷ 12 × n(n+1)/2  (0.1%p 정수 연산으로 부동소수 오차 방지)
    var interest = Math.floor(monthly * rateTenths * months * (months + 1) / 24000 + 1e-9);
    var monthlyContrib = Math.floor(monthly * type.contribPct / 100);
    var contribution = monthlyContrib * months;
    var maturity = principal + interest + contribution;

    var taxPct = YS.taxPct;
    var taxedInterest = Math.floor(interest * (1000 - Math.round(taxPct * 10)) / 1000 + 1e-9);
    var taxedMaturity = principal + taxedInterest;
    var taxSaved = maturity - taxedMaturity;
    var interestTaxSaved = interest - taxedInterest;

    var years = months / 12;
    var effectiveAnnualPct = principal > 0 ? round2((maturity - principal) / principal / years * 100) : 0;
    var taxedAnnualPct = round2(appliedRate * (100 - taxPct) / 100);

    return {
      ok: true,
      monthly: monthly,
      months: months,
      type: type,
      typeKey: type.key,
      contribPct: type.contribPct,
      rate: rate,
      low: low,
      consult: consult,
      commonPct: round1(commonPct),
      appliedRate: appliedRate,
      overBankMax: appliedRate > YS.rateMax + 1e-9,
      principal: principal,
      interest: interest,
      monthlyContrib: monthlyContrib,
      contribution: contribution,
      maturity: maturity,
      taxPct: taxPct,
      taxedInterest: taxedInterest,
      taxedMaturity: taxedMaturity,
      taxSaved: taxSaved,
      interestTaxSaved: interestTaxSaved,
      effectiveAnnualPct: effectiveAnnualPct,
      taxedAnnualPct: taxedAnnualPct,
      contributionInterestIncluded: false
    };
  }

  /* ---------- 4개 유형 한눈 비교 (월 50만 × 36개월 · 연 7%/8%) ---------- */
  function compareTable(monthly, months, rateOverride) {
    monthly = monthly || YS.compareMonthly;
    months = months || YS.compareMonths;
    var out = [];
    for (var i = 0; i < YS.types.length; i++) {
      var t = YS.types[i];
      var r7 = computeSavings({ monthly: monthly, months: months, type: t.key, rate: YS.compareRates[0], low: false, consult: false });
      var r8 = computeSavings({ monthly: monthly, months: months, type: t.key, rate: YS.compareRates[1], low: false, consult: false });
      var rCustom = (typeof rateOverride === "number" && isFinite(rateOverride))
        ? computeSavings({ monthly: monthly, months: months, type: t.key, rate: rateOverride, low: false, consult: false })
        : null;
      out.push({
        type: t,
        contribPct: t.contribPct,
        monthlyContrib: r7.monthlyContrib,
        contribution: r7.contribution,
        maturity7: r7.maturity,
        maturity8: r8.maturity,
        interest7: r7.interest,
        interest8: r8.interest,
        maturityCustom: rCustom ? rCustom.maturity : null
      });
    }
    return out;
  }

  /* ---------- 탭 2: 중도해지 후 재가입 감액 ---------- */
  function computeRetro(input) {
    input = input || {};
    var prevCheck = parseInteger(
      input.prevMonths, "prevMonths", "기존 가입 개월수", 0, YS.retro.maxPrevMonths,
      "기존 가입 개월수는 0개월 이상 35개월 이하로 입력해 주세요."
    );
    if (!prevCheck.ok) return prevCheck;

    var type = typeByKey(input.type || YS.retro.defaultType);
    if (!type) {
      return { ok: false, field: "type", error: "재가입 유형을 선택해 주세요." };
    }

    var prevMonths = prevCheck.value;
    var monthly = YS.retro.monthly;
    var recognizedMonths = YS.monthsMax - prevMonths;
    var ratioPct = round1(recognizedMonths / YS.monthsMax * 100);
    var monthlyContrib = Math.floor(monthly * type.contribPct / 100);
    var fullContribution = monthlyContrib * YS.monthsMax;
    var recognizedContribution = monthlyContrib * recognizedMonths;
    var reducedContribution = fullContribution - recognizedContribution;

    // 일반 중도해지 시 비과세 추징 예시: 기존 가입 개월 동안 연 7% 단리 이자 × 15.4%
    var illusTenths = Math.round(YS.retro.illusRatePct * 10);
    var illusInterest = Math.floor(monthly * illusTenths * prevMonths * (prevMonths + 1) / 24000 + 1e-9);
    var illusTax = Math.floor(illusInterest * Math.round(YS.retro.taxPct * 10) / 1000 + 1e-9);

    return {
      ok: true,
      prevMonths: prevMonths,
      type: type,
      typeKey: type.key,
      contribPct: type.contribPct,
      waitMonths: YS.retro.waitMonths,
      recognizedMonths: recognizedMonths,
      ratioPct: ratioPct,
      monthly: monthly,
      monthlyContrib: monthlyContrib,
      fullContribution: fullContribution,
      recognizedContribution: recognizedContribution,
      reducedContribution: reducedContribution,
      illusRatePct: YS.retro.illusRatePct,
      illusInterest: illusInterest,
      illusTax: illusTax,
      fullyRecognized: prevMonths === 0
    };
  }

  var api = {
    computeSavings: computeSavings,
    compareTable: compareTable,
    computeRetro: computeRetro,
    typeByKey: typeByKey,
    YS: YS,
    _internal: {
      toNumber: toNumber,
      parseInteger: parseInteger,
      round1: round1,
      round2: round2
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.youthSavings = api;
})(typeof window !== "undefined" ? window : globalThis);
