import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribe = (listener: () => void) => onlineManager.subscribe(listener);

// 인터넷에 연결돼 있는지 봅니다. 다시 연결되면 못 받은 데이터는 저절로 받아 옵니다.
export const useOnline = () =>
  useSyncExternalStore(subscribe, () => onlineManager.isOnline());
