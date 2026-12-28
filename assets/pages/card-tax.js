/* 연말정산 카드 소득공제 계산기 — 페이지 연결 (탭 전환, 계산 결과 렌더링, 체크리스트 초기화) */
(function () {
  "use strict";
  var calc = window.SNCalc.cardTax;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var tabCalc = $("ct-tab-calc");
  var tabCheck = $("ct-tab-check");
  var tool = $("ct-tool");
  var panelCheck = $("ct-panel-check");
  var resultPanel = $("ct-result-panel");

  var gross = $("ct-gross");
  var credit = $("ct-credit");
  var debit = $("ct-debit");
  var market = $("ct-market");
  var transit = $("ct-transit");
  var culture = $("ct-culture");
  var errorEl = $("ct-error");
  var presets = document.querySelectorAll(".ct-preset");

  var transitWrap = $("ct-transit-method-wrap");
  var cultureWrap = $("ct-culture-method-wrap");

  var fieldMap = {
    grossSalary: "ct-field-gross",
    credit: "ct-field-credit",
    debit: "ct-field-debit",
    market: "ct-field-market",
    transit: "ct-field-transit",
    culture: "ct-field-culture"
  };

  var activeTab = "calc";

  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function rawNumber(v) {
    var n = Number(String(v).replace(/,/g, "").trim());
    return isFinite(n) ? n : NaN;
  }

  function clearFieldErrors() {
    Object.keys(fieldMap).forEach(function (k) {
      $(fieldMap[k]).classList.remove("has-error");
    });
  }

  function markFieldError(field) {
    clearFieldErrors();
    if (field && fieldMap[field]) $(fieldMap[field]).classList.add("has-error");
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
    var isCalc = which === "calc";
    tabCalc.setAttribute("aria-selected", isCalc ? "true" : "false");
    tabCheck.setAttribute("aria-selected", isCalc ? "false" : "true");
    tabCalc.tabIndex = isCalc ? 0 : -1;
    tabCheck.tabIndex = isCalc ? -1 : 0;
    tool.hidden = !isCalc;
    panelCheck.hidden = isCalc;
  }

  function resetOutputs() {
    $("ct-main").classList.add("is-placeholder");
    $("ct-total").textContent = "입력을 확인해 주세요";
    $("ct-sub").textContent = "총급여와 카드 사용액을 숫자로 입력하면 예상 소득공제액을 계산합니다.";
    ["ct-total-use", "ct-threshold", "ct-after", "ct-basic-cap",
      "ct-bd-credit-desc", "ct-bd-credit", "ct-bd-debit-desc", "ct-bd-debit",
      "ct-bd-market-desc", "ct-bd-market", "ct-bd-transit-desc", "ct-bd-transit",
      "ct-bd-culture-desc", "ct-bd-culture", "ct-bd-sum", "ct-bd-subk", "ct-bd-sub",
      "ct-bd-after", "ct-bd-basick", "ct-bd-basic", "ct-bd-extrak", "ct-bd-extra",
      "ct-bd-total"].forEach(function (id) {
      $(id).textContent = "-";
    });
    $("ct-status").hidden = true;
    $("ct-status").innerHTML = "";
    $("ct-compare").hidden = true;
    $("ct-compare").innerHTML = "";
  }

  /* ---------- 계산 결과 렌더링 ---------- */
  function render() {
    var year = radioValue("ct-year") || "2026";
    var children = radioValue("ct-children") || "0";
    var transitMethod = radioValue("ct-transit-method") || "credit";
    var cultureMethod = radioValue("ct-culture-method") || "credit";
    var is2027 = year === "2027";

    var grossNum = rawNumber(gross.value);
    presets.forEach(function (btn) {
      btn.setAttribute("aria-pressed", Number(btn.getAttribute("data-gross")) === grossNum ? "true" : "false");
    });

    // 결제수단 선택 노출 규칙
    transitWrap.hidden = !is2027;
    cultureWrap.hidden = !(year === "2026" && isFinite(grossNum) && grossNum > 70000000);

    var res = calc.compute({
      year: year,
      children: children,
      grossSalary: gross.value,
      credit: credit.value,
      debit: debit.value,
      market: market.value,
      transit: transit.value,
      culture: culture.value,
      transitMethod: transitMethod,
      cultureMethod: cultureMethod
    });

    if (!res.ok) {
      markFieldError(res.field);
      errorEl.textContent = res.error;
      resetOutputs();
      return;
    }

    clearFieldErrors();
    errorEl.textContent = "";
    $("ct-main").classList.remove("is-placeholder");

    var cat = res.categories;
    var incomeWord = res.lowIncome ? "7,000만 원 이하" : "7,000만 원 초과";
    var childWord = ["0명", "1명", "2명 이상"][res.children];

    $("ct-total").innerHTML = fmt.won(res.totalDeduction) + " <small>예상 소득공제</small>";
    $("ct-sub").textContent = res.year + "년 귀속 · 총급여 " + fmt.won(res.grossSalary) + " (" + incomeWord + ") · 자녀 " +
      childWord + " → 기본공제 " + fmt.won(res.basicDeduction) + " + 추가공제 " + fmt.won(res.additionalDeduction);

    $("ct-total-use").textContent = fmt.won(res.totalUsage);
    $("ct-threshold").textContent = fmt.won(res.threshold);
    $("ct-after").textContent = fmt.won(res.afterThreshold);
    $("ct-basic-cap").textContent = fmt.won(res.basicCap);

    // ① 신용카드
    var creditExtra = "";
    if (is2027 && transitMethod === "credit" && cat.transit.amount > 0) creditExtra = " · 대중교통 포함";
    if (year === "2026" && !res.lowIncome && cultureMethod === "credit" && cat.culture.amount > 0) creditExtra = " · 문화체육 포함(일반율)";
    $("ct-bd-credit-desc").textContent = fmt.won(cat.credit.amount) + " × 15%" + creditExtra;
    $("ct-bd-credit").textContent = fmt.won(cat.credit.deduction);

    // ② 체크·현금영수증
    var debitExtra = "";
    if (is2027 && transitMethod === "debit" && cat.transit.amount > 0) debitExtra = " · 대중교통 포함";
    if (year === "2026" && !res.lowIncome && cultureMethod === "debit" && cat.culture.amount > 0) debitExtra = " · 문화체육 포함(일반율)";
    $("ct-bd-debit-desc").textContent = fmt.won(cat.debit.amount) + " × 30%" + debitExtra;
    $("ct-bd-debit").textContent = fmt.won(cat.debit.deduction);

    // ③ 전통시장
    $("ct-bd-market-desc").textContent = fmt.won(cat.market.amount) + " × 40%";
    $("ct-bd-market").textContent = fmt.won(cat.market.deduction);

    // ④ 대중교통
    if (res.year === 2026) {
      $("ct-bd-transit-k").textContent = "④ 대중교통 (40%)";
      $("ct-bd-transit-desc").textContent = fmt.won(cat.transit.amount) + " × 40%";
      $("ct-bd-transit").textContent = fmt.won(cat.transit.deduction);
    } else if (cat.transit.amount > 0) {
      $("ct-bd-transit-k").textContent = "④ 대중교통 (우대 폐지)";
      $("ct-bd-transit-desc").textContent = fmt.won(cat.transit.amount) + " → 결제수단 일반율(" +
        (transitMethod === "debit" ? "체크·현금 30%" : "신용 15%") + ")로 ①·②에 합산";
      $("ct-bd-transit").textContent = "합산";
    } else {
      $("ct-bd-transit-k").textContent = "④ 대중교통 (우대 폐지)";
      $("ct-bd-transit-desc").textContent = "2027년 귀속부터 40% 우대 없음 · 입력 없음";
      $("ct-bd-transit").textContent = "0원";
    }

    // ⑤ 문화체육
    if (cat.culture.active) {
      $("ct-bd-culture-k").textContent = "⑤ 문화체육 (30%)";
      $("ct-bd-culture-desc").textContent = fmt.won(cat.culture.amount) + " × 30%" +
        (res.year === 2027 ? " · 소득 제한 없음" : "");
      $("ct-bd-culture").textContent = fmt.won(cat.culture.deduction);
    } else if (cat.culture.amount > 0) {
      $("ct-bd-culture-k").textContent = "⑤ 문화체육 (2026년 귀속 제외)";
      $("ct-bd-culture-desc").textContent = "총급여 7,000만 원 초과 → 2026년 귀속은 30% 공제 없음 · " +
        (cultureMethod === "debit" ? "체크·현금 30%" : "신용 15%") + " 일반율로 ①·②에 합산";
      $("ct-bd-culture").textContent = "제외";
    } else {
      $("ct-bd-culture-k").textContent = "⑤ 문화체육 (30%)";
      $("ct-bd-culture-desc").textContent = "입력 없음";
      $("ct-bd-culture").textContent = "0원";
    }

    // 합계와 차감
    $("ct-bd-sum").textContent = fmt.won(res.sumDeductions);

    var subDesc;
    if (res.thresholdBranch === "ga") {
      subDesc = "문턱 " + fmt.won(res.threshold) + " ≤ 신용카드 " + fmt.won(res.creditBase) + " → 문턱 × 15%";
    } else if (res.thresholdBranch === "na") {
      subDesc = "신용카드 " + fmt.won(res.creditBase) + " × 15% + (문턱 − 신용카드) × 30%";
    } else {
      subDesc = "신용카드 × 15% + (체크·현금" + (cat.culture.active ? "+문화체육" : "") + ") × 30% + 나머지 문턱 × 40%";
    }
    $("ct-bd-subk").innerHTML = "⑥ 최저사용금액 차감 <small>" + subDesc + "</small>";
    if (res.exceedsThreshold) {
      $("ct-bd-sub").textContent = "−" + fmt.won(res.thresholdSubtract);
      $("ct-bd-sub").className = "v minus";
    } else {
      $("ct-bd-sub").textContent = "문턱 미달";
      $("ct-bd-sub").className = "v";
    }
    $("ct-bd-after").textContent = fmt.won(res.afterThreshold);

    $("ct-bd-basick").innerHTML = "기본공제 <small>한도 " + fmt.won(res.basicCap) + " (총급여 " + incomeWord + " · 자녀 " + childWord + ")</small>";
    $("ct-bd-basic").textContent = fmt.won(res.basicDeduction);
    $("ct-bd-extrak").innerHTML = "추가공제 <small>추가대상 " + fmt.won(res.extraEligible) + " · 한도 " + fmt.won(res.extraCap) + "</small>";
    $("ct-bd-extra").textContent = fmt.won(res.additionalDeduction);
    $("ct-bd-total").textContent = fmt.won(res.totalDeduction);

    /* 상태 메시지 */
    var status = $("ct-status");
    var parts = [];
    if (!res.exceedsThreshold) {
      parts.push('<span class="badge bad">문턱 미달</span> <strong>총 사용액 ' + fmt.won(res.totalUsage) +
        '이 최저사용금액(총급여 × 25%) ' + fmt.won(res.threshold) + '을 넘지 못해 소득공제가 0원입니다.</strong> 문턱까지 ' +
        fmt.won(res.threshold - res.totalUsage) + ' 남았습니다.');
      setDangerBox(status, true);
    } else {
      setDangerBox(status, false);
      if (res.afterThreshold <= res.basicCap) {
        parts.push("문턱 차감 후 공제대상 금액 " + fmt.won(res.afterThreshold) + "이 기본한도 " + fmt.won(res.basicCap) +
          " 안이어서 전액 기본공제로 인정됩니다.");
      } else {
        var uncapped = res.afterThreshold - res.basicDeduction - res.additionalDeduction;
        parts.push("기본한도 " + fmt.won(res.basicCap) + "을 채우고, 초과분 중 " + fmt.won(res.additionalDeduction) +
          "을 추가공제로 더했습니다.");
        if (uncapped > 0.5) {
          parts.push("추가공제 한도(" + fmt.won(res.extraCap) + ")에 걸려 <strong>" + fmt.won(uncapped) +
            "은 더 공제되지 않습니다.</strong>");
        }
      }
      if (res.year === 2027 && cat.transit.amount > 0) {
        parts.push("2027년 귀속부터 대중교통 40% 우대가 폐지되어 " + (transitMethod === "debit" ? "체크·현금 30%" : "신용카드 15%") +
          " 일반 공제율로 합산했습니다.");
      }
      if (res.year === 2026 && !res.lowIncome && cat.culture.amount > 0) {
        parts.push("총급여 7,000만 원 초과로 2026년 귀속에서는 문화체육 30% 공제가 빠지고 결제수단 일반 공제율로 계산했습니다. 2027년 귀속부터는 소득 제한 없이 30% + 추가공제 대상입니다.");
      }
    }
    status.hidden = false;
    status.innerHTML = parts.join(" ");

    /* 2026 ↔ 2027 비교 */
    var cmpEl = $("ct-compare");
    var cmp = calc.compareYears({
      grossSalary: gross.value, children: children,
      credit: credit.value, debit: debit.value, market: market.value,
      transit: transit.value, culture: culture.value,
      transitMethod: transitMethod, cultureMethod: cultureMethod
    });
    if (cmp.ok) {
      var html;
      if (res.year === 2027) {
        html = "<strong>2026년 귀속 대비</strong> 같은 지출을 2026년 기준으로 계산하면 " +
          fmt.won(cmp.y2026.totalDeduction) + " → 2027년 기준 " + fmt.won(cmp.y2027.totalDeduction) + "으로 ";
        if (cmp.decrease > 0.5) html += "<strong>" + fmt.won(cmp.decrease) + " 감소</strong>합니다.";
        else if (cmp.decrease < -0.5) html += "<strong>" + fmt.won(-cmp.decrease) + " 증가</strong>합니다.";
        else html += "같습니다.";
        html += " (2026년은 대중교통 40%, 2027년은 " + (transitMethod === "debit" ? "체크·현금 30%" : "신용카드 15%") +
          " 적용 · 문화체육은 " + (res.lowIncome ? "양쪽 모두 30%" : "2026년 일반율 / 2027년 30%") + ")";
      } else {
        html = "<strong>2027년 귀속 미리 보기</strong> 같은 지출을 2027년 기준으로 계산하면 " +
          fmt.won(cmp.y2027.totalDeduction) + "입니다 (2026년 기준 " + fmt.won(cmp.y2026.totalDeduction) + " 대비 ";
        if (cmp.decrease > 0.5) html += fmt.won(cmp.decrease) + " 감소).";
        else if (cmp.decrease < -0.5) html += fmt.won(-cmp.decrease) + " 증가).";
        else html += "동일).";
        html += " 2027년에는 대중교통이 " + (transitMethod === "debit" ? "체크·현금 30%" : "신용카드 15%") +
          " 일반율로 바뀌고 추가공제 한도가 100만 원 줄어듭니다.";
      }
      cmpEl.innerHTML = html;
      cmpEl.hidden = false;
    } else {
      cmpEl.hidden = true;
    }

    if (resultPanel) resultPanel.setAttribute("data-year", String(res.year));
  }

  /* ---------- 이벤트 ---------- */
  tabCalc.addEventListener("click", function () { setTab("calc"); });
  tabCheck.addEventListener("click", function () { setTab("check"); });
  [tabCalc, tabCheck].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = activeTab === "calc" ? "check" : "calc";
        setTab(next);
        (next === "calc" ? tabCalc : tabCheck).focus();
      }
    });
  });

  Array.prototype.forEach.call(
    document.querySelectorAll('input[name="ct-year"], input[name="ct-children"], input[name="ct-transit-method"], input[name="ct-culture-method"]'),
    function (el) { el.addEventListener("change", render); }
  );
  [gross, credit, debit, market, transit, culture].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], render);
  });

  Array.prototype.forEach.call(presets, function (btn) {
    btn.addEventListener("click", function () {
      gross.value = btn.getAttribute("data-gross");
      render();
    });
  });

  /* ---------- 체크리스트 초기화 (localStorage는 app.js가 항목별로 저장) ---------- */
  var resetBtn = $("ct-check-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      var list = $("ct-checklist");
      if (!list) return;
      var boxes = list.querySelectorAll('input[type="checkbox"]');
      Array.prototype.forEach.call(boxes, function (b) { b.checked = false; });
      try { localStorage.removeItem("sn-checklist-" + list.getAttribute("data-checklist")); } catch (e) {}
      var prog = document.querySelector('[data-progress="' + list.getAttribute("data-checklist") + '"]');
      if (prog) prog.textContent = "0 / " + boxes.length;
      resetBtn.textContent = "초기화됨";
      setTimeout(function () { resetBtn.textContent = "초기화"; }, 1400);
    });
  }

  render();
})();
