import type { Scene } from '@/engine/types';

/** 대본 3부 [D40] ~ [D41-C] */
export const D40_D41: Scene[] = [
  {
    id: 'D40',
    title: '익명의 제보자 X',
    lines: [
      {
        speaker: '변호인',
        text: '녹음에 나온 이름은 이미 공개됐습니다. 이번 제보자도 그 사람이라고 단정하지 말아 주세요.',
        when: { key: 'audio_policy', eq: 'PUBLIC' },
      },
      {
        speaker: '검사',
        text: '녹음에서 이름을 가린 사람이 이번 제보자 X입니까? 그조차 아직 모릅니다.',
        when: { key: 'audio_policy', eq: 'PROTECTED' },
      },
      {
        speaker: '변호인',
        text: '녹음을 마저 듣지 못했으니 이 제보가 더 중요합니다.',
        when: { key: 'audio_policy', eq: 'DEFER' },
      },
      {
        speaker: '연출',
        text: '변호인이 봉인된 진술서를 제출한다. 증인 정보는 공개 화면에서 가려져 있다. 이 증인은 자백 녹음에서 오지안이 언급한 사람과 **동일인이라는 확인이 없다.**',
        kind: 'direction',
      },
      {
        speaker: '변호인',
        text: '제보자 X는 사건 전날 오지안 씨가 압박을 받았다고 합니다. 이름이 알려지면 직장을 잃을까 두려워합니다.',
      },
      {
        speaker: '검사',
        text: '그럼 X가 직접 본 건 뭡니까? 오지안 씨와 어떤 사이인지도 알아야 믿을 수 있죠.',
      },
      {
        speaker: '변호인',
        text: '직접 못 본 부분도 있다고 합니다. 이름을 숨겨 주면 아는 만큼은 말하겠답니다.',
      },
    ],
    prompts: [
      {
        id: 'Q4',
        title: '신원을 숨기려는 X의 말을 어떻게 들을까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q4_witness',
            options: [
              {
                key: 'A',
                label: '양측이 X에게 폭넓게 묻게 한다.',
                note: '참고인의 신원·이해관계에 관한 질문 기회를 넓힌다. 보호조치는 유지하되 확인 범위가 더 넓어진다.',
                benefit: '진술의 출처와 이해관계를 꼼꼼히 확인.',
                cost: '증인의 협조 축소 및 신원 노출 위험 증가.',
                next: 'D41-A',
              },
              {
                key: 'B',
                label: '신원을 보호하고 확인 못 한 부분을 남긴다.',
                note: '제한된 정보는 법원과 양측 대리인이 법에 허용되는 범위에서 확인한다.',
                benefit: '진술 기회를 살림.',
                cost: '일부 관계를 공개적으로 검증하기 어렵다.',
                next: 'D41-B',
              },
              {
                key: 'C',
                label: '검증할 수 있을 때까지 증언을 미룬다.',
                benefit: '확인하기 어려운 주장을 핵심 증거로 삼지 않음.',
                cost: '중요한 정황이 현재 변론에서 빠질 수 있음.',
                next: 'D41-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['x-statement'],
    next: 'E50',
  },
  {
    id: 'D41-A',
    title: '검증 범위를 넓힌다',
    appearsIf: { key: 'q4_witness', eq: 'A' },
    lines: [
      { speaker: '검사', text: '증인은 피고인이 협박을 받고 있다는 말을 직접 들었습니까?' },
      {
        speaker: '제보자 X',
        text: "피고인이 '누군가가 시키는 대로 해야 한다'고 말한 적은 있습니다.",
      },
      { speaker: '검사', text: '누구에게서 어떤 위협을 받았다는 것인지 직접 확인했습니까?' },
      { speaker: '제보자 X', text: '직접 보지는 못했습니다.' },
      { speaker: '검사', text: '그러나 그 말을 한 목적까지 증인이 알 수는 없습니다.' },
      {
        speaker: '연출',
        text: '질문 범위가 넓어졌다는 사실에 참고인은 이후 상세 면담에 응하지 않겠다고 통보한다. 이는 진범의 신호가 아니라 협조 범위의 변화다.',
        kind: 'direction',
      },
    ],
    mutation: {
      witness_policy: 'BROAD_EXAM',
      x_statement: 'DIRECT_WORDS_ONLY',
      x_followup: 'REFUSED',
    },
    next: 'E50',
  },
  {
    id: 'D41-B',
    title: '보호와 검증을 병행한다',
    appearsIf: { key: 'q4_witness', eq: 'B' },
    lines: [
      { speaker: '재판장', text: '신원은 보호합니다. X 씨, 협박을 직접 보셨나요?' },
      {
        speaker: '제보자 X',
        text: '아니요. 피고인이 어떤 메시지를 보고 두려워하는 모습을 봤습니다.',
      },
      { speaker: '변호인', text: '증인이 본 것은 피고인이 실제로 두려워했다는 점이군요.' },
      {
        speaker: '검사',
        text: '두려워 보였다는 인상일 뿐, 협박이 있었다는 사실을 입증하지는 못합니다.',
      },
      {
        speaker: '연출',
        text: '보호 조건으로 참고인은 후속 설명에 협조한다. 다만 상대가 누구였는지는 알지 못한다고 한다.',
        kind: 'direction',
      },
    ],
    mutation: {
      witness_policy: 'PROTECTED_EXAM',
      x_statement: 'OBSERVED_FEAR',
      x_followup: 'AVAILABLE',
    },
    next: 'E50',
  },
  {
    id: 'D41-C',
    title: '진술 심리를 보류한다',
    appearsIf: { key: 'q4_witness', eq: 'C' },
    lines: [
      { speaker: '재판장', text: '직접 확인할 방법이 생길 때까지 X의 진술은 판단에서 빼겠습니다.' },
      { speaker: '변호인', text: '그렇다고 제보자의 주장이 거짓이라는 뜻도 아닙니다.' },
      { speaker: '재판장', text: '맞습니다. 아직 확인하지 못한 겁니다.' },
      { speaker: '오지안', text: '그 사람이 나오면 알 수 있을 줄 알았는데…….' },
    ],
    mutation: {
      witness_policy: 'DEFER_EXAM',
      x_statement: 'NOT_HEARD',
      x_followup: 'UNKNOWN',
    },
    next: 'E50',
  },
];
