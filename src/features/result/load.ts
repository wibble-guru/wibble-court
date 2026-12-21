import type { StoryState } from '@/engine/types';
import type * as Chunk from './result-chunk';
import type { ResultView } from './view';

/** 결과 화면 청크 (result-chunk.ts). 한 번만 요청한다 — J100 에서 미리 받기 시작 (PlayScreen) */
export type ResultChunk = typeof Chunk;
export type { ResultView };

let request: Promise<ResultChunk> | null = null;

/** 결과 화면 청크 + 결과 문구 청크를 받는다 */
export function loadResult(): Promise<ResultChunk> {
  request ??= import('./result-chunk').then(async (chunk) => {
    await chunk.loadResultCopy();
    return chunk;
  });
  return request;
}

/** 판(playId)마다 한 번만 계산·요청한다 — 결과 화면, 판정서 저장, 진실 공개 뒤 다시 보기가 같은 결과를 쓴다 (#117) */
const views = new Map<string, Promise<ResultView>>();

export function loadView(story: StoryState): Promise<ResultView> {
  const cached = story.playId ? views.get(story.playId) : undefined;
  if (cached) return cached;
  const view = loadResult().then((chunk) => chunk.resolveView(story));
  if (story.playId) views.set(story.playId, view);
  return view;
}
