/* 이사 평수·짐량·예상 톤수 계산기 — 순수 계산 로직 (브라우저/Node 공용) */
(function (root) {
  "use strict";

  var ITEMS = [
    { id: "fridge", name: "냉장고 (양문)", volume: 1.1 },
    { id: "kimchi", name: "김치냉장고", volume: 0.45 },
    { id: "washer", name: "세탁기 (드럼·통돌이)", volume: 0.5 },
    { id: "dryer", name: "건조기", volume: 0.4 },
    { id: "tv", name: "TV (55인치 이상·스탠드)", volume: 0.25 },
    { id: "bed", name: "침대 1세트 (매트리스+프레임)", volume: 1.6 },
    { id: "sofa", name: "소파 (3인)", volume: 1.2 },
    { id: "wardrobe", name: "옷장 (3문 이상)", volume: 1.4 },
    { id: "desk", name: "책상·컴퓨터 데스크", volume: 0.4 },
    { id: "dining", name: "식탁 + 의자 4개", volume: 0.6 },
    { id: "dresser", name: "서랍장·화장대", volume: 0.35 },
    { id: "bike", name: "자전거·유모차 등 큰 물건", volume: 0.5 }
  ];

  // 5호 이사 박스 1개 ≈ 0.06㎥ (박스 자체 0.048㎥ + 틈새·패킹 여유)
  var BOX_VOLUME = 0.06;

  // 적재 부피(㎥) 기준 권장 차량 (적재 한도는 짐의 모양·높이·사다리차 여부에 따라 달라짐)
  var TRUCKS = [
    { max: 5, label: "1톤 용달 (포터·카니발급)", crew: "1~2명" },
    { max: 7.5, label: "1.5~2톤 트럭", crew: "2~3명" },
    { max: 10, label: "2.5톤 트럭", crew: "2~3명" },
    { max: 15, label: "3.5톤 트럭", crew: "3~4명" },
    { max: 24, label: "5톤 트럭", crew: "4~5명" }
  ];

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    var n = Number(String(value).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function compute(input) {
    input = input || {};
    var pyeong = toNumber(input.pyeong, NaN);
    var rooms = toNumber(input.rooms, NaN);
    var items = Array.isArray(input.items) ? input.items : [];

    if (!isFinite(pyeong) || pyeong <= 0) {
      return { ok: false, error: "평수를 0보다 큰 숫자로 입력해 주세요." };
    }
    if (pyeong > 300) {
      return { ok: false, error: "평수는 300평 이하로 입력해 주세요." };
    }
    if (!isFinite(rooms) || rooms < 1) rooms = 1;
    if (rooms > 20) rooms = 20;

    // 방 1개당 생활 짐 6박스 + 바닥 면적(평)당 2박스
    var boxes = Math.ceil(pyeong * 2 + rooms * 6);
    var itemVolume = 0;
    var picked = [];
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (items.indexOf(it.id) !== -1) {
        itemVolume += it.volume;
        picked.push(it.id);
      }
    }
    var boxVolume = boxes * BOX_VOLUME;
    var volume = Math.round((boxVolume + itemVolume) * 10) / 10;

    var truck, count = 1;
    for (var t = 0; t < TRUCKS.length; t++) {
      if (volume <= TRUCKS[t].max) {
        truck = TRUCKS[t];
        break;
      }
    }
    if (!truck) {
      truck = TRUCKS[TRUCKS.length - 1];
      count = Math.ceil(volume / TRUCKS[TRUCKS.length - 1].max);
    }
    var truckLabel = count > 1 ? truck.label + " " + count + "대" : truck.label;

    return {
      ok: true,
      pyeong: pyeong,
      rooms: rooms,
      boxes: boxes,
      boxVolume: Math.round(boxVolume * 10) / 10,
      itemVolume: Math.round(itemVolume * 10) / 10,
      volume: volume,
      truckLabel: truckLabel,
      truckCount: count,
      crew: count > 1 ? "4~6명 이상 (차량별 분리)" : truck.crew,
      level: volume <= 5 ? "원룸·소형" : volume <= 10 ? "투룸~3룸" : volume <= 24 ? "3~4룸" : "대형·사무실"
    };
  }

  var api = { compute: compute, ITEMS: ITEMS, BOX_VOLUME: BOX_VOLUME, TRUCKS: TRUCKS };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SNCalc = root.SNCalc || {};
  root.SNCalc.moving = api;
})(typeof window !== "undefined" ? window : globalThis);
