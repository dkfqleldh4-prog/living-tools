/* 2027 청년미래적금 3차 만기 수령액 · 소급 신청 · 중도해지 재가입 계산기 — 페이지 연결
   (탭 전환, 금리·거래우대 동기화, 만기 수령액·비교표·재가입 감액 렌더링, D-day) */
(function () {
  "use strict";
  var calc = window.SNCalc.youthSavings;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var tabCalc = $("ys-tab-calc");
  var tabRetro = $("ys-tab-retro");
  var panelCalc = $("ys-panel-calc");
  var panelRetro = $("ys-panel-retro");
  var activeTab = "calc";

  /* ================= 공통 ================= */
  function rawNumber(v) {
    var n = Number(String(v).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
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
    var isCalc = which === "calc";
    tabCalc.setAttribute("aria-selected", isCalc ? "true" : "false");
    tabRetro.setAttribute("aria-selected", isCalc ? "false" : "true");
    tabCalc.tabIndex = isCalc ? 0 : -1;
    tabRetro.tabIndex = isCalc ? -1 : 0;
    panelCalc.hidden = !isCalc;
    panelRetro.hidden = isCalc;
  }

  /* ================= 탭 1: 만기 수령액 ================= */
  var monthlyEl = $("ys-monthly");
  var monthsEl = $("ys-months");
  var rateEl = $("ys-rate");
  var prefEl = $("ys-pref");
  var lowEl = $("ys-low");
  var consultEl = $("ys-consult");
  var calcError = $("ys-error");
  var compareBody = $("ys-compare-body");

  var monthlyPresets = document.querySelectorAll(".ys-monthly-preset");
  var monthsPresets = document.querySelectorAll(".ys-months-preset");

  var calcFieldMap = { monthly: "ys-field-monthly", months: "ys-field-months", rate: "ys-field-rate" };

  function checkedType() {
    var el = document.querySelector('input[name="ys-type"]:checked');
    return el ? el.value : calc.YS.defaultType;
  }

  function clearCalcErrors() {
    Object.keys(calcFieldMap).forEach(function (k) {
      var f = $(calcFieldMap[k]);
      if (f) f.classList.remove("has-error");
    });
  }

  var CALC_OUTPUT_IDS = [
    "ys-total", "ys-sub",
    "ys-principal", "ys-interest", "ys-contribution", "ys-taxsaved",
    "ys-principal-sub", "ys-interest-sub", "ys-contribution-sub", "ys-taxsaved-sub",
    "ys-bd-type", "ys-bd-type-sub", "ys-bd-monthly", "ys-bd-principal", "ys-bd-interest",
    "ys-bd-contrib", "ys-bd-contrib-sub", "ys-bd-total", "ys-bd-taxed", "ys-bd-saved",
    "ys-bd-yield", "ys-bd-taxed-yield"
  ];

  function resetCalcOutputs() {
    $("ys-main").classList.add("is-placeholder");
    $("ys-total").textContent = "입력을 확인해 주세요";
    $("ys-sub").textContent = "월 납입액·가입 기간·연 금리를 확인하면 예상 만기 수령액을 계산합니다.";
    CALC_OUTPUT_IDS.forEach(function (id) {
      if (id === "ys-total" || id === "ys-sub") return;
      var el = $(id);
      if (el) el.textContent = "-";
    });
    var st = $("ys-status");
    st.hidden = true;
    st.innerHTML = "";
  }

  function syncCalcPresets(monthly) {
    Array.prototype.forEach.call(monthlyPresets, function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-monthly")) === monthly ? "true" : "false");
    });
  }

  function syncPrefReadout() {
    var out = $("ys-pref-readout");
    if (!out || !prefEl) return;
    var pref = Number(prefEl.value);
    out.textContent = (isFinite(pref) ? pref.toFixed(1) : "0.0") + "%p";
  }

  function renderCompare(currentType) {
    if (!compareBody) return;
    var rows = calc.compareTable();
    var html = "";
    rows.forEach(function (r) {
      var cur = r.type.key === currentType ? ' class="is-current"' : "";
      html += "<tr" + cur + ">" +
        "<td>" + r.type.label + " <span style=\"color:var(--muted)\">" + r.contribPct + "%</span></td>" +
        "<td class=\"num\">" + fmt.won(r.monthlyContrib) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.contribution) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.maturity7) + "</td>" +
        "<td class=\"num\">" + fmt.won(r.maturity8) + "</td>" +
        "</tr>";
    });
    compareBody.innerHTML = html;
  }

  function renderCalc() {
    var monthlyNum = rawNumber(monthlyEl.value);
    syncCalcPresets(monthlyNum);
    syncPrefReadout();

    var typeKey = checkedType();
    var res = calc.computeSavings({
      monthly: monthlyEl.value,
      months: monthsEl.value,
      type: typeKey,
      rate: rateEl.value,
      low: lowEl.checked,
      consult: consultEl.checked
    });

    renderCompare(typeKey);

    if (!res.ok) {
      clearCalcErrors();
      if (res.field && calcFieldMap[res.field]) $(calcFieldMap[res.field]).classList.add("has-error");
      calcError.textContent = res.error;
      resetCalcOutputs();
      return;
    }

    clearCalcErrors();
    calcError.textContent = "";
    $("ys-main").classList.remove("is-placeholder");

    /* 메인 값 */
    $("ys-total").innerHTML = fmt.won(res.maturity) + " <small>예상 만기 수령액</small>";
    $("ys-sub").textContent = "월 " + fmt.won(res.monthly) + " × " + res.months + "개월 · " + res.type.short +
      " · 적용 연 " + res.appliedRate.toFixed(1) + "%" +
      " (은행 " + res.rate.toFixed(1) + "%" + (res.commonPct > 0 ? " + 공통우대 " + res.commonPct.toFixed(1) + "%p" : "") + ")" +
      " · 원금 " + fmt.won(res.principal) + " + 은행 이자 " + fmt.won(res.interest) + " + 정부기여금 " + fmt.won(res.contribution);

    /* 4개 통계 */
    $("ys-principal").textContent = fmt.won(res.principal);
    $("ys-principal-sub").textContent = fmt.won(res.monthly) + " × " + res.months + "개월";
    $("ys-interest").textContent = fmt.won(res.interest);
    $("ys-interest-sub").textContent = "단리 연 " + res.appliedRate.toFixed(1) + "% · 이자소득 비과세";
    $("ys-contribution").textContent = fmt.won(res.contribution);
    $("ys-contribution-sub").textContent = "월 " + fmt.won(res.monthlyContrib) + " × " + res.months + "개월 · 기여금 이자 미포함";
    $("ys-taxsaved").textContent = fmt.won(res.taxSaved);
    $("ys-taxsaved-sub").textContent = "기여금 " + fmt.won(res.contribution) + " + 이자세 " + fmt.won(res.interestTaxSaved);

    /* 상세 내역 */
    $("ys-bd-type").textContent = res.type.label + " (기여금 " + res.contribPct + "%)";
    $("ys-bd-type-sub").textContent = "월 기여금 " + fmt.won(res.monthlyContrib) + " · " + res.type.tag;
    $("ys-bd-monthly").textContent = fmt.won(res.monthly) + " × " + res.months + "개월";
    $("ys-bd-principal").textContent = fmt.won(res.principal);
    $("ys-bd-interest").textContent = fmt.won(res.interest) + " (연 " + res.appliedRate.toFixed(1) + "% 단리)";
    $("ys-bd-contrib").textContent = fmt.won(res.contribution);
    $("ys-bd-contrib-sub").textContent = "월 " + fmt.won(res.monthlyContrib) + " × " + res.months + "개월 · 기여금 이자 미포함";
    $("ys-bd-total").textContent = fmt.won(res.maturity);
    $("ys-bd-taxed").textContent = fmt.won(res.taxedMaturity) + " (이자 " + fmt.won(res.taxedInterest) + " · 세율 " + res.taxPct + "%)";
    $("ys-bd-saved").textContent = fmt.won(res.taxSaved);
    $("ys-bd-yield").textContent = res.effectiveAnnualPct.toFixed(2) + "%";
    $("ys-bd-taxed-yield").textContent = res.taxedAnnualPct.toFixed(2) + "%";

    /* 상태 메시지 */
    var status = $("ys-status");
    var parts = [];
    var danger = false;

    if (res.typeKey === "third") {
      parts.push("<strong>우대형 15%</strong>는 중소기업 재직 청년 대상입니다. 29개월 재직·이직 2회 이하 요건을 충족하지 못하면 기여금이 <strong>6%로 환원</strong>됩니다. 비수도권(지방) 중소기업 재직이면 25% 트랙 해당 여부를 확인하세요.");
    } else if (res.typeKey === "local") {
      parts.push("<strong>3차 지방 중소기업 우대트랙 25%</strong> — 비수도권 중소기업 재직자 대상, 다른 우대트랙과 중복 불가이며 세부 지역·요건은 시행령 개정 대기 중입니다.");
    } else if (res.typeKey === "existing") {
      parts.push("<strong>기존 우대형 12%</strong> 가입자는 3차 개편으로 15%가 소급 반영됩니다(자동, 2027년 3월 차액 지급 예정). 1·2차 비수도권 중소기업 가입자는 2027-01-08까지 25% 소급을 직접 신청해야 합니다(탭 2 참고).");
    } else {
      parts.push("<strong>일반형 6%</strong>는 소득요건이 전면 폐지됩니다(직전 3개년 금융소득종합과세 대상자만 제외).");
    }
    if (res.months < 36) {
      parts.push("가입 기간이 36개월 미만입니다. 청년미래적금은 3년(36개월) 만기 상품으로, 중도해지 시 정부기여금·비과세 혜택이 달라질 수 있습니다.");
    }
    if (res.overBankMax) {
      danger = true;
      parts.push("적용 연 " + res.appliedRate.toFixed(1) + "%는 은행 공시 최고 8.00%를 넘습니다. 공시 최고 8.00%는 공통우대 0.7%p를 포함한 수치이므로, 공통우대를 켰다면 연 금리를 7.3% 이하로 맞춰 주세요.");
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
  }

  /* 은행 거래우대 슬라이더 ↔ 연 금리 입력 동기화 */
  if (prefEl) {
    prefEl.addEventListener("input", function () {
      var pref = Number(prefEl.value);
      if (!isFinite(pref)) pref = 0;
      rateEl.value = (calc.YS.baseRate + pref).toFixed(1);
      renderCalc();
    });
  }

  window.SN.bind(rateEl, ["input", "change"], function () {
    var r = rawNumber(rateEl.value);
    if (isFinite(r) && prefEl) {
      var pref = Math.min(calc.YS.bankPrefMax, Math.max(0, r - calc.YS.baseRate));
      prefEl.value = pref.toFixed(1);
    }
    renderCalc();
  });

  window.SN.bind(monthlyEl, ["input", "change"], renderCalc);
  window.SN.bind(monthsEl, ["input", "change"], renderCalc);
  Array.prototype.forEach.call(document.querySelectorAll('input[name="ys-type"], #ys-low, #ys-consult'), function (el) {
    el.addEventListener("change", renderCalc);
  });

  Array.prototype.forEach.call(monthlyPresets, function (btn) {
    btn.addEventListener("click", function () {
      monthlyEl.value = btn.getAttribute("data-monthly");
      renderCalc();
    });
  });
  Array.prototype.forEach.call(monthsPresets, function (btn) {
    btn.addEventListener("click", function () {
      monthsEl.value = btn.getAttribute("data-months");
      renderCalc();
    });
  });

  /* ================= 탭 2: 소급·재가입 ================= */
  var ddayEl = $("ys-dday");
  function updateDday() {
    if (!ddayEl) return;
    var parts = calc.YS.retro.deadline.split("-");
    var target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var diff = Math.round((target - today) / 86400000);
    if (diff > 0) ddayEl.textContent = "D-" + diff;
    else if (diff === 0) ddayEl.textContent = "D-DAY (오늘 마감)";
    else ddayEl.textContent = "마감 (기한 도과 시 15%만 적용)";
  }

  var retroMonthsEl = $("ys-retro-months");
  var retroTypeEl = $("ys-retro-type");
  var retroError = $("ys-retro-error");
  var retroPresets = document.querySelectorAll(".ys-retro-preset");

  function renderRetro() {
    var m = rawNumber(retroMonthsEl.value);
    Array.prototype.forEach.call(retroPresets, function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-months")) === m ? "true" : "false");
    });

    var res = calc.computeRetro({ prevMonths: retroMonthsEl.value, type: retroTypeEl.value });
    if (!res.ok) {
      $("ys-field-retro-months").classList.add("has-error");
      retroError.textContent = res.error;
      $("ys-retro-main").classList.add("is-placeholder");
      $("ys-retro-ratio").textContent = "입력을 확인해 주세요";
      $("ys-retro-sub").textContent = "기존 가입 개월수를 0~35 사이 숫자로 입력해 주세요.";
      ["ys-retro-recognized", "ys-retro-contrib", "ys-retro-reduced", "ys-retro-tax",
        "ys-rb-prev", "ys-rb-wait", "ys-rb-recognized", "ys-rb-ratio", "ys-rb-type", "ys-rb-monthly",
        "ys-rb-full", "ys-rb-contrib", "ys-rb-reduced", "ys-rb-tax"].forEach(function (id) {
        var el = $(id);
        if (el) el.textContent = "-";
      });
      $("ys-retro-status").hidden = true;
      return;
    }

    $("ys-field-retro-months").classList.remove("has-error");
    retroError.textContent = "";
    $("ys-retro-main").classList.remove("is-placeholder");

    $("ys-retro-ratio").innerHTML = res.ratioPct.toFixed(1) + "% <small>기여금 인정 비율</small>";
    $("ys-retro-sub").textContent = "기존 " + res.prevMonths + "개월 가입 → 인정 " + res.recognizedMonths + "개월 / 36개월 · " +
      "해지 후 " + res.waitMonths + "개월 대기 후 재신청 · 월 50만 원·" + res.type.short + " 기준";

    $("ys-retro-recognized").textContent = res.recognizedMonths + "개월";
    $("ys-retro-contrib").textContent = fmt.won(res.recognizedContribution);
    $("ys-retro-reduced").textContent = fmt.won(res.reducedContribution);
    $("ys-retro-tax").textContent = fmt.won(res.illusTax);

    $("ys-rb-prev").textContent = res.prevMonths + "개월";
    $("ys-rb-wait").textContent = res.waitMonths + "개월 (해지 후 재신청 대기)";
    $("ys-rb-recognized").textContent = res.recognizedMonths + "개월 (36 − " + res.prevMonths + ")";
    $("ys-rb-ratio").textContent = res.ratioPct.toFixed(1) + "% ((36 − " + res.prevMonths + ") ÷ 36)";
    $("ys-rb-type").textContent = res.type.label + " (기여금 " + res.contribPct + "%) · 월 50만 원 기준";
    $("ys-rb-monthly").textContent = fmt.won(res.monthlyContrib);
    $("ys-rb-full").textContent = fmt.won(res.fullContribution);
    $("ys-rb-contrib").textContent = fmt.won(res.recognizedContribution);
    $("ys-rb-reduced").textContent = fmt.won(res.reducedContribution);
    $("ys-rb-tax").textContent = "이자 " + fmt.won(res.illusInterest) + " × 15.4% = " + fmt.won(res.illusTax) +
      " (기존 " + res.prevMonths + "개월·연 " + res.illusRatePct.toFixed(1) + "% 가정)";

    var status = $("ys-retro-status");
    var parts = [];
    if (res.prevMonths === 0) {
      parts.push("기존 가입 기간이 0개월이면 차감 없이 36개월 전액이 인정됩니다. 다만 재가입 전 2개월 대기 규정을 확인하세요.");
    } else {
      parts.push("<strong>기존 " + res.prevMonths + "개월 가입 후 중도해지하면 " + res.waitMonths + "개월을 기다려 재신청</strong>할 수 있고, 재가입 후 정부기여금은 (36 − " + res.prevMonths + ") ÷ 36 = <strong>" + res.ratioPct.toFixed(1) + "%</strong>만 인정됩니다(" + fmt.won(res.reducedContribution) + " 차감).");
    }
    if (res.typeKey === "third" && res.prevMonths > 0) {
      parts.push("일반 중도해지 시 그동안 받은 이자에 15.4% 세금이 추징됩니다. 실직·폐업 등 특별중도해지 사유에 해당하면 기여금·비과세가 유지될 수 있으니 해지 전에 서민금융진흥원·취급기관에 먼저 확인하세요.");
    } else if (res.prevMonths > 0) {
      parts.push("일반 중도해지 시 그동안 받은 이자에 15.4% 세금이 추징됩니다. 해지 전에 특별중도해지 해당 여부를 서민금융진흥원·취급기관에 확인하세요.");
    }
    setDangerBox(status, res.prevMonths > 0);
    status.innerHTML = parts.join(" ");
    status.hidden = parts.length === 0;
  }

  window.SN.bind(retroMonthsEl, ["input", "change"], renderRetro);
  retroTypeEl.addEventListener("change", renderRetro);
  Array.prototype.forEach.call(retroPresets, function (btn) {
    btn.addEventListener("click", function () {
      retroMonthsEl.value = btn.getAttribute("data-months");
      renderRetro();
    });
  });

  /* 체크리스트 초기화 */
  var resetBtn = $("ys-check-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      var list = $("ys-checklist");
      if (!list) return;
      var boxes = list.querySelectorAll('input[type="checkbox"]');
      Array.prototype.forEach.call(boxes, function (b) { b.checked = false; });
      try { localStorage.removeItem("sn-checklist-youth-retro"); } catch (e) {}
      var progress = document.querySelector('[data-progress="youth-retro"]');
      if (progress) progress.textContent = "0 / " + boxes.length;
    });
  }

  /* ================= 탭 이벤트 ================= */
  tabCalc.addEventListener("click", function () { setTab("calc"); });
  tabRetro.addEventListener("click", function () { setTab("retro"); });
  [tabCalc, tabRetro].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = activeTab === "calc" ? "retro" : "calc";
        setTab(next);
        (next === "calc" ? tabCalc : tabRetro).focus();
      }
    });
  });

  updateDday();
  renderCalc();
  renderRetro();
})();
