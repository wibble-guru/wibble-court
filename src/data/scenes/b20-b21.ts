import type { Scene } from '@/engine/types';

/** 대본 3부 [B20] ~ [B21-C] */
export const B20_B21: Scene[] = [
  {
    id: 'B20',
    title: '증인신문 — 기억은 언제부터 사실이 되는가',
    lines: [
      {
        speaker: '연출',
        text: '한유라가 증인석에 앉는다. 화면에는 최초 진술(사건 다음 날)과 보충 진술(사건 일주일 뒤)이 나란히 나타난다.',
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '한유라 씨, 두 사람이 방송 문제로 다툴 때 복도에 계셨죠? 뭘 들으셨나요?',
      },
      {
        speaker: '한유라',
        text: '네. 오지안 씨가 ‘그 방송이 나가면 사람이 죽을 수 있다’고 말했습니다.',
      },
      {
        speaker: '변호인',
        text: '처음엔 “죽는다는 말은 들었지만 누가 했는지 모르겠다”고 하셨죠. 그 뒤 뉴스가 여러 번 나왔습니다.',
      },
      { speaker: '검사', text: '시간이 지나면서 기억이 또렷해졌을 수도 있죠.' },
      {
        speaker: '한유라',
        text: '뉴스에서 본 걸 말하는 게 아니에요. 제가 들은 걸 말씀드리는 거예요.',
      },
    ],
    prompts: [
      {
        id: 'Q2',
        title: '달라진 증언을 어떻게 다룰까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q2_memory',
            options: [
              {
                key: 'A',
                label: '지금 기억을 듣고 변호인에게 질문 기회를 준다.',
                benefit: '새로 떠오른 정보 배제 방지.',
                cost: '사건 후 접한 정보가 진술에 섞였을 위험.',
                next: 'B21-A',
              },
              {
                key: 'B',
                label: '처음 한 말에 무게를 둔다.',
                benefit: '사후 기억 변형 가능성을 경계.',
                cost: '뒤늦게 회복된 정확한 기억을 과소평가할 위험.',
                next: 'B21-B',
              },
              {
                key: 'C',
                label: '기억이 달라진 이유부터 확인한다.',
                benefit: '진술이 바뀐 이유를 다각도로 검토.',
                cost: '조사 후에도 확정되지 않을 수 있고 심리 집중이 흐트러짐.',
                next: 'B21-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['yura-statement'],
    next: 'C30',
  },
  {
    id: 'B21-A',
    title: '현재 진술을 듣는다',
    appearsIf: { key: 'q2_memory', eq: 'A' },
    lines: [
      {
        speaker: '한유라',
        text: '두 사람이 복도에서 다투는 걸 봤어요. 오지안 씨가 무척 화가 나 있었어요.',
      },
      { speaker: '변호인', text: '증인은 그 말의 앞부분도 들었습니까?' },
      { speaker: '한유라', text: '아니요.' },
      { speaker: '변호인', text: '그 말이 협박이었습니까, 경고였습니까?' },
      { speaker: '한유라', text: '분위기로는 협박 같았습니다.' },
      { speaker: '검사', text: '현장에 있던 증인이 직접 받은 인상입니다.' },
      { speaker: '변호인', text: '증인이 받은 인상만으로 오지안 씨의 뜻까지 알 수 있을까요?' },
    ],
    mutation: {
      memory_policy: 'HEAR_CURRENT',
    },
    next: 'C30',
  },
  {
    id: 'B21-B',
    title: '최초 진술과 대조한다',
    appearsIf: { key: 'q2_memory', eq: 'B' },
    lines: [
      { speaker: '재판장', text: '처음 한 말과 오늘 한 말을 나란히 놓고 보죠.' },
      {
        speaker: '변호인',
        text: '증인은 최초 조사에서 정확한 발언자를 기억하지 못한다고 진술했습니다. 맞습니까?',
      },
      { speaker: '한유라', text: '맞습니다. 그때는 정신이 없었습니다.' },
      {
        speaker: '한유라',
        text: '저는 분명히 들었다고 생각합니다. 다만 예전보다 자신 있게 말하는 이유를 설명하기는 어렵습니다.',
      },
    ],
    mutation: {
      memory_policy: 'FIRST_STATEMENT',
    },
    next: 'C30',
  },
  {
    id: 'B21-C',
    title: '기억이 바뀐 경위를 심리한다',
    appearsIf: { key: 'q2_memory', eq: 'C' },
    lines: [
      { speaker: '검사', text: '증인은 사건 이후 관련 기사를 여러 건 읽었습니다.' },
      {
        speaker: '변호인',
        text: "그 기사에는 '방송이 나가면 사람이 죽는다'는 표현이 포함되어 있었습니다.",
      },
      {
        speaker: '검사',
        text: "그러나 기사 보도 전 증인이 친구에게 남긴 메시지에도 '누가 죽는단 소릴 들었다'는 표현이 있습니다.",
      },
      { speaker: '한유라', text: '솔직히 저도 어느 쪽이 먼저였는지 확신할 수 없습니다.' },
      {
        speaker: '재판장',
        text: '확실한 것은 ‘그와 유사한 말을 들었다고 기억했다’는 점입니다. 발언자와 정확한 표현은 별도로 평가합니다.',
      },
    ],
    mutation: {
      memory_policy: 'TRACE_CHANGE',
    },
    next: 'C30',
  },
];
