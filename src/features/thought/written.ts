import type { AnswerInput } from '@/engine/engine';
import type { Prompt } from '@/engine/types';
import { isThoughtPrompt } from './thought';

/* 공책에 적기 (#109). 생각 기록 청크(ThoughtRecord)에서만 쓴다 — 본편이 부르는 thought.ts 와 나눠 본편 번들을 늘리지 않는다 */

/** 강조 표시(`**`)를 뺀 글자 (공책에는 손글씨로 그대로 적는다) */
const plain = (text: string) => text.replaceAll('**', '');

/** 슬라이더 항목 이름에서 범위 표시(`0~100`)를 뺀다. 이름이 없으면(Q10-2 확신도) `확신` */
const sliderName = (label?: string) => (label ? plain(label).replace(/\s*0~100$/, '') : '확신');

/**
 * 공책에 적을 줄 (#109). 새 문구 없이 고른 답만:
 * 선택 = 고른 보기 글자 (판결은 대본의 판결 대사를 한 줄 더), 슬라이더 = 항목 이름 + 숫자 (`현재 판단에 대한 확신 50`)
 */
export function writtenLines(prompt: Prompt, input: AnswerInput): string[] {
  return prompt.fields.flatMap((field) => {
    const value = input[field.target];
    if (value === undefined) return [];
    if (field.kind === 'slider') return [`${sliderName(field.label)} ${value}`];
    const option = field.options.find((o) => (o.value ?? o.key) === value);
    if (!option) return [];
    return [plain(option.label), ...(option.judgeLine ? [plain(option.judgeLine)] : [])];
  });
}

/** 손글씨 폰트에 남길 글자: 생각 기록에서 적힐 수 있는 모든 글자 (scripts/subset-handwriting.mjs) */
export function handwritingText(prompts: Prompt[]): string {
  const text = prompts
    .filter(isThoughtPrompt)
    .flatMap((p) =>
      p.fields.flatMap((f) =>
        f.kind === 'slider'
          ? [sliderName(f.label), '0123456789']
          : f.options.flatMap((o) => [o.label, o.judgeLine ?? '']),
      ),
    )
    .map(plain)
    .join('');
  return [...new Set(text)].sort().join('');
}
