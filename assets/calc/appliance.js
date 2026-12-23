/* 신혼·입주 가전 3초 진단기 — 순수 계산 로직 */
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

  function recommendTv(dist) {
    var d = dist.toFixed(1);
    if (dist < 2.0) return { label: "50~55인치", note: "시청거리 " + d + "m 기준 편안한 몰입" };
    if (dist < 2.5) return { label: "55~65인치", note: "시청거리 " + d + "m 기준 거실 밸런스" };
    if (dist < 3.0) return { label: "65~75인치", note: "시청거리 " + d + "m 기준 4K 적정" };
    if (dist < 3.6) return { label: "75~85인치", note: "시청거리 " + d + "m 기준 와이드 뷰" };
    return { label: "85인치+", note: "시청거리 " + d + "m 기준 대형 추천" };
  }

  function recommendFridge(size, people) {
    if (people === 1 && size <= 10) return { label: "300~500L", note: "슬림·모던 2도어 또는 키친핏" };
    if (people <= 2 && size <= 20) return { label: "600~820L", note: "신혼 4도어·키친핏 비교 권장" };
    if (people <= 4 && size <= 30) return { label: "820~870L", note: "4도어 + 김치냉장고 조합 인기" };
    return { label: "870L+ (대용량)", note: "양문/4도어 + 스탠드 김치냉장고" };
  }

  function recommendWasher(people) {
    if (people === 1) return { label: "세탁 12~15kg / 건조 9~10kg", note: "컴팩트 타워·일체형 적합" };
    if (people === 2) return { label: "세탁 21~24kg / 건조 17~20kg", note: "이불 빨래까지 여유 있게" };
    if (people === 3) return { label: "세탁 24~25kg / 건조 20kg", note: "잦은 가족 빨래에 유리" };
    return { label: "세탁 25kg+ / 건조 20~22kg", note: "대용량 올인원·워시타워 권장" };
  }

  function recommendKwh(size, people) {
    var low = 48 + people * 10 + (size >= 30 ? 12 : 0);
    var high = low + 24;
    return { label: "약 " + low + "~" + high + "kWh", note: "3종 합산·효율 1등급 기준 참고치" };
  }

  function recommendTip(size, people) {
    if (size <= 10) {
      return "10평대는 벽걸이 브라켓 공간과 냉장고 문 열리는 방향(도어 반경)을 꼭 먼저 확인해 보세요.";
    }
    if (people === 2) {
      return "신혼집은 이사 직후 청소 → 가전 반입 순서로 잡으면 먼지·스크래치 걱정을 크게 줄일 수 있어요.";
    }
    return "대용량 냉장고·세탁기는 현관문과 엘리베이터 폭을 먼저 재 두시면 설치 당일 번거로움을 줄일 수 있어요.";
  }

  function compute(input) {
    input = input || {};
    var size = toNumber(input.size);
    var people = toNumber(input.people);
    var dist = toNumber(input.dist);

    if ([10, 20, 30, 40].indexOf(size) === -1) {
      return { ok: false, error: "집 평형을 10·20·30·40평대 중에서 선택해 주세요." };
    }
    if ([1, 2, 3, 5].indexOf(people) === -1) {
      return { ok: false, error: "거주 인원을 1인·2인·3~4인·5인+ 중에서 선택해 주세요." };
    }
    if (!isFinite(dist) || dist < 1.5 || dist > 4.5) {
      return { ok: false, error: "TV 시청거리는 1.5~4.5m 사이로 맞춰 주세요." };
    }

    dist = round1(dist);

    return {
      ok: true,
      size: size,
      people: people,
      dist: dist,
      tv: recommendTv(dist),
      fridge: recommendFridge(size, people),
      washer: recommendWasher(people),
      kwh: recommendKwh(size, people),
      tip: recommendTip(size, people)
    };
  }

  var api = { compute: compute };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.appliance = api;
})(typeof window !== "undefined" ? window : globalThis);
