# 개발 가이드

처음 실행하는 방법은 [README의 실행 방법](../README.md#실행-방법)에 있습니다.

## 전체 흐름

```
브라우저 → frontend (Next.js, 3000번) → backend (NestJS, 4000번) → PostgreSQL (5432번)
```

- 프론트는 화면을 그리고, 데이터가 필요하면 백엔드 API를 부릅니다.
- DB에는 백엔드만 접근합니다. API도 NestJS에만 만듭니다.

`/health`가 이 흐름을 가장 짧게 보여 주는 예시입니다. 아래 순서로 읽어 보세요.

1. `frontend/src/app/health/page.tsx`: 화면. `apiGet("/health")`를 부릅니다.
2. `frontend/src/lib/api.ts`: 백엔드 주소로 요청을 보냅니다.
3. `backend/src/health/health.controller.ts`: `GET /health` 요청을 받아 service에 넘깁니다.
4. `backend/src/health/health.service.ts`: DB에 연결되는지 확인하고 결과를 돌려줍니다.

## 폴더 구조

```
frontend/src/
  app/             주소와 화면. 폴더 이름이 주소가 됩니다.
    layout.tsx     모든 화면을 감싸는 공통 틀
    page.tsx       홈 화면 (/)
    globals.css    피그마 색상과 전체 스타일
    health/        연결 확인 화면 (/health)
  components/      여러 화면에서 다시 쓰는 화면 조각
  lib/             화면이 아닌 코드 (API 호출 등)

backend/
  prisma/schema.prisma   DB 테이블 정의
  src/
    main.ts              서버를 켜는 곳
    app.module.ts        기능 모듈을 모으는 곳
    prisma/              DB 연결
    health/              연결 확인 API
```

## Flutter, Java와 비교하면

| 여기 | 비슷한 것 |
|---|---|
| React 컴포넌트 | Flutter의 Widget |
| props | Widget 생성자에 넘기는 값 |
| `useState` | `StatefulWidget`의 `setState` |
| `app/` 폴더 | Flutter의 라우트 설정 |
| NestJS controller, service | Spring의 `@RestController`, `@Service` |
| NestJS module | 관련 클래스를 묶는 단위 (Spring에는 딱 맞는 것이 없음) |
| Prisma | JPA |

React에서 자주 헷갈리는 점: `app/` 안의 컴포넌트는 기본적으로 **서버에서** 실행됩니다.
`useState`나 `onClick`을 쓰려면 파일 맨 위에 `"use client"`를 적어야 합니다.

## 자주 하는 일

**화면 추가하기**: `frontend/src/app/새주소/page.tsx`를 만들면 `/새주소`로 열립니다.

**피그마 색상 쓰기**: `globals.css`에 있는 이름을 클래스로 씁니다. 예: `bg-side-a`, `text-stamp`

**API 추가하기** (`backend`에서):

```bash
npx nest g module 이름
npx nest g controller 이름
npx nest g service 이름
```

백엔드에서 내 파일을 import할 때는 경로 끝에 `.js`를 붙입니다. `.ts` 파일이어도 `.js`가 맞습니다.

```ts
import { HealthService } from './health.service.js';
```

**테이블 추가하거나 바꾸기** (`backend`에서): `prisma/schema.prisma`를 고친 뒤 실행합니다.

```bash
npm run db:migrate -- --name 바꾼_내용
npx prisma generate
```

새로 생긴 `prisma/migrations` 폴더도 함께 커밋합니다.
팀원이 테이블을 바꿨다면 `git pull` 후 `npm run db:migrate`와 `npx prisma generate`를 실행합니다.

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

- **화면에 "연결하지 못했어요"가 나올 때**: Docker Desktop과 백엔드 터미널이 켜져 있는지 봅니다. `docker compose ps`로 DB 상태를 볼 수 있습니다.
- **5432 포트를 이미 쓰고 있다고 나올 때**: 컴퓨터에 다른 PostgreSQL이 켜져 있는 것입니다. 그것을 끄거나, `docker-compose.yml`의 `"5432:5432"`를 `"5433:5432"`로, `.env`의 `localhost:5432`를 `localhost:5433`으로 바꿉니다.
- **`.env`를 바꿨는데 그대로일 때**: 서버를 껐다가(Ctrl+C) 다시 켭니다.

## 버전 참고

Prisma는 최신인 8 대신 7을 씁니다. 8은 2026년 12월에 나와 사용법이 많이 달라졌고 참고할 자료가 아직 적기 때문입니다.
`npm install prisma@latest`로 올리지 마세요.
