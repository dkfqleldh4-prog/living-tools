/* 2027 실업급여(구직급여)·법정 퇴직금 계산기 — 순수 계산 로직
   기준(2027-01-01 시행, 2026-12-31 공포):
   - 2027년 최저임금 시간급 10,700원(고용노동부 고시 제2026-60호), 2026년 10,320원
   - 구직급여율 60%, 하한액 = 최저임금 × 1일 소정근로시간 × 80% (고용보험법 제46조 제2항)
   - 2027년 1월 1일 이후 이직 — 고용보험법 시행령(대통령령 제37052호, 2026-12-31 공포, 2027-01-01 시행):
     제68조제1항 급여기초 임금일액 상한 = 최저임금 × 8시간 × 1.374 = 117,614원
     제104조의8제4항·제104조의15제4항 구직급여 1일 상한 = 그 60%
     → floor(10,700 × 8 × 1.374 × 60%) = 70,568원
   - 2026년 12월 31일까지 이직 — 같은 영 부칙 제2조 경과조치로 종전 상한액 68,100원
     (기초일액 상한 113,500원 × 60%)
   - 고용보험 적용 제외: 1개월간 보수 80만 원 미만(같은 영 제3조제1항), 복수 사업장 보수 합산 신청(제3조의3)
   - 소정급여일수: 고용보험법 별표 1
   - 법정 퇴직금: 근로자퇴직급여 보장법 제8조 — 평균임금 × 30일 × (재직일수 ÷ 365)
   참고용 추정치이며 실제 수급액·퇴직금은 고용24·고용센터·회사 정산 기준이 우선한다. */
(function (root) {
  "use strict";

  var RULES = {
    years: [2027, 2026],
    minWage: { 2027: 10700, 2026: 10320 },
    benefitRate: 0.6,                 // 구직급여율 60%
    lowerRate: 0.8,                   // 하한액 = 최저임금 × 소정근로시간 × 80%
    capMultiplier: 1.374,             // 2027 급여기초 임금일액 상한 배수 (시행령 제68조제1항, 대통령령 제37052호)
    baseDailyCap: { 2027: 117614, 2026: 113500 }, // 급여기초 임금일액 상한 (2027: floor(10,700 × 8 × 1.374), 2026: 종전)
    dailyCap: { 2027: 70568, 2026: 68100 },        // 구직급여 1일 상한 (2027: floor(10,700 × 8 × 1.374 × 0.6) = 70,568 / 2026: 부칙 제2조 종전 68,100)
    hoursOptions: [4, 5, 6, 7, 8],
    defaultHours: 8,
    ageUnder50: "under50",
    ageOver50: "over50",
    periodLabels: [
      "1년 미만",
      "1년 이상~3년 미만",
      "3년 이상~5년 미만",
      "5년 이상~10년 미만",
      "10년 이상"
    ],
    benefitDays: {
      under50: [120, 150, 180, 210, 240],
      over50: [120, 180, 210, 240, 270]
    },
    severanceDayRate: 30,
    severanceYearDays: 365,
    defaultCalendarDays: 92,
    maxMonthlyWage: 100000000000,
    maxServiceDays: 36500,
    maxCalendarDays: 184
  };

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function normalizeYear(year) {
    return Number(year) === 2026 ? 2026 : 2027;
  }

  function normalizeAge(ageGroup) {
    return ageGroup === RULES.ageOver50 ? RULES.ageOver50 : RULES.ageUnder50;
  }

  function normalizePeriod(periodIndex) {
    var n = Math.floor(toNumber(periodIndex, 0));
    if (!isFinite(n) || n < 0) return 0;
    if (n > 4) return 4;
    return n;
  }

  /* 하한액 = 최저임금 × 1일 소정근로시간 × 80% */
  function lowerBenefit(year, hours) {
    var y = normalizeYear(year);
    return Math.round(RULES.minWage[y] * hours * RULES.lowerRate);
  }

  /* 1일 구직급여 상한액: 2027년 70,568원(대통령령 제37052호) / 2026년 이직자 68,100원(부칙 제2조) */
  function dailyCap(year) {
    return RULES.dailyCap[normalizeYear(year)];
  }

  /* 급여기초 임금일액 상한: 2027년 117,614원(최저임금 × 8 × 1.374) / 2026년 113,500원 */
  function baseDailyCap(year) {
    return RULES.baseDailyCap[normalizeYear(year)];
  }

  /* 1일 소정근로시간별 하한액 표 */
  function lowerTable(year) {
    var y = normalizeYear(year);
    return RULES.hoursOptions.map(function (h) {
      return { hours: h, lower: lowerBenefit(y, h) };
    });
  }

  /* 소정급여일수 (고용보험법 별표 1) */
  function benefitDays(ageGroup, periodIndex) {
    var a = normalizeAge(ageGroup);
    var p = normalizePeriod(periodIndex);
    return RULES.benefitDays[a][p];
  }

  /* ---------- 1. 실업급여(구직급여) 계산 ---------- */
  function computeBenefit(input) {
    input = input || {};
    var year = normalizeYear(input.year);
    var ageGroup = normalizeAge(input.ageGroup);
    var periodIndex = normalizePeriod(input.periodIndex);

    var monthlyWage = toNumber(input.monthlyWage, NaN);
    if (!isFinite(monthlyWage) || monthlyWage <= 0) {
      return { ok: false, field: "monthlyWage", error: "퇴사 전 3개월 월 평균임금을 1원 이상 숫자로 입력해 주세요." };
    }
    if (monthlyWage > RULES.maxMonthlyWage) {
      return { ok: false, field: "monthlyWage", error: "월 평균임금은 1,000억 원 이하로 입력해 주세요." };
    }

    var hours = toNumber(input.dailyHours, RULES.defaultHours);
    if (RULES.hoursOptions.indexOf(hours) === -1) {
      return { ok: false, field: "dailyHours", error: "1일 소정근로시간은 4~8시간 중에서 선택해 주세요." };
    }

    var minWage = RULES.minWage[year];
    var lower = lowerBenefit(year, hours);
    var cap = RULES.dailyCap[year];

    var baseDailyExact = monthlyWage / 30;
    var rawBenefitExact = baseDailyExact * RULES.benefitRate;
    var afterCapExact = Math.min(rawBenefitExact, cap);
    var finalDaily = Math.floor(Math.max(afterCapExact, lower));

    var rule;
    if (lower > afterCapExact) rule = "lower";
    else if (rawBenefitExact >= cap) rule = "cap";
    else rule = "rate";

    var inversion = lower > cap;                 // 2027년 68,480 < 70,568·2026년 66,048 < 68,100 → 통상 false (안전장치)
    var inversionGap = Math.max(0, lower - cap);
    var days = benefitDays(ageGroup, periodIndex);
    var thirty = finalDaily * 30;
    var total = finalDaily * days;

    return {
      ok: true,
      year: year,
      ageGroup: ageGroup,
      periodIndex: periodIndex,
      monthlyWage: monthlyWage,
      dailyHours: hours,
      minWage: minWage,
      lower: lower,
      cap: cap,
      baseDailyCap: RULES.baseDailyCap[year],
      baseDailyExact: baseDailyExact,
      baseDaily: Math.round(baseDailyExact),
      rawBenefitExact: rawBenefitExact,
      rawBenefit: Math.round(rawBenefitExact),
      afterCapExact: afterCapExact,
      rule: rule,
      inversion: inversion,
      inversionGap: inversionGap,
      finalDaily: finalDaily,
      days: days,
      thirty: thirty,
      total: total
    };
  }

  /* ---------- 2. 법정 퇴직금 계산 ---------- */
  function computeSeverance(input) {
    input = input || {};

    var serviceDays = toNumber(input.serviceDays, NaN);
    if (!isFinite(serviceDays) || serviceDays <= 0) {
      return { ok: false, field: "serviceDays", error: "재직일수를 1일 이상 숫자로 입력해 주세요." };
    }
    if (serviceDays > RULES.maxServiceDays) {
      return { ok: false, field: "serviceDays", error: "재직일수는 36,500일(100년) 이하로 입력해 주세요." };
    }
    serviceDays = Math.floor(serviceDays);

    var threeMonthPay = toNumber(input.threeMonthPay, NaN);
    if (!isFinite(threeMonthPay) || threeMonthPay < 0) {
      return { ok: false, field: "threeMonthPay", error: "퇴사 전 3개월 급여 총액을 0원 이상 숫자로 입력해 주세요." };
    }
    var annualBonus = toNumber(input.annualBonus, 0);
    if (!isFinite(annualBonus) || annualBonus < 0) {
      return { ok: false, field: "annualBonus", error: "연간 상여금 총액은 0원 이상 숫자로 입력해 주세요." };
    }
    var unusedLeavePay = toNumber(input.unusedLeavePay, 0);
    if (!isFinite(unusedLeavePay) || unusedLeavePay < 0) {
      return { ok: false, field: "unusedLeavePay", error: "전년도 미사용 연차수당은 0원 이상 숫자로 입력해 주세요." };
    }
    var calendarDays = toNumber(input.calendarDays, RULES.defaultCalendarDays);
    if (!isFinite(calendarDays) || calendarDays <= 0 || calendarDays > RULES.maxCalendarDays) {
      return { ok: false, field: "calendarDays", error: "3개월 달력 일수는 1~184일 사이로 입력해 주세요." };
    }

    var bonusProrated = (annualBonus * 3) / 12;
    var leaveProrated = (unusedLeavePay * 3) / 12;
    var totalWages = threeMonthPay + bonusProrated + leaveProrated;
    if (totalWages <= 0) {
      return { ok: false, field: "threeMonthPay", error: "3개월 급여 총액을 1원 이상 입력해 주세요." };
    }

    var dailyAvgExact = totalWages / calendarDays;
    var severanceExact = dailyAvgExact * RULES.severanceDayRate * (serviceDays / RULES.severanceYearDays);
    var severance = Math.floor(severanceExact);

    return {
      ok: true,
      serviceDays: serviceDays,
      years: serviceDays / RULES.severanceYearDays,
      threeMonthPay: threeMonthPay,
      annualBonus: annualBonus,
      unusedLeavePay: unusedLeavePay,
      bonusProrated: bonusProrated,
      leaveProrated: leaveProrated,
      calendarDays: calendarDays,
      totalWages: totalWages,
      dailyAvgExact: dailyAvgExact,
      dailyAvg: Math.round(dailyAvgExact),
      severanceExact: severanceExact,
      severance: severance,
      severanceDays: RULES.severanceDayRate * (serviceDays / RULES.severanceYearDays),
      lessThanYear: serviceDays < RULES.severanceYearDays
    };
  }

  /* ---------- 날짜 도우미 (입사일·퇴직일 자동 계산) ---------- */
  function parseISODate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d };
  }

  function utcOf(p) {
    return Date.UTC(p.y, p.m - 1, p.d);
  }

  function addMonthsClamped(p, delta) {
    var total = p.y * 12 + (p.m - 1) + delta;
    var ny = Math.floor(total / 12);
    var nm = total - ny * 12 + 1;
    var dim = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
    return { y: ny, m: nm, d: Math.min(p.d, dim) };
  }

  /* 재직일수 = 퇴직일 − 입사일 + 1 (입사일·퇴직일 모두 포함) */
  function serviceDaysBetween(joinStr, leaveStr) {
    var j = parseISODate(joinStr);
    var l = parseISODate(leaveStr);
    if (!j || !l) return null;
    var diff = Math.round((utcOf(l) - utcOf(j)) / 86400000) + 1;
    if (diff < 1) return null;
    return diff;
  }

  /* 퇴직일 이전 3개월 달력 일수 (예: 2026-12-31 → 2026-09-30~12-31 = 92일) */
  function threeMonthCalendarDays(leaveStr) {
    var l = parseISODate(leaveStr);
    if (!l) return null;
    var back = addMonthsClamped(l, -3);
    var diff = Math.round((utcOf(l) - utcOf(back)) / 86400000);
    if (diff < 1) return null;
    return diff;
  }

  var api = {
    computeBenefit: computeBenefit,
    computeSeverance: computeSeverance,
    lowerBenefit: lowerBenefit,
    lowerTable: lowerTable,
    dailyCap: dailyCap,
    baseDailyCap: baseDailyCap,
    benefitDays: benefitDays,
    serviceDaysBetween: serviceDaysBetween,
    threeMonthCalendarDays: threeMonthCalendarDays,
    RULES: RULES,
    _internal: {
      normalizeYear: normalizeYear,
      normalizeAge: normalizeAge,
      normalizePeriod: normalizePeriod,
      parseISODate: parseISODate,
      addMonthsClamped: addMonthsClamped
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.unemployment = api;
})(typeof window !== "undefined" ? window : globalThis);
