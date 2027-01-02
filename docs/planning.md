# 기획안 — 익명 고민 재판소

## 1. 프로젝트 주제

익명 고민을 A/B로 나누고, AI 재판관 2명의 판결문을 읽은 배심원이 투표로 판결하는 웹 서비스.

## 2. 목적

- "누가 나쁜가?"가 아니라 **"어느 쪽 말이 더 납득돼요?"** 를 묻는다.
- 재미는 사람을 공격하는 데서가 아니라 상황과 재판관의 말투에서 만든다.
- 결정은 항상 사람의 표로 정한다. AI는 고민을 검사하고 판결문을 쓸 뿐, 투표하거나 결과를 바꾸지 않는다.

## 3. 예상 사용자

| 사용자 | 하고 싶은 것 |
|---|---|
| 글쓴이 | 혼자 정하기 어려운 연애·친구·팀플·가족 고민에 여러 사람의 의견을 받고 싶다 |
| 배심원 | 남의 고민을 읽고 가볍게 한 표를 던진 뒤 다른 사람의 생각을 보고 싶다 |
| 구경하는 사람 | 로그인 없이 재미있는 고민과 판결문을 읽고 싶다 |

## 4. 핵심 기능

1. **고민 접수**: 작성 → AI 검사 → 선택지 확인 → 재판 열기
2. **재판관 판결문**: 두 재판관 한책임(책임이 먼저)과 유사정(사정이 먼저)이 A와 B를 한쪽씩 맡아 작성
3. **배심원 투표**: 24시간 동안 A / B / 둘 다 아니다. 동점이거나 표가 없으면 12시간씩 연장. 투표할 때 적은 의견은 마감 후 판결에 쓰임. 투표해야 득표율과 댓글이 보임(글쓴이는 처음부터 보임)
4. **최종 결정**: 마감 후 배심원의 표로 정함. "둘 다 아니다"가 이기면 AI가 배심원 의견을 모아 새 판결을 작성. 연장하고도 동점이거나 표가 없으면 판결 불가
5. **둘러보기**: 오늘의 고민(하루에 하나 선정), 고민 TOP 10, 고민 목록(진행 중 / 끝난 사건), 내 활동, 모의 재판

상세 규칙과 구현 범위는 [feature-spec.md](feature-spec.md)에 있다.

## 5. 팀원별 역할

| 담당 | 역할 | 맡는 문서 |
|---|---|---|
| 팀원 1 | 프론트엔드, 디자인 | [ia-wireframe.md](ia-wireframe.md), [클릭형 시안](prototype/index.html) |
| 팀원 2 | 백엔드, AI, 배포 | [db-schema.md](db-schema.md), [api-spec.md](api-spec.md), [ai-spec.md](ai-spec.md) |

기획안과 기능 명세서는 함께 관리한다. API 응답 모양을 바꿀 때는 `api-spec.md`를 먼저 고치고 상대에게 알린다. 화면은 시안을 기준으로 한다.

## 6. 기술 스택과 구성

| 구분 | 선택 |
|---|---|
| Frontend | React 19 + TypeScript, Vite 8, React Router 8, Tailwind CSS 4 |
| Backend | NestJS 12 + TypeScript, Node.js 24 |
| Database | PostgreSQL 17, Drizzle ORM 0.45 (드라이버는 `pg`) |
| AI | Google Gemini API 무료 티어 (`gemini-3.5-flash-lite`) |
| 로그인 | Google OAuth |
| 실행 환경 | Docker Compose |
| 배포 | KCLOUD VM + cloudflared 터널 (`https://<이름>.madcamp-kaist.org`) |

- **Vite**: API를 NestJS가 모두 맡아서 프론트엔드에는 서버 기능이 필요 없다. 빌드한 정적 파일만 올리면 된다.
- **Drizzle**: `vote_count` 자동 합계 열과 CHECK 제약을 스키마 파일 하나에 함께 적을 수 있다 ([db-schema.md](db-schema.md) 4장). 1.0은 아직 정식 버전이 아니므로 0.45를 쓴다.

### 배포했을 때

VM에서 칠 명령어는 [deployment.md](deployment.md)에 있다.

```mermaid
flowchart LR
    U[브라우저] -->|HTTPS| T[cloudflared 터널]
    T -->|"127.0.0.1:8080"| N
    subgraph D[Docker Compose]
        N["web: Nginx + React 정적 파일"] -->|"/api"| B["api: NestJS"]
        B --> P[("db: PostgreSQL")]
    end
    B --> G[Gemini API]
    B --> O[Google OAuth]
```

배포하면 프론트엔드와 API가 같은 주소를 쓰므로 CORS를 거치지 않고, 로그인 쿠키도 그대로 쓸 수 있다. Gemini는 백엔드에서만 호출한다.

| 컨테이너 | 내용 | 외부에 여는 포트 |
|---|---|---|
| `web` | Vite로 빌드한 파일을 Nginx가 제공한다. `/api`는 `api`로 넘기고, 나머지 주소는 `index.html`을 돌려준다 | `127.0.0.1:8080` |
| `api` | NestJS. 켜질 때 DB 마이그레이션을 먼저 실행한다 | 없음 |
| `db` | `postgres:17`. 데이터는 볼륨에 저장해 컨테이너를 다시 만들어도 남는다 | 없음 |

- 터널은 VM의 1024번 이상 포트에만 연결되므로 80이 아니라 8080을 쓴다.
- cloudflared는 Compose에 넣지 않고 캠프 안내대로 VM에 설치한다.
- 마감 처리가 겹치지 않도록 `api` 컨테이너는 하나만 켠다.
- Nginx의 `/api` 설정에 `proxy_read_timeout 90s;`를 넣는다. 재판 열기는 AI를 두 번 불러 오래 걸릴 수 있다. 중간에 끊기면 서버에서는 재판이 열렸는데 화면에는 오류가 뜬다 ([ai-spec.md](ai-spec.md) 2장).

### 개발할 때

Docker로는 PostgreSQL만 켜고, 프론트엔드와 백엔드는 각자 터미널에서 실행한다. 고친 코드가 바로 반영된다.

| 실행하는 것 | 주소 |
|---|---|
| `docker compose up -d` (PostgreSQL) | `localhost:5432` |
| `backend`에서 `npm run start:dev` | `http://localhost:4000` |
| `frontend`에서 `npm run dev` | `http://localhost:3000` |

개발할 때는 3000번 화면이 4000번 API를 직접 부른다. 백엔드는 CORS로 `FRONTEND_URL`만 허용하고, 프론트엔드는 로그인 쿠키가 전달되도록 `fetch`에 `credentials: 'include'`를 넣는다.

### 환경변수

비밀 값은 개발할 때는 `backend/.env`, 배포할 때는 VM의 `deploy/.env`에만 둔다. `.env.example`에는 이름과 기본값만 적고 키는 비워 둔다.

배포할 때는 `deploy/.env`에 주소(`SITE_URL`), DB 비밀번호(`DB_PASSWORD`), `JWT_SECRET`, Google과 Gemini 키만 적는다. 아래 표의 "배포" 값은 `deploy/docker-compose.yml`이 이것으로 만들어 넣는다.

| 파일 | 이름 | 개발 | 배포 |
|---|---|---|---|
| `backend/.env` | `PORT` | `4000` | `4000` |
| | `DATABASE_URL` | `localhost:5432`의 DB | `db:5432`의 DB |
| | `FRONTEND_URL` | `http://localhost:3000` | 터널 주소 |
| | `JWT_SECRET` | 아무 값 | 긴 무작위 값 (로그인 쿠키에 서명하는 비밀 값) |
| | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth 키 | 같음 |
| | `GOOGLE_CALLBACK_URL` | `http://localhost:4000/api/auth/google/callback` | 터널 주소 + `/api/auth/google/callback` |
| | `GEMINI_API_KEY`, `GEMINI_MODEL` | [ai-spec.md](ai-spec.md) 1장 | 같음 |
| `frontend/.env.local` | `VITE_API_URL` | `http://localhost:4000` | 빈 값으로 빌드 (같은 주소를 부름) |

`VITE_`로 시작하는 값은 브라우저에 공개되므로 키를 넣지 않는다. `GOOGLE_CALLBACK_URL`의 개발용과 배포용 주소는 Google OAuth 설정에도 모두 등록한다.

## 7. 개발 순서

두 사람이 서로 기다리지 않도록, 프론트엔드는 `api-spec.md`의 응답 예시를 목 데이터로 먼저 개발한다.

| 단계 | 프론트엔드 + 디자인 | 백엔드 + AI | 이 단계가 끝나면 |
|---|---|---|---|
| 0 | 문서 검토, 시안 보완 ([다른 점](ia-wireframe.md#4-시안과-실제-서비스가-다른-점)) | 문서 검토, Gemini·Google OAuth 키 발급 | 문서 합의 |
| 1 | Vite 세팅, 상단 바, 라우팅, 재판관 캐릭터 | Drizzle 세팅과 DB 테이블, Docker Compose로 빈 화면 배포 | 배포 주소가 열린다 |
| 2 | 모의 재판, 로그인, 홈, 고민 목록 화면 (목 데이터) | 구글 로그인, 별명 자동 배정 | 배포 주소에서 로그인된다 |
| 3 | 고민 접수 화면 | AI 검사, 재판관 판결문, 공개 API | 고민을 올리면 재판이 열린다 |
| 4 | 고민 상세, 투표 상자, 댓글 | 목록·TOP 10·상세·투표·댓글·삭제 API | 투표하면 결과가 보인다 |
| 5 | 최종 결정, 끝난 사건 카드, 판결 불가, 12시간 연장 | 마감 처리, AI 새 판결, 오늘의 고민 선정 | 재판 한 건이 끝까지 돈다 |
| 6 | 내 활동 | 내 활동 API | 필수 기능 완료 |
| 7 | 휴대폰 화면 점검, 디자인 마무리 | 버그 수정 | README, 배포 문서, 회고 작성 |

- **배포를 1단계에서 먼저 한다.** Google 로그인은 실제 주소를 등록해야 동작해서, 마지막에 배포하면 로그인부터 막힐 수 있다.
- **5단계까지가 서비스의 뼈대다.** 일정이 밀리면 6단계를 뒤로 미룬다.
- 마감: 1주차 목요일 오전 9:30 (`main` 브랜치와 Notion 산출물 페이지)

## 8. 미리 알아 둘 것

| 내용 | 대응 |
|---|---|
| Gemini 무료 티어에 보낸 글은 Google 제품 개선에 쓰이고 사람이 볼 수 있다. 약관상 개인정보·민감정보를 보내면 안 된다 | 작성 화면에 안내 문구를 두고, 전화번호·이메일은 AI에 보내기 전에 서버가 거른다 |
| Gemini API 약관상 18세 미만이 이용할 가능성이 큰 서비스에는 쓸 수 없다 | 성인 대상 서비스로 안내한다 |
| 무료 티어는 분당·하루 호출 횟수 제한이 있다 | 고민 하나에 AI 호출을 2~5회로 묶는다 ([ai-spec.md](ai-spec.md) 2장) |
| 팀 저장소는 공개 저장소다 | 키는 `backend/.env`와 VM의 `deploy/.env`에만 두고 `.env.example`에는 이름만 적는다 |
