import type { Scene } from '@/engine/types';

/** 대본 3부 [E50] ~ [E51-C] */
export const E50_E51: Scene[] = [
  {
    id: 'E50',
    title: '문자 속 약속 — 사실이지만 뜻은 모른다',
    lines: [
      {
        speaker: '연출',
        text: '피고인의 휴대전화에 남은 대화 캡처가 스크린에 보인다. 발신번호는 특정되지 않았다. 등장인물 중 누구의 이름도 표시하지 않는다.',
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '그날 밤 9시 58분, 오지안 씨 휴대전화에 익명 메시지가 도착했습니다.',
      },
      { speaker: '화면 / 발신자 불명', text: '네가 경찰서에 가면, 그 뒤에는 아무 일도 없을 거야.' },
      { speaker: '화면 / 오지안, 22:00', text: '알았어. 약속은 지켜. 그 사람은 건드리지 마.' },
      { speaker: '검사', text: '“약속은 지켜.” 두 사람이 미리 할 일을 정해 둔 겁니다.' },
      {
        speaker: '변호인',
        text: '그 다음을 보세요. “그 사람은 건드리지 마.” 살려 달라고 매달리는 말로도 들리죠.',
      },
      {
        speaker: '재판장',
        text: '확인할 건 두 가지군요. 이 대화가 진짜인가? 두 사람은 무슨 약속을 했나?',
      },
    ],
    prompts: [
      {
        id: 'Q5',
        title: '두 사람의 ‘약속’을 어떻게 확인할까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q5_sms',
            options: [
              {
                key: 'A',
                label: '휴대전화에 원본이 남아 있는지 본다.',
                benefit: '조작·발췌 가능성을 줄인다.',
                cost: '관계·대화 맥락 심리가 늦어진다.',
                next: 'E51-A',
              },
              {
                key: 'B',
                label: '오지안에게 약속의 뜻을 묻는다.',
                benefit: '같은 문장의 다른 의미를 탐색한다.',
                cost: '아직 확인되지 않은 문자 기록을 이야기의 출발점으로 삼는 위험.',
                next: 'E51-B',
              },
              {
                key: 'C',
                label: '지금은 연락한 사실만 인정한다.',
                benefit: '불확실한 해석을 핵심 근거로 사용하지 않음.',
                cost: '중요한 동기 설명을 충분히 다루지 못할 수 있음.',
                next: 'E51-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['anon-messages'],
    next: 'F60',
  },
  {
    id: 'E51-A',
    title: '원본 검증',
    appearsIf: { key: 'q5_sms', eq: 'A' },
    lines: [
      {
        speaker: '감정인',
        text: '피고인 휴대전화에 해당 문구를 포함한 대화 흔적은 남아 있습니다. 수신 시각도 대체로 일치합니다. 그러나 발신자의 실제 신원은 확인하지 못했습니다.',
      },
      { speaker: '감정인', text: '다만 상대가 누구였는지, 왜 보냈는지는 알 수 없습니다.' },
      { speaker: '검사', text: '연락과 계획의 정황으로 평가할 수는 있습니다.' },
    ],
    mutation: {
      sms_fact: 'DEVICE_TRACE_PRESENT',
      sms_context: 'LIMITED',
    },
    gain: ['message-forensics'],
    next: 'F60',
  },
  {
    id: 'E51-B',
    title: '관계와 맥락 심문',
    appearsIf: { key: 'q5_sms', eq: 'B' },
    lines: [
      { speaker: '변호인', text: "피고인, '약속'이란 무엇이었습니까?" },
      {
        speaker: '오지안',
        text: '제가 경찰서에 가서 거짓말하면 민태성 PD님을 건드리지 않겠다는 말이었습니다.',
      },
      { speaker: '검사', text: '그 말을 한 사람은 누구입니까?' },
      { speaker: '오지안', text: '모릅니다. 계속 익명으로 연락했어요.' },
      { speaker: '검사', text: '그 설명을 뒷받침할 자료는 아직 오지안 씨의 말뿐입니다.' },
    ],
    mutation: {
      sms_fact: 'DEFENDANT_EXPLANATION',
      sms_context: 'EXPLORED',
      sms_sender: 'UNKNOWN',
    },
    next: 'F60',
  },
  {
    id: 'E51-C',
    title: '의미를 제한한다',
    appearsIf: { key: 'q5_sms', eq: 'C' },
    lines: [
      {
        speaker: '재판장',
        text: '문구만으로 공모나 강요를 확정하지 않겠습니다. 현재로서는 피고인이 누군가와 연락했다는 범위에서 평가하겠습니다.',
      },
      {
        speaker: '검사',
        text: '사건 직전에 상대와 행동을 조율한 정황이라고는 평가할 수 있습니까?',
      },
      {
        speaker: '변호인',
        text: '변호인도 협박이 확정됐다고 주장하지 않겠습니다. 다만 강요 가능성을 배제해서는 안 됩니다.',
      },
      {
        speaker: '연출',
        text: '검사가 처음으로 변호인의 한 문장에 동의한다. 둘 다 이 자료가 모호하다는 것을 알고 있다.',
        kind: 'direction',
      },
    ],
    mutation: {
      sms_fact: 'CONTACT_ONLY',
      sms_context: 'UNTESTED',
    },
    next: 'F60',
  },
];
