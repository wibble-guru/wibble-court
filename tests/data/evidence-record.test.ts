import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { EvidenceId, SceneId } from '@/engine/types';
import { EVIDENCE } from '@/data/evidence';
import { EVIDENCE_OBJECTS } from '@/data/assets';
import {
  OBJECT_OF,
  PHONE_OWNER,
  RECORDS,
  chatSides,
  phoneSpeaker,
  recordLines,
} from '@/data/evidence-record';
import { SCENES } from '@/data/scenes';

describe('증거 기록', () => {
  it('모든 증거에 기록이 있고, 참조한 줄이 모두 대본에 있다', () => {
    for (const id of Object.keys(EVIDENCE) as EvidenceId[]) {
      const { refs } = RECORDS[id];
      expect(refs.length, id).toBeGreaterThan(0);
      for (const [scene, index] of refs) {
        const line = SCENES[scene]?.lines[index];
        expect(line, `${id} ${scene}[${index}]`).toBeDefined();
        // 조건부 대사는 쓰지 않는다 (경로에 따라 안 나왔을 수 있음)
        expect(line!.when, `${id} ${scene}[${index}]`).toBeUndefined();
      }
    }
  });

  it('연출 줄은 통화가 끊긴 침묵 하나만', () => {
    const directions = Object.values(RECORDS).flatMap(({ refs }) =>
      refs.filter(([scene, index]) => SCENES[scene]!.lines[index]!.kind === 'direction'),
    );
    expect(directions).toEqual([['C30', 6]]);
    expect(SCENES.C30!.lines[6]!.text).toContain('2초간 침묵');
  });

  it('지나온 장면의 줄만, 지금 장면은 지금 줄까지만', () => {
    // 제한 공개(A11-B)를 고른 경로: 전체 공개(A11-A) 줄은 안 보인다
    const restricted = recordLines('confession-audio', ['P00', 'A10', 'A11-B'], null);
    expect(restricted.map((l) => l.speaker)).toEqual([
      '녹음 속 오지안',
      '녹음 속 경찰관',
      '오지안',
    ]);
    // A10 에서 녹음이 아직 안 나왔을 때
    expect(recordLines('confession-audio', ['P00'], { sceneId: 'A10', upTo: 1 })).toEqual([]);
    expect(recordLines('confession-audio', ['P00'], { sceneId: 'A10', upTo: 2 })).toHaveLength(1);
    // 지금 장면이 visited 에 같이 들어와도 지금 줄까지만
    expect(recordLines('call-2212', ['P00', 'C30'], { sceneId: 'C30', upTo: 1 })).toEqual([]);
  });

  it('모든 증거가 물건 위에 보이고, 물건 그림이 있다', () => {
    for (const id of Object.keys(EVIDENCE) as EvidenceId[]) {
      expect(EVIDENCE_OBJECTS[OBJECT_OF[id]], id).toBeDefined();
    }
    for (const object of Object.keys(EVIDENCE_OBJECTS)) {
      expect(existsSync(`public/assets/evidence/${object}.webp`), object).toBe(true);
    }
  });

  it('휴대폰 말풍선: 첫 화자(녹음 속 표기 포함)는 오른쪽, 상대와 연출은 왼쪽', () => {
    expect(
      chatSides([
        { speaker: '녹음 속 강도현', text: 'a' },
        { speaker: '상대 음성', text: 'b' },
        { speaker: '강도현', text: 'c' },
        { speaker: '', text: '연출: d', kind: 'direction' },
      ]),
    ).toEqual([true, false, true, false]);
  });

  it('휴대폰 주인이 정해진 기록은 주인을 오른쪽에 둔다 (익명 메시지 = 오지안)', () => {
    const lines = recordLines('anon-messages', Object.keys(SCENES) as SceneId[], null);
    const sides = chatSides(lines, PHONE_OWNER['anon-messages']);
    lines.forEach((l, i) => {
      if (l.kind !== 'direction') expect(sides[i], l.speaker).toBe(l.speaker.includes('오지안'));
    });
    expect(sides).toContain(true);
  });

  it('휴대폰 화자 표시는 "화면 /" 를 빼고 끝 시각을 따로 둔다', () => {
    expect(phoneSpeaker('화면 / 오지안, 22:00')).toEqual({ who: '오지안', time: '22:00' });
    expect(phoneSpeaker('화면 / 발신자 불명')).toEqual({ who: '발신자 불명', time: null });
    expect(phoneSpeaker('녹음 속 강도현')).toEqual({ who: '녹음 속 강도현', time: null });
  });
});
