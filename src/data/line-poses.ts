/**
 * 대사 상황에 맞는 인물 포즈 (계획서 71). 장면별로 대본 줄 순서대로 한 글자씩:
 * 숫자 = 그 줄 발언자의 포즈 번호(0 기본, 1~9 포즈 그림 — 인물마다 있는 번호만), '.' = 연출이거나 그림 없는 발언자.
 * 포즈 번호 뜻은 pose-names.ts (확인용, 번들에 안 들어감). line-poses.test 가 줄 수·발언자와 맞는지 확인한다.
 */
import type { SceneId } from '@/engine/types';
import { portraitOf, portraitSrc } from './characters';
import { SCENES } from './scenes';

export const LINE_POSES: Partial<Record<SceneId, string>> = {
  P00: '.11733',
  A10: '.87143',
  'A11-A': '1.8.1.44',
  'A11-B': '1.22',
  'A11-C': '526',
  B20: '.32166',
  'B21-A': '1243245',
  'B21-B': '1241',
  'B21-C': '12331',
  C30: '.7.....43',
  'C31-A': '1246',
  'C31-B': '2623',
  'C31-C': '722',
  D40: '324.236',
  'D41-A': '33122.',
  'D41-B': '1132.',
  'D41-C': '1366',
  E50: '.7.1446',
  'E51-A': '121',
  'E51-B': '32342',
  'E51-C': '136.',
  F60: '.712213',
  'F61-A': '451',
  'F61-B': '4366',
  'F61-C': '145',
  G70: '.7155134',
  'G71-A': '3641',
  'G71-B': '1325',
  'G71-C': '350',
  H80: '.112',
  'H81-A': '173',
  'H81-B': '4156',
  'H81-C': '273',
  I90: '.4',
  'I91-A': '4126',
  'I91-B': '4175',
  'I91-C': '4234',
  J100: '.1444333523336661',
  'GUILTY-A': '1422..',
  'GUILTY-B': '1.52..',
  'GUILTY-C': '1454..',
  'NOTGUILTY-A': '1563..',
  'NOTGUILTY-B': '1.53..',
  'NOTGUILTY-C': '1562..',
};

/** 이 장면 이 줄(대본 줄 번호)의 포즈. 표에 없으면 0(기본) */
export function poseAt(scene: SceneId, index: number): number {
  const c = LINE_POSES[scene]?.[index];
  return c && c !== '.' ? Number(c) : 0;
}

/** 이 장면에서 쓰는 포즈 그림 주소 (미리 받기용, 기본 그림 제외, 중복 없음) */
export function poseSrcsIn(scene: SceneId): string[] {
  const row = LINE_POSES[scene];
  const lines = SCENES[scene]?.lines;
  if (!row || !lines) return [];
  const srcs = new Set<string>();
  lines.forEach((line, i) => {
    const pose = Number(row[i]);
    const portrait = line.kind === 'direction' ? null : portraitOf(line.speaker);
    if (portrait && pose > 0) srcs.add(portraitSrc(portrait.id, pose));
  });
  return [...srcs];
}
