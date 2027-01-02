// 백엔드와 주고받는 데이터의 모양입니다. 기준은 docs/api-spec.md입니다.

export const categories = ["LOVE", "FRIEND", "WORK", "FAMILY"] as const;
export type Category = (typeof categories)[number];

export const categoryLabels: Record<Category, string> = {
  LOVE: "연애",
  FRIEND: "친구",
  WORK: "일(팀플)",
  FAMILY: "가족",
};

// 배심원이 고를 수 있는 것: A, B, 둘 다 아니다
export type Choice = "A" | "B" | "NEITHER";
export type VoteCounts = { a: number; b: number; neither: number };

// OPEN: 재판 중 / CLOSED: 판결 완료 / DEFERRED: 판결 불가
export type CaseStatus = "OPEN" | "CLOSED" | "DEFERRED";

export type User = { id: number; nickname: string };

// 홈, 고민 목록, 내 활동에서 쓰는 카드 하나
export type CaseCard = {
  id: number;
  category: Category;
  title: string;
  body: string;
  status: CaseStatus;
  extended: boolean; // 한 번이라도 연장했는지
  voteCount: number;
  commentCount: number;
  closesAt: string; // 시간은 모두 "2027-01-02T03:00:00.000Z" 같은 글자로 옵니다.
  isMine: boolean;
  voted: boolean;
  votes: VoteCounts | null; // 끝난 재판에만 있습니다.
  decision: string | null; // 최종 결정. 판결 완료에만 있습니다.
};

// 고민 상세
export type CaseDetail = {
  id: number;
  category: Category;
  title: string;
  body: string;
  optionA: string;
  optionB: string;
  verdictA: string; // 한책임의 판결문
  verdictB: string; // 유사정의 판결문
  authorNickname: string;
  status: CaseStatus;
  result: Choice | null;
  extended: boolean;
  voteCount: number;
  commentCount: number;
  createdAt: string;
  closesAt: string;
  votes: VoteCounts | null; // viewer.canSeeResult일 때만 있습니다.
  decision: string | null;
  opinions: string[]; // 이긴 편의 최근 의견 2개까지. 판결 완료에만 있습니다.
  viewer: {
    isAuthor: boolean;
    myChoice: Choice | null;
    canVote: boolean;
    canSeeResult: boolean;
  };
};

// 댓글. 투표할 때 쓴 의견은 여기에 들어 있지 않습니다.
export type CaseComment = {
  id: number;
  parentId: number | null; // 답글이면 원댓글의 번호
  nickname: string;
  isAuthor: boolean;
  choice: Choice | null; // 투표하지 않고 쓴 댓글은 null
  body: string;
  createdAt: string;
};

// 고민 목록을 고르는 조건
export type CaseListFilter = {
  status: "open" | "closed";
  sort: "votes" | "latest";
  category: Category | null;
};

// 고민 접수
export type DraftInput = {
  category: Category;
  title: string;
  body: string;
  optionA: string | null; // 비워 두면 null
  optionB: string | null;
};

export type Draft = DraftInput & {
  id: number;
  optionA: string;
  optionB: string;
  optionAByAi: boolean;
  optionBByAi: boolean;
};

export type RejectReason = "PROHIBITED" | "PERSONAL_INFO" | "CANNOT_SPLIT";

// AI 검사 결과
export type ReviewResult =
  | { outcome: "READY"; draft: Draft } // 선택지 확인으로
  | { outcome: "NEED_MORE"; draftId: number } // 되묻기
  | { outcome: "REJECTED"; reason: RejectReason } // 반려 또는 접수 불가
  | { outcome: "CRISIS" }; // 도움 안내

// 글자 수 제한
export const maxLengths = {
  title: 40,
  body: 1000,
  option: 40,
  answer: 300,
  comment: 300, // 댓글과 투표할 때 쓰는 의견
};
