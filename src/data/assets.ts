import { CHARACTER_IDS, portraitSrc } from './characters';

/**
 * 에셋 목록. 원본은 raw-assets/ → `pnpm images` → public/assets/ (WebP).
 * 배경은 큰 버전(원본 1672px) + `@1280` 두 벌이 있다.
 */

export type BgId =
  | 'T-02_clock'
  | 'T-00_title'
  | 'L-01_court'
  | 'R-01_recorder'
  | 'E-02_statements'
  | 'L-06_corridor'
  | 'L-04_officer-desk'
  | 'R-02_call-phone'
  | 'E-04_email-draft'
  | 'E-05_sealed-statement'
  | 'E-06_printed-capture'
  | 'E-14_investigation-docs'
  | 'L-08_judge-notebook'
  | 'E-09_found-2220'
  | 'L-09_verdict';

/** 타이틀 화면 배경 (index.html 에서 preload) */
export const TITLE_BG: BgId = 'T-02_clock';
/** 시작 후 첫 장면 P00 배경 — 시작할 때 이것만은 꼭 받은 뒤 전환한다 */
export const FIRST_SCENE_BG: BgId = 'L-01_court';

/**
 * 타이틀을 보는 동안 뒤에서 미리 받을 배경 (첫 장면이 맨 앞). 본편 배경만 — scene-bg.test 가 장면 표와 같은지 확인.
 * 결과 이후 진실 공개에만 쓰는 배경은 여기·BgId 에 두지 않는다 (본편 번들에 이름도 남기지 않게, 6단계에서 별도 청크)
 */
export const PRELOAD_BGS: BgId[] = [
  FIRST_SCENE_BG,
  'R-01_recorder',
  'E-02_statements',
  'L-06_corridor',
  'L-04_officer-desk',
  'R-02_call-phone',
  'E-04_email-draft',
  'E-05_sealed-statement',
  'E-06_printed-capture',
  'E-14_investigation-docs',
  'L-08_judge-notebook',
  'E-09_found-2220',
  'L-09_verdict',
];

const BASE = import.meta.env.BASE_URL;

/** 배경 큰 버전의 실제 폭 (원본이 1672px 라 1920 으로 키우지 않음) */
const LARGE_WIDTH = 1672;

/** 화면을 cover 로 채울 때 필요한 표시 폭: 16:9 보다 넓으면 화면 폭, 아니면 높이 × 16/9 */
export const BG_SIZES = '(min-aspect-ratio: 16/9) 100vw, 177.78vh';

export function bgSrcSet(id: BgId): string {
  return `${BASE}assets/bg/${id}@1280.webp 1280w, ${BASE}assets/bg/${id}.webp ${LARGE_WIDTH}w`;
}

/** 잘릴 때 남길 중심. 그림마다 인물·물건 위치가 달라 필요한 것만 적는다 */
const FOCUS: Partial<Record<BgId, string>> = {
  'T-00_title': '30% 50%', // 왼쪽의 인물 뒷모습
};

export function bgFocus(id: BgId): string {
  return FOCUS[id] ?? '50% 50%';
}

/**
 * 모바일 세로 화면 전용 그림 (`<id>-portrait.webp`, 9:16). 있는 배경만 적는다.
 * 가로 그림을 세로로 자르면 인물이 빠지는 장면을 위해 따로 그린 것. 값은 세로 그림에서 남길 중심.
 */
const PORTRAIT: Partial<Record<BgId, string>> = {
  'T-00_title': '45% 50%', // 주인공(왼쪽)과 경찰관(오른쪽)이 둘 다 보이게
  'L-01_court': '50% 50%', // 검사·재판장·법원 직원·변호인·오지안이 다 들어오게 책상을 가운데로 모은 그림
  'L-08_judge-notebook': '50% 50%', // 흐린 뒷배경의 양쪽 책상 세 사람
  'L-09_verdict': '50% 50%',
};

/** 세로 그림으로 바꾸는 화면 조건. title.css 의 세로 레이아웃과 같은 기준 */
export const PORTRAIT_MEDIA = '(max-aspect-ratio: 4/5)';

export function bgPortrait(id: BgId): { src: string; focus: string } | null {
  const focus = PORTRAIT[id];
  return focus ? { src: `${BASE}assets/bg/${id}-portrait.webp`, focus } : null;
}

/** 증거 아이콘 (노션 증거물 아이템 시트에서 잘라 낸 픽셀 그림, 96px) — data/evidence.ts 가 증거 id 와 잇는다 */
export type IconId =
  | 'I-01_recorder'
  | 'I-02_statement'
  | 'I-03_call-phone'
  | 'I-04_voice-analysis'
  | 'I-05_laptop'
  | 'I-06_timeline'
  | 'I-07_sealed-envelope'
  | 'I-08_anon-phone'
  | 'I-09_usb'
  | 'I-10_message-phone';

export const iconSrc = (id: IconId) => `${BASE}assets/icons/${id}.webp`;

const ICON_IDS: IconId[] = [
  'I-01_recorder',
  'I-02_statement',
  'I-03_call-phone',
  'I-04_voice-analysis',
  'I-05_laptop',
  'I-06_timeline',
  'I-07_sealed-envelope',
  'I-08_anon-phone',
  'I-09_usb',
  'I-10_message-phone',
];

/**
 * 증거 모달에서 기록을 얹는 물건 그림 (계획서 153, imggen). 배경은 투명.
 * screen = 글이 들어갈 화면·종이 부분, 그림 크기 대비 % [위, 오른쪽, 아래, 왼쪽]
 * stretch = 가로로 넓혀 보일 때 늘리는 두 띠 [a, b, c, d] (그림 x px). [a, b]·[c, d] 만 늘리고
 *   양 끝과 가운데 [b, c](종이 클립·폰 노치)는 비율을 지킨다. 보이는 폭은 CSS --obj-w (evidence.css)
 */
export type EvidenceObject = 'recorder' | 'phone' | 'laptop' | 'paper';

export type EvidenceObjectSpec = {
  w: number;
  h: number;
  screen: [number, number, number, number];
  stretch?: [number, number, number, number];
};

export const EVIDENCE_OBJECTS: Record<EvidenceObject, EvidenceObjectSpec> = {
  recorder: { w: 505, h: 1000, screen: [9.59, 8.74, 30.92, 8.74] },
  // 화면 칸이 그림의 노치까지 덮는다 — 노치는 그리지 않는다
  phone: { w: 475, h: 1000, screen: [3, 8, 3.3, 8], stretch: [60, 80, 395, 415] },
  laptop: { w: 1200, h: 917, screen: [5.48, 12.86, 40.34, 12.86] },
  // 종이: 클립 아래 여백. 클립(x 232~418)은 가운데 구간에
  paper: { w: 647, h: 1000, screen: [24, 15, 10, 18], stretch: [200, 228, 422, 450] },
};

/**
 * 물건 틀에 넣을 CSS 변수. 길이는 모두 "그림 높이 = 1000" 기준 수로 바꿔 넣고 CSS 가 0.1cqh 를 곱한다
 * (폭을 늘려도 테두리·여백이 높이에 맞춰 그대로 있게).
 */
export function evidenceObjectVars(id: EvidenceObject): Record<string, string | number> {
  const { w, h, screen, stretch } = EVIDENCE_OBJECTS[id];
  const k = 1000 / h;
  const iw = w * k;
  const [t, r, b, l] = screen;
  const vars: Record<string, string | number> = {
    '--obj-iw': iw,
    '--scr-t': t * 10,
    '--scr-r': (r / 100) * iw,
    '--scr-b': b * 10,
    '--scr-l': (l / 100) * iw,
    '--obj-src': `url("${absoluteUrl(evidenceObjectSrc(id))}")`,
  };
  stretch?.forEach((x, i) => {
    vars[`--sl-${'abcd'[i]}`] = x * k;
  });
  return vars;
}

export const evidenceObjectSrc = (id: EvidenceObject) => `${BASE}assets/evidence/${id}.webp`;

/**
 * CSS 변수에 넣는 그림 주소는 절대 주소로. 빌드는 상대 경로(base './')라 변수 속 url() 이
 * 쓰이는 CSS 파일(assets/…css) 기준으로 풀려 assets/assets/… 를 찾는다 → 종이·휴대폰 그림이 안 보임
 */
const absoluteUrl = (src: string) =>
  typeof document === 'undefined' ? src : new URL(src, document.baseURI).href;

/** 미리 받을 그림 (UI 는 CSS 로 그려서 그림이 없다 — 계획서 83) */
export const UI_IMAGES = [
  ...CHARACTER_IDS.map((id) => portraitSrc(id)), // 기본 그림만. 포즈는 장면마다 (line-poses)
  ...ICON_IDS.map(iconSrc),
  ...(Object.keys(EVIDENCE_OBJECTS) as EvidenceObject[]).map(evidenceObjectSrc),
];
