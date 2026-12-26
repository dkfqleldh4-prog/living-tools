/* 2027 최저임금·주휴수당 계산기 — 페이지 연결 */
(function () {
  "use strict";
  var calc = window.SNCalc.minWage;
  var fmt = window.SN.format;
  var $ = function (id) { return document.getElementById(id); };

  var yearRadios = document.querySelectorAll('input[name="mw-year"]');
  var tabHourly = $("mw-tab-hourly");
  var tabMonthly = $("mw-tab-monthly");
  var panelHourly = $("mw-panel-hourly");
  var panelMonthly = $("mw-panel-monthly");
  var resultHourly = $("mw-result-hourly");
  var resultMonthly = $("mw-result-monthly");

  var hourly = $("mw-hourly");
  var days = $("mw-days");
  var hoursDay = $("mw-hours-day");
  var weekly = $("mw-weekly");
  var probation = $("mw-probation");
  var applyMin = $("mw-apply-min");
  var hError = $("mw-h-error");
  var hStatus = $("mw-h-status");

  var basePay = $("mw-base");
  var allowance = $("mw-allowance");
  var monthlyHours = $("mw-monthly-hours");
  var mError = $("mw-m-error");
  var mStatus = $("mw-m-status");

  var hourlyFields = {
    hourly: "mw-field-hourly",
    days: "mw-field-days",
    hoursPerDay: "mw-field-hoursday",
    weekly: "mw-field-weekly"
  };
  var monthlyFields = {
    basePay: "mw-field-base",
    fixedAllowance: "mw-field-allowance",
    monthlyHours: "mw-field-monthly-hours"
  };

  var activeTab = "hourly";
  var currentYear = 2027;

  function getYear() {
    for (var i = 0; i < yearRadios.length; i++) {
      if (yearRadios[i].checked) return Number(yearRadios[i].value);
    }
    return 2027;
  }

  function hoursText(v) {
    return fmt.num(v, 2) + "시간";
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
    var isHourly = which === "hourly";
    tabHourly.setAttribute("aria-selected", isHourly ? "true" : "false");
    tabMonthly.setAttribute("aria-selected", isHourly ? "false" : "true");
    tabHourly.tabIndex = isHourly ? 0 : -1;
    tabMonthly.tabIndex = isHourly ? -1 : 0;
    panelHourly.hidden = !isHourly;
    panelMonthly.hidden = isHourly;
    resultHourly.hidden = !isHourly;
    resultMonthly.hidden = isHourly;
  }

  /* ---------- 기준 연도에 따라 바뀌는 정적 텍스트·표 ---------- */
  function renderStatic() {
    var y = getYear();
    var info = calc.yearInfo(y);
    var cliff = calc.cliff(y);

    $("mw-year-badge").textContent = y + "년 기준";
    applyMin.textContent = y + " 최저시급 " + fmt.num(info.hourly) + "원";
    $("mw-cliff-year").textContent = y + "년 최저시급 " + fmt.num(info.hourly) + "원 기준";

    var html = "";
    var rows = [
      { key: "low", label: "주 14시간 (주휴 없음)", r: cliff.low },
      { key: "high", label: "주 15시간 (주휴 발생)", r: cliff.high }
    ];
    rows.forEach(function (row) {
      var r = row.r;
      html += "<tr" + (row.key === "high" ? ' class="is-picked"' : "") + ">" +
        "<td>" + row.label + "</td>" +
        '<td class="num">' + fmt.num(r.hours) + "시간</td>" +
        '<td class="num">' + fmt.num(r.holidayHours) + "시간</td>" +
        '<td class="num">' + fmt.won(r.holidayPay) + "</td>" +
        '<td class="num">' + fmt.won(r.weeklyTotal) + "</td>" +
        '<td class="num">' + fmt.won(r.monthlyConverted) + "</td></tr>";
    });
    html += "<tr>" +
      "<td>차이 (15시간 − 14시간)</td>" +
      '<td class="num">+1시간</td>' +
      '<td class="num">+' + fmt.num(cliff.high.holidayHours - cliff.low.holidayHours) + "시간</td>" +
      '<td class="num">+' + fmt.won(cliff.high.holidayPay - cliff.low.holidayPay) + "</td>" +
      '<td class="num">+' + fmt.won(cliff.weeklyDiff) + "</td>" +
      '<td class="num">+' + fmt.won(cliff.monthlyDiff) + "</td></tr>";
    $("mw-cliff-body").innerHTML = html;

    $("mw-cliff-note").textContent = y + "년 최저시급 " + fmt.num(info.hourly) +
      "원 기준입니다. 주 14시간(주휴 없음, 월 환산 " + fmt.won(cliff.low.monthlyConverted) +
      ")과 주 15시간(주휴 3시간분, 월 환산 " + fmt.won(cliff.high.monthlyConverted) +
      ")은 1시간 차이로 월 " + fmt.won(cliff.monthlyDiff) + "이 달라집니다.";

    $("mw-prob-hourly").textContent = fmt.won(info.probationHourly);
    $("mw-prob-monthly").textContent = fmt.won(info.probationMonthly209);

    $("mw-h-min-desc").textContent = y + "년 최저임금 고시 기준";
    $("mw-h-min").textContent = fmt.won(info.hourly);
    $("mw-m-minmonthly-label").textContent = y + "년 최저임금 기준 월급";
    $("mw-bd-minhourly-desc").textContent = y + "년 최저임금 고시";
    $("mw-bd-minmonthly-desc").textContent = y + "년 최저임금 시급 × 월 적용기준 시간";
  }

  /* ---------- 탭 A: 시급 → 주휴수당·월급 ---------- */
  function renderHourly() {
    var y = getYear();
    var info = calc.yearInfo(y);

    var useOverride = String(weekly.value).trim() !== "";
    days.disabled = useOverride;
    hoursDay.disabled = useOverride;
    $("mw-field-days").style.opacity = useOverride ? "0.5" : "1";
    $("mw-field-hoursday").style.opacity = useOverride ? "0.5" : "1";

    var res = calc.computeHourly({
      year: y,
      hourlyWage: hourly.value,
      daysPerWeek: days.value,
      hoursPerDay: hoursDay.value,
      weeklyHoursOverride: weekly.value,
      probation: probation.checked
    });

    var main = $("mw-h-main");
    applyMin.setAttribute("aria-pressed", Number(hourly.value) === info.hourly ? "true" : "false");

    if (!res.ok) {
      markFieldError(hourlyFields, res.field);
      hError.textContent = res.error;
      main.classList.add("is-placeholder");
      $("mw-h-label").textContent = "주휴수당 (주)";
      $("mw-h-value").textContent = "입력을 확인해 주세요";
      $("mw-h-sub").textContent = "시급과 근로시간을 숫자로 입력하면 주휴수당을 계산합니다.";
      ["mw-h-weeks", "mw-h-holidayhours", "mw-h-weekly", "mw-h-monthly", "mw-h-209",
        "mw-bd-work", "mw-bd-holiday", "mw-bd-weeklytotal", "mw-bd-monthly", "mw-bd-209"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("mw-bd-workdesc").textContent = "-";
      $("mw-bd-holidesc").textContent = "-";
      $("mw-bd-209desc").textContent = "-";
      $("mw-h-209-stat").hidden = true;
      $("mw-bd-209row").hidden = true;
      hStatus.hidden = true;
      hStatus.innerHTML = "";
      return;
    }

    clearFieldErrors(hourlyFields);
    hError.textContent = "";
    main.classList.remove("is-placeholder");

    var wageText = fmt.won(res.effectiveHourly);
    $("mw-h-label").textContent = "주휴수당 (주)";
    $("mw-h-value").innerHTML = fmt.won(res.holidayPay) + " <small>/ 주</small>";
    if (res.eligible) {
      $("mw-h-sub").textContent = "주휴 " + hoursText(res.holidayHours) + " × 시급 " + wageText +
        " · 주 소정근로 " + hoursText(res.weeklyHours);
    } else {
      $("mw-h-sub").textContent = "주 소정근로 " + hoursText(res.weeklyHours) +
        "은 15시간 미만이라 주휴수당이 없습니다.";
    }

    $("mw-h-weeks").textContent = hoursText(res.weeklyHours);
    $("mw-h-holidayhours").textContent = hoursText(res.holidayHours);
    $("mw-h-weekly").textContent = fmt.won(res.weeklyTotal);
    $("mw-h-monthly").textContent = fmt.won(res.monthlyConverted);

    var show209 = res.isFullTime && res.monthly209 !== null;
    $("mw-h-209-stat").hidden = !show209;
    $("mw-bd-209row").hidden = !show209;
    if (show209) {
      $("mw-h-209").textContent = fmt.won(res.monthly209);
      $("mw-bd-209desc").textContent = "209시간 × 시급 " + wageText;
      $("mw-bd-209").textContent = fmt.won(res.monthly209);
    }

    $("mw-bd-workdesc").textContent = "주 소정근로 " + hoursText(res.weeklyHours) + " × 시급 " + wageText;
    $("mw-bd-work").textContent = fmt.won(res.weeklyWorkPay);
    $("mw-bd-holidesc").textContent = "주휴 " + hoursText(res.holidayHours) + " × 시급 " + wageText;
    $("mw-bd-holiday").textContent = fmt.won(res.holidayPay);
    $("mw-bd-weeklytotal").textContent = fmt.won(res.weeklyTotal);
    $("mw-bd-monthly").textContent = fmt.won(res.monthlyConverted);

    // 최저임금 충족·미달 및 수습 감액 안내
    hStatus.hidden = false;
    var parts = [];
    if (res.belowMin) {
      parts.push('<span class="badge bad">최저임금 미달</span>');
      parts.push("<strong>시급 " + fmt.won(res.hourlyWage) + "은 " + res.year + "년 최저임금 " +
        fmt.won(res.thresholdHourly) + "보다 " + fmt.won(res.minGap) + " 낮습니다.</strong>");
      parts.push("최저임금 미달이 의심되면 고용노동부 고객상담센터 <strong>1350</strong> 또는 관할 고용노동청에 상담해 보세요.");
    } else {
      parts.push('<span class="badge ok">최저임금 충족</span>');
      if (res.hourlyWage === res.thresholdHourly) {
        parts.push("시급 " + fmt.won(res.hourlyWage) + "은 " + res.year + "년 최저임금과 같은 시급입니다.");
      } else {
        parts.push("시급 " + fmt.won(res.hourlyWage) + "은 " + res.year + "년 최저임금 " +
          fmt.won(res.thresholdHourly) + "보다 " + fmt.won(res.hourlyWage - res.thresholdHourly) + " 높습니다.");
      }
    }
    if (res.probation) {
      parts.push("수습 90% 감액 적용: 시급 " + fmt.won(res.hourlyWage) + " → " + fmt.won(res.effectiveHourly) +
        ". ① 1년 이상 계약 ② 수습 3개월 이내 ③ 단순노무 제외 3조건을 모두 충족할 때만 가능합니다.");
    }
    if (!res.eligible) {
      parts.push("주 소정근로 " + hoursText(res.weeklyHours) + "은 15시간 미만이라 주휴수당이 0원입니다. 15시간까지 " +
        hoursText(15 - res.weeklyHours) + " 남았습니다.");
    }
    setDangerBox(hStatus, res.belowMin);
    hStatus.innerHTML = parts.join(" ");
  }

  /* ---------- 탭 B: 월급 → 시간급 환산 ---------- */
  function renderMonthly() {
    var y = getYear();
    var info = calc.yearInfo(y);
    var res = calc.computeMonthly({
      year: y,
      basePay: basePay.value,
      fixedAllowance: allowance.value,
      monthlyHours: monthlyHours.value
    });

    var main = $("mw-m-main");

    if (!res.ok) {
      markFieldError(monthlyFields, res.field);
      mError.textContent = res.error;
      main.classList.add("is-placeholder");
      $("mw-m-label").textContent = "시간급 환산";
      $("mw-m-value").textContent = "입력을 확인해 주세요";
      $("mw-m-sub").textContent = "월 고정 임금을 입력하면 시간급으로 환산해 최저임금 충족 여부를 확인합니다.";
      ["mw-m-total", "mw-m-hours", "mw-m-minmonthly", "mw-m-gap",
        "mw-bd-base", "mw-bd-allowance", "mw-bd-total", "mw-bd-hours", "mw-bd-hourly",
        "mw-bd-minhourly", "mw-bd-minmonthly", "mw-bd-gap"].forEach(function (id) {
        $(id).textContent = "-";
      });
      $("mw-m-gap").classList.remove("minus");
      mStatus.hidden = true;
      mStatus.innerHTML = "";
      return;
    }

    clearFieldErrors(monthlyFields);
    mError.textContent = "";
    main.classList.remove("is-placeholder");

    $("mw-m-label").textContent = "시간급 환산";
    $("mw-m-value").innerHTML = fmt.num(res.hourly) + "원 <small>/ 시간</small>";
    $("mw-m-sub").textContent = "월 고정 임금 " + fmt.won(res.total) + " ÷ " + fmt.num(res.monthlyHours, 2) +
      "시간 = " + fmt.num(res.hourlyExact, 2) + "원";

    $("mw-m-total").textContent = fmt.won(res.total);
    $("mw-m-hours").textContent = fmt.num(res.monthlyHours, 2) + "시간";
    $("mw-m-minmonthly").textContent = fmt.won(res.minMonthly);
    $("mw-m-gap").textContent = res.meets ? "+" + fmt.won(res.surplus) : "-" + fmt.won(res.gap);

    $("mw-bd-base").textContent = fmt.won(res.basePay);
    $("mw-bd-allowance").textContent = fmt.won(res.fixedAllowance);
    $("mw-bd-total").textContent = fmt.won(res.total);
    $("mw-bd-hours").textContent = fmt.num(res.monthlyHours, 2) + "시간";
    $("mw-bd-hourly").textContent = fmt.num(res.hourlyExact, 2) + "원";
    $("mw-bd-minhourly").textContent = fmt.won(res.minHourly);
    $("mw-bd-minmonthly").textContent = fmt.won(res.minMonthly);
    $("mw-bd-gap").textContent = res.meets ? "충족 (+" + fmt.won(res.surplus) + ")" : fmt.won(res.gap) + " 부족";

    mStatus.hidden = false;
    if (res.meets) {
      var tail = res.surplus === 0
        ? "최저임금 기준 월급과 정확히 같습니다."
        : "최저임금 기준 월급 " + fmt.won(res.minMonthly) + "보다 " + fmt.won(res.surplus) + " 많습니다.";
      mStatus.innerHTML = '<span class="badge ok">최저임금 충족</span> 환산 시급 ' + fmt.num(res.hourly) +
        "원은 " + res.year + "년 최저임금 " + fmt.won(res.minHourly) + " 이상입니다. " + tail;
    } else {
      mStatus.innerHTML = '<span class="badge bad">최저임금 미달</span> <strong>환산 시급 ' + fmt.num(res.hourly) +
        "원은 " + res.year + "년 최저임금 " + fmt.won(res.minHourly) + "보다 " + fmt.won(res.hourlyGap) +
        " 낮습니다.</strong> 월 기준으로 <strong>" + fmt.won(res.gap) + "</strong>이 부족합니다. " +
        "최저임금 미달이 의심되면 고용노동부 고객상담센터 <strong>1350</strong> 또는 관할 고용노동청에 상담해 보세요.";
    }
    setDangerBox(mStatus, !res.meets);
  }

  function renderAll() {
    renderStatic();
    renderHourly();
    renderMonthly();
  }

  function onYearChange() {
    var y = getYear();
    if (y === currentYear) return;
    var oldMin = calc.RULES.hourlyWage[currentYear];
    var newMin = calc.RULES.hourlyWage[y];
    currentYear = y;
    var parsed = Number(String(hourly.value).replace(/,/g, ""));
    if (parsed === oldMin) hourly.value = newMin;
    renderAll();
  }

  Array.prototype.forEach.call(yearRadios, function (radio) {
    radio.addEventListener("change", onYearChange);
  });

  tabHourly.addEventListener("click", function () { setTab("hourly"); });
  tabMonthly.addEventListener("click", function () { setTab("monthly"); });
  [tabHourly, tabMonthly].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = activeTab === "hourly" ? "monthly" : "hourly";
        setTab(next);
        (next === "hourly" ? tabHourly : tabMonthly).focus();
      }
    });
  });

  applyMin.addEventListener("click", function () {
    hourly.value = calc.yearInfo(getYear()).hourly;
    renderAll();
  });

  [hourly, days, hoursDay, weekly].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], renderHourly);
  });
  probation.addEventListener("change", renderHourly);
  [basePay, allowance, monthlyHours].forEach(function (el) {
    window.SN.bind(el, ["input", "change"], renderMonthly);
  });

  renderAll();
})();
