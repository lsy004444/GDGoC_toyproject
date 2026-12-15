# 대방어 프론트 완료표

2026-12-15 · feature/fe-listing-api · Chrome 모바일 에뮬레이션

경로는 frontend 기준이며 소스 파일은 src/ 아래에 있습니다. 이번 요청에 적힌 항목을 기준으로 정리했습니다.

| 항목 | 관련 파일 | 확인한 동작 | 390×844 | 320×640 |
|---|---|---|---|---|
| 신고 | ListingMenu.tsx, ListingMenu.css, public/figma/report-close.svg, App.tsx | 사유 누락 차단, 기타 입력 후 닫기, 취소 시 미저장, 재진입 시 초기화, 허위 매물 제출 후 1건 저장과 토스트 | 통과 | 통과 |
| 로그인·로그아웃 | AuthScreens.tsx, accountStore.ts, mocks/auth.ts | 지도에서 로그인, 로그아웃 후 /me 접근 시 로그인으로 이동 | 통과 | 통과 |
| 회원가입 | AuthScreens.tsx, NicknameField.tsx, useNickname.ts | 학교 메일 목 인증, 닉네임 중복 차단, 새 계정 100P 확인 | 통과 | 통과 |
| 지도 탐색 | App.tsx, FilterSheet.css | mock 모드에서 실제 카카오맵 월세 상한 42 적용, 1건과 500/42 마커, 미리보기에서 상세 진입 | 통과 | 통과 |
| 후기 | ReviewForm.tsx, App.tsx, accountStore.ts | 별점 5항목과 거주 기간 입력, 기존 150P에서 350P로 갱신, 내 후기에서 상세 후기 탭 진입 | 통과 | 통과 |
| 매물 등록·수정 | ListingCreate.tsx, ListingCreate.css, ListingMenu.tsx | 사진 3장 등록, 본인 메뉴에서 수정, 월세 51→59만 원, 같은 ID 및 내 매물 확인 | 통과 | 통과 |
| 마이페이지 | MyPage.tsx, accountStore.ts | 기존 프로필·잔액 복원, 닉네임·운정그린캠퍼스 변경 후 새로고침 | 통과 | 통과 |
| API 전환 | api/client.ts, api/listings.ts, App.tsx, .env.example, README.md | VITE_LISTING_SOURCE=api로 로컬 HTTP 응답 → 임시 지도·목록 → 상세 및 새로고침 | 통과 | 통과 |
| 요청 인증 | api/client.ts | 테스트 어댑터에서 공개 요청 헤더 없음, 인증 표시 요청만 토큰 포함, 토큰 누락 시 요청 차단 | 통과 | 통과 |

## 공통 UI 점검

| 항목 | 사용처와 처리 |
|---|---|
| 버튼 | App.css의 primary를 인증 화면과 신고 폼에서 공유. 모달 닫기 버튼은 Shared.tsx의 DialogHeading으로 통합 |
| 입력창 | 회원가입과 정보 수정의 닉네임 입력, 중복 확인, 변경 시 재확인을 NicknameField.tsx와 useNickname.ts로 통합 |
| 칩 | FilterSheet.css의 choices 선택 스타일을 필터와 등록 폼에서 공유. Shared.tsx의 CampusPicker를 가입·정보 수정·등록에 적용 |
| 매물 카드 | App.tsx의 지도 목록과 MyPage.tsx의 활동 목록은 thumb 스타일을 공유. 미리보기 버튼과 상세 링크의 동작은 각각 유지 |
| 모달 | 신고·연락·후기 작성의 제목과 닫기를 공유. 네이티브 dialog의 공통 배경과 스크롤 제한 유지 |
| 바텀시트 | ResultsSheet.tsx는 드래그하는 목록, FilterSheet.tsx는 적용·초기화가 있는 폼이므로 별도 유지 |
| 헤더 | Shared.tsx의 Heading을 인증·마이페이지에서 공유. 지도·상세는 전용 동작 유지 |
| 토스트 | Shared.tsx의 Toast를 신고 완료와 공유 링크 복사 결과에 사용. 복사 권한별 동작은 미검증 |

## 정책 및 연동 범위

- Figma [타인 메뉴](https://www.figma.com/design/1UaxZJXHtP5swAiA0QG89T/ui-ux?node-id=1-2062), [본인 메뉴](https://www.figma.com/design/1UaxZJXHtP5swAiA0QG89T/ui-ux?node-id=1-1968), [신고](https://www.figma.com/design/1UaxZJXHtP5swAiA0QG89T/ui-ux?node-id=1-3022)를 확인했습니다.
- 사유는 한 개 필수이며 기타도 상세 내용은 선택입니다. 초기 미선택, 비로그인 제출 허용, 같은 폼의 중복 제출 방지, 재신고 허용, 3초 안내는 임시 정책입니다. 브라우저 localStorage의 daebang.mock-reports에 저장하며 운영자에게 발송되지 않습니다.
- 본인 메뉴는 수정만 연결했습니다. 거래 완료와 삭제는 이번 범위에서 제외했습니다.
- Zustand는 기존 세션·프로필·계정 저장 키를 유지합니다. 의존성 변경은 package.json과 package-lock.json에 있습니다.
- 매물 API 준비 7개 파일은 81cffa7에 커밋했습니다. 로컬 테스트에는 기존 README의 테스트 규격만 사용했습니다. 팀 서버와 JWT 발급·전송 정책은 미확정입니다. 기본 토큰 공급자는 비어 있으며 실제 공개 조회에는 인증 헤더를 보내지 않습니다.
- npm run build, npm run lint, git diff --check 통과.
