/* StudioNoun 생활 계산기 — 공통 스크립트 (숫자 포맷, 체크리스트 저장, 허브 검색) */
(function () {
  "use strict";

  var SN = (window.SN = window.SN || {});

  SN.format = {
    num: function (v, digits) {
      if (typeof v !== "number" || !isFinite(v)) return "-";
      var d = digits === undefined ? 0 : digits;
      return v.toLocaleString("ko-KR", { minimumFractionDigits: 0, maximumFractionDigits: d });
    },
    won: function (v) {
      if (typeof v !== "number" || !isFinite(v)) return "-";
      return Math.round(v).toLocaleString("ko-KR") + "원";
    },
    wonShort: function (v) {
      // 1억 이상은 "1억 2,340만원"처럼 요약
      if (typeof v !== "number" || !isFinite(v)) return "-";
      var abs = Math.abs(v);
      if (abs >= 100000000) {
        var eok = Math.floor(abs / 100000000);
        var man = Math.round((abs % 100000000) / 10000);
        return eok.toLocaleString("ko-KR") + "억 " + man.toLocaleString("ko-KR") + "만원";
      }
      return SN.format.won(v);
    }
  };

  /* ---------- 로컬 저장이 필요한 체크리스트 ---------- */
  function initChecklists() {
    var lists = document.querySelectorAll("[data-checklist]");
    Array.prototype.forEach.call(lists, function (list) {
      var key = "sn-checklist-" + list.getAttribute("data-checklist");
      var boxes = list.querySelectorAll("input[type=checkbox]");
      var progress = document.querySelector('[data-progress="' + list.getAttribute("data-checklist") + '"]');
      var saved = {};
      try {
        saved = JSON.parse(localStorage.getItem(key) || "{}") || {};
      } catch (e) {
        saved = {};
      }
      Array.prototype.forEach.call(boxes, function (box) {
        if (saved[box.value]) box.checked = true;
        box.addEventListener("change", function () {
          var state = {};
          Array.prototype.forEach.call(boxes, function (b) {
            if (b.checked) state[b.value] = true;
          });
          try {
            localStorage.setItem(key, JSON.stringify(state));
          } catch (e) {}
          updateProgress(boxes, progress);
        });
      });
      updateProgress(boxes, progress);
    });
  }

  function updateProgress(boxes, progress) {
    if (!progress) return;
    var checked = 0;
    Array.prototype.forEach.call(boxes, function (b) {
      if (b.checked) checked++;
    });
    progress.textContent = checked + " / " + boxes.length;
  }

  /* ---------- 허브 검색·카테고리 필터 ---------- */
  function initHub() {
    var grid = document.getElementById("tool-grid");
    if (!grid) return;
    var cards = grid.querySelectorAll("[data-tool]");
    var search = document.getElementById("tool-search");
    var chips = document.querySelectorAll(".chip[data-cat]");
    var empty = document.getElementById("empty-result");
    var activeCat = "all";

    function apply() {
      var q = (search && search.value ? search.value : "").trim().toLowerCase();
      var visible = 0;
      Array.prototype.forEach.call(cards, function (card) {
        var cat = card.getAttribute("data-cat");
        var text = (card.getAttribute("data-keywords") + " " + card.textContent).toLowerCase();
        var okCat = activeCat === "all" || cat === activeCat;
        var okQ = !q || text.indexOf(q) !== -1;
        var show = okCat && okQ;
        if (show) {
          card.removeAttribute("hidden");
          visible++;
        } else {
          card.setAttribute("hidden", "");
        }
      });
      if (empty) empty.classList.toggle("is-visible", visible === 0);
    }

    if (search) {
      search.addEventListener("input", apply);
      search.addEventListener("search", apply);
    }
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () {
        activeCat = chip.getAttribute("data-cat");
        Array.prototype.forEach.call(chips, function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        apply();
      });
    });
  }

  /* ---------- 블로그 임베드 코드 복사 버튼 ---------- */
  function initEmbedCopy() {
    var buttons = document.querySelectorAll(".embed-copy-btn");
    Array.prototype.forEach.call(buttons, function (btn) {
      var label = btn.textContent;
      var resetTimer = null;
      btn.addEventListener("click", function () {
        var target = document.getElementById(btn.getAttribute("data-copy-target"));
        if (!target) return;
        var text = target.value !== undefined ? target.value : target.textContent;
        function done() {
          btn.textContent = "복사됨";
          btn.classList.add("is-copied");
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            btn.textContent = label;
            btn.classList.remove("is-copied");
          }, 2000);
        }
        function fallback() {
          target.focus();
          if (target.select) target.select();
          try {
            if (document.execCommand("copy")) done();
          } catch (e) {}
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(fallback);
        } else {
          fallback();
        }
      });
    });
  }

  /* ---------- 입력값 실시간 갱신 도우미 ---------- */
  SN.bind = function (el, events, handler) {
    events.forEach(function (ev) {
      el.addEventListener(ev, handler);
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    initChecklists();
    initHub();
    initEmbedCopy();
  });
})();
