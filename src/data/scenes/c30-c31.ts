import type { Scene } from '@/engine/types';

/** 대본 3부 [C30] ~ [C31-C] */
export const C30_C31: Scene[] = [
  {
    id: 'C30',
    title: '통화 기록 — “그 애를 내보내지 마세요”',
    lines: [
      {
        speaker: '연출',
        text: '법정 조명이 조금 어두워지고 통화 녹음 재생 화면이 켜진다. 원본 통화는 짧고 잡음이 있다.',
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '밤 10시 12분. 자백을 들은 경찰이 민태성 씨 번호로 전화했습니다. 누군가 받았어요.',
      },
      { speaker: '녹음 속 강도현', text: '민태성 씨입니까?' },
      { speaker: '상대 음성', text: '네. 무슨 일이죠?' },
      { speaker: '강도현', text: '오지안 씨가 민태성 씨를 죽였다고 자백했습니다.' },
      { speaker: '상대 음성', text: '……지안이가 경찰서에 있다고요? 그 애를 내보내지 마세요.' },
      { speaker: '연출', text: '연결이 끊긴 뒤 2초간 침묵.', kind: 'direction' },
      {
        speaker: '검사',
        text: '“내보내지 마세요.” 오지안 씨가 무서워서 경찰서에 붙잡아 두라는 말 아닐까요?',
      },
      { speaker: '변호인', text: '밖이 위험하니 경찰서에서 지켜 달라는 뜻일 수도 있습니다.' },
    ],
    prompts: [
      {
        id: 'Q3',
        title: '“내보내지 마세요.” 무엇부터 확인할까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q3_call',
            options: [
              {
                key: 'A',
                label: '목소리의 주인을 확인한다.',
                cost: '발언의 의도·관계 조사에 투입할 시간이 줄어듦.',
                next: 'C31-A',
              },
              {
                key: 'B',
                label: '두 사람의 관계에서 말뜻을 짚어 본다.',
                cost: '말한 사람이 실제 피해자인지는 덜 명확한 상태로 남음.',
                next: 'C31-B',
              },
              {
                key: 'C',
                label: '통화 전후의 시간을 맞춰 본다.',
                cost: '발언의 의도·음성 신원에 대한 심리가 제한됨.',
                next: 'C31-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['call-2212'],
    next: 'D40',
  },
  {
    id: 'C31-A',
    title: '음성 검증 우선',
    appearsIf: { key: 'q3_call', eq: 'A' },
    lines: [
      {
        speaker: '감정인',
        text: '통화 상대 목소리는 기존 민태성의 음성 자료와 유사한 특징을 보입니다. 다만 짧은 통화와 잡음 때문에 특정 인물이라고 단정할 수는 없습니다.',
      },
      { speaker: '감정인', text: '얼마나 비슷한지 확률로 말할 순 없습니다.' },
      { speaker: '감정인', text: '이 녹음만으로 그때 민태성 씨가 살아 있었다고 단정할 수도 없죠.' },
      { speaker: '재판장', text: '목소리는 비슷합니다. 누가 받았는지는 여전히 모릅니다.' },
    ],
    mutation: {
      call_fact: 'VOICE_SIMILAR_NOT_IDENTIFIED',
    },
    gain: ['voice-analysis'],
    next: 'D40',
  },
  {
    id: 'C31-B',
    title: '관계·맥락 우선',
    appearsIf: { key: 'q3_call', eq: 'B' },
    lines: [
      {
        speaker: '변호인',
        text: "피해자의 업무용 계정에 피고인 앞으로 작성하다 만 메일이 남아 있었습니다. '그 사람이 누구든 혼자 만나지 마'라는 내용입니다.",
      },
      {
        speaker: '변호인',
        text: '피해자 계정에 저장된 건 맞습니다. 누가 썼는지는 확인하지 못했습니다.',
      },
      {
        speaker: '검사',
        text: '그렇다면 그 문장이 피고인을 보호하려는 말이었는지도 확정할 수 없습니다.',
      },
      {
        speaker: '변호인',
        text: '그렇습니다. 하지만 ‘내보내지 말라’는 말을 위협의 증거라고 단정할 수도 없습니다.',
      },
    ],
    mutation: {
      call_fact: 'RELATION_AMBIGUOUS',
    },
    gain: ['email-draft'],
    next: 'D40',
  },
  {
    id: 'C31-C',
    title: '시간표 우선',
    appearsIf: { key: 'q3_call', eq: 'C' },
    lines: [
      {
        speaker: '검사',
        text: '22시 12분에 통화가 연결되었고, 22시 20분에 피해자가 숨진 채 발견되었습니다.',
      },
      { speaker: '감정인', text: '현재 자료로 정확한 사망 시점은 특정할 수 없습니다.' },
      {
        speaker: '재판장',
        text: '22시 20분은 발견 시각입니다. 사망 시각은 아직 빈칸으로 두겠습니다.',
      },
    ],
    mutation: {
      call_fact: 'TIMELINE_AMBIGUOUS',
      time_reveal_early: true,
    },
    gain: ['timeline'],
    next: 'D40',
  },
];
