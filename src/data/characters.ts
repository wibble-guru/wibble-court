/**
 * 말하는 인물 그림 (노션 캐릭터 시트의 플레이용 전신 일러스트, scripts/cut-characters.mjs).
 * 대본 발언자 표기 → 그림. 그림이 없는 발언자(강도현, 경찰관, 상대 음성, 내레이션 …)는 null — 캐릭터가 빠진다.
 * 쪽은 역할별로 고정: 검사·피고인·증인 왼쪽, 변호인·재판장 오른쪽 (사용자 결정, 계획서 49).
 */
export type CharacterId =
  'judge' | 'prosecutor' | 'defense' | 'defendant' | 'han-yura' | 'expert' | 'clerk' | 'informant';

export type Portrait = {
  id: CharacterId;
  side: 'left' | 'right';
  /** 포즈 번호 (0 기본, 1 이상 포즈 그림 — 계획서 71). 없으면 기본 */
  pose?: number;
};

/**
 * 그림 속 인물이 바라보는 쪽 (#85). 서는 쪽과 반대(화면 밖)를 보면 좌우로 뒤집어 화면 안쪽을 보게 한다.
 * 변호인 그림은 모두 오른쪽을 보는데 오른쪽에 서서 뒤집는다. 표에 없는 인물은 정면.
 */
const FACING: Partial<Record<CharacterId, Portrait['side']>> = {
  defense: 'right',
};

/** 이 자리에 설 때 좌우로 뒤집을지: 바라보는 쪽 = 서는 쪽이면 화면 밖을 보므로 뒤집는다 */
export const flipped = (p: Portrait) => FACING[p.id] === p.side;

const SIDE: Record<CharacterId, Portrait['side']> = {
  judge: 'right',
  prosecutor: 'left',
  defense: 'right',
  defendant: 'left',
  'han-yura': 'left',
  expert: 'left',
  clerk: 'left',
  informant: 'left',
};

/** 표기 그대로 */
const EXACT: Record<string, CharacterId> = {
  재판장: 'judge',
  '재판장(플레이어)': 'judge',
  '법원 직원': 'clerk',
  검사: 'prosecutor',
  변호인: 'defense',
  오지안: 'defendant',
  '화면 / 오지안, 22:00': 'defendant',
  '녹음 속 오지안': 'defendant', // 그날 밤 차림 그림 (포즈 7~9, #169). 다른 녹음 속 목소리는 그림 없음 (#67)
  한유라: 'han-yura',
  감정인: 'expert',
  '제보자 X': 'informant',
};

/** 이름 뒤에 괄호·띄어쓰기가 붙은 표기 ("검사 차윤호(후속 보고를 읽으며)", "오지안(작게)"). "오지안의 답장" 같은 화면 글은 아님 */
const NAMED: [RegExp, CharacterId][] = [
  [/^검사[ (]/, 'prosecutor'],
  [/^변호인[ (]/, 'defense'],
  [/^재판장[ (]/, 'judge'],
  [/^오지안[ (]/, 'defendant'],
];

export function portraitOf(speaker: string | undefined): Portrait | null {
  if (!speaker) return null;
  const id = EXACT[speaker] ?? NAMED.find(([re]) => re.test(speaker))?.[1];
  return id ? { id, side: SIDE[id] } : null;
}

/**
 * 선택지 질문 단계: 판단하는 사람은 플레이어인 재판장.
 * 선택지 목록이 오른쪽에 서서 재판장 자리(오른쪽)를 가리므로 이때만 비어 있는 왼쪽에 선다.
 */
export const JUDGE_AT_PROMPT: Portrait = { id: 'judge', side: 'left', pose: 3 }; // 턱 괴고 고민

const BASE = import.meta.env.BASE_URL;
/** 인물 그림 주소. pose 0 은 기본 그림, 1 이상은 포즈 그림 */
export const portraitSrc = (id: CharacterId, pose = 0) =>
  `${BASE}assets/chars/${id}${pose ? `-${pose}` : ''}.webp`;
export const CHARACTER_IDS = Object.keys(SIDE) as CharacterId[];
