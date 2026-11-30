import { PORTRAIT_MEDIA, bgFocus, bgPortrait, type BgId } from './assets';
import type { CharacterId } from './characters';

/**
 * 배경 속 픽셀 인물 (계획서 105). 배경 그림에서 사람을 빼고 조각 그림으로 따로 얹는다.
 * 검사석 시점 증거 장면(E-*)은 법정(L-01)과 같게 변호인이 왼쪽, 오지안이 오른쪽.
 * box = 조각 그림의 자리, 배경 그림 크기 대비 % [왼쪽, 위, 폭, 높이].
 */
export type PersonSprite = { who: CharacterId; box: [number, number, number, number] };

type ScenePeople = { landscape: PersonSprite[]; portrait?: PersonSprite[] };

export const SCENE_PEOPLE: Partial<Record<BgId, ScenePeople>> = {
  'L-01_court': {
    landscape: [
      { who: 'judge', box: [45.75, 32.94, 8.37, 13.81] },
      { who: 'clerk', box: [46.95, 47.82, 7.48, 12.54] },
      { who: 'prosecutor', box: [19.44, 50.8, 7.18, 12.75] },
      { who: 'defense', box: [71.77, 51.54, 6.88, 12.22] },
      { who: 'defendant', box: [80.14, 50.8, 6.88, 12.96] },
    ],
    portrait: [
      { who: 'judge', box: [43.04, 31.4, 13.81, 8.19] },
      { who: 'clerk', box: [44.63, 41.57, 11.16, 7.36] },
      { who: 'prosecutor', box: [15.41, 45.45, 13.28, 8.37] },
      { who: 'defense', box: [70.14, 46.95, 11.16, 7.18] },
      { who: 'defendant', box: [81.3, 46.65, 10.63, 7.48] },
    ],
  },
  'L-04_officer-desk': {
    landscape: [{ who: 'defendant', box: [52.03, 12.75, 8.07, 28.16] }],
  },
  'L-08_judge-notebook': {
    landscape: [
      { who: 'defendant', box: [17.94, 19.13, 6.88, 12.22] },
      { who: 'defense', box: [26.32, 19.13, 5.38, 12.22] },
      { who: 'prosecutor', box: [74.76, 19.66, 6.58, 11.69] },
    ],
    portrait: [
      { who: 'defendant', box: [16.47, 25.73, 10.1, 7.06] },
      { who: 'defense', box: [26.57, 25.73, 9.03, 7.06] },
      { who: 'prosecutor', box: [71.2, 25.73, 9.03, 7.06] },
    ],
  },
  'L-09_verdict': {
    landscape: [
      { who: 'defendant', box: [17.64, 19.13, 7.48, 13.81] },
      { who: 'defense', box: [26.61, 19.13, 5.98, 13.28] },
      { who: 'prosecutor', box: [75.06, 18.6, 6.28, 13.28] },
    ],
    portrait: [
      { who: 'defendant', box: [15.41, 22.14, 11.16, 7.78] },
      { who: 'defense', box: [26.57, 22.14, 9.56, 7.78] },
      { who: 'prosecutor', box: [72.26, 21.84, 9.03, 7.78] },
    ],
  },
  'E-02_statements': {
    landscape: [
      { who: 'han-yura', box: [33.49, 5.84, 7.78, 19.66] },
      { who: 'defendant', box: [56.52, 9.56, 6.28, 16.47] },
      { who: 'defense', box: [49.94, 9.03, 6.28, 17.0] },
    ],
  },
  'E-05_sealed-statement': {
    landscape: [
      { who: 'defendant', box: [55.62, 9.56, 5.08, 10.84] },
      { who: 'defense', box: [49.94, 9.35, 5.68, 11.05] },
    ],
  },
  'E-06_printed-capture': {
    landscape: [
      { who: 'defendant', box: [56.82, 12.22, 5.68, 12.75] },
      { who: 'defense', box: [49.04, 11.69, 5.98, 13.28] },
    ],
  },
  'E-14_investigation-docs': {
    landscape: [
      { who: 'defendant', box: [55.8, 12.22, 6.7, 13.28] },
      { who: 'defense', box: [49.52, 12.22, 5.8, 13.28] },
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
