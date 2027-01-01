import { judges } from "@/lib/judges";

export function JudgeImage({
  side,
  width,
}: {
  side: "A" | "B";
  width: number;
}) {
  return (
    <img
      src={judges[side].image}
      alt=""
      width={width}
      height={width * 0.8}
      className="shrink-0"
    />
  );
}
