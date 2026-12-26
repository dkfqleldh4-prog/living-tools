/* 2027 최저임금·주휴수당 계산기 — 순수 계산 로직
   기준: 고용노동부 고시 제2026-60호(2027년 적용 최저임금 시간급 10,700원),
   2026년 적용 최저임금 시간급 10,320원(고용노동부 고시),
   근로기준법 제55조·근로기준법 시행령 제30조(주휴일·주휴수당),
   최저임금법 제5조·같은 법 시행령 제3조(수습 근로자 90% 감액). 2026-12-26 확인.
   참고용 추정치이며 실제 급여명세서·근로계약서·고용노동청 판단이 우선한다. */
(function (root) {
  "use strict";

  var RULES = {
    years: [2027, 2026],
    hourlyWage: { 2027: 10700, 2026: 10320 },
    weeklyHolidayThreshold: 15,   // 주 소정근로시간 15시간 이상이면 주휴수당 발생
    weeklyHolidayCapHours: 40,    // 주휴시간 계산 기준 상한(40시간)
    weeklyHolidayHours: 8,        // 주 40시간 기준 주휴시간
    monthlyStandardHours: 209,    // 주 40시간·주휴 8시간 포함 월 적용기준 시간
    probationRate: 0.9,           // 수습 감액 시 최저임금의 90%
    maxHourly: 1000000,
    maxWeeklyHours: 168,
    maxMonthlyHours: 400
  };

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function normalizeYear(year) {
    return Number(year) === 2026 ? 2026 : 2027;
  }

  /* 연도별 기준값 */
  function yearInfo(year) {
    var y = normalizeYear(year);
    var hourly = RULES.hourlyWage[y];
    var probationHourly = Math.round(hourly * RULES.probationRate);
    var weekly40 = (40 + RULES.weeklyHolidayHours) * hourly;
    return {
      year: y,
      hourly: hourly,
      daily8: hourly * 8,
      monthly209: hourly * RULES.monthlyStandardHours,
      weeklyHoliday40: RULES.weeklyHolidayHours * hourly,
      weeklyPay40: weekly40,
      monthlyConverted40: Math.floor((weekly40 * 365) / 7 / 12),
      probationHourly: probationHourly,
      probationMonthly209: probationHourly * RULES.monthlyStandardHours
    };
  }

  /* 주휴시간 = 주 소정근로시간이 15시간 이상이면 min(주 근로시간, 40) ÷ 40 × 8, 미만이면 0 */
  function weeklyHolidayHoursFor(weeklyHours) {
    if (!isFinite(weeklyHours) || weeklyHours < RULES.weeklyHolidayThreshold) return 0;
    var capped = Math.min(weeklyHours, RULES.weeklyHolidayCapHours);
    return (capped / RULES.weeklyHolidayCapHours) * RULES.weeklyHolidayHours;
  }

  /* 탭 A: 시급 → 주휴수당·월급 */
  function computeHourly(input) {
    input = input || {};
    var year = normalizeYear(input.year);
    var minHourly = RULES.hourlyWage[year];

    var hourlyWage = toNumber(input.hourlyWage, NaN);
    if (!isFinite(hourlyWage) || hourlyWage <= 0) {
      return { ok: false, field: "hourly", error: "시급을 1원 이상 숫자로 입력해 주세요." };
    }
    if (hourlyWage > RULES.maxHourly) {
      return { ok: false, field: "hourly", error: "시급은 1,000,000원 이하로 입력해 주세요." };
    }

    var override = null;
    if (input.weeklyHoursOverride !== "" && input.weeklyHoursOverride !== null && input.weeklyHoursOverride !== undefined) {
      var o = toNumber(input.weeklyHoursOverride, NaN);
      if (!isFinite(o) || o <= 0 || o > RULES.maxWeeklyHours) {
        return { ok: false, field: "weekly", error: "주 소정근로시간은 0시간 초과 168시간 이하로 입력해 주세요." };
      }
      override = o;
    }

    var daysPerWeek = toNumber(input.daysPerWeek, NaN);
    var hoursPerDay = toNumber(input.hoursPerDay, NaN);
    var weeklyHours;
    var usedOverride = override !== null;

    if (usedOverride) {
      weeklyHours = override;
    } else {
      if (!isFinite(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) {
        return { ok: false, field: "days", error: "주 근로일수는 1~7일 사이로 입력해 주세요." };
      }
      if (!isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) {
        return { ok: false, field: "hoursPerDay", error: "1일 근로시간은 0.5~24시간 사이로 입력해 주세요." };
      }
      daysPerWeek = Math.floor(daysPerWeek);
      weeklyHours = daysPerWeek * hoursPerDay;
    }

    var probation = !!input.probation;
    var effectiveHourly = probation ? Math.round(hourlyWage * RULES.probationRate) : hourlyWage;
    var holidayHours = weeklyHolidayHoursFor(weeklyHours);
    var eligible = weeklyHours >= RULES.weeklyHolidayThreshold;

    var weeklyWorkPay = Math.round(weeklyHours * effectiveHourly);
    var holidayPay = Math.round(holidayHours * effectiveHourly);
    var weeklyTotal = weeklyWorkPay + holidayPay;
    var monthlyConverted = Math.floor((weeklyTotal * 365) / 7 / 12);
    var isFullTime = Math.abs(weeklyHours - 40) < 1e-9;
    var monthly209 = isFullTime ? Math.round(RULES.monthlyStandardHours * effectiveHourly) : null;

    // 최저임금 비교: 수습 감액 체크 시에는 90% 기준을 적용
    var thresholdHourly = probation ? Math.round(minHourly * RULES.probationRate) : minHourly;
    var belowMin = hourlyWage < thresholdHourly;
    var minGap = Math.max(0, thresholdHourly - hourlyWage);

    return {
      ok: true,
      year: year,
      minHourly: minHourly,
      probation: probation,
      probationHourly: Math.round(minHourly * RULES.probationRate),
      hourlyWage: hourlyWage,
      effectiveHourly: effectiveHourly,
      thresholdHourly: thresholdHourly,
      daysPerWeek: usedOverride ? null : daysPerWeek,
      hoursPerDay: usedOverride ? null : hoursPerDay,
      usedOverride: usedOverride,
      weeklyHours: weeklyHours,
      holidayHours: holidayHours,
      eligible: eligible,
      weeklyWorkPay: weeklyWorkPay,
      holidayPay: holidayPay,
      weeklyTotal: weeklyTotal,
      monthlyConverted: monthlyConverted,
      monthly209: monthly209,
      isFullTime: isFullTime,
      belowMin: belowMin,
      minGap: minGap
    };
  }

  /* 탭 B: 월급 → 시간급 환산 (최저임금 충족·미달 판정) */
  function computeMonthly(input) {
    input = input || {};
    var year = normalizeYear(input.year);
    var minHourly = RULES.hourlyWage[year];

    var basePay = toNumber(input.basePay, 0);
    var allowance = toNumber(input.fixedAllowance, 0);
    if (!isFinite(basePay) || basePay < 0) {
      return { ok: false, field: "basePay", error: "기본급은 0원 이상 숫자로 입력해 주세요." };
    }
    if (!isFinite(allowance) || allowance < 0) {
      return { ok: false, field: "fixedAllowance", error: "매월 고정 수당은 0원 이상 숫자로 입력해 주세요." };
    }
    var total = basePay + allowance;
    if (total <= 0) {
      return { ok: false, field: "basePay", error: "월 고정 임금(기본급 + 매월 고정 수당)을 1원 이상 입력해 주세요." };
    }

    var monthlyHours = toNumber(input.monthlyHours, RULES.monthlyStandardHours);
    if (!isFinite(monthlyHours) || monthlyHours <= 0 || monthlyHours > RULES.maxMonthlyHours) {
      return { ok: false, field: "monthlyHours", error: "월 적용기준 시간은 0시간 초과 400시간 이하로 입력해 주세요." };
    }

    var hourlyExact = total / monthlyHours;
    var hourly = Math.floor(hourlyExact);
    var minMonthly = Math.round(minHourly * monthlyHours);
    var meets = total >= minMonthly;
    var gap = Math.max(0, minMonthly - total);
    var surplus = Math.max(0, total - minMonthly);
    var hourlyGap = Math.max(0, minHourly - hourly);

    return {
      ok: true,
      year: year,
      minHourly: minHourly,
      basePay: basePay,
      fixedAllowance: allowance,
      total: total,
      monthlyHours: monthlyHours,
      hourlyExact: hourlyExact,
      hourly: hourly,
      minMonthly: minMonthly,
      meets: meets,
      gap: gap,
      surplus: surplus,
      hourlyGap: hourlyGap
    };
  }

  /* 주 14시간 vs 주 15시간 절벽 비교표 (기준 연도 최저시급 기준) */
  function cliff(year) {
    var y = normalizeYear(year);
    var hourly = RULES.hourlyWage[y];

    function row(hours) {
      var holidayHours = weeklyHolidayHoursFor(hours);
      var workPay = Math.round(hours * hourly);
      var holidayPay = Math.round(holidayHours * hourly);
      var weeklyTotal = workPay + holidayPay;
      return {
        hours: hours,
        holidayHours: holidayHours,
        workPay: workPay,
        holidayPay: holidayPay,
        weeklyTotal: weeklyTotal,
        monthlyConverted: Math.floor((weeklyTotal * 365) / 7 / 12)
      };
    }

    var low = row(14);
    var high = row(15);
    return {
      year: y,
      hourly: hourly,
      low: low,
      high: high,
      weeklyDiff: high.weeklyTotal - low.weeklyTotal,
      monthlyDiff: high.monthlyConverted - low.monthlyConverted
    };
  }

  var api = {
    computeHourly: computeHourly,
    computeMonthly: computeMonthly,
    cliff: cliff,
    yearInfo: yearInfo,
    RULES: RULES,
    _internal: {
      normalizeYear: normalizeYear,
      weeklyHolidayHoursFor: weeklyHolidayHoursFor
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.minWage = api;
})(typeof window !== "undefined" ? window : globalThis);
