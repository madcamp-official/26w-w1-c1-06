import { useParams } from "react-router";
import { ConcernDetail } from "@/components/concern-detail";

// 고민 상세 화면 (주소: /concerns/13 처럼 고민 번호가 들어갑니다)
export function ConcernPage() {
  const { id } = useParams();

  // key가 바뀌면 화면을 새로 만듭니다. 다른 고민으로 옮길 때 고르던 선택지가 남지 않습니다.
  return <ConcernDetail key={id} id={Number(id)} />;
}
