/* 2027 실업급여·퇴직금 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.unemployment;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var tabBenefit = $("ue-tab-benefit");
  var tabSeverance = $("ue-tab-severance");
  var panelBenefit = $("ue-panel-benefit");
  var panelSeverance = $("ue-panel-severance");
  var resultBenefit = $("ue-result-benefit");
  var resultSeverance = $("ue-result-severance");

  var wage = $("ue-wage");
  var period = $("ue-period");
  var proposed = $("ue-proposed");
  var proposedWrap = $("ue-proposed-wrap");
  var ueError = $("ue-error");
  var ueStatus = $("ue-status");
  var presets = document.querySelectorAll(".ue-preset");

  var svJoin = $("sv-join");
  var svLeave = $("sv-leave");
  var svDays = $("sv-days");
  var svCal = $("sv-cal");
  var svPay = $("sv-pay");
  var svBonus = $("sv-bonus");
  var svLeavePay = $("sv-leavepay");
  var svError = $("sv-error");
  var svWarn = $("sv-warn");

  var benefitFields = { monthlyWage: "ue-field-wage" };
  var severanceFields = {
    serviceDays: "sv-field-days",
    calendarDays: "sv-field-cal",
    threeMonthPay: "sv-field-pay",
    annualBonus: "sv-field-bonus",
    unusedLeavePay: "sv-field-leavepay"
  };

  var activeTab = "benefit";

  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function clearFieldErrors(map) {
    Object.keys(map).forEach(function (k) {
      $(map[k]).classList.remove("has-error");
    });
  }

  function markFieldError(map, field) {
    clearFieldErrors(map);
    if (field && map[field]) $(map[field]).classList.add("has-error");
  }

  function setDangerBox(el, danger) {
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

  /* ---------- 탭 전환 ---------- */
  function setTab(which) {
    activeTab = which;
    var isBenefit = which === "benefit";
    tabBenefit.setAttribute("aria-selected", isBenefit ? "true" : "false");
    tabSeverance.setAttribute("aria-selected", isBenefit ? "false" : "true");
    tabBenefit.tabIndex = isBenefit ? 0 : -1;
    tabSeverance.tabIndex = isBenefit ? -1 : 0;
    panelBenefit.hidden = !isBenefit;
    panelSeverance.hidden = isBenefit;
    resultBenefit.hidden = !isBenefit;
    resultSeverance.hidden = isBenefit;
    updateModeLabel();
  }

  function updateModeLabel() {
    if (activeTab === "severance") {
      $("ue-mode-label").textContent = "법정 퇴직금";
      return;
    }
    var year = radioValue("ue-year") || "2027";
    $("ue-mode-label").textContent = "실업급여(구직급여) · " + year + "년 기준" +
      (proposed.checked && year === "2027" ? " · 입법예고안 가상" : "");
  }

  /* ---------- 참고표 그리기 ---------- */
  function renderTables() {
    var rows2027 = calc.lowerTable(2027);
    var rows2026 = calc.lowerTable(2026);
    var html = "";
    rows2027.forEach(function (r27, i) {
      var r26 = rows2026[i];
      html += '<tr data-hour="' + r27.hours + '">' +
        "<td>" + r27.hours + "시간</td>" +
        '<td class="num">' + fmt.won(r27.lower) + "</td>" +
        '<td class="num">' + fmt.won(r26.lower) + "</td></tr>";
    });
    $("ue-lower-body").innerHTML = html;

    var daysHtml = "";
    calc.RULES.periodLabels.forEach(function (label, idx) {
      daysHtml += '<tr data-period="' + idx + '">' +
        "<td>" + label + "</td>" +
        '<td class="num" data-age="under50">' + calc.benefitDays("under50", idx) + "일</td>" +
        '<td class="num" data-age="over50">' + calc.benefitDays("over50", idx) + "일</td></tr>";
    });
    $("ue-days-table-body").innerHTML = daysHtml;
  }

  function highlightTables(res) {
    var hourRows = document.querySelectorAll("#ue-lower-body tr");
    Array.prototype.forEach.call(hourRows, function (tr) {
      tr.classList.toggle("is-picked", Number(tr.getAttribute("data-hour")) === res.dailyHours);
    });
    var dayRows = document.querySelectorAll("#ue-days-table-body tr");
    Array.prototype.forEach.call(dayRows, function (tr) {
      var picked = Number(tr.getAttribute("data-period")) === res.periodIndex;
      tr.classList.toggle("is-picked", picked);
      var cells = tr.querySelectorAll("td[data-age]");
      Array.prototype.forEach.call(cells, function (td) {
        var text = calc.benefitDays(td.getAttribute("data-age"), Number(tr.getAttribute("data-period"))) + "일";
        td.innerHTML = picked && td.getAttribute("data-age") === res.ageGroup ? "<strong>" + text + "</strong>" : text;
      });
    });
  }

  function resetBenefitOutputs() {
    $("ue-main").classList.add("is-placeholder");
    $("ue-daily").textContent = "입력을 확인해 주세요";
    $("ue-daily-sub").textContent = "이직일 기준 연도와 월 평균임금을 숫자로 입력하면 1일 구직급여를 계산합니다.";
    ["ue-30", "ue-days", "ue-total", "ue-bd-base", "ue-bd-rate", "ue-bd-cap", "ue-bd-lower",
      "ue-bd-rule", "ue-bd-daily", "ue-bd-days", "ue-bd-total"].forEach(function (id) {
      $(id).textContent = "-";
    });
    ueStatus.hidden = true;
    ueStatus.innerHTML = "";
  }

  /* ---------- 탭 1: 실업급여(구직급여) ---------- */
  function renderBenefit() {
    var year = radioValue("ue-year");
    var ageGroup = radioValue("ue-age");
    var dailyHours = radioValue("ue-hours");

    // 2026년에는 2027 상한 개정안 토글 비활성화
    var is2027 = year !== "2026";
    proposed.disabled = !is2027;
    proposedWrap.style.opacity = is2027 ? "1" : "0.5";
    proposedWrap.style.cursor = is2027 ? "" : "not-allowed";
    proposedWrap.title = is2027 ? "" : "2027년 1월 1일 이후 이직 기준에서만 적용됩니다.";

    var wageNum = Number(String(wage.value).replace(/,/g, ""));
    presets.forEach(function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-wage")) === wageNum ? "true" : "false");
    });

    updateModeLabel();

    var res = calc.computeBenefit({
      year: year,
      ageGroup: ageGroup,
      periodIndex: period.value,
      monthlyWage: wage.value,
      dailyHours: dailyHours,
      proposed: is2027 && proposed.checked
    });

    if (!res.ok) {
      markFieldError(benefitFields, res.field);
      ueError.textContent = res.error;
      resetBenefitOutputs();
      return;
    }

    clearFieldErrors(benefitFields);
    ueError.textContent = "";
    $("ue-main").classList.remove("is-placeholder");

    var ageLabel = res.ageGroup === "over50" ? "50세 이상·장애인" : "50세 미만";
    var periodLabel = calc.RULES.periodLabels[res.periodIndex];
    var ruleLabel = res.rule === "lower" ? "하한액 적용" : (res.rule === "cap" ? "상한액 적용" : "60% 적용");

    $("ue-daily").innerHTML = fmt.won(res.finalDaily) + " <small>/ 일</small>";
    $("ue-daily-sub").textContent = res.year + "년 기준 · 1일 " + res.dailyHours + "시간 · " + ageLabel +
      " · 피보험 " + periodLabel + " → 소정급여 " + res.days + "일";

    $("ue-30").textContent = fmt.won(res.thirty);
    $("ue-days").textContent = res.days + "일";
    $("ue-total").textContent = fmt.won(res.total);

    $("ue-bd-base").textContent = fmt.won(res.baseDaily);
    $("ue-bd-rate").textContent = fmt.won(res.rawBenefit);
    $("ue-bd-capk").textContent = "상한액 (" +
      (res.proposedApplied ? "입법예고안 약 70,568원 · 공포 전 미확정" : "현행 68,100원") + ")";
    $("ue-bd-cap").textContent = fmt.won(res.cap) + (res.proposedApplied ? " (미확정)" : "");
    $("ue-bd-lowerk").textContent = "하한액 (최저임금 " + fmt.num(res.minWage) + "원 × " +
      res.dailyHours + "시간 × 80%)";
    $("ue-bd-lower").textContent = fmt.won(res.lower);
    $("ue-bd-rule").textContent = ruleLabel;
    $("ue-bd-rule-desc").textContent = "max( min(기초일액 × 60%, 상한), 하한 )";
    $("ue-bd-daily").textContent = fmt.won(res.finalDaily);
    $("ue-bd-days").textContent = res.days + "일";
    $("ue-bd-days-desc").textContent = res.year + "년 · " + ageLabel + " · " + periodLabel + " (별표 1)";
    $("ue-bd-total").textContent = fmt.won(res.total);

    var parts = [];
    if (res.rule === "lower") {
      if (res.inversion) {
        parts.push('<span class="badge tight">하한 &gt; 상한</span>');
        parts.push("<strong>하한 " + fmt.won(res.lower) + "이 현행 상한 " + fmt.won(res.cap) +
          "보다 " + fmt.won(res.inversionGap) + " 높아 고용보험법 제46조 제2항에 따라 하한액을 적용합니다.</strong>");
      } else {
        parts.push("기초일액의 60%(" + fmt.won(res.rawBenefit) + ")가 하한액 " + fmt.won(res.lower) +
          "보다 낮아 하한액을 적용합니다.");
      }
    } else if (res.rule === "cap") {
      if (res.proposedApplied) {
        parts.push('<span class="badge tight">입법예고안 가상 적용</span>');
        parts.push("기초일액의 60%가 개정안 상한 약 " + fmt.won(res.cap) +
          "을 넘어 상한액을 적용했습니다.");
      } else {
        parts.push("기초일액의 60%(" + fmt.won(res.rawBenefit) + ")가 현행 상한 " + fmt.won(res.cap) +
          "을 넘어 상한액을 적용합니다.");
      }
    } else {
      parts.push("기초일액의 60%(" + fmt.won(res.rawBenefit) + ")가 상한 " + fmt.won(res.cap) +
        "과 하한 " + fmt.won(res.lower) + " 사이여서 60%를 그대로 적용합니다.");
    }
    if (res.proposedApplied) {
      parts.push("<strong>2026-12-27 기준 공포 전 미확정</strong>인 입법예고 개정안(고용노동부 공고 제2026-446호, 약 70,568원)을 가상 적용한 결과입니다. 실제 시행 여부·금액은 공포·시행령을 확인하세요.");
    }
    ueStatus.hidden = false;
    ueStatus.innerHTML = parts.join(" ");
    setDangerBox(ueStatus, false);

    highlightTables(res);
  }

  /* ---------- 탭 2: 법정 퇴직금 ---------- */
  function resetSeveranceOutputs() {
    $("sv-main").classList.add("is-placeholder");
    $("sv-total").textContent = "입력을 확인해 주세요";
    $("sv-sub").textContent = "재직일수와 3개월 급여를 숫자로 입력하면 법정 퇴직금을 계산합니다.";
    ["sv-daily", "sv-years", "sv-wages", "sv-days30", "sv-bd-pay", "sv-bd-bonus", "sv-bd-leavepay",
      "sv-bd-wages", "sv-bd-daily", "sv-bd-total"].forEach(function (id) {
      $(id).textContent = "-";
    });
    ["sv-bd-bonus-desc", "sv-bd-leave-desc", "sv-bd-cal-desc", "sv-bd-days-desc"].forEach(function (id) {
      $(id).textContent = "-";
    });
    svWarn.hidden = true;
    svWarn.innerHTML = "";
  }

  function renderSeverance() {
    var res = calc.computeSeverance({
      serviceDays: svDays.value,
      calendarDays: svCal.value,
      threeMonthPay: svPay.value,
      annualBonus: svBonus.value,
      unusedLeavePay: svLeavePay.value
    });

    if (!res.ok) {
      markFieldError(severanceFields, res.field);
      svError.textContent = res.error;
      resetSeveranceOutputs();
      return;
    }

    clearFieldErrors(severanceFields);
    svError.textContent = "";
    $("sv-main").classList.remove("is-placeholder");

    $("sv-total").innerHTML = fmt.won(res.severance) + " <small>세전</small>";
    $("sv-sub").textContent = "재직 " + fmt.num(res.years, 2) + "년 · 1일 평균임금 " + fmt.won(res.dailyAvg) +
      " × 30일 × " + fmt.num(res.years, 2) + "년";

    $("sv-daily").textContent = fmt.won(res.dailyAvg);
    $("sv-years").textContent = fmt.num(res.years, 2) + "년";
    $("sv-wages").textContent = fmt.won(res.totalWages);
    $("sv-days30").textContent = fmt.num(res.severanceDays, 2) + "일";

    $("sv-bd-pay").textContent = fmt.won(res.threeMonthPay);
    $("sv-bd-bonus").textContent = fmt.won(res.bonusProrated);
    $("sv-bd-bonus-desc").textContent = "연간 " + fmt.won(res.annualBonus) + " 기준";
    $("sv-bd-leavepay").textContent = fmt.won(res.leaveProrated);
    $("sv-bd-leave-desc").textContent = "연차수당 " + fmt.won(res.unusedLeavePay) + " 기준";
    $("sv-bd-wages").textContent = fmt.won(res.totalWages);
    $("sv-bd-daily").textContent = fmt.won(res.dailyAvg);
    $("sv-bd-cal-desc").textContent = "3개월 산정임금 ÷ " + fmt.num(res.calendarDays) + "일";
    $("sv-bd-total").textContent = fmt.won(res.severance);
    $("sv-bd-days-desc").textContent = "1일 평균임금 × 30일 × (" + fmt.num(res.serviceDays) + "일 ÷ 365)";

    if (res.lessThanYear) {
      svWarn.hidden = false;
      svWarn.innerHTML = '<span class="badge bad">1년 미만</span> <strong>근속 1년 미만(재직 365일 미만)은 원칙적으로 법정 퇴직금이 발생하지 않습니다.</strong> ' +
        "현재 재직 " + fmt.num(res.serviceDays) + "일로, 365일까지 " + fmt.num(365 - res.serviceDays) +
        "일 남았습니다. 근로계약·취업규칙에 별도 약정이 있는지 확인하세요.";
      setDangerBox(svWarn, true);
    } else {
      svWarn.hidden = true;
      svWarn.innerHTML = "";
      setDangerBox(svWarn, false);
    }
  }

  function syncDates() {
    var leave = svLeave.value;
    var join = svJoin.value;
    if (leave) {
      var calDays = calc.threeMonthCalendarDays(leave);
      if (calDays) svCal.value = calDays;
    }
    if (join && leave) {
      var days = calc.serviceDaysBetween(join, leave);
      if (days) svDays.value = days;
    }
    renderSeverance();
  }

  /* ---------- 이벤트 연결 ---------- */
  tabBenefit.addEventListener("click", function () { setTab("benefit"); });
  tabSeverance.addEventListener("click", function () { setTab("severance"); });
  [tabBenefit, tabSeverance].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = activeTab === "benefit" ? "severance" : "benefit";
        setTab(next);
        (next === "benefit" ? tabBenefit : tabSeverance).focus();
      }
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('input[name="ue-year"], input[name="ue-age"], input[name="ue-hours"]'), function (el) {
    el.addEventListener("change", renderBenefit);
  });
  window.SN.bind(wage, ["input", "change"], renderBenefit);
  window.SN.bind(period, ["input", "change"], renderBenefit);
  proposed.addEventListener("change", renderBenefit);

  Array.prototype.forEach.call(presets, function (btn) {
    btn.addEventListener("click", function () {
      wage.value = btn.getAttribute("data-wage");
      renderBenefit();
    });
  });

  window.SN.bind(svJoin, ["input", "change"], syncDates);
  window.SN.bind(svLeave, ["input", "change"], syncDates);
  [svDays, svCal, svPay, svBonus, svLeavePay].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], renderSeverance);
  });

  renderTables();
  renderBenefit();
  renderSeverance();
})();
