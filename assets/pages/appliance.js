/* 신혼·입주 가전 3초 진단기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.appliance;
  var $ = function (id) { return document.getElementById(id); };

  var sizeInputs = document.querySelectorAll('input[name="af-size"]');
  var peopleInputs = document.querySelectorAll('input[name="af-people"]');
  var distRange = $("af-dist");

  function radioValue(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }

  function render() {
    var res = calc.compute({
      size: radioValue(sizeInputs, "20"),
      people: radioValue(peopleInputs, "2"),
      dist: distRange.value
    });

    if (!res.ok) {
      $("af-dist-label").textContent = "-";
      $("af-tv").textContent = "입력을 확인해 주세요";
      $("af-tv-note").textContent = res.error;
      $("af-fridge").textContent = "-";
      $("af-fridge-note").textContent = "";
      $("af-washer").textContent = "-";
      $("af-washer-note").textContent = "";
      $("af-kwh").textContent = "-";
      $("af-kwh-note").textContent = "";
      $("af-tip").innerHTML = "<strong>체크 포인트:</strong> 조건을 다시 선택해 주세요.";
      return;
    }

    $("af-dist-label").textContent = res.dist.toFixed(1) + "m";
    $("af-tv").textContent = res.tv.label;
    $("af-tv-note").textContent = res.tv.note;
    $("af-fridge").textContent = res.fridge.label;
    $("af-fridge-note").textContent = res.fridge.note;
    $("af-washer").textContent = res.washer.label;
    $("af-washer-note").textContent = res.washer.note;
    $("af-kwh").textContent = res.kwh.label;
    $("af-kwh-note").textContent = res.kwh.note;
    $("af-tip").innerHTML = "<strong>체크 포인트:</strong> " + res.tip;
  }

  Array.prototype.forEach.call(sizeInputs, function (r) { r.addEventListener("change", render); });
  Array.prototype.forEach.call(peopleInputs, function (r) { r.addEventListener("change", render); });
  window.SN.bind(distRange, ["input", "change"], render);

  render();
})();
