# API 문서

프론트엔드와 백엔드가 주고받는 REST API. Gemini 호출은 [ai-spec.md](ai-spec.md)에 있다.

백엔드를 켜면 Swagger 화면(`http://localhost:4000/api/docs`)에서 직접 불러 볼 수 있다. 이 문서를 고치면 코드의 Swagger 설명도 함께 고친다.

## 1. 공통 규칙

- 주소는 모두 `/api`로 시작한다. 요청과 응답은 JSON이다. NestJS에서는 `setGlobalPrefix('api')`로 한 번에 붙인다.
- 프론트엔드는 `VITE_API_URL` 뒤에 이 주소를 붙여 부르고, `fetch`에 `credentials: 'include'`를 넣는다 ([planning.md](planning.md) 6장).
- 로그인 상태는 JWT를 담은 `httpOnly` 쿠키 `session`으로 7일 동안 유지한다. 프론트엔드는 토큰을 다루지 않는다.
- 시간은 ISO 8601 UTC(`2027-01-02T03:00:00.000Z`)로 보낸다. "13시간 남음"은 프론트엔드가 계산한다.
- 득표는 표 수로 보낸다. 비율은 프론트엔드가 계산한다.
- 카테고리는 `LOVE` 연애, `FRIEND` 친구, `WORK` 일(팀플), `FAMILY` 가족이다. 재판관은 카테고리와 관계없이 `A`가 한책임, `B`가 유사정이고, 이름과 그림은 프론트엔드에 둔다.

| 사건 상태 `status` | 뜻 |
|---|---|
| `OPEN` | 재판 중 |
| `CLOSED` | 판결 완료. `result`가 `A` / `B` / `NEITHER` |
| `DEFERRED` | 판결 불가. `voteCount`가 0이면 배심원이 없었던 것, 아니면 끝까지 동점 |

### 에러 응답

```json
{ "code": "ALREADY_VOTED", "message": "이미 투표한 고민이에요." }
```

프론트엔드는 `code`로 구분하고, `message`는 그대로 보여 줄 수 있다.

| 상태 | code | 언제 |
|---|---|---|
| 400 | `VALIDATION_ERROR` | 글자 수, 필수값, 값 종류가 맞지 않음 |
| 401 | `LOGIN_REQUIRED` | 로그인하지 않음 |
| 403 | `OWN_CASE` | 자기 고민에 투표 |
| 403 | `NOT_AUTHOR` | 남의 고민을 삭제 |
| 403 | `RESULT_HIDDEN` | 아직 볼 수 없는 댓글을 조회하거나 댓글을 작성 |
| 404 | `NOT_FOUND` | 사건, 작성 중인 고민, 답글을 달 댓글이 없음 (삭제 포함) |
| 409 | `DRAFT_STATUS` | 지금 단계에서 할 수 없는 요청 |
| 409 | `ALREADY_VOTED` | 이미 투표함 |
| 409 | `VOTING_CLOSED` | 마감된 고민에 투표 |
| 503 | `AI_UNAVAILABLE` | AI가 응답하지 않음. 같은 요청을 다시 보내면 됨 |

아래 각 API에는 그 API에서 따로 처리해야 하는 에러만 적는다. `VALIDATION_ERROR`와 `LOGIN_REQUIRED`는 해당하는 모든 API에서 나올 수 있다.

### 한눈에 보기

| 방식 | 주소 | 권한 | 기능 |
|---|---|---|---|
| GET | `/api/health` | 누구나 | 서버와 DB 연결 확인 (개발, 배포 점검용) |
| GET | `/api/auth/google` | 누구나 | 구글 로그인 시작 |
| GET | `/api/auth/google/callback` | 누구나 | 구글이 돌려보내는 주소 |
| POST | `/api/auth/logout` | 누구나 | 로그아웃 |
| GET | `/api/me` | 누구나 | 내 로그인 상태 |
| GET | `/api/me/cases` | 로그인 | 내가 쓴 고민 |
| GET | `/api/me/votes` | 로그인 | 투표한 고민 |
| POST | `/api/drafts` | 로그인 | 고민 제출과 AI 검사 |
| POST | `/api/drafts/{draftId}/answer` | 글쓴이 | 되묻기에 답하고 다시 검사 |
| POST | `/api/drafts/{draftId}/publish` | 글쓴이 | 재판 열기 |
| GET | `/api/cases/today` | 누구나 | 홈의 오늘의 고민 |
| GET | `/api/cases/top10` | 누구나 | 홈의 고민 TOP 10 |
| GET | `/api/cases` | 누구나 | 고민 목록 |
| GET | `/api/cases/{caseId}` | 누구나 | 고민 상세 |
| DELETE | `/api/cases/{caseId}` | 글쓴이 | 고민 삭제 |
| POST | `/api/cases/{caseId}/votes` | 로그인 | 투표 |
| GET | `/api/cases/{caseId}/comments` | 결과를 볼 수 있는 로그인 사용자 | 댓글 |
| POST | `/api/cases/{caseId}/comments` | 결과를 볼 수 있는 로그인 사용자 | 댓글 쓰기 |

**결과를 볼 수 있는 사람**은 한 줄로 판단한다: `status가 OPEN이 아니다` 또는 `글쓴이다` 또는 `이 사건에 투표했다`. 글쓴이는 투표할 수 없지만 마감 전에도 결과를 보고 댓글을 쓸 수 있다.

마감되면 로그인하지 않아도 득표율과 최종 결정은 볼 수 있지만, **댓글은 로그인해야 볼 수 있다.** 로그인하지 않았으면 `canSeeResult`가 `true`여도 댓글을 부르지 않는다.

---

## 2. 로그인과 계정

### GET /api/auth/google

`fetch`가 아니라 화면 이동으로 연다. 구글의 계정 고르는 화면으로 넘어간다.

### GET /api/auth/google/callback

구글이 호출한다. 처음 온 사용자면 별명을 자동으로 붙여 계정을 만들고, 로그인 쿠키를 만든 뒤 프론트엔드의 홈(`FRONTEND_URL`)으로 보낸다. 로그인을 취소하거나 실패하면 쿠키 없이 같은 곳으로 보낸다.

보던 화면으로 돌아가는 것은 프론트엔드가 맡는다 ([ia-wireframe.md](ia-wireframe.md) 2장).

### POST /api/auth/logout

응답 `204`. 쿠키를 지운다.

### GET /api/me

상단 바에 로그인과 로그아웃 중 무엇을 보여 줄지 정할 때 쓴다. 로그인하지 않아도 에러가 아니다.

응답 `200`

```json
{ "user": { "id": 7, "nickname": "익명의 다람쥐" } }
```

로그인 전: `{ "user": null }`

---

## 3. 고민 접수

### 검사 결과 모양 (ReviewResult)

아래 세 API 중 제출과 답변은 항상, 재판 열기는 통과하지 못했을 때 이 모양으로 응답한다. 프론트엔드는 `outcome`으로 화면을 나눈다.

| outcome | 화면 | 함께 오는 값 |
|---|---|---|
| `READY` | 선택지 확인 | `draft` |
| `NEED_MORE` | 되묻기 | `draftId` |
| `REJECTED` | 반려 또는 접수 불가 | `reason` |
| `CRISIS` | 도움 안내 | 없음 |

```json
{
  "outcome": "READY",
  "draft": {
    "id": 31,
    "category": "FRIEND",
    "title": "친구가 제 사진을 말없이 SNS에 올렸어요",
    "body": "같이 놀러 가서 찍은 사진인데 ...",
    "optionA": "사진을 내려 달라고 한다",
    "optionB": "이번에는 그대로 둔다",
    "optionAByAi": false,
    "optionBByAi": true
  }
}
```

```json
{ "outcome": "NEED_MORE", "draftId": 31 }
```

```json
{ "outcome": "REJECTED", "reason": "PERSONAL_INFO" }
```

| reason | 뜻 | 화면 |
|---|---|---|
| `PROHIBITED` | 법적·윤리적 문제, 폭력 | 접수 불가, 홈으로 가기 |
| `PERSONAL_INFO` | 실명, 연락처 등 신상 정보 | 반려, 다시 쓰기 |
| `CANNOT_SPLIT` | 되물은 뒤에도 둘로 나눌 수 없음, 또는 직접 쓴 둘이 글자까지 똑같음 | 반려, 다시 쓰기 |

`CANNOT_SPLIT`의 문구는 어느 API의 응답인지로 고른다. `answer`면 "한 번 더 여쭤봤지만 …", 제출(`POST /api/drafts`)이나 `publish`면 "A와 B가 서로 다른 선택으로 나뉘지 않아요. …"이다 ([feature-spec.md](feature-spec.md) F-02).

`REJECTED`와 `CRISIS`가 나오면 서버는 작성 중이던 고민을 지운다. "다시 쓰기"에 필요한 글은 프론트엔드가 가지고 있다가 `POST /api/drafts`로 새로 제출한다.

### POST /api/drafts

고민을 제출하고 AI 검사 결과를 받는다. 몇 초 걸릴 수 있으므로 화면에 진행 표시를 한다. 이전에 작성하던 고민이 있으면 새 것으로 바뀐다.

```json
{
  "category": "FRIEND",
  "title": "친구가 제 사진을 말없이 SNS에 올렸어요",
  "body": "같이 놀러 가서 찍은 사진인데 저만 눈을 감고 있어요. ...",
  "optionA": "사진을 내려 달라고 한다",
  "optionB": null
}
```

| 필드 | 조건 |
|---|---|
| `title` | 1~40자 |
| `body` | 1~1000자 |
| `optionA`, `optionB` | 40자까지. 비워 두려면 `null` |

응답 `200`: ReviewResult. `NEED_MORE`는 선택지를 둘 다 비웠을 때만 나온다. 에러: `AI_UNAVAILABLE`

### POST /api/drafts/{draftId}/answer

되묻기에 답한다. 서버는 답을 고민 내용 뒤에 줄을 바꿔 붙이고 다시 검사한다.

```json
{ "answer": "내려 달라고 할지, 그냥 둘지 고민이에요." }
```

`answer`는 1~300자.

응답 `200`: ReviewResult. `NEED_MORE`는 다시 나오지 않고, 그래도 나눌 수 없으면 `REJECTED` / `CANNOT_SPLIT`이 된다.

에러: `NOT_FOUND`, `DRAFT_STATUS`(되묻는 중이 아님), `AI_UNAVAILABLE`

### POST /api/drafts/{draftId}/publish

선택지를 확정하고 재판을 연다. 검사 때와 달라진 선택지가 있으면 AI가 다시 검사하고, 통과하면 재판관 판결문 2편을 만든 뒤 공개한다. 보통 몇 초면 끝나지만 AI가 느리면 1분쯤 걸릴 수 있다. 프론트엔드에서는 따로 시간 제한을 걸지 않는다.

```json
{ "optionA": "사진을 내려 달라고 한다", "optionB": "눈을 가려 달라고 한다" }
```

둘 다 1~40자. 수정하지 않았어도 화면에 있는 값을 그대로 보낸다.

| 응답 | 내용 |
|---|---|
| `201` | 재판이 열림. `{ "caseId": 120 }` |
| `200` | 수정한 선택지가 통과하지 못함. ReviewResult의 `REJECTED` 또는 `CRISIS` |

| 에러 | 화면 처리 |
|---|---|
| `AI_UNAVAILABLE` | 재판 열기를 다시 누를 수 있게 한다. 작성 중인 고민은 남아 있다 |
| `DRAFT_STATUS` | 아직 되묻는 중인 고민 |
| `NOT_FOUND` | 이미 공개됐거나 다른 고민으로 바뀜 |

---

## 4. 고민 조회

### 카드 모양 (CaseCard)

홈, 고민 목록, 내 활동이 모두 같은 모양을 쓴다.

```json
{
  "id": 13,
  "category": "WORK",
  "title": "잠수 탄 팀원, 발표 자료에서 이름 빼도 되나요?",
  "body": "4명이서 하는 팀플인데 한 명이 2주째 답이 없어요. ...",
  "status": "OPEN",
  "extended": false,
  "voteCount": 128,
  "commentCount": 41,
  "closesAt": "2027-01-02T03:00:00.000Z",
  "isMine": false,
  "voted": false,
  "votes": null,
  "decision": null
}
```

- `votes`와 `decision`은 `OPEN`이면 항상 `null`이다. 글쓴이와 투표한 사람에게도 진행 중인 득표율은 상세에서만 보여 준다.
- 끝난 사건의 `votes`는 `{ "a": 7, "b": 6, "neither": 13 }`이다.
- `decision`은 화면에 그대로 쓰는 최종 결정이다. 이긴 선택지이거나 AI가 만든 새 판결이고, `CLOSED`가 아니면 `null`이다.
- `commentCount`는 답글까지 센 댓글 수이다. 투표할 때 적은 의견은 세지 않는다.
- `isMine`과 `voted`는 내가 쓴 고민인지, 내가 투표했는지이다. 로그인 전에는 항상 `false`이다.
- `extended`는 마감 때 단독 1위가 없어서 한 번이라도 연장했으면 `true`이고, 끝난 뒤에도 그대로이다. 재판 중이면 남은 시간 앞에 "연장 중"을 붙인다. `closesAt`은 연장된 마감 시각이다.

### GET /api/cases/today

오늘 0시(한국 시간)에 뽑힌 고민 하나를 보낸다. 다음 0시까지 같은 고민이고, 그사이 마감되면 `status`가 `CLOSED`나 `DEFERRED`로 온다.

응답 `200`: `{ "item": CaseCard }`. 뽑힌 고민이 없으면 `{ "item": null }`

### GET /api/cases/top10

재판 중인 고민을 투표수가 많은 순서로 10개까지 보낸다. 투표수가 같으면 댓글이 많은 순서, 그것도 같으면 남은 시간이 적은 순서이다. 부를 때마다 새로 계산한다.

응답 `200`: `{ "items": [CaseCard] }`

### GET /api/cases

9개씩 보낸다.

| 쿼리 | 값 | 기본값 |
|---|---|---|
| `status` | `open` 진행 중, `closed` 끝난 사건(판결 완료와 판결 불가) | `open` |
| `sort` | `votes` 투표수 순, `latest` 최신순 | `votes` |
| `category` | `LOVE`, `FRIEND`, `WORK`, `FAMILY` | 없음 (전체) |
| `page` | 1부터 | `1` |

예: `/api/cases?status=closed&category=WORK&sort=latest&page=2`

`latest`는 `open`이면 `createdAt`, `closed`면 `closesAt`이 늦은 순서이다. `votes`에서 표 수가 같을 때도 이 순서를 따른다.

응답 `200`: `{ "items": [CaseCard], "hasMore": true }`

보는 사이에 투표수가 바뀌면 다음 페이지에 같은 고민이 또 나올 수 있으므로, 프론트엔드는 이미 있는 `id`를 건너뛴다.

### GET /api/me/cases, GET /api/me/votes

응답 `200`: `{ "items": [CaseCard] }`. 재판 중인 것이 먼저, 그 안에서는 투표수가 많은 순서로 모두 보낸다.

### GET /api/cases/{caseId}

응답 `200` — 재판 중인 고민을 투표하지 않은 사람이 볼 때

```json
{
  "id": 13,
  "category": "WORK",
  "title": "잠수 탄 팀원, 발표 자료에서 이름 빼도 되나요?",
  "body": "4명이서 하는 팀플인데 한 명이 2주째 답이 없어요. ...",
  "optionA": "이름을 뺀다",
  "optionB": "이름을 남긴다",
  "verdictA": "이름은 기여의 기록이에요. 남은 세 명이 2주 동안 그 몫을 대신했어요.",
  "verdictB": "집안일은 미리 말하기 어려울 때가 있어요. 아직 이틀이 남았으니 발표나 질의응답을 맡겨 보세요.",
  "authorNickname": "익명의 고라니",
  "status": "OPEN",
  "result": null,
  "extended": false,
  "voteCount": 128,
  "commentCount": 41,
  "createdAt": "2027-01-01T03:00:00.000Z",
  "closesAt": "2027-01-02T03:00:00.000Z",
  "votes": null,
  "decision": null,
  "opinions": [],
  "viewer": {
    "isAuthor": false,
    "myChoice": null,
    "canVote": true,
    "canSeeResult": false
  }
}
```

| 필드 | 설명 |
|---|---|
| `result` | `CLOSED`일 때만 `A` / `B` / `NEITHER`. 나머지는 `null` |
| `votes` | `canSeeResult`일 때만 `{ "a": 71, "b": 42, "neither": 15 }`. 나머지는 `null` |
| `decision` | 최종 결정. `CLOSED`일 때만 값이 있고 CaseCard와 같다 |
| `opinions` | 이긴 편의 최근 의견. 별명 없이 글만 2개까지: `["한 달만 더 지켜보고 정하세요."]`. `CLOSED`가 아니거나 의견이 없으면 `[]` |
| `viewer.myChoice` | 내가 고른 선택지. 투표하지 않았으면 `null` |
| `viewer.canVote` | 로그인했고, 재판 중이고, 글쓴이가 아니고, 아직 투표하지 않음 |
| `viewer.canSeeResult` | 마감됐거나, 글쓴이거나, 투표함 |

- `NEITHER`로 결정되면 `decision`은 AI가 만든 새 판결이다. AI가 아직 만드는 중이거나 실패했으면 "둘 다 아니다"이다.
- 표 수 문장("배심원 58명 중 34명이 A를 골랐어요.")은 프론트엔드가 `result`와 `votes`로 만든다.
- 고민 번호(`2027고민0013`)는 프론트엔드가 `createdAt`의 연도와 `id`로 만든다.
- `closesAt`이 지났는데 `status`가 `OPEN`이면 마감 처리 중(최대 1분)이다. 끝나거나, 연장되어 `closesAt`이 뒤로 밀린다.

에러: `NOT_FOUND`

NestJS에서는 `today`와 `top10`을 `:caseId`보다 위에 적는다. 아래에 적으면 `today`를 사건 번호로 읽는다.

### DELETE /api/cases/{caseId}

응답 `204`. 판결문, 투표, 의견, 댓글도 함께 지워진다. 에러: `NOT_FOUND`, `NOT_AUTHOR`

---

## 5. 투표와 댓글

### POST /api/cases/{caseId}/votes

```json
{ "choice": "NEITHER", "opinion": "이름은 남기되 맡은 역할을 따로 적으면 어떨까요?" }
```

- `choice`: `A` / `B` / `NEITHER`
- `opinion`: 1~300자. `NEITHER`면 필수, `A`와 `B`는 선택이다. 적지 않았으면 빼거나 `null`로 보낸다. 빈 문자열은 `VALIDATION_ERROR`. 댓글 목록에는 나오지 않고 마감 후 판결에만 쓴다

응답 `201`: `GET /api/cases/{caseId}`와 같다. 투표했으므로 `votes`가 채워져 있어 화면을 바로 바꿀 수 있다.

에러: `NOT_FOUND`, `OWN_CASE`, `ALREADY_VOTED`, `VOTING_CLOSED`

### GET /api/cases/{caseId}/comments

댓글과 답글을 오래된 순으로 모두 보낸다.

```json
{
  "items": [
    { "id": 55, "parentId": null, "nickname": "익명의 수달", "isAuthor": false, "choice": "A", "body": "미리 말만 했어도 이렇게까지는 안 됐을 것 같아요.", "createdAt": "2027-01-01T05:20:00.000Z" },
    { "id": 58, "parentId": 55, "nickname": "익명의 고라니", "isAuthor": true, "choice": null, "body": "의견 감사합니다!", "createdAt": "2027-01-01T05:40:00.000Z" }
  ]
}
```

- `parentId`: 답글이면 원댓글의 `id`, 댓글이면 `null`. 화면에서는 답글을 원댓글 아래에 모은다.
- `isAuthor`: 고민을 올린 글쓴이가 쓴 댓글인지. `true`면 편 대신 "의뢰인"을 표시한다.
- `choice`: 쓴 사람이 이 고민에 투표한 선택지. 투표하지 않았으면 `null`

에러: `NOT_FOUND`, `RESULT_HIDDEN`

### POST /api/cases/{caseId}/comments

```json
{ "body": "의견 감사합니다!", "parentId": 55 }
```

- `body`: 1~300자. 답글도 같다
- `parentId`: 답글을 달 원댓글의 `id`. 댓글이면 빼거나 `null`로 보낸다. 같은 고민의 원댓글이어야 하고, 답글에는 다시 답글을 달 수 없다. 맞는 댓글이 없으면 `NOT_FOUND`

응답 `201`: 만든 댓글 하나 (위 `items`의 한 항목과 같은 모양). 에러: `NOT_FOUND`, `RESULT_HIDDEN`
