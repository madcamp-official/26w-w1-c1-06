# 개발 가이드

처음 실행하는 방법은 [README의 실행 방법](../README.md#실행-방법)에, 배포하는 방법은 [배포 가이드](deployment.md)에 있습니다.

## 전체 흐름

```
브라우저 → frontend (Vite + React, 3000번) → backend (NestJS, 4000번) → PostgreSQL (5432번)
```

- 프론트는 화면을 그리고, 데이터가 필요하면 백엔드 API를 부릅니다.
- DB에는 백엔드만 접근합니다. API도 NestJS에만 만듭니다.

`/health`가 이 흐름을 가장 짧게 보여 주는 예시입니다. 아래 순서로 읽어 보세요.

1. `frontend/src/pages/health-page.tsx`: 화면. `checkHealth()`로 `/api/health`를 부릅니다.
2. `frontend/src/lib/api.ts`: 백엔드 주소로 요청을 보냅니다.
3. `backend/src/health/health.controller.ts`: `GET /api/health` 요청을 받아 service에 넘깁니다.
4. `backend/src/health/health.service.ts`: DB에 연결되는지 확인하고 결과를 돌려줍니다.

## 폴더 구조

```
frontend/src/
  main.tsx         앱이 시작되는 곳
  router.tsx       주소와 화면을 잇는 표
  index.css        피그마 색상과 전체 스타일
  pages/           주소마다 하나씩 있는 화면
  components/      여러 화면에서 다시 쓰는 화면 조각 (layout.tsx는 모든 화면의 공통 틀)
  lib/             화면이 아닌 코드
    api.ts         API마다 하나씩 있는 호출 함수 (docs/api-spec.md와 같은 순서)
    types.ts       API가 주고받는 데이터의 모양
    mock/          백엔드가 준비되기 전까지 대신 답하는 가짜 서버

backend/
  drizzle.config.ts      테이블을 만드는 명령(drizzle-kit)의 설정
  migrate.js             배포할 때 api가 켜지기 전에 DB에 SQL을 적용하는 코드
  src/
    main.ts              서버를 켜는 곳
    app.module.ts        기능 모듈을 모으는 곳
    app.setup.ts         모든 API에 적용하는 설정 (/api 주소, 쿠키, CORS)
    db/schema.ts         DB 테이블 정의
    db/db.service.ts     DB 연결
    auth/                구글 로그인과 내 로그인 상태 API. 로그인이 필요한 API에는 LoginGuard를 붙입니다
    ai/                  Gemini 호출과 프롬프트
    drafts/              고민 접수 API (제출, 되묻기, 재판 열기)
    cases/               고민 조회 API (목록, 상세)
    votes/               투표 API
    comments/            댓글 API (보기, 쓰기)
    common/              여러 API가 함께 쓰는 코드 (오류 응답, 입력 검사, Swagger 설정)
    health/              연결 확인 API

deploy/                  배포용 Compose 파일과 환경변수 예시
```

## Flutter, Java와 비교하면

| 여기 | 비슷한 것 |
|---|---|
| React 컴포넌트 | Flutter의 Widget |
| props | Widget 생성자에 넘기는 값 |
| `useState` | `StatefulWidget`의 `setState` |
| `router.tsx` | Flutter의 라우트 설정 |
| NestJS controller, service | Spring의 `@RestController`, `@Service` |
| NestJS module | 관련 클래스를 묶는 단위 (Spring에는 딱 맞는 것이 없음) |
| Drizzle | JPA처럼 코드로 DB를 다루는 도구. 다만 SQL에 더 가깝게 씁니다 |

프론트 코드는 모두 **브라우저에서** 실행됩니다. 누구나 볼 수 있으니 비밀 키는 프론트에 넣지 말고 `backend/.env`에만 둡니다.

## 자주 하는 일

**화면 추가하기**: `frontend/src/pages`에 화면을 만들고 `router.tsx`에 주소를 한 줄 추가합니다.

**피그마 색상 쓰기**: `index.css`에 있는 이름을 클래스로 씁니다. 예: `bg-side-a`, `text-stamp`

**서버 데이터 불러오기**: TanStack Query의 `useQuery`에 `lib/api.ts`의 함수를 넘깁니다. 불러온 데이터를 기억하고, 불러오는 중인지 실패했는지도 알려 줍니다. 예시는 `home-page.tsx`에 있습니다.

**진짜 백엔드에 연결하기**: 기본은 가짜 서버가 답합니다. `frontend/.env.local`에 `VITE_USE_MOCK="false"`를 적고 `npm run dev`를 다시 켜면, 모든 요청이 진짜 서버로 갑니다. 이때는 백엔드도 켜 두어야 합니다. 아직 백엔드에 없는 기능(내 활동, 고민 삭제)은 화면에 "준비 중"으로 나오거나 숨겨집니다. 백엔드에 API가 새로 생기면 `frontend/src/lib/api.ts`의 `readyApis`에 한 줄을 더합니다.

**불러오는 중, 실패 화면 보기** (가짜 데이터를 쓰는 동안만): 주소 끝에 `?mock=slow`나 `?mock=fail`을 붙입니다. 예: `/concerns?mock=fail`

**API 추가하기** (`backend`에서):

```bash
npx nest g module 이름
npx nest g controller 이름
npx nest g service 이름
```

API 주소 앞에는 `/api`가 자동으로 붙습니다. `@Controller('health')`의 주소는 `/api/health`입니다.

새 API에는 Swagger 설명도 붙입니다. 제목이나 응답 모양을 빠뜨리면 `npm run test:e2e`가 실패합니다. 예시는 `votes.controller.ts`에 있습니다.

- `@ApiTags('투표')`: 분류, `@ApiOperation({ summary })`: 제목
- `@ApiOkResponse({ type })`, `@ApiCreatedResponse({ type })`: 응답 모양. 모양은 `dto.ts`에 클래스로 적고, 함수의 반환 타입(`Promise<...>`)에도 똑같이 적습니다.
- `@ApiLogin()`: 로그인이 필요함, `@ApiErrors('NOT_FOUND')`: 날 수 있는 오류

**API 문서를 보고 직접 불러 보기**: 백엔드를 켜고 http://localhost:4000/api/docs 를 엽니다.

백엔드에서 내 파일을 import할 때는 경로 끝에 `.js`를 붙입니다. `.ts` 파일이어도 `.js`가 맞습니다.

```ts
import { HealthService } from './health.service.js';
```

**테이블 추가하거나 바꾸기** (`backend`에서): `src/db/schema.ts`를 고친 뒤 실행합니다.

```bash
npm run db:generate -- --name 바꾼_내용   # 바뀐 내용을 SQL 파일로 만들기
npm run db:migrate                        # 그 SQL을 DB에 적용하기
```

새로 생긴 `drizzle` 폴더도 함께 커밋합니다.
팀원이 테이블을 바꿨다면 `git pull` 후 `npm run db:migrate`를 실행합니다.

**DB에서 읽고 쓰기**: 서비스에서 `DbService`를 주입받아 씁니다. 연결 예시는 `health.service.ts`에 있습니다.

```ts
constructor(private readonly dbService: DbService) {}

findAll() {
  return this.dbService.db.select().from(테이블);
}
```

**DB 내용 눈으로 보기**: `backend`에서 `npm run db:studio`

**올리기 전 확인**

```bash
# frontend
npm run lint
npm run build

# backend (test:e2e는 DB가 켜져 있어야 합니다)
npm run lint
npm run build
npm test
npm run test:e2e
npm run test:ai   # 프롬프트를 고쳤을 때만. 실제 Gemini를 부릅니다 (약 4분)
```

## 함께 작업하기

`main`에 바로 올리지 않고, 기능마다 브랜치를 만들어 PR로 합칩니다.

```bash
git switch main
git pull
git switch -c feature/home-card
# 작업 후
git add .
git commit -m "홈 고민 카드 추가"
git push -u origin feature/home-card
```

## 안 될 때

- **백엔드가 `JWT_SECRET` 오류로 켜지지 않을 때**: `backend/.env.example`에 새로 생긴 값을 `backend/.env`에 옮겨 적습니다.
- **화면에 "연결하지 못했어요"가 나올 때**: Docker Desktop과 백엔드 터미널이 켜져 있는지 봅니다. `docker compose ps`로 DB 상태를 볼 수 있습니다.
- **5432 포트를 이미 쓰고 있다고 나올 때**: 컴퓨터에 다른 PostgreSQL이 켜져 있는 것입니다. 그것을 끄거나, `docker-compose.yml`의 `"5432:5432"`를 `"5433:5432"`로, `.env`의 `localhost:5432`를 `localhost:5433`으로 바꿉니다.
- **`.env`를 바꿨는데 그대로일 때**: 서버를 껐다가(Ctrl+C) 다시 켭니다.
- **Vite와 Drizzle로 바뀐 뒤 처음 받았을 때**: `frontend`와 `backend`에서 각각 `npm install`을 다시 하고 `.env.example`을 README대로 다시 복사합니다. 예전에 생긴 `frontend/.next`, `frontend/next-env.d.ts`, `backend/src/generated`는 지웁니다.
