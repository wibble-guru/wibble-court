import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bgPortrait, type BgId } from '@/data/assets';
import { CHARACTER_IDS } from '@/data/characters';
import { SCENE_PEOPLE, cardPeople, peopleOf, personSrc } from '@/data/scene-people';

const entries = Object.entries(SCENE_PEOPLE) as [BgId, NonNullable<(typeof SCENE_PEOPLE)[BgId]>][];

describe('배경 속 픽셀 인물', () => {
  it('조각 그림 파일이 모두 있다', () => {
    for (const [bg, people] of entries) {
      for (const portrait of [false, true]) {
        if (portrait && !people.portrait) continue;
        for (const { who } of peopleOf(bg, portrait)) {
          const file = `public/assets/people/${personSrc(bg, who, portrait).split('/').pop()}`;
          expect(existsSync(file), file).toBe(true);
        }
      }
    }
  });

  it('인물 id 가 맞고 한 배경에 같은 사람은 한 번만', () => {
    for (const [bg, people] of entries) {
      for (const list of [people.landscape, people.portrait ?? []]) {
        const ids = list.map((p) => p.who);
        expect(new Set(ids).size, bg).toBe(ids.length);
        for (const id of ids) expect(CHARACTER_IDS, `${bg}: ${id}`).toContain(id);
      }
    }
  });

  it('자리는 그림 안에 있다', () => {
    for (const [bg, people] of entries) {
      for (const { who, box } of [...people.landscape, ...(people.portrait ?? [])]) {
        const [x, y, w, h] = box;
        expect(
          x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 100 && y + h <= 100,
          `${bg}: ${who}`,
        ).toBe(true);
      }
    }
  });

  it('세로 조각은 세로 전용 그림이 있는 배경에만', () => {
    for (const [bg, people] of entries) {
      if (people.portrait) expect(bgPortrait(bg), bg).not.toBeNull();
    }
  });

  it('에필로그 경찰서 카드(L-04)에 오지안 조각을 얹는다', () => {
    expect(cardPeople('L-04_officer-desk')).toEqual([
      expect.objectContaining({
        who: 'defendant',
        style: expect.objectContaining({ left: '52.03%' }),
      }),
    ]);
  });
});
