/* 대출 이자·월 상환액 계산기 — 순수 계산 로직
   금액은 원 단위로 반올림해 합산한다. 실제 금융기관은 절사·반올림 방식이 달라 수 원~수십 원 차이가 날 수 있다. */
(function (root) {
  "use strict";

  var METHODS = {
    equal: "원리금균등",
    principal: "원금균등",
    bullet: "만기일시"
  };

  function toNumber(value) {
    if (value === "" || value === null || value === undefined) return NaN;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function compute(input) {
    input = input || {};
    var P = toNumber(input.principal);
    var rate = toNumber(input.annualRate);
    var months = toNumber(input.months);
    var method = METHODS[input.method] ? input.method : "equal";

    if (!isFinite(P) || P <= 0) {
      return { ok: false, error: "대출 원금을 0보다 큰 숫자(원)로 입력해 주세요." };
    }
    if (P > 1e13) {
      return { ok: false, error: "대출 원금은 10조 원 이하로 입력해 주세요." };
    }
    if (!isFinite(rate) || rate < 0) {
      return { ok: false, error: "연이자율을 0 이상의 숫자(%)로 입력해 주세요." };
    }
    if (rate > 100) {
      return { ok: false, error: "연이자율은 100% 이하로 입력해 주세요." };
    }
    if (!isFinite(months) || months < 1 || Math.floor(months) !== months) {
      return { ok: false, error: "상환 기간을 1개월 이상의 정수로 입력해 주세요." };
    }
    if (months > 600) {
      return { ok: false, error: "상환 기간은 600개월(50년) 이하로 입력해 주세요." };
    }

    var r = rate / 100 / 12;
    var n = months;
    var schedule = [];
    var totalInterest = 0;
    var totalPayment = 0;
    var firstPayment = 0;
    var lastPayment = 0;
    var balance = P;

    if (method === "equal") {
      var pay;
      if (r === 0) {
        pay = P / n;
      } else {
        var pow = Math.pow(1 + r, n);
        pay = (P * r * pow) / (pow - 1);
      }
      for (var m = 1; m <= n; m++) {
        var interest = Math.round(balance * r);
        var principalPart, payment;
        if (m === n) {
          principalPart = balance;
          payment = principalPart + interest;
        } else {
          principalPart = Math.min(balance, Math.max(0, Math.round(pay - interest)));
          payment = principalPart + interest;
        }
        balance = Math.round((balance - principalPart) * 100) / 100;
        if (m === n) balance = 0;
        totalInterest += interest;
        totalPayment += payment;
        if (m === 1) firstPayment = payment;
        lastPayment = payment;
        schedule.push({ month: m, payment: payment, principal: principalPart, interest: interest, balance: Math.round(balance) });
      }
    } else if (method === "principal") {
      var basePrincipal = Math.floor(P / n);
      var remainder = P - basePrincipal * n;
      for (var k = 1; k <= n; k++) {
        var pp = basePrincipal + (k === n ? remainder : 0);
        var int2 = Math.round(balance * r);
        var pay2 = pp + int2;
        balance = Math.round((balance - pp) * 100) / 100;
        if (k === n) balance = 0;
        totalInterest += int2;
        totalPayment += pay2;
        if (k === 1) firstPayment = pay2;
        lastPayment = pay2;
        schedule.push({ month: k, payment: pay2, principal: pp, interest: int2, balance: Math.round(balance) });
      }
    } else {
      // 만기일시: 매월 이자만 내고 마지막 달에 원금 전액
      var monthlyInterest = Math.round(P * r);
      for (var j = 1; j <= n; j++) {
        if (j < n) {
          totalInterest += monthlyInterest;
          totalPayment += monthlyInterest;
          if (j === 1) firstPayment = monthlyInterest;
          lastPayment = monthlyInterest;
          schedule.push({ month: j, payment: monthlyInterest, principal: 0, interest: monthlyInterest, balance: P });
        } else {
          var lastPay = P + monthlyInterest;
          totalInterest += monthlyInterest;
          totalPayment += lastPay;
          lastPayment = lastPay;
          if (n === 1) firstPayment = lastPay;
          schedule.push({ month: j, payment: lastPay, principal: P, interest: monthlyInterest, balance: 0 });
        }
      }
    }

    return {
      ok: true,
      method: method,
      methodLabel: METHODS[method],
      principal: P,
      annualRate: rate,
      months: n,
      monthlyFirst: firstPayment,
      monthlyLast: lastPayment,
      monthlyAvg: Math.round(totalPayment / n),
      totalInterest: totalInterest,
      totalPayment: totalPayment,
      schedule: schedule
    };
  }

  var api = { compute: compute, METHODS: METHODS };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.loan = api;
})(typeof window !== "undefined" ? window : globalThis);
