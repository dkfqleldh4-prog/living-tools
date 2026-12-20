/* 월급 실수령액 간이 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.salary;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var monthly = $("sl-monthly");
  var nonTaxable = $("sl-nontax");
  var family = $("sl-family");
  var errorEl = $("sl-error");
  var fieldEl = $("sl-field-monthly");

  function render() {
    var res = calc.compute({
      monthly: monthly.value,
      nonTaxable: nonTaxable.value,
      family: family.value
    });

    var main = $("sl-result-main");
    if (!res.ok) {
      fieldEl.classList.add("has-error");
      errorEl.textContent = res.error;
      main.classList.add("is-placeholder");
      $("sl-net").textContent = "입력을 확인해 주세요";
      $("sl-net-sub").textContent = "월급(세전)을 입력하면 예상 실수령액을 계산합니다.";
      ["sl-pension", "sl-health", "sl-care", "sl-employment", "sl-insurance", "sl-tax", "sl-local", "sl-total", "sl-rate"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("sl-insurance2").textContent = "-";
      $("sl-total2").textContent = "-";
      $("sl-base").textContent = "-";
      return;
    }

    fieldEl.classList.remove("has-error");
    errorEl.textContent = "";
    main.classList.remove("is-placeholder");

    $("sl-net").innerHTML = fmt.won(res.net) + " <small>/ 월</small>";
    $("sl-net-sub").textContent =
      "세전 " + fmt.won(res.monthly) + " · 공제 " + fmt.won(res.totalDeduction) + " · 연 약 " + fmt.wonShort(res.annualNet);

    $("sl-pension").textContent = fmt.won(res.pension);
    $("sl-health").textContent = fmt.won(res.health);
    $("sl-care").textContent = fmt.won(res.care);
    $("sl-employment").textContent = fmt.won(res.employment);
    $("sl-insurance").textContent = fmt.won(res.insuranceTotal);
    $("sl-tax").textContent = fmt.won(res.incomeTax);
    $("sl-local").textContent = fmt.won(res.localTax);
    $("sl-total").textContent = fmt.won(res.totalDeduction);
    $("sl-insurance2").textContent = fmt.won(res.insuranceTotal);
    $("sl-total2").textContent = fmt.won(res.totalDeduction);
    $("sl-rate").textContent = fmt.num(res.effectiveRate, 1) + "%";
    $("sl-base").textContent = fmt.won(res.base);
  }

  [monthly, nonTaxable, family].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });

  render();
})();
