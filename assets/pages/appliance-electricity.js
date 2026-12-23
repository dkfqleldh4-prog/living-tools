/* 가전 1회·월 전기요금 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.applianceElectricity;
  var $ = function (id) { return document.getElementById(id); };

  var whInput = $("ae-wh");
  var timesInput = $("ae-times");
  var baseInput = $("ae-base");
  var seasonSelect = $("ae-season");
  var presetButtons = document.querySelectorAll(".ae-preset");
  var quickBaseButtons = document.querySelectorAll(".ae-quick-base button");

  function fmtWon(n) {
    return Math.round(n).toLocaleString("ko-KR") + "원";
  }

  function render() {
    var res = calc.compute({
      wh: whInput.value,
      times: timesInput.value,
      baseKwh: baseInput.value,
      season: seasonSelect.value
    });

    $("ae-diff-fee").textContent = "+" + fmtWon(res.diff);
    $("ae-summary").textContent =
      "평소 " + fmtWon(res.before.total) + " (" + res.before.tier + "구간) → 추가 후 " +
      fmtWon(res.after.total) + " (" + res.after.tier + "구간)";
    $("ae-per-use").textContent = res.times > 0 ? fmtWon(res.perUseFee) : "0원";
    $("ae-add-kwh").textContent = res.addKwh.toFixed(1) + "kWh";
    $("ae-year-fee").textContent = fmtWon(res.yearFee);

    var jump = $("ae-jump");
    if (res.tierJump) {
      jump.hidden = false;
      jump.textContent =
        "⚠ 누진 " + res.jumpFrom + "구간 → " + res.jumpTo +
        "구간으로 올라가 기본요금과 단가가 함께 커집니다.";
    } else {
      jump.hidden = true;
      jump.textContent = "";
    }
  }

  Array.prototype.forEach.call(presetButtons, function (btn) {
    btn.addEventListener("click", function () {
      Array.prototype.forEach.call(presetButtons, function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      whInput.value = btn.getAttribute("data-wh");
      timesInput.value = btn.getAttribute("data-times");
      render();
    });
  });

  Array.prototype.forEach.call(quickBaseButtons, function (btn) {
    btn.addEventListener("click", function () {
      baseInput.value = btn.getAttribute("data-base");
      render();
    });
  });

  [whInput, timesInput, baseInput].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });
  seasonSelect.addEventListener("change", render);

  render();
})();
