"use client";

import { useSyncExternalStore } from "react";
import styles from "./LastViewedBadge.module.scss";

const STORAGE_KEY = "lastViewedPost";
// 같은 탭에서는 storage 이벤트가 오지 않으므로 저장할 때 직접 알린다.
const CHANGE_EVENT = "last-viewed-post-change";

function readLastViewedPost() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function saveLastViewedPost(slug: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, slug);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export default function LastViewedBadge({ slug, className }: { slug: string; className?: string }) {
  // 서버 렌더링과 첫 hydration 에서는 null 이라 표시하지 않는다.
  const lastViewed = useSyncExternalStore(subscribe, readLastViewedPost, () => null);
  if (lastViewed !== slug) return null;

  return <span className={`${styles.badge} ${className ?? ""}`}>방금 열어본 페이지</span>;
}
