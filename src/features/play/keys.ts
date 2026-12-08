/**
 * 대사 단계의 PC 키 규칙. 순수 함수라 DOM 없이 테스트한다 (tests/features/play/keys.test.ts).
 *
 * - Space = 타자 효과 중이면 전부 표시, 아니면 다음 대사
 * - Enter·→ = 다음 대사
 * - ← = 이전 대사
 * - 대화창이 아닌 버튼(증거 칸, 기록장 엠블럼 …)에 포커스가 있으면 Enter·Space 는 그 버튼이 처리한다
 * - 입력칸에서는 아무 키도 가로채지 않는다
 * - Alt+← 같은 방향키 조합은 브라우저 단축키라 그대로 둔다
 */
export type KeyAction = 'next' | 'back' | 'press';

/** 키가 눌린 곳: 대화창(대사 넘김 버튼) / 다른 버튼 / 입력칸 / 그 밖 */
export type KeyTarget = 'panel' | 'button' | 'text' | 'other';

export type KeyPress = {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
};

/** 이 키로 할 일. null 이면 가로채지 않는다 (preventDefault 도 하지 않음) */
export function keyAction(e: KeyPress, target: KeyTarget): KeyAction | null {
  const arrow = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
  if (!arrow && e.key !== 'Enter' && e.key !== ' ') return null;
  if (target === 'text') return null;
  if (arrow) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
    return e.key === 'ArrowLeft' ? 'back' : 'next';
  }
  return target === 'button' ? null : e.key === ' ' ? 'press' : 'next';
}

/** 키 이벤트 대상 → KeyTarget. panel 은 대사 넘김 버튼(대화창·메신저·에필로그 카드) */
export function keyTargetOf(target: EventTarget | null, panel: Element | null): KeyTarget {
  if (!(target instanceof Element)) return 'other';
  if (target.closest('input, textarea')) return 'text';
  if (panel && panel.contains(target)) return 'panel';
  if (target.closest('button')) return 'button';
  return 'other';
}
