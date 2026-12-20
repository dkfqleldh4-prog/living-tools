/* 커튼·블라인드 치수·폭수 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.curtain;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var width = $("ct-width");
  var height = $("ct-height");
  var typeInputs = document.querySelectorAll('input[name="ct-type"]');
  var pleatInputs = document.querySelectorAll('input[name="ct-pleat"]');
  var lengthInputs = document.querySelectorAll('input[name="ct-length"]');
  var mountInputs = document.querySelectorAll('input[name="ct-mount"]');
  var floorField = $("ct-floor-field");
  var floorH = $("ct-floor-h");
  var errorEl = $("ct-error");
  var fieldEl = $("ct-size-field");
  var curtainOpts = $("ct-curtain-opts");
  var blindOpts = $("ct-blind-opts");

  function radioValue(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }

  function render() {
    var type = radioValue(typeInputs, "curtain");
    var isBlind = type === "blind";
    curtainOpts.hidden = isBlind;
    blindOpts.hidden = !isBlind;
    floorField.hidden = radioValue(lengthInputs, "below") !== "floor";

    var res = calc.compute({
      width: width.value,
      height: height.value,
      type: type,
      pleat: radioValue(pleatInputs, "2"),
      length: radioValue(lengthInputs, "below"),
      floorHeight: floorH.value,
      mount: radioValue(mountInputs, "inside")
    });

    var main = $("ct-result-main");
    var breakdown = $("ct-breakdown");

    if (!res.ok) {
      fieldEl.classList.add("has-error");
      errorEl.textContent = res.error;
      main.classList.add("is-placeholder");
      $("ct-main-value").textContent = "입력을 확인해 주세요";
      $("ct-main-sub").textContent = isBlind ? "창문 가로·세로를 입력하면 주문 크기를 계산합니다." : "창문 가로·세로를 입력하면 필요 원단 폭을 계산합니다.";
      $("ct-width-res").textContent = "-";
      $("ct-height-res").textContent = "-";
      $("ct-extra-label").textContent = "필요 원단 폭";
      $("ct-extra").textContent = "-";
      breakdown.innerHTML = "";
      return;
    }

    fieldEl.classList.remove("has-error");
    errorEl.textContent = "";

    if (isBlind) {
      main.classList.remove("is-placeholder");
      $("ct-main-value").innerHTML = fmt.num(res.orderWidth, 1) + ' <small>cm (가로)</small>';
      $("ct-main-sub").textContent =
        (res.mount === "inside" ? "창틀 안쪽 설치" : "창틀 밖 설치") + " 기준 주문 크기 · 세로 " + fmt.num(res.orderHeight, 1) + "cm";
      $("ct-width-res").innerHTML = fmt.num(res.orderWidth, 1) + "<small>cm</small>";
      $("ct-height-res").innerHTML = fmt.num(res.orderHeight, 1) + "<small>cm</small>";
      $("ct-extra-label").textContent = "주문 면적 (참고)";
      $("ct-extra").innerHTML = fmt.num(res.area, 2) + "<small>㎡</small>";
      breakdown.innerHTML =
        '<li><span class="k">실측 창문 <small>입력값</small></span><span class="v">' + fmt.num(res.width, 1) + " × " + fmt.num(res.height, 1) + "cm</span></li>" +
        '<li><span class="k">주문 가로</span><span class="v">' + fmt.num(res.orderWidth, 1) + "cm</span></li>" +
        '<li><span class="k">주문 세로</span><span class="v">' + fmt.num(res.orderHeight, 1) + "cm</span></li>" +
        '<li class="is-total"><span class="k">주문 면적</span><span class="v total">' + fmt.num(res.area, 2) + "㎡</span></li>";
      $("ct-note").innerHTML = "<strong>참고</strong> " + res.marginNote;
      return;
    }

    main.classList.remove("is-placeholder");
    $("ct-main-value").innerHTML = fmt.num(res.fabricTotal) + ' <small>cm (총 원단 폭)</small>';
    $("ct-main-sub").textContent =
      "레일 " + fmt.num(res.rail) + "cm × 주름 " + res.pleat + "배 · 2짝 기준 한 짝당 " + fmt.num(res.perPanel, 1) + "cm";
    $("ct-width-res").innerHTML = fmt.num(res.rail) + "<small>cm</small>";
    $("ct-height-res").innerHTML = fmt.num(res.finishedHeight, 1) + "<small>cm</small>";
    $("ct-extra-label").textContent = "원단 폭수 (280cm 폭 기준)";
    $("ct-extra").innerHTML = res.widths280 + "<small>폭</small>";
    breakdown.innerHTML =
      '<li><span class="k">권장 레일 길이 <small>창 가로 + 좌우 10cm 여유</small></span><span class="v">' + fmt.num(res.rail) + "cm</span></li>" +
      '<li><span class="k">주름 배수 <small>' + (res.pleat === 2 ? "나비주름 표준" : res.pleat === 1.5 ? "깔끔한 1.5배 주름" : "풍성한 2.5배 주름") + "</small></span><span class=\"v\">" + res.pleat + "배</span></li>" +
      '<li><span class="k">필요 원단 총 폭 <small>레일 × 주름 배수</small></span><span class="v">' + fmt.num(res.fabricTotal) + "cm</span></li>" +
      '<li><span class="k">2짝 기준 한 짝 원단 폭</span><span class="v">' + fmt.num(res.perPanel, 1) + "cm</span></li>" +
      '<li><span class="k">원단 폭수 <small>원단 폭 280cm / 140cm 기준</small></span><span class="v">' + res.widths280 + "폭 / " + res.widths140 + "폭</span></li>" +
      '<li class="is-total"><span class="k">권장 완성 높이</span><span class="v total">' + fmt.num(res.finishedHeight, 1) + "cm</span></li>";
    $("ct-note").innerHTML =
      "<strong>참고</strong> 원단 폭수는 이음 없이 한 폭으로 잡을 때의 최소 개수입니다. 실제 주문은 원단의 폭(280cm·140cm 등)과 패턴 방향에 따라 달라지므로 업체 실측·상담을 권합니다.";
  }

  [width, height, floorH].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });
  [].concat(
    Array.prototype.slice.call(typeInputs),
    Array.prototype.slice.call(pleatInputs),
    Array.prototype.slice.call(lengthInputs),
    Array.prototype.slice.call(mountInputs)
  ).forEach(function (r) {
    r.addEventListener("change", render);
  });

  render();
})();
