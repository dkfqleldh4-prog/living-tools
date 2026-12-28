/* 월세 세액공제(2026 vs 2027 지급분) · 고향사랑기부금 계산기 — 페이지 연결
   (탭 전환, 월/연간 월세 동기화, 계산 결과 렌더링) */
(function () {
  "use strict";
  var calc = window.SNCalc.rentTax;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var tabRent = $("rt-tab-rent");
  var tabDonation = $("rt-tab-donation");
  var toolRent = $("rt-tool");
  var panelDonation = $("rt-panel-donation");

  /* ================= 공통 ================= */
  var activeTab = "rent";

  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function rawNumber(v) {
    var n = Number(String(v).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function signedWon(v) {
    if (typeof v !== "number" || !isFinite(v)) return "-";
    if (v < 0) return "−" + fmt.won(Math.abs(v));
    return fmt.won(v);
  }

  function setDangerBox(el, danger) {
    if (!el) return;
    if (danger) {
      el.style.background = "var(--danger-soft)";
      el.style.borderLeftColor = "var(--danger)";
      el.style.color = "#7a2a1f";
    } else {
      el.style.background = "";
      el.style.borderLeftColor = "";
      el.style.color = "";
    }
  }

  function setTab(which) {
    activeTab = which;
    var isRent = which === "rent";
    tabRent.setAttribute("aria-selected", isRent ? "true" : "false");
    tabDonation.setAttribute("aria-selected", isRent ? "false" : "true");
    tabRent.tabIndex = isRent ? 0 : -1;
    tabDonation.tabIndex = isRent ? -1 : 0;
    toolRent.hidden = !isRent;
    panelDonation.hidden = isRent;
  }

  /* ================= 탭 1: 월세 세액공제 ================= */
  var rentEl = $("rt-rent");
  var monthlyEl = $("rt-monthly");
  var grossEl = $("rt-gross");
  var youthEl = $("rt-youth");
  var weekendEl = $("rt-weekend");
  var rentError = $("rt-error");
  var rentPresets = document.querySelectorAll(".rt-preset");
  var grossPresets = document.querySelectorAll(".rt-gross-preset");
  var weekendNote = $("rt-weekend-note");

  var rentFieldMap = { rent: "rt-field-rent", grossSalary: "rt-field-gross" };

  function clearRentErrors() {
    Object.keys(rentFieldMap).forEach(function (k) {
      $(rentFieldMap[k]).classList.remove("has-error");
    });
  }

  var RENT_OUTPUT_IDS = [
    "rt-total", "rt-sub",
    "rt-2026-total", "rt-2026-income", "rt-2026-local", "rt-2026-meta",
    "rt-2027-total", "rt-2027-income", "rt-2027-local", "rt-2027-meta",
    "rt-diff",
    "rt-bd-2026-base", "rt-bd-2026-rate", "rt-bd-2026-income", "rt-bd-2026-local", "rt-bd-2026-total",
    "rt-bd-2027-base", "rt-bd-2027-rate", "rt-bd-2027-income", "rt-bd-2027-local", "rt-bd-2027-total",
    "rt-bd-diff",
    "rt-cash-deduction", "rt-cash-saving", "rt-cash-local", "rt-cash-credit", "rt-cash-verdict"
  ];

  function resetRentOutputs() {
    $("rt-main").classList.add("is-placeholder");
    $("rt-total").textContent = "입력을 확인해 주세요";
    $("rt-sub").textContent = "월세와 총급여를 숫자로 입력하면 2026·2027 지급분 세액공제를 비교합니다.";
    RENT_OUTPUT_IDS.forEach(function (id) {
      if (id === "rt-total" || id === "rt-sub") return;
      var el = $(id);
      if (el) el.textContent = "-";
    });
    $("rt-status").hidden = true;
    $("rt-status").innerHTML = "";
  }

  function syncRentPresets(rentNum, grossNum) {
    Array.prototype.forEach.call(rentPresets, function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-rent")) === rentNum ? "true" : "false");
    });
    Array.prototype.forEach.call(grossPresets, function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-gross")) === grossNum ? "true" : "false");
    });
  }

  function renderRent() {
    var grossNum = rawNumber(grossEl.value);
    var rentNum = rawNumber(rentEl.value);
    syncRentPresets(rentNum, grossNum);

    var youth = youthEl.checked;
    var res = calc.computeRent({
      rent: rentEl.value,
      grossSalary: grossEl.value,
      youth: youth,
      marginalRate: radioValue("rt-marginal") || "15"
    });

    if (!res.ok) {
      clearRentErrors();
      if (res.field && rentFieldMap[res.field]) $(rentFieldMap[res.field]).classList.add("has-error");
      rentError.textContent = res.error;
      resetRentOutputs();
      return;
    }

    clearRentErrors();
    rentError.textContent = "";
    $("rt-main").classList.remove("is-placeholder");

    var y26 = res.y2026;
    var y27 = res.y2027;
    var bandWord = res.band === "low" ? "5,500만 원 이하" : (res.band === "high" ? "5,500만 원 초과~8,000만 원 이하" : "8,000만 원 초과");

    /* 메인 값 = 2027 지급분 총 절세액 (지방세 포함) */
    if (res.eligible) {
      $("rt-total").innerHTML = fmt.won(y27.total) + " <small>2027 지급분 총 절세</small>";
      $("rt-sub").textContent = "총급여 " + fmt.won(res.grossSalary) + " (" + bandWord + " · 공제율 " + res.rate2027 + "%) · " +
        "2027 지급분 월세 " + fmt.won(res.rent) + " 중 " + fmt.won(y27.base) + " × " + res.rate2027 + "% = 소득세 " +
        fmt.won(y27.incomeTax) + " + 지방소득세 " + fmt.won(y27.localTax);
    } else {
      $("rt-total").innerHTML = "대상 아님 <small>총급여 8,000만 원 초과</small>";
      $("rt-sub").textContent = "총급여 " + fmt.won(res.grossSalary) + "은(는) 8,000만 원을 넘어 월세 세액공제 대상이 아닙니다. 아래 현금영수증 소득공제를 참고하세요.";
    }

    /* 비교 카드 */
    function fillCard(year, y) {
      $("rt-" + year + "-total").textContent = fmt.won(y.total);
      $("rt-" + year + "-income").textContent = fmt.won(y.incomeTax);
      $("rt-" + year + "-local").textContent = fmt.won(y.localTax);
      if (res.eligible) {
        $("rt-" + year + "-meta").textContent = "대상 한도 " + fmt.won(y.cap) + " · 공제율 " + y.ratePct + "%" +
          (y.capped ? " · 한도 적용" : "");
      } else {
        $("rt-" + year + "-meta").textContent = "대상 한도 " + fmt.won(y.cap) + " · 대상 아님";
      }
    }
    fillCard("2026", y26);
    fillCard("2027", y27);

    /* 차이 배지 */
    var diffEl = $("rt-diff");
    if (res.diff > 0) {
      diffEl.textContent = "2027 지급분이 +" + fmt.won(res.diff) + " 더";
      diffEl.className = "badge ok rt-diff-badge";
    } else if (res.diff < 0) {
      diffEl.textContent = "2027 지급분이 " + fmt.won(res.diff);
      diffEl.className = "badge tight rt-diff-badge";
    } else {
      diffEl.textContent = "2026·2027 지급분 동일";
      diffEl.className = "badge tight rt-diff-badge";
    }

    /* 상세 내역 */
    $("rt-bd-2026-base").textContent = fmt.won(y26.base);
    $("rt-bd-2026-rate").textContent = res.eligible ? ("공제율 " + y26.ratePct + "% · 한도 " + fmt.won(y26.cap)) : "대상 아님 (총급여 8,000만 원 초과)";
    $("rt-bd-2026-income").textContent = fmt.won(y26.incomeTax);
    $("rt-bd-2026-local").textContent = fmt.won(y26.localTax);
    $("rt-bd-2026-total").textContent = fmt.won(y26.total);

    $("rt-bd-2027-base").textContent = fmt.won(y27.base);
    $("rt-bd-2027-rate").textContent = res.eligible
      ? ("공제율 " + y27.ratePct + "%" + (res.youthApplied ? " (청년 특례 참고)" : "") + " · 한도 " + fmt.won(y27.cap))
      : "대상 아님 (총급여 8,000만 원 초과)";
    $("rt-bd-2027-income").textContent = fmt.won(y27.incomeTax);
    $("rt-bd-2027-local").textContent = fmt.won(y27.localTax);
    $("rt-bd-2027-total").textContent = fmt.won(y27.total);

    $("rt-bd-diff").textContent = res.diff > 0 ? "+" + fmt.won(res.diff) : fmt.won(res.diff);

    /* 상태 메시지 */
    var status = $("rt-status");
    var parts = [];
    var danger = false;
    if (!res.eligible) {
      danger = true;
      parts.push('<span class="badge bad">대상 아님</span> <strong>총급여 ' + fmt.won(res.grossSalary) +
        '은(는) 8,000만 원을 넘어 월세 세액공제 대상이 아닙니다.</strong> 전입신고가 되어 있고 총급여 25% 문턱을 넘는다면 현금영수증 소득공제(30%)가 대안입니다.');
    } else {
      if (res.rent === 0) {
        parts.push("월세액을 입력하면 2026·2027 지급분 세액공제 차이를 계산합니다.");
      } else if (res.diff > 0) {
        parts.push("<strong>2027년 지급분부터 연 한도가 1,000만 원 → 1,400만 원으로 늘어</strong> 같은 월세 " + fmt.won(res.rent) +
          " 기준 2026 지급분 " + fmt.won(y26.total) + " → 2027 지급분 " + fmt.won(y27.total) + "으로 <strong>+" +
          fmt.won(res.diff) + "</strong> 늘어납니다.");
      } else if (res.rent > 0) {
        parts.push("월세가 1,000만 원 이하라 2026·2027 지급분 공제액이 " + fmt.won(y27.total) + "으로 같습니다.");
      }
      if (res.band === "high" && !res.youthApplied) {
        parts.push("총급여 5,500만 원 초과~8,000만 원 이하 구간은 공제율 15%입니다. (5,500만 원 이하 17%)");
      }
      if (res.youthApplied) {
        parts.push("<strong>청년 17% 특례를 참고로 적용</strong>했습니다(2027~2029년 지급분). 청년 나이 범위는 대통령령 개정 전 미확정입니다.");
      }
      if (youth && res.band === "low") {
        parts.push("총급여 5,500만 원 이하로 이미 17%가 적용되어 청년 특례를 켜도 달라지지 않습니다.");
      }
      if (y27.capped) {
        parts.push("월세가 1,400만 원을 넘어 2027 지급분은 " + fmt.won(y27.cap) + "까지만 공제됩니다.");
      }
    }
    if (parts.length) {
      setDangerBox(status, danger);
      status.innerHTML = parts.join(" ");
      status.hidden = false;
    } else {
      setDangerBox(status, false);
      status.hidden = true;
      status.innerHTML = "";
    }

    /* 현금영수증 소득공제 간이 비교 */
    var cash = res.cash;
    $("rt-cash-deduction").textContent = fmt.won(cash.deduction) + " (" + fmt.won(res.rent) + " × 30%)";
    $("rt-cash-saving").textContent = fmt.won(cash.saving);
    $("rt-cash-local").textContent = fmt.won(cash.savingWithLocal);
    $("rt-cash-credit").textContent = res.eligible ? (fmt.won(y27.total) + " (2027 지급분 · 지방세 포함)") : "대상 아님";
    var verdict;
    if (!res.eligible) {
      verdict = "<strong>총급여 8,000만 원 초과</strong>로 월세 세액공제는 받을 수 없습니다. 전입신고가 되어 있고 총급여 25% 문턱·카드 한도 잔여액 조건을 충족하면 현금영수증 소득공제(30%)가 대안입니다. 두 공제는 중복 적용되지 않습니다.";
    } else if (res.rent === 0) {
      verdict = "월세를 입력하면 월세 세액공제와 현금영수증 소득공제(30% × 한계세율 " + res.marginalPct + "%)의 절세액을 비교합니다. 두 공제는 중복 적용되지 않습니다.";
    } else if (res.advantage > 0) {
      verdict = "<strong>월세 세액공제가 " + fmt.won(res.advantage) + " 더 유리</strong>합니다 (지방세 포함 기준 " + fmt.won(y27.total) + " vs " + fmt.won(cash.savingWithLocal) + "). 두 공제는 중복 적용되지 않으며, 현금영수증 소득공제는 총급여 25% 문턱과 카드 한도 잔여액 조건이 있습니다. 전입신고가 누락됐거나 총급여 8,000만 원을 넘으면 현금영수증 소득공제를 검토하세요.";
    } else if (res.advantage < 0) {
      verdict = "한계세율 " + res.marginalPct + "% 구간에서는 <strong>현금영수증 소득공제 절세(" + fmt.won(cash.savingWithLocal) + ")가 더 클 수 있습니다</strong> (총급여 25% 문턱·카드 한도 잔여액 조건 충족 시). 두 공제는 중복 적용되지 않습니다.";
    } else {
      verdict = "두 방식의 절세액이 같습니다. 두 공제는 중복 적용되지 않습니다.";
    }
    $("rt-cash-verdict").innerHTML = verdict;

    /* 주말부부 참고 안내 토글 */
    if (weekendNote) weekendNote.hidden = !weekendEl.checked;
  }

  /* 월 ↔ 연간 월세 동기화 */
  monthlyEl.addEventListener("input", function () {
    var m = rawNumber(monthlyEl.value);
    if (monthlyEl.value !== "" && isFinite(m) && m >= 0) {
      rentEl.value = Math.floor(m * 12);
      renderRent();
    } else if (monthlyEl.value === "") {
      rentEl.value = "";
      renderRent();
    }
  });
  window.SN.bind(rentEl, ["input", "change"], function () {
    var r = rawNumber(rentEl.value);
    if (rentEl.value !== "" && isFinite(r) && r >= 0) {
      monthlyEl.value = Math.round(r / 12);
    } else if (rentEl.value === "") {
      monthlyEl.value = "";
    }
    renderRent();
  });
  window.SN.bind(grossEl, ["input", "change"], renderRent);

  Array.prototype.forEach.call(document.querySelectorAll('input[name="rt-marginal"], #rt-youth, #rt-weekend'), function (el) {
    el.addEventListener("change", renderRent);
  });

  Array.prototype.forEach.call(rentPresets, function (btn) {
    btn.addEventListener("click", function () {
      rentEl.value = btn.getAttribute("data-rent");
      monthlyEl.value = btn.getAttribute("data-monthly");
      renderRent();
    });
  });
  Array.prototype.forEach.call(grossPresets, function (btn) {
    btn.addEventListener("click", function () {
      grossEl.value = btn.getAttribute("data-gross");
      renderRent();
    });
  });

  /* ================= 탭 2: 고향사랑기부금 ================= */
  var amountEl = $("dn-amount");
  var disasterEl = $("dn-disaster");
  var dnError = $("dn-error");
  var dnPresets = document.querySelectorAll(".dn-preset");
  var dnTableBody = $("dn-table-body");

  function resetDonationOutputs() {
    $("dn-main").classList.add("is-placeholder");
    $("dn-total").textContent = "입력을 확인해 주세요";
    $("dn-sub").textContent = "연간 기부금액을 숫자로 입력하면 세액공제·답례품 한도·실질 부담을 계산합니다.";
    ["dn-credit", "dn-credit-sub", "dn-reward", "dn-benefit", "dn-burden", "dn-burden-tag",
      "dn-bd-b1", "dn-bd-b1-sub", "dn-bd-b2", "dn-bd-b2-sub", "dn-bd-b3-label", "dn-bd-b3", "dn-bd-b3-sub",
      "dn-bd-national", "dn-bd-local", "dn-bd-credit", "dn-bd-reward", "dn-bd-benefit", "dn-bd-burden"
    ].forEach(function (id) {
      var el = $(id);
      if (el) el.textContent = "-";
    });
    $("dn-status").hidden = true;
    $("dn-status").innerHTML = "";
    if (dnTableBody) dnTableBody.innerHTML = "";
  }

  function renderDonationTable(res) {
    if (!dnTableBody) return;
    var rows = calc.donationTable(res.disaster);
    var html = "";
    rows.forEach(function (r) {
      var cur = r.amount === res.amount ? ' class="is-current"' : "";
      html += "<tr" + cur + ">" +
        "<td>" + fmt.won(r.amount) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.credit) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.reward) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.benefit) + "</td>" +
        "<td class=\"num\">" + signedWon(r.netBurden) + "</td>" +
        "</tr>";
    });
    dnTableBody.innerHTML = html;
  }

  function renderDonation() {
    var amountNum = rawNumber(amountEl.value);
    Array.prototype.forEach.call(dnPresets, function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-amount")) === amountNum ? "true" : "false");
    });

    var res = calc.computeDonation({ amount: amountEl.value, disaster: disasterEl.checked });
    if (!res.ok) {
      $("dn-field-amount").classList.add("has-error");
      dnError.textContent = res.error;
      resetDonationOutputs();
      return;
    }
    $("dn-field-amount").classList.remove("has-error");
    dnError.textContent = "";
    $("dn-main").classList.remove("is-placeholder");

    var b = res.brackets;

    $("dn-total").innerHTML = fmt.won(res.benefit) + " <small>총 혜택</small>";
    var burdenWord = res.netBurden < 0
      ? ("실질 부담 " + signedWon(res.netBurden) + " (오히려 " + fmt.won(Math.abs(res.netBurden)) + " 이득)")
      : ("실질 부담 " + signedWon(res.netBurden));
    $("dn-sub").textContent = "기부 " + fmt.won(res.amount) + " · 세액공제(지방세 포함) " + fmt.won(res.credit) +
      " + 답례품 포인트 " + fmt.won(res.reward) + " · " + burdenWord;

    $("dn-credit").textContent = fmt.won(res.credit);
    $("dn-credit-sub").textContent = "국세 " + fmt.won(res.national) + " + 지방소득세 " + fmt.won(res.local);
    $("dn-reward").textContent = fmt.won(res.reward);
    $("dn-benefit").textContent = fmt.won(res.benefit);
    $("dn-burden").textContent = signedWon(res.netBurden);
    $("dn-burden-tag").innerHTML = res.netBurden < 0
      ? '<span class="badge ok">이득</span>'
      : (res.netBurden === 0 ? '<span class="badge tight">본전</span>' : '<span class="badge tight">본인 부담</span>');

    /* 구간별 내역 */
    $("dn-bd-b1").textContent = fmt.won(b[0].gross);
    $("dn-bd-b1-sub").textContent = fmt.won(b[0].amount) + " × 100% (국세 " + fmt.won(b[0].national) + " + 지방세 " + fmt.won(b[0].local) + ")";
    $("dn-bd-b2").textContent = fmt.won(b[1].gross);
    $("dn-bd-b2-sub").textContent = fmt.won(b[1].amount) + " × 44% (국세 40% " + fmt.won(b[1].national) + " + 지방세 4% " + fmt.won(b[1].local) + ")";
    $("dn-bd-b3-label").textContent = "20만 원 초과 구간 (" + (res.disaster ? "33%" : "16.5%") + ")";
    $("dn-bd-b3").textContent = fmt.won(b[2].gross);
    $("dn-bd-b3-sub").textContent = fmt.won(b[2].amount) + " × " + b[2].grossPct + "% (국세 " + b[2].nationalPct + "% " +
      fmt.won(b[2].national) + " + 지방세 " + fmt.won(b[2].local) + ")" + (res.disaster ? " · 특별재난지역" : "");

    $("dn-bd-national").textContent = fmt.won(res.national);
    $("dn-bd-local").textContent = fmt.won(res.local);
    $("dn-bd-credit").textContent = fmt.won(res.credit);
    $("dn-bd-reward").textContent = fmt.won(res.reward);
    $("dn-bd-benefit").textContent = fmt.won(res.benefit);
    $("dn-bd-burden").textContent = signedWon(res.netBurden);

    /* 상태 메시지 */
    var status = $("dn-status");
    var parts = [];
    if (res.amount === 0) {
      parts.push("기부금액을 입력하면 구간별 세액공제와 답례품 포인트 한도, 실질 부담을 계산합니다.");
    } else if (res.amount <= 100000) {
      parts.push("10만 원 이하 구간은 <strong>지방세 포함 100%</strong>가 세액공제됩니다(국세 = 기부액 × 100/110, 지방소득세 = 국세의 10%).");
      if (res.netBurden < 0) parts.push("답례품 포인트 한도(30%)까지 더하면 실질 부담은 " + signedWon(res.netBurden) + "입니다.");
    } else if (res.amount <= 200000) {
      parts.push("10만 원 초과~20만 원 이하 구간은 <strong>지방세 포함 44%</strong>(국세 40% + 지방소득세 4%)가 적용됩니다.");
      if (res.netBurden < 0) parts.push("답례품 포인트 " + fmt.won(res.reward) + "까지 더하면 혜택 " + fmt.won(res.benefit) + "으로 기부액보다 커서 실질 부담이 " + signedWon(res.netBurden) + "입니다.");
      else parts.push("답례품 포인트 " + fmt.won(res.reward) + "까지 더하면 실질 부담은 " + signedWon(res.netBurden) + "입니다.");
    } else {
      parts.push("20만 원을 넘는 금액은 <strong>지방세 포함 " + (res.disaster ? "33%" : "16.5%") + "</strong>(국세 " + (res.disaster ? "30%" : "15%") +
        ")로 공제율이 낮아집니다. 초과분 10만 원당 추가 세액공제는 " + fmt.won(res.disaster ? 33000 : 16500) + "입니다.");
      if (res.netBurden > 0) parts.push("실질 부담은 " + signedWon(res.netBurden) + "입니다.");
      else parts.push("혜택이 기부액보다 커서 실질 부담이 " + signedWon(res.netBurden) + "입니다.");
    }
    if (res.disaster) {
      parts.push("<strong>특별재난지역 기부</strong>: 선포일부터 3개월 이내 기부분의 20만 원 초과분에 30%(지방세 포함 33%)가 적용되었습니다.");
    }
    if (res.amount === calc.DONATION.maxAmount) {
      parts.push("연간 기부 한도 2,000만 원에 도달했습니다.");
    }
    setDangerBox(status, false);
    status.innerHTML = parts.join(" ");
    status.hidden = parts.length === 0;

    renderDonationTable(res);
  }

  window.SN.bind(amountEl, ["input", "change"], renderDonation);
  disasterEl.addEventListener("change", renderDonation);
  Array.prototype.forEach.call(dnPresets, function (btn) {
    btn.addEventListener("click", function () {
      amountEl.value = btn.getAttribute("data-amount");
      renderDonation();
    });
  });

  /* ================= 탭 이벤트 ================= */
  tabRent.addEventListener("click", function () { setTab("rent"); });
  tabDonation.addEventListener("click", function () { setTab("donation"); });
  [tabRent, tabDonation].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = activeTab === "rent" ? "donation" : "rent";
        setTab(next);
        (next === "rent" ? tabRent : tabDonation).focus();
      }
    });
  });

  renderRent();
  renderDonation();
})();
