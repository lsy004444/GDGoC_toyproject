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

## 매물 조회 모드

기본값은 `mock`입니다. `frontend/.env.local`에서 `VITE_LISTING_SOURCE`를 바꾼 뒤 Vite를 다시 시작합니다. 아래 주소는 로컬 HTTP 테스트 예시입니다. 팀 서버 주소와 API 명세는 아직 확인되지 않았습니다.

```dotenv
VITE_LISTING_SOURCE=api
VITE_API_BASE_URL=http://localhost:9000
VITE_LISTINGS_PATH=/test/units
```

- `mock`은 기존 샘플 매물과 브라우저 IndexedDB를 사용합니다.
- `api`는 조회 전용입니다. 등록·수정과 목 후기 연결을 제외하고, 조회 실패 시 오류를 표시합니다. JWT는 전송하지 않습니다. VITE 환경변수에는 토큰을 넣지 마세요.
- 현재 테스트 규격은 목록 `GET /test/units`에 JSON 배열, 상세 `GET /test/units/{id}`에 단일 객체입니다. 목록 전체를 받아 캠퍼스·필터·정렬·지도 범위를 프론트에서 적용합니다. 상세 URL은 목록 없이 직접 조회할 수 있습니다.
- 각 객체는 `id`(숫자 또는 문자열), `campusId`(sujeong 또는 woonjeong), `type`, `postedAt`, `title`, `deposit`·`rent`(만원), `photo`, `minutes`, `lat`, `lng`, `tags`(문자열 배열), `description`을 사용합니다. `warning`과 `openChatUrl`은 선택입니다.
- 팀 명세가 정해지면 `src/api/listings.ts`의 요청 조건과 응답 변환을 맞추고, 인증이 필요한 요청에만 팀 토큰 정책을 적용합니다.
