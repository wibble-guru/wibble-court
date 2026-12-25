import type { Scene } from '@/engine/types';

/** 대본 3부 [J100] ~ [J110] */
export const J100_J110: Scene[] = [
  {
    id: 'J100',
    title: '최후 변론 — 플레이어의 재판 기록을 반영하는 장면',
    lines: [
      {
        speaker: '연출',
        text: "법정에 말소리가 줄어든다. 검사는 피고인의 거짓 자백에 집착하지 않고, 계획적으로 연결된 행동을 강조한다. 변호인은 피고인의 선의를 '입증 완료'라고 주장하지 않고, 유죄 입증의 빈틈을 지적한다.",
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '17층에 있으라고 한 사람도, 그곳에서 발견될 걸 미리 안 사람도 오지안 씨입니다. 우연일까요?',
      },
      {
        speaker: '검사',
        text: '녹음을 끝까지 들으셨죠. 구조도 요청했지만 다른 사람과 연락했다는 말도 했습니다.',
        when: { key: 'audio_policy', eq: 'PUBLIC' },
      },
      {
        speaker: '검사',
        text: '녹음에서 이름을 가렸으니 누구와 연락했는지는 따로 살펴야 합니다.',
        when: { key: 'audio_policy', eq: 'PROTECTED' },
      },
      {
        speaker: '검사',
        text: '듣지 않은 녹음은 빼겠습니다. 확인된 행동의 순서만 봐 주십시오.',
        when: { key: 'audio_policy', eq: 'DEFER' },
      },
      {
        speaker: '검사',
        text: '정확한 사망 시각은 모릅니다. 그래도 오지안 씨는 장소와 대략적인 시간대를 알았습니다.',
        when: { key: 'priority_evidence', eq: 'DEATH_WINDOW' },
      },
      {
        speaker: '검사',
        text: '누가 전화를 받았든, 자백 때문에 경찰이 민태성 씨에게 전화한 건 분명합니다.',
        when: { key: 'priority_evidence', eq: 'VOICE' },
      },
      {
        speaker: '검사',
        text: '익명의 상대와 미리 연락한 기록도 있습니다. 계획을 주고받았다고 보는 이유입니다.',
        when: { key: 'priority_evidence', eq: 'MESSAGE_TRACE' },
      },
      { speaker: '변호인', text: '우연이 아니면 무조건 공모입니까?' },
      {
        speaker: '변호인',
        text: '17층에서 만나자는 문자가 먼저였습니다. 익명 메시지는 4분 뒤에 왔죠. 평범한 약속을 누군가 이용했을 수도 있습니다.',
      },
      {
        speaker: '변호인',
        text: 'X도 직접 보지 못한 일이 있다고 했습니다. 제보만 믿어 달라는 게 아닙니다.',
        when: { key: 'witness_policy', eq: 'BROAD_EXAM' },
      },
      {
        speaker: '변호인',
        text: 'X는 오지안 씨가 겁에 질려 있었다고 했습니다. 협박을 직접 보진 못했지만요.',
        when: { key: 'witness_policy', eq: 'PROTECTED_EXAM' },
      },
      {
        speaker: '변호인',
        text: 'X의 증언은 보류됐습니다. 그렇다고 협박이 없었다고 밝혀진 건 아닙니다.',
        when: { key: 'witness_policy', eq: 'DEFER_EXAM' },
      },
      {
        speaker: '변호인',
        text: '휴대전화에 문자가 남아 있다고 해서 살인에 동의했다는 뜻은 아닙니다.',
        when: { key: 'sms_fact', eq: 'DEVICE_TRACE_PRESENT' },
      },
      {
        speaker: '변호인',
        text: '오지안 씨는 민태성 씨를 지키려 한 약속이라고 했습니다. 물론 그 말도 따져 봐야 합니다.',
        when: { key: 'sms_fact', eq: 'DEFENDANT_EXPLANATION' },
      },
      {
        speaker: '변호인',
        text: '문자로 확인한 건 연락뿐입니다. 공모인지 강요인지는 모릅니다.',
        when: { key: 'sms_fact', eq: 'CONTACT_ONLY' },
      },
      {
        speaker: '변호인(마무리)',
        text: '거짓 자백은 인정합니다. 하지만 누군가와 살인을 짰다는 의심이 증명으로 바뀐 순간이 있었습니까?',
      },
    ],
    prompts: [
      {
        id: 'QJ',
        title: '판결 전에 어떤 설명이 더 필요합니까?',
        fields: [
          {
            kind: 'choice',
            target: 'qj_persuasion',
            options: [
              {
                key: 'A',
                label: '같은 기록을 두고 **사실이 일치하는지**',
              },
              {
                key: 'B',
                label: '결론까지 **빠진 논리**가 없는지',
              },
              {
                key: 'C',
                label: '당사자가 **왜 그렇게 행동했는지**',
              },
              {
                key: 'D',
                label: '양쪽 주장에 **같은 기준**을 썼는지',
              },
            ],
          },
        ],
      },
    ],
    next: 'J110',
  },
  {
    id: 'J110',
    title: '판결 — 법정에 남은 두 문장',
    lines: [
      {
        speaker: '연출',
        text: "모든 소리가 줄어들고 재판장에게 판결 화면이 열린다. 검찰이 제기한 혐의는 **'타인과 공모해 민태성을 살해했다'는 혐의** 하나로 표시한다. 허위 자백 자체의 법적 책임은 이번 판결 대상이 아니다.",
        kind: 'direction',
      },
    ],
    prompts: [
      {
        id: 'Q10-1',
        title: '최종 판결',
        fields: [
          {
            kind: 'choice',
            target: 'verdict',
            options: [
              {
                key: 'A',
                label: '유죄',
                judgeLine: '피고인 오지안의 살인 공모 혐의를 유죄로 판단합니다.',
                value: 'GUILTY',
              },
              {
                key: 'B',
                label: '무죄',
                judgeLine:
                  '피고인 오지안의 살인 공모 혐의는 합리적 의심 없이 증명되었다고 보기 어렵습니다. 무죄를 선고합니다.',
                value: 'NOT_GUILTY',
              },
            ],
          },
        ],
      },
      {
        id: 'Q10-2',
        title: '자신이 내린 판결에 대한 확신도',
        fields: [
          {
            kind: 'slider',
            target: 'confidence_final',
            initial: 50,
            hint: '이 수치는 사실상 진범이 누구인지 맞혔다는 자신감이 아니라, **지금 선택한 판결을 내릴 만큼 근거가 충분했다고 느끼는 정도**입니다.',
          },
        ],
      },
      {
        id: 'Q10-3',
        title: '마지막 결정을 가장 크게 좌우한 근거 하나',
        fields: [
          {
            kind: 'choice',
            target: 'final_reason',
            options: [
              { key: 'A', label: '사건 전에 알고 있었던 정보와 행동의 연속성' },
              { key: 'B', label: '피고인의 구조 요청과 강요 가능성' },
              { key: 'C', label: '통화·시간표·메시지의 불확실성' },
              { key: 'D', label: '증언의 신빙성과 출처' },
              { key: 'E', label: '유죄 입증에 요구되는 기준' },
              { key: 'F', label: '어느 하나가 아니라 여러 증거를 종합한 판단' },
            ],
          },
        ],
      },
      {
        id: 'Q10-4',
        title: '판결을 내리면서 끝까지 남은 의문 하나 (필수)',
        fields: [
          {
            kind: 'choice',
            target: 'remaining_question',
            options: [
              { key: 'A', label: '피고인은 정말 무엇을 알고 있었는가?' },
              { key: 'B', label: '익명의 연락자는 누구이며 무엇을 원했는가?' },
              { key: 'C', label: '22시 12분 통화자는 누구였는가?' },
              { key: 'D', label: '피해자는 실제로 언제 사망했는가?' },
              { key: 'E', label: '피고인은 왜 경찰서에서 거짓 자백을 했는가?' },
              { key: 'F', label: '아직 정확히 설명할 수 없다.' },
            ],
          },
        ],
      },
    ],
    next: {
      ending: true,
    },
  },
];
