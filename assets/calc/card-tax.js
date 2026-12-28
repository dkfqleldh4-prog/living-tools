/* 연말정산 카드 소득공제 계산기 — 순수 계산 로직
   근거: 조세특례제한법 제126조의2(신용카드 등 사용금액에 대한 소득공제)
        — 법률 제22152호(2026-12-22 공포, 2027-01-01 시행) 반영, 2026-12-28 확인.
   - 최저사용금액(문턱) = 해당 과세연도 총급여액 × 25% (제1항)
   - 2026년 귀속(2026년 사용분, 2027년 1~2월 연말정산): 신용 15%, 체크·현금 30%,
     전통시장 40%, 대중교통 40%, 문화체육 30%(총급여 7,000만 원 이하만)
   - 2027년 귀속(2027-01-01 사용분부터, 2028년 초 정산): 대중교통 40% 삭제(신용 15%·체크 30%),
     문화체육 30% 총급여 제한 폐지, 전통시장 40% 유지
   - 문턱 차감(제2항 제6호): 신용카드사용분(15%) → 직불카드등사용분+문화체육사용분(30%) → 전통시장(+대중교통)사용분(40%)
   - 기본 한도(제10항): ≤7천만 원 300/350/400만 원, >7천만 원 250/275/300만 원 (자녀 0/1/2명 이상)
   - 추가공제(제11항): 한도 초과분과 추가대상 금액 중 작은 금액을 추가
       · 2026: 전통시장+대중교통(≤7천만 원은 문화체육 합산) — 한도 300만(≤7천만)/200만(>7천만)
       · 2027: 전통시장+문화체육 — 한도 200만(≤7천만)/100만(>7천만)
   참고용 추정치이며 실제 연말정산 결과는 홈택스 간소화·회사 정산·세무 전문가 확인을 따른다. */
(function (root) {
  "use strict";

  var RULES = {
    years: [2026, 2027],
    defaultYear: 2026,
    thresholdRate: 0.25,
    incomeLimit: 70000000,
    rates: {
      2026: { credit: 0.15, debit: 0.30, market: 0.40, transit: 0.40, culture: 0.30 },
      2027: { credit: 0.15, debit: 0.30, market: 0.40, transit: 0, culture: 0.30 }
    },
    basicCap: {
      low: [3000000, 3500000, 4000000],
      high: [2500000, 2750000, 3000000]
    },
    extraCap: {
      2026: { low: 3000000, high: 2000000 },
      2027: { low: 2000000, high: 1000000 }
    },
    maxAmount: 1000000000000,
    defaultChildren: 0,
    transitMethods: ["credit", "debit"],
    cultureMethods: ["credit", "debit"]
  };

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function normalizeYear(year) {
    return Number(year) === 2027 ? 2027 : 2026;
  }

  function normalizeChildren(children) {
    var n = Math.floor(toNumber(children, RULES.defaultChildren));
    if (!isFinite(n) || n < 0) return 0;
    if (n > 2) return 2;
    return n;
  }

  function normalizeMethod(method) {
    return method === "debit" ? "debit" : "credit";
  }

  function parseAmount(value, field, label, required) {
    var n = toNumber(value, required ? NaN : 0);
    if (!isFinite(n)) {
      return { ok: false, field: field, error: label + "을(를) 숫자로 입력해 주세요." };
    }
    if (required && n <= 0) {
      return { ok: false, field: field, error: label + "을(를) 1원 이상 숫자로 입력해 주세요." };
    }
    if (n < 0) {
      return { ok: false, field: field, error: label + "은(는) 0원 이상이어야 합니다." };
    }
    if (n > RULES.maxAmount) {
      return { ok: false, field: field, error: label + "은(는) 1조 원 이하로 입력해 주세요." };
    }
    return { ok: true, value: n };
  }

  /* ---------- 핵심 계산 ---------- */
  function compute(input) {
    input = input || {};
    var year = normalizeYear(input.year);
    var children = normalizeChildren(input.children);
    var transitMethod = normalizeMethod(input.transitMethod);
    var cultureMethod = normalizeMethod(input.cultureMethod);

    var checks = [
      parseAmount(input.grossSalary, "grossSalary", "연간 총급여", true),
      parseAmount(input.credit, "credit", "신용카드 사용액", false),
      parseAmount(input.debit, "debit", "체크카드·현금영수증 사용액", false),
      parseAmount(input.market, "market", "전통시장 사용액", false),
      parseAmount(input.transit, "transit", "대중교통 사용액", false),
      parseAmount(input.culture, "culture", "문화체육 사용액", false)
    ];
    for (var i = 0; i < checks.length; i++) {
      if (!checks[i].ok) return checks[i];
    }
    var gross = checks[0].value;
    var creditIn = checks[1].value;
    var debitIn = checks[2].value;
    var marketIn = checks[3].value;
    var transitIn = checks[4].value;
    var cultureIn = checks[5].value;

    var lowIncome = gross <= RULES.incomeLimit;
    var threshold = gross * RULES.thresholdRate;
    var rates = RULES.rates[year];

    var creditBase, debitBase;
    var transitActive = year === 2026;
    var cultureActive;
    var cultureIncludedInGeneral = false;

    if (year === 2026) {
      if (lowIncome) {
        // ≤7천만 원: 문화체육은 별도 30% 공제 대상
        cultureActive = true;
        creditBase = creditIn;
        debitBase = debitIn;
      } else {
        // >7천만 원: 문화체육은 별도 공제 없이 결제수단 일반 공제율로 합산
        cultureActive = false;
        cultureIncludedInGeneral = true;
        if (cultureMethod === "debit") {
          creditBase = creditIn;
          debitBase = debitIn + cultureIn;
        } else {
          creditBase = creditIn + cultureIn;
          debitBase = debitIn;
        }
      }
    } else {
      // 2027년 귀속: 대중교통 우대 폐지 → 결제수단 일반 공제율로 합산, 문화체육은 전 소득 30%
      cultureActive = true;
      if (transitMethod === "debit") {
        creditBase = creditIn;
        debitBase = debitIn + transitIn;
      } else {
        creditBase = creditIn + transitIn;
        debitBase = debitIn;
      }
    }

    var marketAmt = marketIn;
    var transitAmt = year === 2026 ? transitIn : 0; // 2027년에는 별도 우대 대상 아님
    var cultureAmt = cultureActive ? cultureIn : 0;

    var totalUsage = creditBase + debitBase + marketAmt + transitAmt + cultureAmt;

    var creditDed = creditBase * rates.credit;
    var debitDed = debitBase * rates.debit;
    var marketDed = marketAmt * rates.market;
    var transitDed = transitAmt * rates.transit;
    var cultureDed = cultureAmt * rates.culture;
    var sumDeductions = creditDed + debitDed + marketDed + transitDed + cultureDed;

    // 제2항 제6호 — 최저사용금액 차감 (신용 15% → 체크·현금+문화체육 30% → 전통시장(+대중교통) 40%)
    var midBucket = debitBase + cultureAmt;
    var thresholdBranch, thresholdSubtract;
    if (threshold <= creditBase) {
      thresholdBranch = "ga";
      thresholdSubtract = threshold * rates.credit;
    } else if (threshold <= creditBase + midBucket) {
      thresholdBranch = "na";
      thresholdSubtract = creditBase * rates.credit + (threshold - creditBase) * rates.debit;
    } else {
      thresholdBranch = "da";
      thresholdSubtract = creditBase * rates.credit + midBucket * rates.debit +
        (threshold - creditBase - midBucket) * rates.market;
    }

    var exceedsThreshold = totalUsage > threshold;
    var afterThreshold = exceedsThreshold ? Math.max(0, sumDeductions - thresholdSubtract) : 0;

    var basicCap = lowIncome ? RULES.basicCap.low[children] : RULES.basicCap.high[children];
    var basicDeduction = Math.min(afterThreshold, basicCap);

    var extraEligible;
    var extraCap = lowIncome ? RULES.extraCap[year].low : RULES.extraCap[year].high;
    if (year === 2026) {
      extraEligible = lowIncome ? marketDed + transitDed + cultureDed : marketDed + transitDed;
    } else {
      extraEligible = marketDed + cultureDed;
    }
    var extraEligibleCapped = Math.min(extraEligible, extraCap);
    var additionalDeduction = afterThreshold > basicCap
      ? Math.min(afterThreshold - basicCap, extraEligibleCapped)
      : 0;

    var totalDeduction = basicDeduction + additionalDeduction;

    return {
      ok: true,
      year: year,
      grossSalary: gross,
      children: children,
      lowIncome: lowIncome,
      threshold: threshold,
      totalUsage: totalUsage,
      exceedsThreshold: exceedsThreshold,
      creditBase: creditBase,
      debitBase: debitBase,
      categories: {
        credit: { amount: creditBase, rate: rates.credit, deduction: creditDed },
        debit: { amount: debitBase, rate: rates.debit, deduction: debitDed },
        market: { amount: marketAmt, rate: rates.market, deduction: marketDed },
        transit: {
          amount: transitIn, rate: rates.transit, deduction: transitDed,
          active: transitActive, includedInGeneral: !transitActive,
          method: transitActive ? null : transitMethod
        },
        culture: {
          amount: cultureIn, rate: cultureActive ? rates.culture : 0, deduction: cultureDed,
          active: cultureActive, includedInGeneral: cultureIncludedInGeneral,
          method: cultureIncludedInGeneral ? cultureMethod : null
        }
      },
      sumDeductions: sumDeductions,
      thresholdBranch: thresholdBranch,
      thresholdSubtract: thresholdSubtract,
      afterThreshold: afterThreshold,
      basicCap: basicCap,
      basicDeduction: basicDeduction,
      extraEligible: extraEligible,
      extraCap: extraCap,
      extraEligibleCapped: extraEligibleCapped,
      additionalDeduction: additionalDeduction,
      totalDeduction: totalDeduction
    };
  }

  /* 같은 지출을 2026년 귀속·2027년 귀속으로 각각 계산해 차이를 비교 */
  function compareYears(input) {
    input = input || {};
    var base = {
      grossSalary: input.grossSalary,
      children: input.children,
      credit: input.credit,
      debit: input.debit,
      market: input.market,
      transit: input.transit,
      culture: input.culture,
      transitMethod: input.transitMethod,
      cultureMethod: input.cultureMethod
    };
    var y2026 = compute({
      year: 2026, grossSalary: base.grossSalary, children: base.children,
      credit: base.credit, debit: base.debit, market: base.market,
      transit: base.transit, culture: base.culture, cultureMethod: base.cultureMethod
    });
    var y2027 = compute({
      year: 2027, grossSalary: base.grossSalary, children: base.children,
      credit: base.credit, debit: base.debit, market: base.market,
      transit: base.transit, culture: base.culture, transitMethod: base.transitMethod
    });
    if (!y2026.ok) return y2026;
    if (!y2027.ok) return y2027;
    return {
      ok: true,
      y2026: y2026,
      y2027: y2027,
      diff: y2027.totalDeduction - y2026.totalDeduction,
      decrease: y2026.totalDeduction - y2027.totalDeduction
    };
  }

  var api = {
    compute: compute,
    compareYears: compareYears,
    RULES: RULES,
    _internal: {
      toNumber: toNumber,
      normalizeYear: normalizeYear,
      normalizeChildren: normalizeChildren,
      normalizeMethod: normalizeMethod
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.cardTax = api;
})(typeof window !== "undefined" ? window : globalThis);
