import { PORTRAIT_MEDIA, bgFocus, bgPortrait, type BgId } from './assets';
import type { CharacterId } from './characters';

/**
 * 배경 속 픽셀 인물 (계획서 105). 배경 그림에서 사람을 빼고 조각 그림으로 따로 얹는다.
 * 검사석 시점 증거 장면(E-*)은 법정(L-01)과 같은 배치: 왼쪽 뒤 재판장석 가운데에 재판장, 그 아래 서기석에 서기, 그 앞 증인석,
 * 맞은편 변호인석에 변호인(왼쪽)과 오지안(오른쪽) (#137).
 * 법정(L-01) 양쪽 책상은 앞뒤로 긴 I자로 서로 마주 보고, 인물은 바깥쪽에서 가운데를 향해 앉는다.
 * box = 조각 그림의 자리, 배경 그림 크기 대비 % [왼쪽, 위, 폭, 높이].
 */
export type PersonSprite = { who: CharacterId; box: [number, number, number, number] };

type ScenePeople = { landscape: PersonSprite[]; portrait?: PersonSprite[] };

export const SCENE_PEOPLE: Partial<Record<BgId, ScenePeople>> = {
  'L-01_court': {
    landscape: [
      { who: 'clerk', box: [47.19, 46.9, 5.42, 9.07] },
      { who: 'judge', box: [46.61, 36.26, 6.61, 10.64] },
      { who: 'prosecutor', box: [17.45, 51.62, 10.42, 22.39] },
      { who: 'defense', box: [75, 51.99, 4.79, 22.02] },
      { who: 'defendant', box: [79.79, 51.99, 8.23, 22.02] },
    ],
    portrait: [
      { who: 'clerk', box: [44.53, 39.53, 11.48, 7.06] },
      { who: 'judge', box: [44.31, 33.31, 11.8, 6.22] },
      { who: 'prosecutor', box: [7.97, 48.74, 18.07, 13.76] },
      { who: 'defense', box: [73.33, 47.25, 17, 12.56] },
      { who: 'defendant', box: [82.15, 51.14, 12.96, 11.6] },
    ],
  },
  'L-04_officer-desk': {
    landscape: [{ who: 'defendant', box: [52.14, 14.25, 8.23, 26.83] }],
  },
  'L-08_judge-notebook': {
    // 가로 배경 그림에 인물이 함께 그려져 있다
    landscape: [],
    portrait: [
      { who: 'defense', box: [2.34, 25.43, 42.83, 17.35] },
      { who: 'prosecutor', box: [54.73, 25.49, 43.15, 16.7] },
    ],
  },
  'L-09_verdict': {
    // 세로는 기록장(L-08) 조각을 배율 1.035·위로 72px 어긋나게 쓴다
    // 가로 배경 그림에 인물이 함께 그려져 있다
    landscape: [],
    portrait: [
      { who: 'defense', box: [1.15, 22.01, 44.33, 17.96] },
      { who: 'prosecutor', box: [55.37, 22.07, 44.63, 17.28] },
    ],
  },
  // 검사석 시점: 변호인·오지안은 책상 뒤에 나란히 앉아 한 조각 (#177)
  'E-02_statements': {
    landscape: [
      { who: 'judge', box: [10.16, 4.26, 5.21, 8.23] },
      { who: 'clerk', box: [9.58, 16.93, 8.39, 14.34] },
      { who: 'han-yura', box: [37.03, 15.54, 8.02, 12.67] },
      { who: 'defense', box: [56.51, 16.74, 14.17, 13.32] },
    ],
  },
  'E-05_sealed-statement': {
    landscape: [
      { who: 'judge', box: [18.44, 2.41, 4.53, 7.12] },
      { who: 'clerk', box: [18.96, 14.62, 5.63, 10.08] },
      { who: 'defense', box: [55, 12.49, 11.93, 11.47] },
    ],
  },
  'E-06_printed-capture': {
    landscape: [
      { who: 'judge', box: [10.16, 4.26, 5.21, 8.23] },
      { who: 'clerk', box: [6.93, 17.21, 18.13, 15.26] },
      { who: 'defense', box: [55.26, 16.65, 16.41, 17.85] },
    ],
  },
  'E-14_investigation-docs': {
    landscape: [
      { who: 'judge', box: [10.16, 4.26, 5.21, 8.23] },
      { who: 'clerk', box: [10.21, 16.65, 9.79, 16] },
      { who: 'defense', box: [56.51, 16.84, 15.36, 17.11] },
    ],
  },
};

/** 배경 그림 비율 (폭 / 높이). 가로 1672×941, 세로 941×1672 */
export const LANDSCAPE_RATIO = 1672 / 941;
export const PORTRAIT_RATIO = 941 / 1672;

const BASE = import.meta.env.BASE_URL;

export function personSrc(bg: BgId, who: CharacterId, portrait: boolean): string {
  return `${BASE}assets/people/${bg}${portrait ? '-portrait' : ''}__${who}.webp`;
}

export function peopleOf(bg: BgId, portrait: boolean): PersonSprite[] {
  const people = SCENE_PEOPLE[bg];
  if (!people) return [];
  return portrait ? (people.portrait ?? []) : people.landscape;
}

type Style = Record<string, string | number>;

/** 화면에 얹을 틀 하나 (SceneBackground 가 그린다). key = 어느 화면에서 보이는지 (index.css) */
export type PeopleFrame = {
  key: 'landscape' | 'portrait' | 'any';
  style: Style;
  people: { who: CharacterId; src: string; style: Style }[];
};

/**
 * 이 배경의 픽셀 인물 틀들. 가로 그림 틀 + (세로 전용 그림이 있으면) 세로 그림 틀.
 * 계산은 여기(별도 청크)에서 하고 SceneBackground 는 그리기만 한다 — 본편 번들 50KB 한도
 */
export function peopleFrames(bg: BgId): PeopleFrame[] {
  const people = SCENE_PEOPLE[bg];
  if (!people) return [];
  const portrait = bgPortrait(bg);
  const frame = (list: PersonSprite[], vertical: boolean, focus: string): PeopleFrame => {
    const [fx = '50', fy = '50'] = focus.split(' ');
    return {
      key: vertical ? 'portrait' : portrait ? 'landscape' : 'any',
      style: {
        '--ar': vertical ? PORTRAIT_RATIO : LANDSCAPE_RATIO,
        '--fx': parseFloat(fx) / 100,
        '--fy': parseFloat(fy) / 100,
      },
      people: list.map(({ who, box: [x, y, w, h] }) => ({
        who,
        src: personSrc(bg, who, vertical),
        style: { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` },
      })),
    };
  };
  const frames = [frame(people.landscape, false, bgFocus(bg))];
  if (portrait && people.portrait) frames.push(frame(people.portrait, true, portrait.focus));
  return frames;
}

/** 에필로그 기록 카드 사진(16:9, 그림과 같은 비율)에 얹을 가로 그림 조각. 자리 % 를 그대로 쓴다 */
export function cardPeople(bg: BgId): PeopleFrame['people'] {
  return peopleOf(bg, false).map(({ who, box: [x, y, w, h] }) => ({
    who,
    src: personSrc(bg, who, false),
    style: { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` },
  }));
}

/** 다음에 올 배경들의 조각 그림을 미리 받는다 (PlayScreen). 화면 방향은 지금 기준 */
export function preloadPeople(bgs: BgId[]): void {
  const vertical = window.matchMedia(PORTRAIT_MEDIA).matches;
  for (const bg of bgs) {
    const portrait = vertical && bgPortrait(bg) !== null;
    for (const { who } of peopleOf(bg, portrait)) new Image().src = personSrc(bg, who, portrait);
  }
}
