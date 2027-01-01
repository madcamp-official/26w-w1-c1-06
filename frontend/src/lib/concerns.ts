// 고민의 모양(타입)과 가짜 고민들입니다.
// 타입은 나중에 백엔드 API와 맞출 약속이기도 합니다.

export const categories = ["연애", "친구", "일", "가족"] as const;
export type Category = (typeof categories)[number];

export const categoryLabels: Record<Category, string> = {
  연애: "연애",
  친구: "친구",
  일: "일(팀플)",
  가족: "가족",
};

// 배심원이 고를 수 있는 것: A, B, 둘 다 아니다
export type Side = "A" | "B" | "NEITHER";

export type Comment = {
  id: number;
  authorName: string;
  side: Side | null; // 투표하지 않고 쓴 댓글은 null
  text: string;
};

export type Concern = {
  id: number;
  caseNumber: string;
  authorName: string;
  category: Category;
  title: string;
  body: string;
  optionA: string;
  optionB: string;
  judgeA: string; // 한책임의 판결문
  judgeB: string; // 유사정의 판결문
  votes: Record<Side, number>;
  commentCount: number;
  comments: Comment[];
  endsAt: number; // 투표가 끝나는 시각 (밀리초)
  extended: boolean; // 0표라서 24시간 연장했는지
  isMine: boolean;
  myVote: Side | null;
};

const HOUR = 60 * 60 * 1000;

const sampleComments: Comment[] = [
  {
    id: 1,
    authorName: "익명의 수달",
    side: "A",
    text: "미리 말만 했어도 이렇게까지는 안 됐을 것 같아요.",
  },
  {
    id: 2,
    authorName: "익명의 펭귄",
    side: "NEITHER",
    text: "서로 어떤 마음이었는지 먼저 이야기해 보면 어떨까요?",
  },
  {
    id: 3,
    authorName: "익명의 너구리",
    side: "B",
    text: "사정을 들어 보고 그때 판단해도 늦지 않아요.",
  },
];

type Seed = Pick<
  Concern,
  "id" | "category" | "title" | "body" | "optionA" | "optionB"
> & {
  votes: [a: number, b: number, neither: number];
  hoursLeft: number; // 음수면 이미 끝난 재판
  commentCount: number;
} & Partial<Omit<Concern, "votes">>;

const seeds: Seed[] = [
  {
    id: 13,
    authorName: "익명의 고라니",
    category: "일",
    title: "잠수 탄 팀원, 발표 자료에서 이름 빼도 되나요?",
    body: "4명이서 하는 팀플인데 한 명이 2주째 답이 없어요. 어제 갑자기 “집에 일이 있었다”고 연락이 왔습니다. 발표는 모레고, 그 친구 몫은 저희가 다 했어요.",
    optionA: "이름을 뺀다",
    optionB: "이름을 남긴다",
    judgeA:
      "이름은 기여의 기록이에요. 남은 세 명이 2주 동안 그 몫을 대신했어요.",
    judgeB:
      "집안일은 미리 말하기 어려울 때가 있어요. 아직 이틀이 남았으니 발표나 질의응답을 맡겨 보세요.",
    votes: [71, 42, 15],
    hoursLeft: 13,
    commentCount: 41,
    comments: [
      sampleComments[0],
      {
        ...sampleComments[1],
        text: "이름은 남기되 맡은 역할을 따로 적으면 어떨까요?",
      },
      {
        ...sampleComments[2],
        text: "질의응답을 맡기고 그때 판단해도 늦지 않아요.",
      },
    ],
  },
  {
    id: 12,
    category: "연애",
    title: "기념일 깜빡한 게 그렇게 큰 잘못인가요?",
    body: "시험 기간이라 200일을 깜빡했어요. 바로 사과했는데 사흘째 답장이 짧아요. 일부러 그런 것도 아닌데 이렇게까지 화낼 일인지 모르겠어요.",
    optionA: "깜빡한 쪽이 잘못했다",
    optionB: "그럴 수도 있다",
    votes: [60, 41, 12],
    hoursLeft: 5,
    commentCount: 38,
  },
  {
    id: 11,
    category: "친구",
    title: "한 시간 늦은 친구, 사과는 받아야죠?",
    body: "약속에 한 시간 늦은 친구가 “차가 막혔다”고만 하고 미안하다는 말을 안 했어요. 그냥 넘어가려니 계속 마음에 걸려요.",
    optionA: "사과를 받는다",
    optionB: "이번은 넘어간다",
    votes: [58, 30, 9],
    hoursLeft: 20,
    commentCount: 26,
  },
  {
    id: 10,
    category: "가족",
    title: "명절에 이번만 안 내려가도 될까요?",
    body: "명절 바로 다음 날이 면접이에요. 부모님은 하루만 다녀가라고 하시는데 왕복 8시간이 걸려요.",
    optionA: "그래도 다녀온다",
    optionB: "이번은 쉰다",
    votes: [22, 51, 11],
    hoursLeft: 9,
    commentCount: 30,
  },
  {
    id: 9,
    category: "친구",
    title: "단톡방에서 제 말에만 답이 없어요",
    body: "다섯 명이 있는 단톡방인데 제가 말하면 늘 조용해져요. 따로 만나면 다들 잘 지내서 더 헷갈려요.",
    optionA: "직접 물어본다",
    optionB: "신경 쓰지 않는다",
    votes: [40, 26, 10],
    hoursLeft: 2,
    commentCount: 19,
  },
  {
    id: 8,
    category: "연애",
    title: "애인이 전 애인 생일을 기억하고 있어요",
    body: "달력을 보다가 “오늘 걔 생일이네”라고 하더라고요. 연락은 안 한다는데 기분이 좀 이상해요.",
    optionA: "서운하다고 말한다",
    optionB: "그냥 넘어간다",
    votes: [29, 27, 7],
    hoursLeft: 17,
    commentCount: 22,
  },
  {
    id: 7,
    category: "일",
    title: "회식에 안 간다고 눈치 주는 선배",
    body: "금요일 회식을 두 번 빠졌더니 선배가 “요즘 바쁜가 봐”라고 해요. 일은 다 하고 있는데 회식도 일일까요?",
    optionA: "가끔은 참석한다",
    optionB: "안 가도 된다",
    votes: [14, 32, 6],
    hoursLeft: 11,
    commentCount: 14,
  },
  {
    id: 6,
    category: "가족",
    title: "동생이 제 옷을 말없이 입고 나갔어요",
    body: "새로 산 옷을 저보다 먼저 입고 나갔어요. 물어봤더니 “가족끼리 뭐 어때”라고 해요.",
    optionA: "허락을 받아야 한다",
    optionB: "가족끼리는 괜찮다",
    votes: [33, 5, 3],
    hoursLeft: 22,
    commentCount: 9,
  },
  {
    id: 5,
    category: "친구",
    title: "빌려준 3만 원, 먼저 말해도 될까요?",
    body: "두 달 전에 빌려줬는데 친구가 잊은 것 같아요. 큰돈은 아니라서 말하면 쪼잔해 보일까 봐 걱정돼요.",
    optionA: "먼저 말한다",
    optionB: "잊어버린다",
    votes: [27, 3, 3],
    hoursLeft: 7,
    commentCount: 11,
  },
  {
    id: 4,
    category: "일",
    title: "회의록은 왜 늘 제가 쓰나요?",
    body: "처음에 한 번 썼더니 그 뒤로 계속 제가 쓰고 있어요. 다들 당연하게 생각하는 것 같아요.",
    optionA: "돌아가면서 쓰자고 한다",
    optionB: "내가 계속 쓴다",
    votes: [22, 2, 3],
    hoursLeft: 15,
    commentCount: 6,
    isMine: true,
  },
  {
    id: 14,
    category: "친구",
    title: "룸메이트가 설거지를 사흘째 안 해요",
    body: "각자 먹은 것은 각자 치우기로 했는데 싱크대가 가득 찼어요. 제가 그냥 해 버릴지 고민이에요.",
    optionA: "약속대로 하라고 말한다",
    optionB: "이번만 대신 한다",
    votes: [0, 0, 0],
    hoursLeft: 18,
    extended: true,
    commentCount: 0,
  },
  {
    id: 3,
    category: "친구",
    title: "선물 취향이 안 맞으면 말해도 될까요?",
    body: "친구가 해마다 향수를 선물해 주는데 저는 향수를 안 써요. 올해는 미리 말해도 될까요?",
    optionA: "미리 말한다",
    optionB: "고맙게 받는다",
    votes: [0, 0, 0],
    hoursLeft: 20,
    extended: true,
    commentCount: 0,
    isMine: true,
  },
  {
    id: 2,
    category: "가족",
    title: "가족 여행, 저만 빠져도 될까요?",
    body: "가족 여행 날짜가 친구들과 미리 잡은 약속과 겹쳤어요. 부모님은 많이 서운해하세요.",
    optionA: "가족 여행을 간다",
    optionB: "먼저 한 약속을 지킨다",
    votes: [0, 0, 0],
    hoursLeft: -3,
    extended: true,
    commentCount: 0,
    isMine: true,
  },
  {
    id: 1,
    category: "연애",
    title: "연락 횟수로 자꾸 다퉈요",
    body: "저는 하루에 한두 번이면 충분한데 애인은 틈날 때마다 연락하고 싶어 해요.",
    optionA: "횟수를 정해 둔다",
    optionB: "편한 대로 한다",
    votes: [34, 17, 7],
    hoursLeft: -6,
    commentCount: 12,
    isMine: true,
  },
  {
    id: 15,
    category: "일",
    title: "발표 순서, 제비뽑기로 다시 정하자고 해도 될까요?",
    body: "먼저 온 순서대로 정했는데 저희 조만 늦게 연락을 받았어요.",
    optionA: "다시 정하자고 한다",
    optionB: "그대로 한다",
    votes: [12, 12, 4],
    hoursLeft: -2,
    commentCount: 5,
    myVote: "A",
  },
];

// 판결문을 따로 쓰지 않은 고민에 넣을 기본 판결문입니다. 실제로는 AI가 씁니다.
export const defaultJudgeA =
  "약속과 책임을 먼저 봤어요. 지킬 것을 지켜야 다음에도 서로 믿을 수 있어요.";
export const defaultJudgeB =
  "그럴 만한 사정이 있었는지 먼저 봤어요. 이야기를 들어 보고 정해도 늦지 않아요.";

// 로그인한 사람(나)의 익명 이름
export const MY_NAME = "익명의 돌고래";

export function createMockConcerns(now: number): Concern[] {
  return seeds.map(({ votes, hoursLeft, ...seed }) => ({
    caseNumber: toCaseNumber(seed.id, now),
    authorName: seed.isMine ? MY_NAME : "익명의 다람쥐",
    judgeA: defaultJudgeA,
    judgeB: defaultJudgeB,
    comments: seed.commentCount > 0 ? sampleComments : [],
    extended: false,
    isMine: false,
    myVote: null,
    ...seed,
    votes: { A: votes[0], B: votes[1], NEITHER: votes[2] },
    // 30분을 더해서 처음 열었을 때 "13시간 남음"처럼 보이게 합니다.
    endsAt: now + (hoursLeft + 0.5) * HOUR,
  }));
}

// 예: 2027고민0013
export function toCaseNumber(id: number, now: number): string {
  return `${new Date(now).getFullYear()}고민${String(id).padStart(4, "0")}`;
}
