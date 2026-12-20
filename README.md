# ZANDI 3기 정기공연 '초록' — 2차 사전예매 페이지

기존 Google Forms(2차 사전예매)를 **한 페이지 웹**으로 옮긴 정적 사이트입니다.
티켓·굿즈 금액을 자동 계산해 최종 입금 금액을 보여주고, 제출하면 기존 구글 폼과 **같은 응답 시트**에 그대로 기록됩니다.

- 배포 주소: https://blealeaho.github.io/zandiTicket/ *(GitHub Pages 활성화 후)*
- 기존 구글 폼: https://docs.google.com/forms/d/e/1FAIpQLSfkSyD6evNYVEnVbAmKyxDWSuRZZw1oDS-19mZWcf-QA1t4IA/viewform

## 주요 동작

- 한 페이지에서 안내 확인 → 성함·연락처 → 티켓 → 굿즈 → 입금 안내 순서로 입력
- 티켓·굿즈 선택 즉시 **최종 입금 금액 자동 계산**
- `잔디 부원` 선택 시 티켓 0원, **굿즈만** 계산
- 굿즈 `구매하지 않음` 선택 시 굿즈 선택 영역이 숨겨지고 바로 입금 단계로 진행
- 입금 금액이 0원이면 계좌·입금 확인 체크를 숨기고 "입금하실 금액이 없습니다" 안내
- 입금자명 자동 생성: `성함 + 연락처 마지막 4자리` (예: `김잔디0106`), 계좌번호·입금자명 복사 버튼
- 제출 시 기존 구글 폼 `formResponse`로 전송 → 기존 폼에 연결된 응답 시트에 새 행 등록
- 2차 사전예매 마감(2027-01-06 00:00 KST) 이후 자동으로 제출 차단 및 현장 판매 안내 표시

## 가격 규칙

| 항목 | 금액 |
| --- | --- |
| 티켓 1매 | 5,000원 |
| 티켓 2매 | 10,000원 |
| 티켓 기타 (3매 이상, n매) | 5,000원 × n |
| 잔디 부원 | 티켓 0원 (굿즈만 구매) |
| 판스티커 | 1,500원 × 장 수 |
| 조각스티커 (5종 세트) | 1,800원 × 세트 수 |

> 피크 키링·뱃지는 1차 사전예매 한정 상품이라 2차 페이지에는 없습니다.

## 파일 구조

```
.
├── index.html                  # 페이지 마크업
├── assets/
│   ├── app.js                  # 가격 계산·검증·제출·마감 처리
│   ├── style.css               # 스타일 (모바일 우선)
│   ├── poster.webp / poster.jpg# 상단 배너 (기존 폼 이미지 최적화)
│   └── favicon.svg
├── docs/
│   ├── interviews/2026-12-21-zandi-ticket.md   # 확정된 요구사항·의도
│   └── github-pages-setup.md                   # Pages 활성화 방법
└── README.md
```

## 로컬에서 실행

```bash
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 열기
```

> `file://`로 열어도 화면은 보이지만, 제출 테스트는 로컬 서버나 배포 주소에서 하는 걸 권장합니다.

## 구글 시트 연동

별도 서버·Apps Script 없이 **기존 구글 폼의 응답 엔드포인트**로 직접 POST합니다.

- 응답 주소: `https://docs.google.com/forms/d/e/1FAIpQLSfkSyD6evNYVEnVbAmKyxDWSuRZZw1oDS-19mZWcf-QA1t4IA/formResponse`
- 요청 방식: `fetch(url, { method: 'POST', mode: 'no-cors', body: URLSearchParams })`
  - `no-cors`라서 브라우저가 응답 내용을 읽을 수 없으므로, 제출 성공 시 완료 화면을 보여주고 실제 시트 등록 여부는 시트에서 확인합니다.
- **전제 조건**: 구글 폼이 응답을 받을 수 있는 상태여야 합니다(폼이 닫히면 등록되지 않음). 페이지 마감일과 폼 마감일을 맞춰 주세요.

### 전송 항목

| 항목 | entry ID | 전송 값 |
| --- | --- | --- |
| 안내사항 확인 | `entry.233279957` | `확인했습니다.` |
| 성함 | `entry.1957496676` | 입력값 |
| 연락처 | `entry.143179219` | 입력값 (예: `010-2027-0106`) |
| 티켓 매수 | `entry.1437519116` | `1매` / `2매` / `잔디 부원` / 기타 숫자(`3` 등) |
| 굿즈 구매 여부 | `entry.1180580890` | `구매` / `구매하지 않음` |
| 판스티커 | `entry.165741185` | `구매하지 않음` / `1장` / `2장` / 기타 숫자 — *굿즈 구매 시에만 전송* |
| 조각스티커 | `entry.640954633` | `구매하지 않음` / `1세트` / `2세트` / 기타 숫자 — *굿즈 구매 시에만 전송* |
| 총 구매 금액 | `entry.2104790469` | 자동 계산된 숫자 (예: `8300`) |
| 입금 확인 | `entry.333935238` | `입금했습니다.` — *총액이 1원 이상일 때만 전송* |

> 구글 폼에서 굿즈를 `구매하지 않음`으로 고르면 굿즈 질문을 건너뛰므로, 웹페이지도 같은 방식으로 굿즈 entry를 보내지 않습니다.

### 구글 폼을 수정하면

폼의 질문이나 선택지를 바꾸면 `assets/app.js`의 `CONFIG.entries`와 라디오 `value`도 같이 맞춰야 합니다.
`docs/interviews/2026-12-21-zandi-ticket.md`에 원래 폼 구조가 정리되어 있습니다.

## 자주 바꿀 설정 (`assets/app.js` 상단 `CONFIG`)

```js
const CONFIG = Object.freeze({
  formAction: '.../formResponse',
  entries: { /* entry ID */ },
  prices: Object.freeze({
    ticket: 5000,
    fanSticker: 1500,
    pieceSticker: 1800,
  }),
  ticketMinOther: 3,
  saleOpen: '2026-12-21T00:00:00+09:00',
  saleClose: '2027-01-06T00:00:00+09:00', // 1/5 23:59:59까지 허용
});
```

- 마감 시각을 바꾸려면 `saleClose`를 수정하세요. (KST 오프셋 `+09:00` 포함)
- 계좌번호·예금주·가격 문구는 `index.html`에 있습니다. (`신한 562-181-02386207`, `유채린 모임통장`)

## GitHub Pages 배포

1. `main` 브랜치에 코드 푸시
2. 저장소 `blealeaho` 계정에서 Pages 활성화 → 자세한 절차는 [`docs/github-pages-setup.md`](docs/github-pages-setup.md)
3. 배포 주소: https://blealeaho.github.io/zandiTicket/

## 테스트 참고

- 제출 시 실제 응답 시트에 행이 추가됩니다. 검증용으로 제출한 테스트 행(성함에 `[테스트]`가 붙은 행)은 시트에서 삭제해 주세요.
- 제출 중복 방지를 위해 전송 중에는 버튼이 비활성화됩니다.

## 참고 문서

- 확정 요구사항: [`docs/interviews/2026-12-21-zandi-ticket.md`](docs/interviews/2026-12-21-zandi-ticket.md)
- Pages 활성화: [`docs/github-pages-setup.md`](docs/github-pages-setup.md)
