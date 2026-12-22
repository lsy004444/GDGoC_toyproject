# 🐟 대방어

> 성신여대 학생들이 직접 공유하는 자취방 매물과 실거주 후기 지도

선배가 살아본 방을 후배가 믿고 고를 수 있도록, 학교 메일로 인증한 성신여대 학생만 매물을 올리고 후기를 남기는 서비스예요.
수정캠퍼스(성북구)와 운정그린캠퍼스(강북구) 두 캠퍼스를 기준으로 지도에서 매물을 찾고, 포인트로 실거주 후기를 열람해요.

GDGoC 성신여대 동아리 토이프로젝트 · 2026.12

<br>

## ✨ 주요 기능

### 학교 메일 인증
- `@sungshin.ac.kr` 메일로 인증코드(5분 유효)를 받아 가입
- 가입 시 100P 지급, JWT 로그인

### 지도로 찾는 매물
- 수정 / 운정그린 캠퍼스 전환, 지도에 보이는 범위의 매물만 표시
- 유형(양도, 단기 2주·1달·3달, 룸메) · 월세 · 보증금 필터, 거리순 · 최신순 · 가격순 정렬
- 캠퍼스 정문까지 도보 시간 자동 계산
- 상세 지도는 반경 약 150m 원으로 대략적인 위치만 표시 (좌표도 약 100m 단위로 흐려서 저장)

### 매물 등록 · 관리
- 주소 검색으로 실제 좌표 저장, 사진 3~10장, 태그, 오픈채팅 링크
- 등록 · 수정 · 삭제, 거래중 / 거래 완료
- 작성자 연락(오픈채팅)은 로그인한 학생에게만 공개

### 실거주 후기 + 포인트
- 방음 · 벌레 · 채광 · 수압 · 집주인 5가지 별점 + 한 줄 평 + 거주 기간
- 후기 작성 **+200P**, 다른 사람 후기 열람 **-50P**
- 후기를 쓸수록 더 많은 후기를 볼 수 있어서 실거주 정보가 계속 쌓이는 구조

### 찜 · 마이페이지
- 매물 찜하기, 마이페이지에서 포인트 · 내가 쓴 매물 · 내가 쓴 후기 · 찜 목록 확인

<br>

## 🤖 AI 기능 (Gemini)

| 기능 | 설명 |
|---|---|
| **AI 매물 등록 도우미** | 메모 한 줄을 쓰면 제목, 유형, 보증금·월세, 입주 시기, 태그, 설명을 자동으로 채워줘요. AI가 채운 칸은 하이라이트로 표시돼요. |
| **AI 후기 요약** | 잠긴 후기는 "방음 주의 후기가 있어요" 같은 한 줄로 미리 알려주고, 열람하면 기준 5개별 요약을 보여줘요. Gemini가 실패하면 별점 기반 기본 요약을 보여줘요. |
| **AI 허위·광고 매물 필터링** | 등록 직후 규칙 검사(외부 연락처, 선입금 요구, 금액 불일치, 중복 글)와 Gemini 검사를 함께 해서, 의심 글은 "⚠ 확인 필요" 배지, 확실하면 목록에서 숨겨요. |

AI 서버는 백엔드를 거쳐서만 호출해요. Gemini API 키는 AI 서버에만 있어요.

<br>

## 🛠 기술 스택

| 파트 | 기술 |
|---|---|
| Frontend | React, Vite, TypeScript, Kakao Maps JS SDK, axios, zustand |
| Backend | Java 21, Spring Boot 4, Spring Security + JWT, Spring Data JPA, MySQL 8, Spring Mail, springdoc(Swagger) |
| AI | Python, FastAPI, Google Gemini (google-genai) |
| Infra | Docker (MySQL), ngrok (시연 주소) |

<br>

## 🧱 구조

```
브라우저 ─▶ 프론트 (Vite, :5173)
              ├─ /api     ─▶ 백엔드 (Spring Boot, :8080) ─┬─▶ MySQL (Docker, :3307)
              └─ /uploads ─▶ 백엔드 (사진 파일)             └─▶ AI 서버 (FastAPI, :8000) ─▶ Gemini
```

```
GDGoC_toyproject/
├── src/              # 백엔드 (Spring Boot)
│   └── main/java/com/daebangeo/
│       ├── domain/   # user, listing, review, image, ai
│       └── global/   # config, jwt, exception, util
├── frontend/         # 프론트 (React + Vite)
├── ai/               # AI 서버 (FastAPI)
│   └── app/          # draft, listing_check, review_summary, common
├── scripts/          # 시드 데이터 입력 스크립트
└── docker-compose.yml
```

<br>

## 🚀 로컬 실행

### 준비물
- Java 21, Node.js 20 이상, Python 3.11 이상, Docker Desktop
- Gemini API 키, 카카오맵 JavaScript 키 (카카오 디벨로퍼스에 `http://localhost:5173` 도메인 등록)

### 1. MySQL
```bash
docker compose up -d
```
3306 포트를 이미 쓰는 경우가 많아서 **3307** 포트로 띄워요.

### 2. 백엔드
`src/main/resources/application-local.yml` 생성 (git에 올리지 않아요)
```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3307/daebangeo?serverTimezone=Asia/Seoul&createDatabaseIfNotExist=true
    username: root
    password: root
  mail:                      # 실제 메일 발송 (없으면 인증코드가 콘솔에만 출력돼요)
    host: smtp.gmail.com
    port: 587
    username: 보내는계정@gmail.com
    password: Gmail앱비밀번호
    properties:
      mail.smtp.auth: true
      mail.smtp.starttls.enable: true

jwt:
  secret: 32자-이상의-아무-문자열

mail:
  enabled: true
```
```bash
./gradlew bootRun
```
- Swagger: http://localhost:8080/swagger-ui/index.html
- 상태 확인: http://localhost:8080/health

### 3. AI 서버
`ai/.env` 생성 (git에 올리지 않아요)
```
GEMINI_API_KEY=발급받은키
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_TIMEOUT_SEC=20
DEMO_MODE=false
```
```bash
cd ai
python -m venv .venv
source .venv/Scripts/activate    # macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

### 4. 프론트
`frontend/.env.local` 생성 (git에 올리지 않아요)
```
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_SOURCE=api
VITE_LISTING_SOURCE=api
VITE_LISTINGS_PATH=/listings
VITE_KAKAO_MAP_KEY=카카오맵키
```
```bash
cd frontend
npm install
npm run dev
```
→ http://localhost:5173

### 5. 시드 데이터 (선택)
구글폼으로 모은 실거주 후기 CSV를 `scripts/seed_data.csv`로 두고 실행하면 매물과 후기가 한 번에 들어가요. CSV는 실제 응답이라 레포에 올리지 않아요.
```bash
cd scripts
pip install requests
python seed.py --dry-run    # 변환 결과만 확인
python seed.py              # 실제 입력 (인증코드는 백엔드 콘솔에서 확인)
```

### 외부에서 접속하기 (시연용, 선택)
노트북에서 서버를 모두 켠 상태로 ngrok을 실행하면 고정 주소로 접속할 수 있어요.
1. `frontend/.env.local`의 `VITE_API_BASE_URL=/api`로 변경 (Vite 프록시가 백엔드로 연결)
2. `SecurityConfig` CORS, `application-local.yml`의 `file.base-url`, 카카오 디벨로퍼스 도메인에 ngrok 주소 추가
3. 실행
   ```bash
   ngrok http 5173 --url=https://내도메인.ngrok-free.dev
   ```

<br>

## 📡 API

전체 명세는 Swagger와 API 명세서를 참고해주세요. 응답은 모두 `{ success, data, message, code }` 형식이에요.

| 구분 | 메서드 · 경로 | 설명 | 로그인 |
|---|---|---|:---:|
| 인증 | `POST /auth/email/send` | 학교 메일 인증코드 발송 | |
| | `POST /auth/email/verify` | 인증코드 확인 | |
| | `POST /auth/signup` | 회원가입 (+100P) | |
| | `POST /auth/login` | 로그인 (JWT) | |
| | `GET /users/nickname-check` | 닉네임 중복 확인 | |
| 사용자 | `GET /users/me` | 내 정보, 내 매물·후기·찜 | ✅ |
| 매물 | `GET /listings` | 지도 범위 매물 목록 (필터·정렬) | |
| | `GET /listings/{id}` | 매물 상세 | |
| | `POST /listings` | 매물 등록 (등록 직후 AI 필터링) | ✅ |
| | `PATCH /listings/{id}` | 매물 수정 | ✅ |
| | `DELETE /listings/{id}` | 매물 삭제 | ✅ |
| | `POST /listings/{id}/like` · `DELETE` | 찜 / 찜 취소 | ✅ |
| 후기 | `GET /listings/{id}/reviews` | 후기 목록 (잠금 시 teaser, 열람 후 AI 요약) | |
| | `POST /listings/{id}/reviews` | 후기 작성 (+200P) | ✅ |
| | `POST /listings/{id}/reviews/unlock` | 후기 열람 (-50P) | ✅ |
| 사진 | `POST /images` | 사진 업로드 (jpg, png) | ✅ |
| AI | `POST /ai/listing-draft` | AI 매물 글 초안 | ✅ |

<br>

## 👥 팀

| 파트 | 담당 |
|---|---|
| 기획 · 디자인 | 서비스 기획, 피그마, 실거주 후기 설문 |
| Frontend | 화면 구현, 카카오맵, API 연동 |
| Backend | API 설계 · 구현, 인증 · 포인트 · 후기 열람 로직, AI 서버 연동, 시연 환경 |
| AI | 등록 도우미 프롬프트 · FastAPI, 허위 매물 필터링 규칙 · 검증 |

<br>

## 🤝 협업 규칙

- 브랜치: `main` (배포) / `develop` (기본) / `feature/{파트}-{기능}`, `fix/...`
- 커밋: `feat` `fix` `design` `refactor` `docs` `chore` `test` + `: 내용`
- PR 제목: `[FE|BE|AI] 타입: 내용`, 이슈 · PR 템플릿은 `.github` 참고
- 키 · 비밀번호가 든 파일(`application-local.yml`, `ai/.env`, `frontend/.env.local`)은 절대 커밋하지 않아요
