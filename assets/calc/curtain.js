/* 커튼·블라인드 치수·폭수 계산기 — 순수 계산 로직 */
(function (root) {
  "use strict";

  function toNumber(value) {
    if (value === "" || value === null || value === undefined) return NaN;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function compute(input) {
    input = input || {};
    var width = toNumber(input.width);
    var height = toNumber(input.height);
    var type = input.type === "blind" ? "blind" : "curtain";

    if (!isFinite(width) || width <= 0) {
      return { ok: false, error: "창문 가로 길이를 0보다 큰 숫자(cm)로 입력해 주세요." };
    }
    if (!isFinite(height) || height <= 0) {
      return { ok: false, error: "창문 세로 길이를 0보다 큰 숫자(cm)로 입력해 주세요." };
    }
    if (width > 2000 || height > 2000) {
      return { ok: false, error: "가로·세로는 2,000cm 이하로 입력해 주세요." };
    }

    if (type === "blind") {
      var mount = input.mount === "outside" ? "outside" : "inside";
      var orderW, orderH, marginNote;
      if (mount === "inside") {
        // 창틀 안쪽 설치: 실측에서 좌우 0.5cm씩(합 1cm) 여유를 뺀다
        orderW = Math.max(20, round1(width - 1));
        orderH = Math.max(20, round1(height - 1));
        marginNote = "창틀 안쪽 실측에서 가로·세로 각 1cm를 뺀 값입니다. 제조사마다 여유 기준이 달라 주문 전 상담이 좋습니다.";
      } else {
        // 창틀 밖(겉면) 설치: 좌우 5cm씩, 상단 10cm·하단 5cm 여유
        orderW = round1(width + 10);
        orderH = round1(height + 15);
        marginNote = "창틀보다 좌우 5cm씩, 위 10cm·아래 5cm 크게 잡은 값입니다. 창문 옆 벽면 여유를 꼭 확인하세요.";
      }
      var area = round1((orderW * orderH) / 10000);
      return {
        ok: true,
        type: "blind",
        mount: mount,
        orderWidth: orderW,
        orderHeight: orderH,
        area: area,
        marginNote: marginNote,
        width: width,
        height: height
      };
    }

    // 커튼
    var pleat = toNumber(input.pleat);
    if (![1.5, 2, 2.5].includes(pleat)) pleat = 2;

    // 레일은 창틀 좌우로 10cm씩 더 길게 (커튼이 양옆을 덮어 빛을 막도록)
    var rail = width + 20;
    // 주름을 잡으려면 완성 폭의 배수만큼 원단이 필요
    var fabricTotal = Math.ceil(rail * pleat);
    var perPanel = round1(fabricTotal / 2);
    var widths280 = Math.ceil(fabricTotal / 280);
    var widths140 = Math.ceil(fabricTotal / 140);

    var length = input.length || "below";
    var finishedHeight;
    if (length === "sill") {
      finishedHeight = height;
    } else if (length === "floor") {
      var floorH = toNumber(input.floorHeight);
      if (!isFinite(floorH) || floorH <= 0) {
        return { ok: false, error: "레일 위치에서 바닥까지의 높이를 cm로 입력해 주세요." };
      }
      finishedHeight = floorH;
    } else {
      // 창틀 아래 20cm까지 내려오는 기본 길이
      finishedHeight = height + 20;
    }

    return {
      ok: true,
      type: "curtain",
      width: width,
      height: height,
      pleat: pleat,
      rail: rail,
      fabricTotal: fabricTotal,
      perPanel: perPanel,
      panels: 2,
      widths280: widths280,
      widths140: widths140,
      finishedHeight: round1(finishedHeight),
      length: length
    };
  }

  var api = { compute: compute };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.curtain = api;
})(typeof window !== "undefined" ? window : globalThis);
