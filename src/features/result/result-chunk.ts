/**
 * 결과 화면 청크 (#115): 결과 화면·근거 펼치기·판정 계산·결과 API. 처음 화면에는 필요 없어 본편 번들에서 뺀다 (50KB 한도).
 * App 은 결과 화면으로 넘어가기 전에 이 청크와 결과 보기 데이터를 기다린다 (load.ts — 미리 받기도 거기서)
 */
import type { StoryState } from '@/engine/types';
import { fetchResult } from './api';
import { loadResultCopy } from './ResultScreen';
import { apiView, localView, type ResultView } from './view';

export { ResultScreen, loadResultCopy } from './ResultScreen';

/** 결과 API 를 먼저 부르고(#117), 없거나 실패하면 게임 안 계산 */
export async function resolveView(story: StoryState): Promise<ResultView> {
  const [copy, api] = await Promise.all([loadResultCopy(), fetchResult(story)]);
  return api ? apiView(api, story, copy) : localView(story, copy);
}
