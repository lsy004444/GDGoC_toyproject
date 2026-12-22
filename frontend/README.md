# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## 인증 및 매물 조회 모드

기본값은 모두 `mock`입니다. `frontend/.env.local`에 필요한 설정을 추가하고 Vite를 재시작합니다. 기존 카카오맵 키는 유지합니다. 아래는 PR #5와 #7을 함께 실행할 때의 로컬 예시입니다.

```dotenv
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_SOURCE=api
VITE_LISTING_SOURCE=api
VITE_LISTINGS_PATH=/listings
```

- PR #5만 실행 중이라면 `VITE_LISTING_SOURCE=mock`으로 둡니다. 인증과 조회를 독립적으로 전환할 수 있습니다. API 오류 시 목데이터로 자동 전환하지 않습니다.
- 로컬 백엔드는 Java 21, 팀 DB 설정과 서버용 `jwt.secret`이 필요합니다. 백엔드 담당자에게 실행 프로필과 접속 정보를 확인하세요. 서버 비밀키나 사용자 토큰을 VITE 변수에 넣지 않습니다.
- 서버 실행 후 `/swagger-ui/index.html`과 `/v3/api-docs`를 확인합니다. PR #5의 CORS 허용 출처는 `http://localhost:5173`입니다.
- /signup에서 미가입 학교 메일로 발송합니다. PR #5의 MailService는 백엔드 애플리케이션 콘솔에 `[메일 인증]`으로 시작하는 로그를 남깁니다. 테스트 계정의 최신 6자리 코드만 사용합니다. 메일함과 브라우저 콘솔에는 발송되지 않습니다. 60초 후 재발송, 유효기간 5분, 인증 후 30분 이내 가입입니다.
- 중복 확인, 가입 완료 후 별도로 로그인합니다. 로그인 응답의 expiresInSec을 사용해 기본 세션은 sessionStorage에, 로그인 유지 선택 시 localStorage에 저장합니다. 새로고침 후 마이페이지와 로그아웃을 확인합니다. 로그인 응답으로 프로필과 포인트를 초기화합니다. 프로필 수정은 목 모드에서만 가능합니다.
- 매물 목록은 캠퍼스, 지도 경계, 필터, 정렬을 전송하고 상세는 ID로 조회합니다. SDK 로드 전과 임시 지도에서는 캠퍼스 중심 ±0.01도 범위를 사용합니다. 상세에서 로그인 사용자의 isMine 확인을 위해 세션이 있는 경우에만 Bearer 헤더를 전송합니다.
- 인증과 매물 조회를 모두 `api`로 설정하고 로그인하면 등록 화면에서 사진을 선택한 즉시 19번 `POST /images`로 한 장씩 전송합니다. 각 요청은 Bearer 인증과 multipart 필드 `file`을 사용합니다. 201 응답의 `data.url`은 선택 순서대로 폼의 `images`에 보관합니다. 업로드 중단 시 화면을 유지한 상태로 남은 사진만 재시도할 수 있습니다.
- API 모드에서 업로드한 사진 3~10장의 URL을 7번 `POST /listings`의 `images`로 보내고 `data.listingId`로 상세를 조회합니다. 즉시 입주는 `moveInDate: null`, 그 외에는 `YYYY-MM-DD` 전체 날짜가 필요합니다. 등록 시 카카오맵 주소 검색 결과의 기본 주소와 좌표를 함께 사용합니다. 좌표가 확인된 주소를 선택해야 등록할 수 있습니다. 단기 종료일은 등록 DTO에 없습니다.
- 거래 중인 본인 매물은 상세의 수정하기에서 8번 `PATCH /listings/{listingId}`로 변경된 필드만 저장합니다. 상세 응답에는 주소가 없어 재검색으로 새 주소를 선택한 경우에만 주소와 좌표를 함께 전송합니다. 기존 캠퍼스는 유지합니다. 사진 변경 시 새 파일만 업로드한 뒤 전체 URL 배열을 표시 순서대로 보냅니다. 목록에서 뺀 사진의 서버 파일 자체는 삭제하지 않습니다. 목 모드에서는 기존 브라우저 저장 방식을 유지합니다.
- 목 매물은 IndexedDB에 저장됩니다. 이전 한글 유형과 기존 입주일 문구를 읽을 수 있습니다. 월만 입력한 값은 임의의 일자로 바꾸지 않습니다. PR #7은 moveInMonth 대신 moveInDate(LocalDate)와 moveInImmediately를 사용하며 단기 종료일 필드는 확인되지 않았습니다.

## PR #7 후기와 내 정보 검증

인증과 매물 조회를 모두 `api`로 설정하면 로그인 사용자의 후기 작성·열람과 내 정보 조회를 사용할 수 있습니다. 목록은 비로그인 상태에서도 조회할 수 있습니다. 두 모드가 모두 `mock`이면 기존 브라우저 저장 데이터를 사용합니다.

1. 먼저 서버에서 인증 1·2·23·3·4번과 매물 5·6번을 확인합니다. 서로 다른 테스트 계정 A, B와 후기가 없는 매물을 준비합니다.
2. A로 상세 후기 탭에서 9번을 호출합니다. 기간은 `YYYY-MM` 형식의 `periodStart`, `periodEnd`로 나눠 보내며, 5개 별점은 `scores`에 담습니다. 한 줄 평과 기간은 기존 화면에서 계속 필수입니다.
3. 작성 후 10번을 다시 조회해 `locked`, `reviewCount`, `averages`, `reviews`를 확인합니다. A와 매물 소유자는 무료 열람 가능해야 합니다.
4. 소유자도 작성자도 아닌 B로 10번을 조회합니다. 잠긴 경우 확인 후 11번을 한 번 호출합니다. 후기 0건이면 열람 요청을 보내지 않습니다. 차감 실패 시 잠금을 유지하고 성공 시 10번을 다시 조회합니다.
5. 작성·열람 후 잔액은 응답의 `point`로 교체합니다. 12번 `GET /users/me`로 계정·잔액·내 매물·내 후기를 확인하고 새로고침 후 재열람 시 추가 차감이 없는지 확인합니다. 내 후기 카드에는 서버가 반환하는 매물 제목·한 줄 평·작성일을 사용합니다.
