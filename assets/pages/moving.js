/* 이사 평수·짐량·예상 톤수 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.moving;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var pyeong = $("mv-pyeong");
  var range = $("mv-pyeong-range");
  var rooms = $("mv-rooms");
  var boxes = document.querySelectorAll('input[name="mv-item"]');
  var errorEl = $("mv-error");
  var fieldEl = $("mv-pyeong-field");

  function selectedItems() {
    var out = [];
    Array.prototype.forEach.call(boxes, function (b) {
      if (b.checked) out.push(b.value);
    });
    return out;
  }

  function render() {
    var res = calc.compute({
      pyeong: pyeong.value,
      rooms: rooms.value,
      items: selectedItems()
    });

    var main = $("mv-result-main");
    if (!res.ok) {
      fieldEl.classList.add("has-error");
      errorEl.textContent = res.error;
      main.classList.add("is-placeholder");
      $("mv-truck").textContent = "입력을 확인해 주세요";
      $("mv-result-sub").textContent = "평수를 입력하면 권장 차량을 계산합니다.";
      ["mv-boxes", "mv-volume", "mv-crew", "mv-level"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("mv-breakdown").innerHTML = "";
      return;
    }

    fieldEl.classList.remove("has-error");
    errorEl.textContent = "";
    main.classList.remove("is-placeholder");
    $("mv-truck").textContent = res.truckLabel;
    $("mv-result-sub").textContent =
      res.pyeong + "평 · 방 " + res.rooms + "개 기준 · 적재 부피 약 " + fmt.num(res.volume, 1) + "㎥";
    $("mv-boxes").innerHTML = fmt.num(res.boxes) + "<small>개</small>";
    $("mv-volume").innerHTML = fmt.num(res.volume, 1) + "<small>㎥</small>";
    $("mv-crew").textContent = res.crew;
    $("mv-level").textContent = res.level;

    $("mv-breakdown").innerHTML =
      '<li><span class="k">5호 이사 박스 <small>평수·방 수 기준 추정</small></span><span class="v">' + fmt.num(res.boxes) + "개</span></li>" +
      '<li><span class="k">박스 적재 부피 <small>박스 1개 ≈ 0.06㎥</small></span><span class="v">' + fmt.num(res.boxVolume, 1) + "㎥</span></li>" +
      '<li><span class="k">큰 가전·가구 부피 <small>체크한 항목 합계</small></span><span class="v">' + fmt.num(res.itemVolume, 1) + "㎥</span></li>" +
      '<li class="is-total"><span class="k">예상 총 적재 부피</span><span class="v total">' + fmt.num(res.volume, 1) + "㎥</span></li>";
  }

  window.SN.bind(pyeong, ["input", "change"], function () {
    var v = Number(pyeong.value);
    if (isFinite(v) && v >= 1 && v <= 100) range.value = String(Math.round(v));
    render();
  });
  window.SN.bind(range, ["input"], function () {
    pyeong.value = range.value;
    render();
  });
  window.SN.bind(rooms, ["change"], render);
  Array.prototype.forEach.call(boxes, function (b) {
    b.addEventListener("change", render);
  });

  render();
})();
