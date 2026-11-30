/**
 * 결과 화면 청크 (#115): 결과 화면·근거 펼치기·판정 계산. 처음 화면에는 필요 없어 본편 번들에서 뺀다 (50KB 한도).
 * App 은 결과 화면으로 넘어가기 전에 이 청크와 결과 문구 청크를 기다린다 (load.ts — 미리 받기도 거기서)
 */
export { ResultScreen, loadResultCopy } from './ResultScreen';
export { analyze, resultId } from '@/engine/score';
