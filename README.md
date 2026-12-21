# 스튜디오노운 생활 계산기 (utility-site)

무료 정적 호스팅(GitHub Pages)에 그대로 올릴 수 있는 **무료 웹 계산기·유틸리티 사이트**입니다.
Google AdSense 심사에 대응할 수 있도록 실제로 동작하는 브라우저 내 계산기 5종 + 각 페이지의 설명 가이드(오리지널 한국어 본문) + 정책 페이지 + 디비디비딥 제휴 추천 영역(모두이사·용달이사참잘하는집·모두클린 3종만)으로 구성했습니다.

- 브랜드: **STUDIONOUN · 생활 계산기** (스튜디오노운 톤 — 웜 뉴트럴, 에디토리얼, 배너·팝업 없음)
- 기술: 순수 HTML/CSS/Vanilla JS. 빌드 도구·외부 서버·유료 API·외부 폰트/이미지 0. 계산은 100% 브라우저 안에서 수행
- 광고 슬롯: 개발용 주석·빈 placeholder 없음 (2026-12-21 제거) — AdSense 등 광고 코드는 게재 승인 후 삽입 예정
- SEO·GEO(2026-12-21): OG/Twitter 카드, `og-image.png`(1200×630), `favicon.ico`·`favicon.svg`·`apple-touch-icon.png`, `theme-color`, FAQPage·Organization·BreadcrumbList JSON-LD, `llms.txt` 추가. 모든 HTML 주석 제거
- 기준일: 2026-12-20 (사이트 개설·계산 기준 확인일)

## 파일 구조

```
work/utility-site/
├─ index.html              메인 허브 (검색·카테고리 칩·계산기 카드 5개·FAQ)
├─ moving-size.html        이사 평수·짐량·예상 톤수 계산기 + 이사 체크리스트 + 제휴 추천
├─ curtain-calc.html       커튼·블라인드 치수·폭수 계산기 (제휴 추천 없음 — 2026-12-21 커튼명장 종료로 제거)
├─ loan-calc.html          대출 이자·월 상환액 계산기 (3방식 비교 + 월별 상환표)
├─ salary-calc.html        월급 실수령액 간이 계산기 (2026년 요율)
├─ area-convert.html       평 ↔ ㎡ 변환기 & 가전 설치 공간 체크
├─ about.html              소개 (운영 원칙·광고/제휴 고지)
├─ privacy.html            개인정보처리방침 (쿠키·광고·로컬 연산·제휴 링크)
├─ contact.html            문의 (dkfqleldh4@gmail.com)
├─ 404.html                페이지 없음 (noindex)
├─ robots.txt              전체 허용 + sitemap
├─ sitemap.xml             9개 URL (canonical 기준)
├─ llms.txt                AI 검색 안내 (사이트 소개·계산기 5종·기준 연도 2026)
├─ og-image.png            1200×630 소셜 미리보기 이미지
├─ favicon.ico / favicon.svg / apple-touch-icon.png
├─ .nojekyll               GitHub Pages Jekyll 처리 생략
├─ assets/
│  ├─ style.css            공통 스타일 (모바일 우선, 390·768·1280 대응)
│  ├─ app.js               숫자 포맷·체크리스트 localStorage·허브 검색/필터
│  ├─ calc/                순수 계산 로직 (브라우저 + Node 공용, 의존성 0)
│  │  ├─ moving.js  curtain.js  loan.js  salary.js  area.js
│  └─ pages/               페이지 ↔ 계산 로직 연결 (DOM 렌더링·검증 메시지)
│     └─ moving.js  curtain.js  loan.js  salary.js  area.js
└─ qa/
   ├─ verify.py            Playwright(Chromium) 자동 검증 스크립트
   ├─ qa-report.json       최근 검증 결과 (ALL PASS)
   └─ *-{mobile,desktop}-{top,full}.png  대표 화면 스크린샷 24장
```

## 제휴(디비디비딥) 연결 — 정확한 홍보 URL

출처: `work/cpa/dbdbdeep-my-links.md` (2026-12-20 03:26~03:29 생성 + 모두클린(신규) 2026-12-21 01:01 생성, 캠페인명 `스튜디오노운`).

| 페이지 | 캠페인 (ms_code) | 홍보 URL | 버튼 문구 |
|---|---|---|---|
| `moving-size.html` | 모두이사 (신규) `S00280362T` | `https://dbdbdeep.com/ma/link.php?lncd=S00280362TC06157056Z` | 포장·반포장이사 무료 견적 확인하기 → |
| `moving-size.html` | 용달이사참잘하는집 `S00282570I` | `https://dbdbdeep.com/ma/link.php?lncd=S00282570IC06157078N` | 투룸 이상 소형이사 견적 확인하기 → |
| `moving-size.html` | 모두클린(신규) `S00281433E` | `https://dbdbdeep.com/ma/link.php?lncd=S00281433EC06160243R` | 입주·인테리어 청소 무료 견적 확인하기 → |

- **2026-12-21 변경**: `커튼/블라인드 커튼명장`(`S00281518O`)이 총잔여DB 0건으로 종료되어 `curtain-calc.html`의 제휴 추천 영역과 링크를 전부 제거했습니다(제휴 링크 없음, 계산기·본문은 유지). 이사 준비 흐름에 맞춰 `moving-size.html` 제휴 추천 영역에 `모두클린(신규)` 입주·인테리어 청소 링크를 추가했습니다.

필수 고지 (모든 페이지 상단 첫 표시 요소 + 제휴 페이지 하단):

- 상단: `제휴 고지 · 일부 페이지에 제휴 마케팅 링크가 포함되어 있으며, 운영자는 (주)마케팅이즈로부터 경제적 대가(수수료)를 받을 수 있습니다. 이용자 추가 비용은 없습니다.` (`.notice-top`, 모든 페이지)
- 제휴 페이지 하단(`footer .disclosure`): 디비디비딥 제휴 마케팅 활동, (주)마케팅이즈로부터 경제적 대가(수수료) 수령, 이용자 추가 비용 없음, 개인정보 제공처(이동한 상담 업체) 명시
- 추천 영역(`.promo`) 바로 아래에도 `제휴 링크 · 상담 승인 시 수수료 지급 (이용자 추가 비용 없음)` 문구
- 모든 제휴 CTA: `target="_blank" rel="sponsored nofollow noopener"`, 링크 원본 URL은 화면에 노출하지 않음

**넣지 않은 것 (의도적 제외)**

- `더리본 가전결합상조` 링크 없음 (사용자 직통 사업과 분리 — HTML 전체에 '더리본' 문자열 0)
- `[당근전용] 넥센타이어 렌탈`, `픽클AI 인터넷 교체` 없음 (사전검수·채널 제한 대상)
- `reborn-catalog.shop`, `living-guide` 저장소/사이트와는 무관 (수정·참조 없음)
- 모두이사 금지 사항인 모델(배우) 이미지·이름 없음 (사이트 전체 이미지 0개, 인라인 SVG 아이콘만)

캠페인 규칙을 사용자 눈높이로 안내한 내용(제휴 영역 `promo-points`):

- 모두이사: 이사 예정일 60일 이내, 만 19세 이상, 제주도 제외, 이사일 미정·단순 용달·타사 계약 후 신청 제외
- 용달이사참잘하는집: 가정이사 투룸 이상 반포장·포장이사만 인정, 단순 운송 제외, 이사 예정일 90일 이내
- 모두클린(신규): 입주·이사·인테리어·사업장 청소 및 전문·코팅 시공, 청소 희망일이 신청일로부터 60일 이내, 만 19세 이상, 해외 거주자 불가. 고객 오인 가능성이 있는 할인 문구 사용 금지(페이지에 할인·이벤트·최저가 표현 없음)

## 계산식 근거

### 1) 이사 평수·짐량·예상 톤수 (`assets/calc/moving.js`)

- 5호 박스 수 = `ceil(평수 × 2 + 방 수 × 6)` — 방 1개당 생활 짐 6박스, 바닥 1평당 2박스 기준
- 5호 박스 1개 부피 = `0.06㎥` (박스 자체 47×33×31cm ≈ 0.048㎥ + 패킹·틈새 여유)
- 총 적재 부피 = `박스 수 × 0.06 + Σ(체크한 가전·가구 부피)`
- 가전·가구 부피(㎥): 냉장고(양문) 1.1, 김치냉장고 0.45, 세탁기 0.5, 건조기 0.4, TV 0.25, 침대 1세트 1.6, 소파(3인) 1.2, 옷장(3문+) 1.4, 책상 0.4, 식탁+의자 0.6, 서랍장 0.35, 자전거·유모차 0.5
- 권장 차량(적재 부피 기준): ≤5㎥ 1톤 용달 / ≤7.5 1.5~2톤 / ≤10 2.5톤 / ≤15 3.5톤 / ≤24 5톤 / 그 이상 5톤 × `ceil(부피/24)`대
- 작업 인원: 1~2명(1톤) / 2~3명(1.5~2.5톤) / 3~4명(3.5톤) / 4~5명(5톤)
- 입력 검증: 평수 0 이하·빈 값·문자·300 초과 → 오류 메시지 / 방 수 1~20으로 보정

### 2) 커튼·블라인드 치수·폭수 (`assets/calc/curtain.js`)

- 커튼 레일 길이 = `창 가로 + 20cm` (좌우 10cm씩 여유)
- 필요 원단 총 폭 = `ceil(레일 길이 × 주름 배수)` — 배수 1.5 / 2(나비주름 표준) / 2.5
- 2짝 기준 한 짝 원단 폭 = `총 폭 ÷ 2`, 원단 폭수 = `ceil(총 폭 / 280)` 또는 `ceil(총 폭 / 140)` (흔한 원단 폭 280·140cm 기준)
- 권장 완성 높이: 창틀 아래 20cm = `세로 + 20`, 창틀에 맞춤 = `세로`, 바닥까지 = `레일~바닥 실측값`
- 블라인드 주문 크기: 창틀 안쪽 = `가로 − 1cm, 세로 − 1cm`(최소 20cm) / 창틀 밖 = `가로 + 10cm, 세로 + 15cm`, 주문 면적 = `가로 × 세로 / 10000` ㎡
- 입력 검증: 빈 값·0 이하·2,000cm 초과·바닥 높이 누락 → 오류

### 3) 대출 이자·월 상환액 (`assets/calc/loan.js`)

- 월금리 `r = 연이자율 / 100 / 12`, 기간 `n`(개월)
- **원리금균등**: `월 상환액 = P × r × (1+r)^n / ((1+r)^n − 1)` (r=0이면 `P/n`). 매월 이자 `round(잔액×r)`, 원금 `round(상환액−이자)`, 마지막 달 잔액 전액
- **원금균등**: 매월 원금 `floor(P/n)`(나머지는 마지막 달), 이자 `round(잔액×r)`
- **만기일시**: 매월 `round(P×r)` 이자, 마지막 달 `P + 이자`
- 총이자 = 월별 이자 합, 총상환액 = 원금 + 총이자 (원 단위 반올림 합산)
- 입력 검증: 원금 0 이하·1e13 초과, 금리 음수·100 초과, 기간 1~600의 정수가 아닌 값 → 오류

예시(3,000만 원·4.5%·60개월): 원리금균등 월 559,291원·총이자 3,557,430원 / 원금균등 첫 달 612,500원·총이자 3,431,250원 / 만기일시 월 112,500원·총이자 6,750,000원 (가이드 본문 표와 동일).

### 4) 월급 실수령액 간이 계산기 (`assets/calc/salary.js`) — 2026년 기준

**2026년 요율 (출처: 국민건강보험공단 「2026년도 보험료율 인상 안내」, 4대사회보험 정보연계센터 「4대사회보험료 모의계산(2026년 기준)」, 국민연금공단 Q&A, 지팡이 「2026년 4대보험 요율표」)**

| 보험 | 전체 | 근로자 | 계산 기준 |
|---|---|---|---|
| 국민연금 | 9.5% | 4.75% | 기준소득월액(2026.7.1~2027.6.30 하한 41만·상한 659만 원) |
| 건강보험 | 7.19% | 3.595% | 보수월액(근로자분 하한 10,080원·상한 4,591,740원) |
| 장기요양 | 0.9448% | 건강보험료(근로자분) × 13.14% | 10원 미만 절사 |
| 고용보험(실업급여) | 1.8% | 0.9% | 보수월액 (사업주 고용안정 0.25~0.85%는 사업주 전액) |
| 산재보험 | 업종별 | 없음 | 사업주 전액 |

- 2026년 근로자 부담 합계 약 9.717% (4.75 + 3.595 + 0.9 + 3.595×0.1314)
- 국민연금 요율은 2025년 연금개혁으로 2026년 9.5% → 2033년 13%까지 매년 0.5%p 인상 (2027년 10%)
- 보험료 계산: `floor10` 처리(센트 단위 반올림 후 10원 미만 절사 — 예: 3,000,000 × 0.009 = 27,000원이 부동소수점 오차로 26,990원이 되지 않도록 보정)

**소득세(간이 추정)** — 국세청 「근로소득」 기본세율표, 소득세법 제47조(근로소득공제)·제55조(기본세율)·제59조(근로소득세액공제), 셈마루 「연봉별 근로소득세 결정세액」 예시 방식:

1. 연간 총급여 = `과세 기준 월급 × 12` (비과세액 제외)
2. 근로소득공제: ≤500만 70% / ≤1,500만 350만+40% / ≤4,500만 750만+15% / ≤1억 1,200만+5% / >1억 1,475만+2% (한도 2,000만)
3. 기본공제 1인당 150만 원(부양가족 수, 본인 포함) + 국민연금 보험료 공제
4. 두 선택지 중 유리한 쪽: (A) 건강·장기요양·고용보험료 소득공제 / (B) 표준세액공제 13만 원
5. 기본세율(6~45% 누진) → 근로소득세액공제(산출세액 130만 이하 55%, 초과 시 71.5만+30%; 총급여별 한도 74만→66만→50만→20만)
6. 연간 세액 ÷ 12 → 10원 절사 = 월 소득세, 지방소득세 = 소득세 × 10%

검증: 월 300만 원 → 4대보험 291,520원(국민연금 142,500·건강보험 107,850·장기요양 14,170·고용보험 27,000), 소득세 89,730원, 지방소득세 8,970원, 실수령 2,609,780원. 연봉 4,000만 원 환산 결정세액 추정치가 공개 예시(1,560,534원)와 3% 이내 일치.

**한계**: 국민연금 기준소득월액은 매년 7월 고시로 바뀌고, 건강보험은 연간 보수 정산, 회사의 근로소득 간이세액표(부양가족·비과세·공제 반영), 상여·연장수당에 따라 실제 급여명세서와 달라질 수 있음 → 페이지에 명시.
참고: 2026년 최저임금 시급 10,320원, 월 환산(209시간) 2,156,880원 (고용노동부 고시 제2025-47호).

### 5) 평 ↔ ㎡ & 가전 설치 공간 (`assets/calc/area.js`)

- 1평 = `400/121 ㎡` = 3.3057851239669422㎡ (정확한 분수값), 1㎡ = 0.3025평
- 양방향 변환: 입력한 쪽을 기준으로 반대쪽을 소수 둘째 자리 반올림으로 즉시 갱신
- 대표 평형표: 6~50평 17개, `㎡` 정확값과 전용률 70% 가정 전용면적 참고값
- 가전 설치 공간: `좌우 여유(한쪽) = (공간 가로 − 가전 가로)/2`, `뒤 여유 = 깊이 차`, `위 여유 = 높이 차`
- 판정: 관례적 최소 여유(좌우 각 5cm·뒤 5cm·위 10cm) 대비 `여유 충분 / 여유 부족 / 공간 부족` 3단계
- 한계: 여유 기준은 관례값이며 모델별 설치 설명서·판매처 안내가 우선임을 페이지에 명시

## AdSense 신청 체크리스트

- [x] 실제로 동작하는 고유 기능 (계산기 5종, 각각 입력 검증·엣지 케이스 처리)
- [x] 각 페이지 오리지널 한국어 본문 (한글 글자 수: index 957 / moving 2,053 / curtain 1,806 / loan 1,478 / salary 1,655 / area 1,520 / about 1,052 / privacy 1,104 / contact 588)
- [x] 필수 정책 페이지: 개인정보처리방침(쿠키·제3자 광고·옵트아웃 안내 포함), 소개(운영자·원칙·제휴 고지), 문의(이메일 `dkfqleldh4@gmail.com`)
- [x] 사이트 구조: 허브 + 내비게이션 + 푸터 링크, 모바일 반응형(320~1280px 가로 오버플로 0)
- [x] `sitemap.xml`, `robots.txt`, `llms.txt`, `canonical`, `meta description`, Open Graph·Twitter 카드, `og-image.png`, 파비콘, JSON-LD(WebSite·Organization·FAQPage·WebApplication·BreadcrumbList)
- [x] 제휴·광고 고지: 상단 문구 + 추천 영역 즉시 아래 고지 + 푸터 대가 고지 (고지 주체 `(주)마케팅이즈`로 통일)
- [x] 광고 슬롯: 개발용 주석 제거됨(2026-12-21) — 승인 후 광고 코드는 index 카드 그리드 아래, 각 계산기 결과 패널과 안내 영역 사이에 삽입
- [ ] (사용자) Google AdSense 계정으로 사이트 URL 제출 — 배포 후 `https://dkfqleldh4-prog.github.io/living-tools/`
- [ ] (사용자) 애드센스 `ads.txt` 발급 시 사이트 루트에 추가 (게시자 ID 확인 후)
- [ ] (사용자) 승인 후 광고 코드 삽입(또는 `<head>` 공통 스크립트 추가)
- [ ] (사용자) Search Console·네이버 서치어드바이저에 sitemap 제출 (선택, 선택 시 배포 URL 기준)

## GitHub Pages 배포 (외부 저장소 생성/푸시는 하지 않은 상태)

제안 저장소 이름: **`living-tools`** → 예상 URL `https://dkfqleldh4-prog.github.io/living-tools/`
(`living-guide`·`reborn-catalog` 저장소와 완전히 분리된 새 저장소)

**사용자 승인 후 실행할 명령** (`gh` CLI는 이미 로그인되어 있음):

```bash
cd /workspace/work/utility-site
git init -b main
git add . && git commit -m "Add StudioNoun living tools (5 calculators + guides + policies)"
gh repo create dkfqleldh4-prog/living-tools --public --source=. --push
gh api -X POST repos/dkfqleldh4-prog/living-tools/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

- 또는 GitHub 웹에서 `living-tools`을 Public으로 만든 뒤 **Settings → Pages → Deploy from a branch → main / (root)** 선택
- 모든 링크·자산은 상대 경로이므로 `/living-tools/` 하위 경로에서 그대로 동작
- 배포 후 확인: `/` , `/moving-size.html` , `/curtain-calc.html` , `/loan-calc.html` , `/salary-calc.html` , `/area-convert.html`
- 커스텀 도메인을 쓰지 않는 한 `canonical`·`sitemap.xml`·`robots.txt`의 `https://dkfqleldh4-prog.github.io/living-tools/` 주소를 그대로 사용 (다른 도메인으로 바꾸면 `grep -rl "dkfqleldh4-prog.github.io/living-tools" work/utility-site | xargs sed -i`로 일괄 치환)
- 링크를 바꾸려면 `moving-size.html`의 `.btn` 2곳, `curtain-calc.html`의 `.btn` 1곳의 `href`만 수정

## 로컬 미리보기

```bash
cd work/utility-site && python3 -m http.server 8000   # http://localhost:8000/
```

## 자동 검증 (`qa/verify.py`)

Playwright(Chromium) + 로컬 HTTP 서버로 10개 페이지와 계산 로직을 검사합니다.

```bash
export PYTHONPATH=/workspace/.pwlibs
export PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers
export LD_LIBRARY_PATH=/workspace/.pw-sysroot/usr/lib/x86_64-linux-gnu:/workspace/.pw-sysroot/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
python3 work/utility-site/qa/verify.py
```

검사 항목과 최근 결과(2026-12-20, **ALL PASS**):

| 구분 | 내용 | 결과 |
|---|---|---|
| 10개 페이지 | 상태 200, 실패 요청·콘솔/페이지 오류 0, 내부 링크·자산 존재, 상단 고지 문구·첫 표시 위치, 푸터 대가 고지, canonical/description/lang, 한글 본문 최소 글자 수, 금지 문자열 0, 320/360/390/768/1280px 가로 오버플로 0 | 10/10 PASS |
| 제휴 CTA | `moving-size.html` DBDBDeep 링크 3종(모두이사·용달이사·모두클린) 정확한 URL·`sponsored nofollow noopener`·`_blank`, 링크 원본 텍스트 비노출, 다른 페이지(빈 추천 영역이 된 `curtain-calc.html` 포함)에 DBDBDeep 링크 부재, 종료된 커튼명장 문자열 0 | PASS |
| moving 로직 | 9개 정상 케이스(원룸~300평·소수 평수·빈 체크) Python 독립 구현과 비교 + 6개 오류 입력 | PASS |
| curtain 로직 | 커튼 4케이스(배수 1.5/2/2.5·길이 3종·소수)·블라인드 4케이스 + 6개 오류 입력 | PASS |
| loan 로직 | 13케이스(3방식·금리 0%·1개월·600개월·99%·25억) 월별 합계·잔액 0 검증 + 10개 오류 입력 | PASS |
| salary 로직 | 13케이스(0원·비과세·1,500만·1억·100억·비과세=월급 등) + 5개 오류 입력, 3,000,000원 공표 예시·4,000만 원 연말정산 예시 대조 | PASS |
| area 로직 | 변환 7케이스 + 공간 체크 5케이스 + 오류 입력, 대표 평형표 17행 | PASS |
| DOM 조작 | 허브 검색·카테고리·빈 결과, 이사 체크리스트 localStorage 유지, 각 계산기 입력→출력·빈 값/0 오류 상태, 커튼 옵션 전환, 대출 단위 전환·상환표 60행 | PASS |

스크린샷(24장): `qa/{index,moving-size,curtain-calc,loan-calc,salary-calc,area-convert}-{mobile,desktop}-{top,full}.png` (모바일 390×844, 데스크톱 1280×800).

## 유지보수 메모

- 2027년 요율 개정 시: `assets/calc/salary.js`의 `RATES`(요율·상하한), `salary-calc.html`의 요율표·설명 문구, `ds=2026` 표기를 함께 갱신
- 이사 부피·차량 기준(`assets/calc/moving.js`의 `ITEMS`·`TRUCKS`)을 바꾸면 `moving-size.html`의 체크박스 `check-meta`·안내 표·본문 설명도 같이 수정
- 커튼·블라인드 여유 기준(`assets/calc/curtain.js`)을 바꾸면 `curtain-calc.html`의 「알아 두세요」 문구도 같이 수정
- 디비디비딥 캠페인 URL이 바뀌면 `moving-size.html`(3곳)의 `href`와 `qa/verify.py`의 `DBDB` 상수만 교체 후 재검증
