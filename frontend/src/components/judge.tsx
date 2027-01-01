import Image from "next/image";

// 두 AI 재판관의 이름과 그림입니다.
export const judges = {
  A: {
    name: "한책임",
    motto: "A · 책임이 먼저",
    image: "/judge-a.svg",
    textColor: "text-side-a-text",
  },
  B: {
    name: "유사정",
    motto: "B · 사정이 먼저",
    image: "/judge-b.svg",
    textColor: "text-side-b-text",
  },
};

export function JudgeImage({
  side,
  width,
}: {
  side: "A" | "B";
  width: number;
}) {
  return (
    <Image
      src={judges[side].image}
      alt=""
      width={width}
      height={width * 0.8}
      className="shrink-0"
    />
  );
}
