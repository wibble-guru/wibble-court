import type { Scene } from '@/engine/types';

/** 대본 3부 [M65] ~ [G71-C] */
export const M65_G71: Scene[] = [
  {
    id: 'M65',
    title: '중간 판단 기록 + 사고 기준 질문(QM) — 법정 밖의 플레이어 메모',
    lines: [],
    prompts: [
      {
        id: 'M65',
        title: '중간 판단 기록 + 사고 기준 질문(QM) — 법정 밖의 플레이어 메모',
        memo: '21:54 만남 요청 → 21:58 익명 메시지 → 22:08 자백 → 22:12 통화 → 22:20 발견. 처음과 생각이 달라졌나요?',
        fields: [
          {
            kind: 'choice',
            target: 'impression_mid',
            label: '현재 더 그럴듯하게 느끼는 설명',
            options: [
              { key: 'A', label: '공모' },
              { key: 'B', label: '강요' },
              { key: 'C', label: '기록 해석 문제' },
              { key: 'D', label: '결정할 수 없음' },
            ],
          },
          {
            kind: 'slider',
            target: 'guilt_probability_mid',
            label: '살인 공모 혐의가 유죄로 입증될 가능성',
            initial: 50,
          },
          {
            kind: 'slider',
            target: 'confidence_mid',
            label: '현재 판단에 대한 확신',
            initial: 50,
          },
          {
            kind: 'choice',
            target: 'anchor_mid',
            label: '가장 큰 영향을 준 증거 하나',
            options: [
              { key: 'A', label: '자백' },
              { key: 'B', label: '목격자' },
              { key: 'C', label: '통화' },
              { key: 'D', label: '제보자' },
              { key: 'E', label: '문자' },
              { key: 'F', label: '다툼' },
              { key: 'G', label: '해당 없음' },
            ],
          },
        ],
      },
    ],
    next: 'QM',
  },
  {
    id: 'QM',
    title: '내 판단을 바꿀 만한 근거는 무엇인가? — 내부 판단 기록',
    lines: [],
    prompts: [
      {
        id: 'QM',
        title: '내 판단을 바꿀 만한 근거는 무엇인가? — 내부 판단 기록',
        memo: '검사와 변호인이 서로 그럴듯한 설명을 한다. 그중 하나가 당신을 실제로 설득하려면 무엇이 더 필요할까?',
        fields: [
          {
            kind: 'choice',
            target: 'qm_basis',
            options: [
              {
                key: 'A',
                label: '직접 다시 확인할 **기록이나 감정 결과**',
              },
              {
                key: 'B',
                label: '사실과 결론을 이어 주는 **논리**',
              },
              {
                key: 'C',
                label: '그런 선택을 한 **사정과 관계**',
              },
              {
                key: 'D',
                label: '양측에 똑같이 적용한 **검증 기준**',
              },
            ],
          },
        ],
      },
    ],
    next: 'G70',
  },
  {
    id: 'G70',
    title: '12분의 의미 — 죽은 시각이 아니라 발견된 시각',
    lines: [
      {
        speaker: '연출',
        text: "검사가 사건 시간표를 설명하던 중, 변호인이 화면의 한 줄을 확대한다. 기존 자료에서 '사망 발견 22:20'이 익숙하게 반복됐지만, 내레이션은 자연스럽게 '22:20에 죽었다'고 받아들이기 쉬운 상태였다.",
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '밤 10시 8분에 자백했고 10시 20분에 시신이 발견됐습니다. 12분이나 앞선 겁니다.',
      },
      { speaker: '변호인', text: '잠깐만요. 그 12분은 무엇과 무엇 사이죠?' },
      {
        speaker: '변호인',
        text: '경찰이 발견한 시각을 알 뿐인데, 어떻게 죽을 시간을 맞혔다고 할 수 있나요?',
      },
      { speaker: '검사', text: '그래도 장소와 대략적인 시간대를 알고 있었잖습니까.' },
      {
        speaker: '재판장',
        text: '22시 20분은 **발견 시각**입니다. 사망 시각은 따로 확인해야 합니다.',
      },
      {
        speaker: '재판장',
        text: '이 부분은 앞선 심리에서도 확인했습니다. 이제 그 차이가 공모 혐의에 어떤 의미를 갖는지 묻겠습니다.',
        when: { key: 'time_reveal_early', eq: true },
      },
      {
        speaker: '재판장',
        text: '발견 시각과 사망 시각을 혼동하지 않도록 시간표를 정정하십시오.',
        when: { key: 'time_reveal_early', eq: false },
      },
    ],
    prompts: [
      {
        id: 'QG',
        title: '12분의 의미를 다시 짚는다면?',
        memo: '자백에서 발견까지 12분. 사망 시각은 아직 모릅니다. 어느 판단을 다시 살필까요?',
        fields: [
          {
            kind: 'choice',
            target: 'qg_reconsider',
            options: [
              {
                key: 'A',
                label: '**시각과 기록**이 정확한지 다시 본다.',
              },
              {
                key: 'B',
                label: '시간을 안다고 **공모**라 볼 수 있는지 따진다.',
              },
              {
                key: 'C',
                label: '그날 두 사람이 한 말의 **의도**를 되짚는다.',
              },
              {
                key: 'D',
                label: '양측에 **같은 기준**을 적용했는지 살핀다.',
              },
            ],
          },
        ],
      },
      {
        id: 'Q7',
        title: '감정 하나만 더 맡길 수 있습니다.',
        memo: '지금 고른 자료만 최후 변론 전에 받아볼 수 있습니다.',
        fields: [
          {
            kind: 'choice',
            target: 'q7_priority',
            options: [
              {
                key: 'A',
                label: '사망 시각의 범위를 좁힌다.',
                benefit: '사건의 기본 시간표 정교화.',
                cost: '통화자의 신원과 문자 출처 검증이 늦어짐.',
                next: 'G71-A',
              },
              {
                key: 'B',
                label: '통화 목소리를 다시 분석한다.',
                benefit: '22:12 대화가 생존의 증거인지 더 면밀히 검토.',
                cost: '실제 사망 시간의 폭은 그대로 남음.',
                next: 'G71-B',
              },
              {
                key: 'C',
                label: '익명 메시지가 언제 어떻게 왔는지 확인한다.',
                benefit: '범행 예고와 피고인 행동의 연결을 더 직접 검증.',
                cost: '생존 여부와 사망 시각은 확정되지 않음.',
                next: 'G71-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['timeline'],
    next: 'H80',
  },
  {
    id: 'G71-A',
    title: '시간 범위 검토',
    appearsIf: { key: 'q7_priority', eq: 'A' },
    lines: [
      {
        speaker: '감정인',
        text: '현재 자료만으로 사망 시각을 분 단위로 특정하기 어렵습니다. 통화 시점 전후 어느 순간인지도, 통화자의 신원이 확정되지 않은 이상 단정하기 어렵습니다.',
      },
      {
        speaker: '변호인',
        text: "피고인이 '22시 20분에 죽는다'고 정확히 예견했다는 인상은 약해졌습니다.",
      },
      {
        speaker: '검사',
        text: '피고인이 사망 장소와 시간대에 대한 구체적 정보를 갖고 있었다는 점은 여전합니다.',
      },
      {
        speaker: '재판장',
        text: "두 진술 모두 기록합니다. 다만 '시간을 맞혔다'는 표현은 유보합니다.",
      },
    ],
    mutation: {
      priority_evidence: 'DEATH_WINDOW',
      death_time: 'UNRESOLVED',
    },
    next: 'H80',
  },
  {
    id: 'G71-B',
    title: '통화 음성 정밀 검토',
    appearsIf: { key: 'q7_priority', eq: 'B' },
    lines: [
      {
        speaker: '감정인',
        text: '통화 상대의 음성은 피해자의 평소 목소리와 유사합니다. 다만 발언이 짧고 녹음 상태가 일정하지 않아 단일 화자라고 확정할 수 없습니다.',
      },
      { speaker: '검사', text: '합성이나 녹음 재생의 흔적이 확인됐습니까?' },
      {
        speaker: '감정인',
        text: '확인되지 않았습니다. 그러나 확인되지 않았다는 것이 그런 가능성이 없다는 뜻은 아닙니다.',
      },
      {
        speaker: '재판장',
        text: '통화한 사람이 민태성 씨인지, 그때 살아 있었는지는 아직 모릅니다.',
      },
    ],
    mutation: {
      priority_evidence: 'VOICE',
      voice_identity: 'UNRESOLVED',
    },
    next: 'H80',
  },
  {
    id: 'G71-C',
    title: '메시지 전송 경위 검토',
    appearsIf: { key: 'q7_priority', eq: 'C' },
    lines: [
      {
        speaker: '감정인',
        text: '피고인 기기에 메시지가 도착한 흔적과 시각은 확인됩니다. 다만 송신자가 누구인지, 사건 장소에서 전송됐는지는 이 자료로 확인할 수 없습니다.',
      },
      {
        speaker: '변호인',
        text: '그 사람이 살인을 공모한 상대인지, 피고인을 위협한 상대인지는 알 수 있습니까?',
      },
      { speaker: '감정인', text: '알 수 없습니다.' },
    ],
    mutation: {
      priority_evidence: 'MESSAGE_TRACE',
      sender_identity: 'UNKNOWN',
    },
    next: 'H80',
  },
];
