/* 평 ↔ ㎡ 변환기 & 가전 설치 공간 체크 — 순수 계산 로직 */
(function (root) {
  "use strict";

  // 1평 = 400/121 ㎡ = 3.3057851239669422 ㎡ (정확히)
  var PYEONG = 400 / 121;
  var REPRESENTATIVE = [6, 8, 10, 12, 15, 18, 20, 24, 25, 28, 30, 32, 34, 36, 40, 45, 50];

  function toNumber(value) {
    if (value === "" || value === null || value === undefined) return NaN;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function round(n, digits) {
    var f = Math.pow(10, digits || 2);
    return Math.round(n * f) / f;
  }

  function convert(value, from) {
    var v = toNumber(value);
    if (!isFinite(v) || v < 0) {
      return { ok: false, error: "0 이상의 숫자를 입력해 주세요." };
    }
    if (v > 1000000) {
      return { ok: false, error: "100만 이하의 숫자로 입력해 주세요." };
    }
    var sqm = from === "sqm" ? v : v * PYEONG;
    var pyeong = from === "sqm" ? v / PYEONG : v;
    return {
      ok: true,
      pyeong: round(pyeong, 2),
      sqm: round(sqm, 2),
      pyeongRaw: pyeong,
      sqmRaw: sqm
    };
  }

  // 가전 설치 공간 여유 체크 — 관례적 최소 여유(좌우 각 5cm, 뒤 5cm, 위 10cm)와 비교
  // 실제 기준은 모델별 설치 설명서가 우선이다.
  var CLEARANCE = { side: 5, back: 5, top: 10 };

  function spaceCheck(input) {
    input = input || {};
    var sp = input.space || {};
    var it = input.item || {};
    var sw = toNumber(sp.w), sd = toNumber(sp.d), sh = toNumber(sp.h);
    var iw = toNumber(it.w), id = toNumber(it.d), ih = toNumber(it.h);

    if (!isFinite(sw) || !isFinite(sd) || !isFinite(sh) || sw <= 0 || sd <= 0 || sh <= 0) {
      return { ok: false, error: "설치 공간의 가로·깊이·높이를 0보다 큰 숫자(cm)로 입력해 주세요." };
    }
    if (!isFinite(iw) || !isFinite(id) || !isFinite(ih) || iw <= 0 || id <= 0 || ih <= 0) {
      return { ok: false, error: "가전의 가로·깊이·높이를 0보다 큰 숫자(cm)로 입력해 주세요." };
    }
    if (sw > 2000 || sd > 2000 || sh > 2000 || iw > 2000 || id > 2000 || ih > 2000) {
      return { ok: false, error: "치수는 2,000cm 이하로 입력해 주세요." };
    }

    function verdict(margin, need) {
      if (margin < 0) return { code: "bad", label: "공간 부족" };
      if (margin < need) return { code: "tight", label: "여유 부족" };
      return { code: "ok", label: "여유 충분" };
    }

    var sideMargin = (sw - iw) / 2;
    var backMargin = sd - id;
    var topMargin = sh - ih;

    var widthV = verdict(sideMargin, CLEARANCE.side);
    var depthV = verdict(backMargin, CLEARANCE.back);
    var heightV = verdict(topMargin, CLEARANCE.top);

    var fits = sideMargin >= 0 && backMargin >= 0 && topMargin >= 0;
    var allOk = widthV.code === "ok" && depthV.code === "ok" && heightV.code === "ok";

    return {
      ok: true,
      fits: fits,
      allOk: allOk,
      sideMargin: round(sideMargin, 1),
      backMargin: round(backMargin, 1),
      topMargin: round(topMargin, 1),
      widthVerdict: widthV,
      depthVerdict: depthV,
      heightVerdict: heightV,
      clearance: CLEARANCE
    };
  }

  function representativeTable() {
    return REPRESENTATIVE.map(function (p) {
      return { pyeong: p, sqm: round(p * PYEONG, 2) };
    });
  }

  var api = {
    PYEONG: PYEONG,
    CLEARANCE: CLEARANCE,
    REPRESENTATIVE: REPRESENTATIVE,
    convert: convert,
    spaceCheck: spaceCheck,
    representativeTable: representativeTable
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.area = api;
})(typeof window !== "undefined" ? window : globalThis);
