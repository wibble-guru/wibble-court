import type * as Chunk from './result-chunk';

/** 결과 화면 청크 (result-chunk.ts). 한 번만 요청한다 — J100 에서 미리 받기 시작 (PlayScreen) */
export type ResultChunk = typeof Chunk;

let request: Promise<ResultChunk> | null = null;

/** 결과 화면 청크 + 결과 문구 청크를 받는다 */
export function loadResult(): Promise<ResultChunk> {
  request ??= import('./result-chunk').then(async (chunk) => {
    await chunk.loadResultCopy();
    return chunk;
  });
  return request;
}
