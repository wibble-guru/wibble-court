import { PORTRAIT_MEDIA, bgFocus, bgPortrait, type BgId } from './assets';
import type { CharacterId } from './characters';

/**
 * 배경 속 픽셀 인물 (계획서 105). 배경 그림에서 사람을 빼고 조각 그림으로 따로 얹는다.
 * 검사석 시점 증거 장면(E-*)은 법정(L-01)과 같은 배치: 왼쪽 뒤 재판장석(빈자리) 아래 서기석에 서기, 그 앞 증인석,
 * 맞은편 변호인석에 변호인(왼쪽)과 오지안(오른쪽) (#137).
 * box = 조각 그림의 자리, 배경 그림 크기 대비 % [왼쪽, 위, 폭, 높이].
 */
export type PersonSprite = { who: CharacterId; box: [number, number, number, number] };

type ScenePeople = { landscape: PersonSprite[]; portrait?: PersonSprite[] };

export const SCENE_PEOPLE: Partial<Record<BgId, ScenePeople>> = {
  'L-01_court': {
    landscape: [
      { who: 'clerk', box: [47.19, 46.9, 5.42, 9.07] },
      { who: 'judge', box: [46.61, 36.26, 6.61, 10.64] },
      { who: 'prosecutor', box: [20.47, 51.62, 9.06, 14.43] },
      { who: 'defense', box: [67.45, 51.34, 11.3, 17.11] },
      { who: 'defendant', box: [78.75, 51.34, 9.79, 17.58] },
    ],
    portrait: [
      { who: 'clerk', box: [44.53, 39.53, 11.48, 7.06] },
      { who: 'judge', box: [44.31, 33.31, 11.8, 6.22] },
      { who: 'prosecutor', box: [15.09, 45.45, 19.02, 10.35] },
      { who: 'defense', box: [67.48, 46.83, 12.65, 8.67] },
      { who: 'defendant', box: [80.13, 46.83, 11.26, 9.39] },
    ],
  },
  'L-04_officer-desk': {
    landscape: [{ who: 'defendant', box: [52.03, 12.75, 8.07, 28.16] }],
  },
  'L-08_judge-notebook': {
    landscape: [
      { who: 'defendant', box: [16.2, 17.95, 10.36, 18.41] },
      { who: 'defense', box: [26.32, 19.13, 5.38, 12.22] },
      { who: 'prosecutor', box: [74.43, 15.63, 7.19, 16.28] },
    ],
    portrait: [
      { who: 'defendant', box: [12.43, 25.01, 18.17, 10.23] },
      { who: 'defense', box: [26.57, 25.73, 9.03, 7.06] },
      { who: 'prosecutor', box: [70.56, 23.22, 10.31, 9.93] },
    ],
  },
  'L-09_verdict': {
    landscape: [
      { who: 'defendant', box: [15.73, 17.76, 11.25, 19.98] },
      { who: 'defense', box: [26.61, 19.13, 5.98, 13.28] },
      { who: 'prosecutor', box: [74.74, 14.06, 12.19, 22.76] },
    ],
    portrait: [
      { who: 'defendant', box: [10.95, 21.36, 20.09, 11.31] },
      { who: 'defense', box: [26.57, 22.14, 9.56, 7.78] },
      { who: 'prosecutor', box: [71.63, 19.15, 10.31, 10.83] },
    ],
  },
  'E-02_statements': {
    landscape: [
      { who: 'clerk', box: [10.36, 16.56, 7.86, 15.26] },
      { who: 'han-yura', box: [37.08, 14.35, 7.18, 13.07] },
      { who: 'defense', box: [56.52, 16.47, 6.58, 13.07] },
      { who: 'defendant', box: [61.25, 15.17, 10.63, 18.87] },
    ],
  },
  'E-05_sealed-statement': {
    landscape: [
      { who: 'clerk', box: [18.75, 13.78, 6.04, 11.19] },
      { who: 'defense', box: [55.38, 12.65, 5.2, 10.41] },
      { who: 'defendant', box: [59.11, 11.56, 8.49, 15.08] },
    ],
  },
  'E-06_printed-capture': {
    landscape: [
      { who: 'clerk', box: [9.01, 16.47, 15.05, 14.99] },
      { who: 'defense', box: [57.3, 16.58, 6.7, 12.54] },
      { who: 'defendant', box: [62.4, 15.26, 10.21, 18.13] },
    ],
  },
  'E-14_investigation-docs': {
    landscape: [
      { who: 'clerk', box: [11.35, 16.65, 7.55, 14.99] },
      { who: 'defense', box: [56.52, 16.47, 6.58, 13.07] },
      { who: 'defendant', box: [61.25, 15.17, 10.63, 18.87] },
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
