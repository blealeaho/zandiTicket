# GitHub Pages 활성화 방법 (`blealeaho` 계정에서 직접)

`navergirugi` 계정은 `blealeaho/zandiTicket` 저장소에 **write 권한만** 있어서
저장소 공개 전환·Pages 활성화를 할 수 없습니다. 아래를 `blealeaho` 계정으로 로그인한 브라우저에서 진행해 주세요.

## 1. 저장소 공개 여부 확인

GitHub Pages는 **Public 저장소**에서 무료로 쓸 수 있습니다.
(Private 저장소에서 Pages를 쓰려면 GitHub Pro 이상 유료 플랜이 필요합니다.)

- `https://github.com/blealeaho/zandiTicket` → **Settings** → **General** → 맨 아래 **Danger Zone**
- **Change repository visibility** → **Change to public** → 확인 문구 입력 후 변경
- 이미 GitHub Pro 이상을 쓰는 계정이라면 공개 전환 없이 2번으로 넘어가도 됩니다.

> 코드가 공개되어도 괜찮은 정적 사이트라면 Public 전환이 가장 간단합니다.
> (계좌번호·폼 주소는 어차피 공개 페이지에 노출되는 정보입니다.)

## 2. GitHub Pages 켜기

1. 저장소 → **Settings** → 왼쪽 메뉴 **Pages**
2. **Build and deployment** → **Source**: `Deploy from a branch`
3. **Branch**: `main` / 폴더: `/ (root)` → **Save**
4. 1~2분 뒤 배포가 끝나면 아래 주소가 열립니다.
   - **https://blealeaho.github.io/zandiTicket/**

## 3. 확인 포인트

- `main` 브랜치에 `index.html`이 푸시된 뒤에 Pages를 켜야 정상 배포됩니다.
  (코드 푸시 후 켜거나, 먼저 켜 두고 푸시가 끝나면 다시 확인)
- 주소가 404이면:
  - 저장소 → **Actions** 탭에서 `pages build and deployment` 실행 결과 확인
  - **Settings → Pages**에 "Your site is live at ..." 문구가 떴는지 확인
- 커스텀 도메인은 필요 없습니다. (원하면 같은 화면의 Custom domain에 입력)

## 4. 끝나면

저장소에 코드가 푸시되고 Pages가 켜진 뒤 알려주세요.
공개 URL에서 폼 동작(자동 계산·제출·시트 등록)을 확인하겠습니다.
