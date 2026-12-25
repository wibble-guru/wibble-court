import type { SceneId } from '@/engine/types';

// Only completed hearings can add evidence to the permanent record.
export function timeline(visited: readonly SceneId[]) {
  const events: [SceneId, string, string][] = [
    ['F60', '21:54', '오지안이 민태성에게 17층에서 기다려 달라고 문자함'],
    ['E50', '21:58', '오지안이 익명 메시지를 받음'],
    ['E50', '22:00', '오지안이 “그 사람은 건드리지 마”라고 답함'],
    ['P00', '22:08', '오지안이 경찰서에서 자백함'],
    ['C30', '22:12', '경찰이 민태성의 번호로 전화함. 받은 사람은 미확인'],
    ['P00', '22:20', '민태성이 17층에서 숨진 채 발견됨'],
  ];
  return events.filter(([scene]) => visited.includes(scene));
}
