import { describe, expect, it } from 'vitest';
import { keyAction, type KeyPress, type KeyTarget } from '@/features/play/keys';

function press(key: string, mods: Partial<KeyPress> = {}): KeyPress {
  return { key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods };
}

describe('keyAction: 대사 단계 PC 키', () => {
  it('대화창에서 스페이스바는 대사 누름으로 처리한다', () => {
    expect(keyAction(press(' '), 'panel')).toBe('press');
    expect(keyAction(press(' '), 'other')).toBe('press');
  });

  it('대화창에서 Enter·→ 는 다음 대사', () => {
    for (const key of ['Enter', 'ArrowRight']) {
      expect(keyAction(press(key), 'panel')).toBe('next');
      expect(keyAction(press(key), 'other')).toBe('next');
    }
  });

  it('← 는 이전 대사', () => {
    expect(keyAction(press('ArrowLeft'), 'panel')).toBe('back');
    expect(keyAction(press('ArrowLeft'), 'other')).toBe('back');
  });

  it('다른 버튼에 포커스가 있으면 Enter·Space 는 그 버튼에 맡기고, 방향키는 그대로 넘김', () => {
    expect(keyAction(press('Enter'), 'button')).toBeNull();
    expect(keyAction(press(' '), 'button')).toBeNull();
    expect(keyAction(press('ArrowRight'), 'button')).toBe('next');
    expect(keyAction(press('ArrowLeft'), 'button')).toBe('back');
  });

  it('입력칸에서는 아무것도 가로채지 않는다', () => {
    for (const key of ['Enter', ' ', 'ArrowRight', 'ArrowLeft']) {
      expect(keyAction(press(key), 'text')).toBeNull();
    }
  });

  it('방향키 조합(Alt+← 등)은 브라우저 단축키라 그대로 둔다', () => {
    const mods: Partial<KeyPress>[] = [
      { altKey: true },
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
    ];
    for (const m of mods) {
      expect(keyAction(press('ArrowLeft', m), 'panel')).toBeNull();
      expect(keyAction(press('ArrowRight', m), 'panel')).toBeNull();
    }
  });

  it('그 밖의 키는 무시', () => {
    const targets: KeyTarget[] = ['panel', 'button', 'text', 'other'];
    for (const t of targets) {
      for (const key of ['a', 'Escape', 'Tab', 'ArrowUp', 'Spacebar']) {
        expect(keyAction(press(key), t)).toBeNull();
      }
    }
  });
});
