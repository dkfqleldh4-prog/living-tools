/* 평 ↔ ㎡ 변환기 & 가전 설치 공간 체크 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.area;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 평 ↔ ㎡ 양방향 변환 ---------- */
  var pyeongInput = $("ar-pyeong");
  var sqmInput = $("ar-sqm");
  var convertNote = $("ar-note");
  var syncing = false;

  function fromPyeong() {
    if (syncing) return;
    syncing = true;
    var res = calc.convert(pyeongInput.value, "pyeong");
    if (pyeongInput.value.trim() === "") {
      sqmInput.value = "";
      convertNote.textContent = "값을 입력하면 반대쪽 단위로 바로 바뀝니다.";
    } else if (!res.ok) {
      sqmInput.value = "";
      convertNote.textContent = res.error;
    } else {
      sqmInput.value = String(res.sqm);
      convertNote.textContent =
        fmt.num(res.pyeongRaw, 4) + "평 = " + fmt.num(res.sqmRaw, 4) + "㎡ (1평 = 3.3058㎡)";
    }
    syncing = false;
  }

  function fromSqm() {
    if (syncing) return;
    syncing = true;
    var res = calc.convert(sqmInput.value, "sqm");
    if (sqmInput.value.trim() === "") {
      pyeongInput.value = "";
      convertNote.textContent = "값을 입력하면 반대쪽 단위로 바로 바뀝니다.";
    } else if (!res.ok) {
      pyeongInput.value = "";
      convertNote.textContent = res.error;
    } else {
      pyeongInput.value = String(res.pyeong);
      convertNote.textContent =
        fmt.num(res.sqmRaw, 4) + "㎡ = " + fmt.num(res.pyeongRaw, 4) + "평 (1평 = 3.3058㎡)";
    }
    syncing = false;
  }

  window.SN.bind(pyeongInput, ["input"], fromPyeong);
  window.SN.bind(sqmInput, ["input"], fromSqm);

  // 대표 평형표
  var body = $("ar-table-body");
  if (body) {
    var table = calc.representativeTable();
    body.innerHTML = table
      .map(function (row) {
        return "<tr><td>" + row.pyeong + '평</td><td class="num">' + fmt.num(row.sqm, 2) + "㎡</td><td>" + fmt.num(row.sqm * 0.7, 1) + "㎡</td></tr>";
      })
      .join("");
  }

  /* ---------- 가전 설치 공간 체크 ---------- */
  var ids = ["sp-w", "sp-d", "sp-h", "it-w", "it-d", "it-h"];
  var inputs = {};
  ids.forEach(function (id) { inputs[id] = $(id); });
  var spError = $("sp-error");

  function verdictBadge(v) {
    return '<span class="badge ' + v.code + '">' + v.label + "</span>";
  }

  function renderSpace() {
    var res = calc.spaceCheck({
      space: { w: inputs["sp-w"].value, d: inputs["sp-d"].value, h: inputs["sp-h"].value },
      item: { w: inputs["it-w"].value, d: inputs["it-d"].value, h: inputs["it-h"].value }
    });

    var main = $("sp-result-main");
    if (!res.ok) {
      spError.textContent = res.error;
      main.classList.add("is-placeholder");
      $("sp-verdict").textContent = "입력값을 확인해 주세요";
      $("sp-verdict-sub").textContent = "공간과 가전 치수를 cm로 입력하면 여유를 계산합니다.";
      ["sp-side", "sp-back", "sp-top"].forEach(function (id) { $(id).innerHTML = "-"; });
      $("sp-side-badge").innerHTML = "";
      $("sp-back-badge").innerHTML = "";
      $("sp-top-badge").innerHTML = "";
      return;
    }

    spError.textContent = "";
    main.classList.remove("is-placeholder");
    if (!res.fits) {
      $("sp-verdict").textContent = "설치 공간이 부족합니다";
      $("sp-verdict-sub").textContent = "가전 치수가 공간보다 큽니다. 다른 위치나 모델을 확인하세요.";
    } else if (!res.allOk) {
      $("sp-verdict").textContent = "설치할 수는 있지만 여유가 빠듯합니다";
      $("sp-verdict-sub").textContent = "통풍·문 열림·호스 공간을 한 번 더 확인하세요.";
    } else {
      $("sp-verdict").textContent = "여유 있게 들어갑니다";
      $("sp-verdict-sub").textContent = "관례적 최소 여유(좌우 각 5cm·뒤 5cm·위 10cm)를 모두 넘습니다.";
    }

    $("sp-side").innerHTML = fmt.num(res.sideMargin, 1) + "<small>cm (좌우 각)</small>";
    $("sp-back").innerHTML = fmt.num(res.backMargin, 1) + "<small>cm</small>";
    $("sp-top").innerHTML = fmt.num(res.topMargin, 1) + "<small>cm</small>";
    $("sp-side-badge").innerHTML = verdictBadge(res.widthVerdict);
    $("sp-back-badge").innerHTML = verdictBadge(res.depthVerdict);
    $("sp-top-badge").innerHTML = verdictBadge(res.heightVerdict);
  }

  ids.forEach(function (id) {
    window.SN.bind(inputs[id], ["input", "change"], renderSpace);
  });

  fromPyeong();
  renderSpace();
})();
