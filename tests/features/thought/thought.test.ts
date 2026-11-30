import { describe, expect, it } from 'vitest';
import { SCENES } from '@/data/scenes';
import { readFileSync } from 'node:fs';
import { isThoughtPrompt, needsConfirm } from '@/features/thought/thought';
import { handwritingText, writtenLines } from '@/features/thought/written';

const prompts = Object.values(SCENES).flatMap((scene) => scene?.prompts ?? []);

describe('생각 기록 질문', () => {
  it('데이터의 질문이 생각 기록 9개와 법정 질문 9개로 나뉜다', () => {
    expect(prompts.filter(isThoughtPrompt).map((p) => p.id)).toEqual([
      'Q0', 'M65', 'QM', 'QG', 'QJ', 'Q10-1', 'Q10-2', 'Q10-3', 'Q10-4',
    ]); // prettier-ignore
    expect(prompts.filter((p) => !isThoughtPrompt(p)).map((p) => p.id)).toEqual([
      'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9',
    ]); // prettier-ignore
  });

  it('판결(Q10-1)만 한 번 더 확정받는다', () => {
    expect(prompts.filter(needsConfirm).map((p) => p.id)).toEqual(['Q10-1']);
  });

  const byId = (id: string) => prompts.find((p) => p.id === id)!;

  it('공책에는 고른 보기 글자와 슬라이더 항목 이름·숫자를 적는다', () => {
    const q0 = byId('Q0');
    const [choice, slider] = q0.fields;
    if (choice.kind !== 'choice') throw new Error('Q0 첫 항목은 선택');
    const option = choice.options[1];
    expect(
      writtenLines(q0, { [choice.target]: option.value ?? option.key, [slider.target]: 72 }),
    ).toEqual([option.label.replaceAll('**', ''), '현재 판단에 대한 확신 72']);
  });

  it('판결은 유죄·무죄와 대본의 판결 대사를 적는다', () => {
    expect(writtenLines(byId('Q10-1'), { verdict: 'GUILTY' })).toEqual([
      '유죄',
      '피고인 오지안의 살인 공모 혐의를 유죄로 판단합니다.',
    ]);
  });

  it('손글씨 폰트에 적힐 수 있는 글자가 모두 들어 있다 (보기를 바꾸면 scripts/subset-handwriting.mjs)', () => {
    const kept = readFileSync('scripts/handwriting-chars.txt', 'utf8');
    const missing = [...handwritingText(prompts)].filter((ch) => !kept.includes(ch));
    expect(missing).toEqual([]);
  });
});
