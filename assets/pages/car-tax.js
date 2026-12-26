/* 2027 자동차세 연납 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.carTax;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var typeSel = $("ct-type");
  var ccInput = $("ct-cc");
  var yearSel = $("ct-year");
  var monthSel = $("ct-month");
  var ccField = $("ct-field-cc");
  var ccError = $("ct-cc-error");
  var presets = document.querySelectorAll(".ct-preset");

  function disableMonths(tiny) {
    Array.prototype.forEach.call(monthSel.options, function (opt) {
      var m = Number(opt.value);
      opt.disabled = !!tiny && (m === 6 || m === 9);
    });
  }

  function syncPresets() {
    var type = typeSel.value;
    var cc = String(ccInput.value).trim();
    Array.prototype.forEach.call(presets, function (btn) {
      var on = btn.getAttribute("data-type") === "ev"
        ? type === "ev"
        : (type === "ice" && btn.getAttribute("data-cc") === cc);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function render() {
    var isEv = typeSel.value === "ev";
    ccInput.disabled = isEv;
    yearSel.disabled = isEv;
    ccField.style.opacity = isEv ? "0.5" : "1";
    $("ct-field-year").style.opacity = isEv ? "0.5" : "1";

    var res = calc.compute({
      type: typeSel.value,
      cc: ccInput.value,
      regYear: yearSel.value,
      month: monthSel.value
    });

    var main = $("ct-result-main");
    syncPresets();

    if (!res.ok) {
      ccField.classList.add("has-error");
      ccError.textContent = res.error;
      main.classList.add("is-placeholder");
      $("ct-pay-label").textContent = "2027년 연납 예상 납부액";
      $("ct-pay").textContent = "입력을 확인해 주세요";
      $("ct-pay-sub").textContent = "배기량을 입력하면 예상 납부액을 계산합니다.";
      ["ct-total", "ct-discount", "ct-reduction", "ct-rate", "ct-bd-base", "ct-bd-edu", "ct-bd-total", "ct-bd-disc", "ct-bd-pay"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("ct-base-desc").textContent = "-";
      $("ct-disc-desc").textContent = "-";
      $("ct-tiny").hidden = true;
      $("ct-compare").innerHTML = "";
      disableMonths(false);
      return;
    }

    ccField.classList.remove("has-error");
    ccError.textContent = "";
    main.classList.remove("is-placeholder");

    if (res.fellBack) monthSel.value = String(res.period.month);
    disableMonths(res.tiny);
    $("ct-tiny").hidden = !res.tiny;

    var p = res.period;

    $("ct-pay-label").textContent = res.year + "년 " + p.label + " 연납 예상 납부액";
    $("ct-pay").innerHTML = fmt.won(p.pay) + " <small>/ " + p.label + " 연납</small>";
    $("ct-pay-sub").textContent =
      "연세액 " + fmt.won(res.total) + " · 공제 " + fmt.won(p.discount) +
      " (약 " + p.ratePct.toFixed(2) + "%) · " + p.window;

    $("ct-total").textContent = fmt.won(res.total);
    $("ct-discount").textContent = fmt.won(p.discount);
    $("ct-reduction").textContent = isEv
      ? "전기차 정액"
      : (res.reductionRate > 0
        ? res.reductionRate + "% (" + res.age + "년차)"
        : "없음 (" + res.age + "년차)");
    $("ct-rate").textContent = "약 " + p.ratePct.toFixed(2) + "%";

    $("ct-base-desc").textContent = isEv
      ? "전기·수소 승용차 정액 100,000원"
      : "배기량 " + fmt.num(res.cc) + "cc × " + res.bracketRate + "원" +
        (res.reductionRate > 0 ? " · " + res.age + "년차 " + res.reductionRate + "% 경감" : " · 차령 경감 없음");
    $("ct-bd-base").textContent = fmt.won(res.base);
    $("ct-bd-edu").textContent = fmt.won(res.edu);
    $("ct-bd-total").textContent = fmt.won(res.total);
    $("ct-disc-desc").textContent = p.label + " 공제 · " + p.formula + " (약 " + p.ratePct.toFixed(2) + "%)";
    $("ct-bd-disc").textContent = "-" + fmt.won(p.discount);
    $("ct-bd-pay").textContent = fmt.won(p.pay);

    var html = "";
    res.periods.forEach(function (item) {
      var picked = item.month === p.month;
      var trOpen = picked ? '<tr class="is-picked">' : "<tr>";
      if (!item.eligible) {
        html += trOpen +
          "<td>" + item.label + "</td><td>" + item.window + "</td><td>" + item.target + "</td>" +
          '<td>—</td><td colspan="2" style="color:var(--muted)">연납 대상 아님 (연세액 10만 원 이하)</td></tr>';
      } else {
        html += trOpen +
          "<td>" + item.label + (picked ? " · 선택" : "") + "</td><td>" + item.window + "</td><td>" + item.target + "</td>" +
          '<td class="num">약 ' + item.ratePct.toFixed(2) + "%</td>" +
          '<td class="num">-' + fmt.won(item.discount) + "</td>" +
          '<td class="num">' + fmt.won(item.pay) + "</td></tr>";
      }
    });
    $("ct-compare").innerHTML = html;
  }

  Array.prototype.forEach.call(presets, function (btn) {
    btn.addEventListener("click", function () {
      var t = btn.getAttribute("data-type");
      typeSel.value = t;
      if (t === "ice") ccInput.value = btn.getAttribute("data-cc");
      render();
    });
  });

  [typeSel, yearSel, monthSel, ccInput].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });

  render();
})();
