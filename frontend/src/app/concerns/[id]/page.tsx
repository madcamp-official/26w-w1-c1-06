import { ConcernDetail } from "@/components/concern-detail";

// 고민 상세 화면 (주소: /concerns/13 처럼 고민 번호가 들어갑니다)
export default async function ConcernPage({
  params,
}: PageProps<"/concerns/[id]">) {
  const { id } = await params;

  return <ConcernDetail id={Number(id)} />;
}
