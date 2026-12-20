/* 대출 이자·월 상환액 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.loan;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var principal = $("ln-principal");
  var rate = $("ln-rate");
  var term = $("ln-term");
  var unitInputs = document.querySelectorAll('input[name="ln-unit"]');
  var methodInputs = document.querySelectorAll('input[name="ln-method"]');
  var errorEl = $("ln-error");
  var fieldEl = $("ln-field-principal");

  function radioValue(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }

  var lastUnit = "year";

  function render() {
    var unit = radioValue(unitInputs, "year");
    var unitLabel = $("ln-term-unit");
    if (unit !== lastUnit) {
      var cur = Number(term.value);
      if (isFinite(cur) && cur > 0) {
        term.value = unit === "month" ? String(Math.round(cur * 12)) : String(Math.round(cur / 12 * 100) / 100);
      }
      lastUnit = unit;
    }
    if (unitLabel) unitLabel.textContent = unit === "year" ? "년" : "개월";
    term.min = "1";
    term.max = unit === "year" ? "50" : "600";
    var termVal = Number(term.value);
    var months = unit === "year" ? termVal * 12 : termVal;
    var method = radioValue(methodInputs, "equal");

    var res = calc.compute({
      principal: principal.value,
      annualRate: rate.value,
      months: months,
      method: method
    });

    var main = $("ln-result-main");
    var tbody = $("ln-schedule-body");
    var countEl = $("ln-schedule-count");

    if (!res.ok) {
      fieldEl.classList.add("has-error");
      errorEl.textContent = res.error;
      main.classList.add("is-placeholder");
      $("ln-main-value").textContent = "입력을 확인해 주세요";
      $("ln-main-sub").textContent = "원금·금리·기간을 입력하면 월 상환액을 계산합니다.";
      ["ln-first", "ln-last", "ln-interest", "ln-total", "ln-avg"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("ln-breakdown").innerHTML = "";
      tbody.innerHTML = "";
      countEl.textContent = "월별 상환표";
      return;
    }

    fieldEl.classList.remove("has-error");
    errorEl.textContent = "";
    main.classList.remove("is-placeholder");

    var mainLabel = method === "bullet" ? "매월 이자 (마지막 달은 원금 포함)" : "월 상환액";
    mainLabel = method === "principal" ? "첫 달 상환액 (매달 감소)" : mainLabel;
    $("ln-main-label").textContent = mainLabel;
    $("ln-main-value").innerHTML = fmt.won(res.monthlyFirst) + " <small>/ 월</small>";
    $("ln-main-sub").textContent =
      res.methodLabel + " · " + fmt.num(res.months) + "개월 · 연 " + fmt.num(res.annualRate, 2) + "%";

    $("ln-first").textContent = fmt.won(res.monthlyFirst);
    $("ln-last").textContent = fmt.won(res.monthlyLast);
    $("ln-interest").textContent = fmt.won(res.totalInterest);
    $("ln-total").textContent = fmt.wonShort(res.totalPayment);
    $("ln-total").title = fmt.won(res.totalPayment);
    $("ln-avg").textContent = fmt.won(res.monthlyAvg);

    $("ln-breakdown").innerHTML =
      '<li><span class="k">대출 원금</span><span class="v">' + fmt.won(res.principal) + "</span></li>" +
      '<li><span class="k">총 이자 <small>' + res.methodLabel + " 기준</small></span><span class=\"v minus\">" + fmt.won(res.totalInterest) + "</span></li>" +
      '<li class="is-total"><span class="k">총 상환액 <small>원금 + 이자</small></span><span class="v total">' + fmt.won(res.totalPayment) + "</span></li>";

    var rows = [];
    for (var i = 0; i < res.schedule.length; i++) {
      var s = res.schedule[i];
      rows.push(
        "<tr><td>" + s.month + '회</td><td class="num">' + fmt.won(s.payment) + '</td><td>' + fmt.won(s.principal) + "</td><td>" + fmt.won(s.interest) + "</td><td>" + fmt.won(s.balance) + "</td></tr>"
      );
    }
    tbody.innerHTML = rows.join("");
    countEl.textContent = "월별 상환표 (" + res.months + "개월)";
  }

  [principal, rate, term].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });
  Array.prototype.forEach.call(unitInputs, function (r) { r.addEventListener("change", render); });
  Array.prototype.forEach.call(methodInputs, function (r) { r.addEventListener("change", render); });

  render();
})();
