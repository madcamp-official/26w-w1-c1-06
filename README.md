# 26w-w1-c1-06

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 심지민 | GIST | simjimin06  | Backend |
| 인범진 | 한양대학교 | ben9960  | Frontend |

---

## 기획안

- **주제:**
- **목적:**
- **핵심 기능:**
  -
  -
  -
- **예상 사용자:**
- **팀원별 역할:**


### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 | 주제 선정 및 기술 스택 결정, 기획안 및 핵심 기능 결정  |
| Day 2 | 세부 규칙 정의 및 프로토타입 만들기  |
| Day 3 |  |
| Day 4 |  |
| Day 5 |  |
| Day 6 |  |
| Day 7 |  |

---

## 기능 명세서

| 기능 | 설명 | 우선순위 |
|---|---|---|
| 로그인 | 구글 계정으로 로그인한다. 고민 접수, 투표, 댓글은 로그인해야 할 수 있다 | 필수 |
| 고민 둘러보기 | 로그인 없이 고민 목록과 상세를 볼 수 있다 | 필수 |
| 오늘의 고민 | 홈 화면에 하루에 한 번 가장 인기 있는 고민을 크게 보여준다 | 필수 |
| 고민 목록 | 진행 중인 고민을 투표수가 많은 순서로 보여준다. 카테고리(연애, 친구, 일(팀플), 가족)로 거를 수 있다 | 필수 |
| 고민 접수 | 카테고리를 고르고 제목과 내용을 작성해 고민을 올린다 | 필수 |
| 선택지 작성 | A, B 선택지를 직접 쓸 수 있다. 직접 쓴 선택지는 AI가 고치지 않는다 | 필수 |
| AI 선택지 제안 | 선택지를 하나 또는 둘 다 비워 두면 AI가 빈칸을 채워준다 | 필수 |
| 선택지 확인 및 수정 | 재판을 열기 전에 A, B 선택지를 확인하고 직접 고칠 수 있다 | 필수 |
| 부적절한 고민 거르기 | AI가 윤리·도덕·법적으로 문제가 될 고민을 거른다. 법적 문제가 있으면 바로 차단한다 | 필수 |
| 되묻기와 반려 | A, B로 나누기 어려운 고민은 AI가 한 번만 되묻고, 그래도 나눌 수 없으면 반려한다 | 필수 |
| 재판관 의견 | AI 재판관 두 명(한책임, 유사정)이 각각 A와 B 입장에서 의견을 보여준다 | 필수 |
| 배심원 투표 | A, B, 둘 다 아니다 중 하나에 투표한다. 자기 고민에는 투표할 수 없고, 투표는 바꿀 수 없다 | 필수 |
| 둘 다 아니다 의견 | "둘 다 아니다"를 고르면 의견을 반드시 한 줄 써야 한다 | 필수 |
| 투표 결과 보기 | 투표한 뒤에 투표 비율을 한 줄 막대로 볼 수 있다 | 필수 |
| 댓글 | 고민에 댓글을 달 수 있다 | 필수 |
| 재판 마감 | 투표는 24시간 동안 진행된다. 0표면 24시간 한 번 연장하고, 1표 이상이면 판결을 확정한다 | 필수 |
| 판결 유예 | 연장 후에도 0표이거나 동점이면 판결을 유예한다 | 필수 |
| 판결 결과 | 마감된 고민의 최종 판결, 투표 비율, 재판관 의견을 보여준다 | 필수 |
| 내 활동 | 내가 올린 고민과 투표한 고민을 모아 본다 | 선택 |
| 신고 | 부적절한 고민이나 댓글을 신고한다 | 선택 |
| 판결 후 댓글 공개 | 재판이 끝나면 로그인하지 않은 사람도 댓글을 볼 수 있다 | 선택 |
| 인기 고민 TOP 10 | 투표가 많이 모인 고민을 순위로 보여준다 | 선택 |

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

<!-- Figma 링크 또는 이미지 첨부 -->
[Figma](https://www.figma.com/design/KjeQul5Oh6akQ0fH4h32p9/%EC%9D%B5%EB%AA%85-%EA%B3%A0%EB%AF%BC-%EC%9E%AC%ED%8C%90%EC%86%8C---%EB%94%94%EC%9E%90%EC%9D%B8?node-id=0-1&t=tYhLo0ni1ppquTaY-1"피그마 링크 바로가기")

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 메인 |  |  |  |
|  |  |  |  |
|  |  |  |  |

---

## DB 스키마

<!-- ERD 이미지 또는 테이블 정의 -->

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
|  |  |
|  |  |

### 주요 테이블 스키마

```sql
-- 예시
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ...
);
```

---

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET |  |  |  |  |  |
| POST |  |  |  |  |  |
| PUT |  |  |  |  |  |
| DELETE |  |  |  |  |  |

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

준비물: Node.js 22(22.22 이상) 또는 24, Docker Desktop

```bash
# 1. DB 켜기 (레포 맨 위 폴더에서)
docker compose up -d

# 2. 백엔드 (터미널 1) → http://localhost:4000
cd backend
cp .env.example .env
npm install
npm run start:dev

# 3. 프론트엔드 (터미널 2, 레포 맨 위 폴더에서) → http://localhost:3000
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

http://localhost:3000/health 에 "백엔드와 DB에 연결됐어요."가 보이면 준비가 끝난 것입니다.
폴더 구조와 개발 방법은 [개발 가이드](docs/development.md)를 참고하세요.

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend | React 19, Vite 8, React Router 8, TypeScript, Tailwind CSS 4 |
| Backend | NestJS 12, TypeScript, Drizzle ORM |
| Database | PostgreSQL 17 |
| Deployment |  |
| 기타 |  |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**팀원 1:**

> 

**팀원 2:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
