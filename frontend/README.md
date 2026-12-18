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
- 중복 확인, 가입 완료 후 별도로 로그인합니다. 로그인 응답의 expiresInSec을 사용해 기본 세션은 sessionStorage에, 로그인 유지 선택 시 localStorage에 저장합니다. 새로고침 후 마이페이지와 로그아웃을 확인합니다. API 모드의 프로필과 포인트는 로그인 응답 기준입니다. 내 정보 조회·수정과 후기 API는 별도 연동 대상입니다.
- 매물 API 모드는 조회 전용입니다. 목록은 캠퍼스, 지도 경계, 필터, 정렬을 전송하고 상세는 ID로 조회합니다. SDK 로드 전과 임시 지도에서는 캠퍼스 중심 ±0.01도 범위를 사용합니다. 상세에서 로그인 사용자의 isMine 확인을 위해 세션이 있는 경우에만 Bearer 헤더를 전송합니다.
- 목 매물은 IndexedDB에 저장됩니다. 이전 한글 유형과 기존 입주일 문구를 읽을 수 있습니다. 월만 입력한 값은 임의의 일자로 바꾸지 않습니다. PR #7은 moveInMonth 대신 moveInDate(LocalDate)와 moveInImmediately를 사용하며 단기 종료일 필드는 확인되지 않았습니다.
