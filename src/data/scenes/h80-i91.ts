import type { Scene } from '@/engine/types';

/** 대본 3부 [H80] ~ [I91-C] */
export const H80_I91: Scene[] = [
  {
    id: 'H80',
    title: '“이의 있습니다!” — 가능한 이야기와 입증된 사실',
    lines: [
      {
        speaker: '연출',
        text: '검사가 최후 변론을 시작하려는 순간 화면이 잠시 멈춘다. 이번 이의는 증거 자체가 아니라 **증거에서 어디까지 추론할 수 있는지**에 관한 것이다.',
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '장소를 정하고, 누군가와 연락하고, 약속대로 자백했습니다. 이게 공모가 아니면 뭡니까?',
      },
      {
        speaker: '변호인',
        text: '이의 있습니다! 연락했다는 증거는 있어도 살인을 약속했다는 증거는 없어요.',
      },
      { speaker: '검사', text: '증거 하나하나는 약해 보여도 한데 놓으면 이야기가 달라집니다.' },
    ],
    prompts: [
      {
        id: 'Q8',
        title: '검사의 추론을 어디까지 허용할까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q8_inference',
            options: [
              {
                key: 'A',
                label: '전체 주장을 듣고 반박할 기회를 준다.',
                benefit: '양측 주장의 충돌을 최대한 드러낸다.',
                cost: '약한 정황들이 모이면서 입증보다 강한 인상을 줄 수 있다.',
                next: 'H81-A',
              },
              {
                key: 'B',
                label: '공모를 뒷받침하는 근거를 짚게 한다.',
                benefit: '주장과 증거의 고리를 명료하게 한다.',
                cost: '한두 개 증거만 강조하면서 정황의 전체 맥락을 놓칠 수 있다.',
                next: 'H81-B',
              },
              {
                key: 'C',
                label: '확인된 사실과 추측을 나눠 말하게 한다.',
                benefit: '추측이 사실로 둔갑하는 위험을 막는다.',
                cost: '양측의 논리를 지나치게 분절해 실질적 설득력을 놓칠 수 있다.',
                next: 'H81-C',
              },
            ],
          },
        ],
      },
    ],
    next: 'I90',
  },
  {
    id: 'H81-A',
    title: '전체 추론 허용',
    appearsIf: { key: 'q8_inference', eq: 'A' },
    lines: [
      {
        speaker: '재판장',
        text: '검사의 정황 추론은 변론으로 듣겠습니다. 단, 그 추론이 확인된 사실 자체와 같다는 의미는 아닙니다. 변호인에게 반박 기회를 충분히 줍니다.',
      },
      {
        speaker: '검사',
        text: "피고인은 먼저 피해자에게 17층에 있으라고 요청했습니다. 그 뒤 위험을 예고하는 연락을 받고 경찰서로 이동했고, 대화 상대에게 '약속을 지키라'고 했습니다. 이 일련의 행동은 우연이라 보기 어렵습니다.",
      },
      {
        speaker: '변호인',
        text: '우연이 아니라는 점에는 동의합니다. 그러나 그 연결이 공모인지, 협박에 따른 대응인지는 아직 다투고 있습니다.',
      },
    ],
    mutation: {
      inference_policy: 'FULL_ARGUMENT',
    },
    next: 'I90',
  },
  {
    id: 'H81-B',
    title: '근거를 특정한다',
    appearsIf: { key: 'q8_inference', eq: 'B' },
    lines: [
      {
        speaker: '재판장',
        text: '검사, 공모라는 결론을 뒷받침하는 가장 직접적인 연결고리를 설명하십시오.',
      },
      {
        speaker: '검사',
        text: '사전 연락과 자백이 서로 맞물려 있다는 점입니다. 피고인은 단순히 범행을 예견한 것이 아니라 누군가와 행동을 약속했습니다.',
      },
      {
        speaker: '변호인',
        text: '그 약속이 피해자를 살리기 위한 것이었을 가능성은 어떻게 배제합니까?',
      },
      {
        speaker: '재판장',
        text: '두 사람이 연락한 건 확인됐습니다. 무엇을 약속했는지는 여전히 다툼이 있군요.',
      },
    ],
    mutation: {
      inference_policy: 'PINPOINT_LINK',
    },
    next: 'I90',
  },
  {
    id: 'H81-C',
    title: '사실과 해석을 분리한다',
    appearsIf: { key: 'q8_inference', eq: 'C' },
    lines: [
      {
        speaker: '재판장',
        text: '확인된 사실과 그 사실에 관한 해석을 구분해 말씀하십시오. 어느 한쪽의 가능성을 사실처럼 단정하지 마십시오.',
      },
      {
        speaker: '검사',
        text: '확인된 사실은 피고인이 사건을 예고하는 정보를 받고, 누군가와 연락한 뒤, 허위 자백을 했다는 것입니다. 검찰은 그 일련의 사실이 공모를 뒷받침한다고 해석합니다.',
      },
      {
        speaker: '변호인',
        text: '확인된 사실은 피고인이 사건 발생을 막아달라고 경찰에 요청했다는 정황도 포함합니다. 변호인은 그것이 공모와 상반되는 해석을 가능하게 한다고 주장합니다.',
      },
    ],
    mutation: {
      inference_policy: 'SEPARATE_FACTS',
    },
    next: 'I90',
  },
  {
    id: 'I90',
    title: '재판장의 마지막 질문 — 하나만 고른다면',
    lines: [
      {
        speaker: '연출',
        text: '양측의 서류가 모두 정리된다. 재판장이 마지막으로 한 쟁점에 대해 보충 질문할 수 있다고 알린다. 판사가 상대방을 심문하는 것이 아니라 **당사자의 진술 의사와 방어권을 존중하는 보충 질문**으로 연출한다.',
        kind: 'direction',
      },
      { speaker: '재판장', text: '판결 전에 딱 한 가지만 더 묻겠습니다.' },
    ],
    prompts: [
      {
        id: 'Q9',
        title: '마지막 질문을 누구에게 할까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q9_last_question',
            options: [
              {
                key: 'A',
                label: '피고인에게 왜 거짓 자백했는지 묻는다.',
                benefit: '의도에 대한 가장 직접적인 설명.',
                cost: '당사자의 이해관계가 걸린 진술임.',
                next: 'I91-A',
              },
              {
                key: 'B',
                label: '검사에게 공모의 결정적 근거를 묻는다.',
                benefit: '유죄 주장에 필요한 입증의 고리 점검.',
                cost: '방어 측 대안 설명을 덜 듣게 됨.',
                next: 'I91-B',
              },
              {
                key: 'C',
                label: '변호인에게 협박을 뒷받침할 자료를 묻는다.',
                benefit: "'공모가 아니다'라는 이야기 자체도 검증.",
                cost: '무죄 주장을 마치 피고인이 증명해야 하는 것처럼 취급할 위험.',
                next: 'I91-C',
              },
            ],
          },
        ],
      },
    ],
    next: 'J100',
  },
  {
    id: 'I91-A',
    title: '피고인에게 질문',
    appearsIf: { key: 'q9_last_question', eq: 'A' },
    lines: [
      {
        speaker: '재판장',
        text: '오지안 씨, 답하지 않아도 됩니다. 왜 죽이지도 않은 사람을 죽였다고 했습니까?',
      },
      {
        speaker: '오지안',
        text: '위험하다고 신고해도 아무것도 달라지지 않았어요. 그때 누군가 자백하라고 했어요.',
      },
      { speaker: '오지안', text: '시키는 대로 하면 PD님을 살려 줄 거라고 믿고 싶었어요.' },
      { speaker: '오지안', text: '그때 제 마음을 어떻게 증명해야 할지는 모르겠어요.' },
    ],
    mutation: {
      final_question: 'DEFENDANT_REASON',
    },
    next: 'J100',
  },
  {
    id: 'I91-B',
    title: '검사에게 질문',
    appearsIf: { key: 'q9_last_question', eq: 'B' },
    lines: [
      {
        speaker: '재판장',
        text: '검사님, 두 사람이 살인을 약속했다고 보는 결정적인 이유가 뭡니까?',
      },
      {
        speaker: '검사',
        text: '오지안 씨가 약속대로 경찰서에 간 사이 민태성 씨는 17층에서 숨진 채 발견됐습니다.',
      },
      { speaker: '검사', text: '사건 직전의 다툼과 문자, 자백까지 이어 보면 계획이 보입니다.' },
      { speaker: '변호인', text: '하지만 살인을 약속한 문장은 한 줄도 없죠.' },
    ],
    mutation: {
      final_question: 'PROSECUTION_LINK',
    },
    next: 'J100',
  },
  {
    id: 'I91-C',
    title: '변호인에게 질문',
    appearsIf: { key: 'q9_last_question', eq: 'C' },
    lines: [
      {
        speaker: '재판장',
        text: '변호인, 피고인이 협박받았다는 설명을 객관적 자료로 뒷받침할 수 있습니까? 다만 입증 책임이 피고인에게 있다는 뜻은 아닙니다.',
      },
      {
        speaker: '변호인',
        text: "직접적인 협박 문구는 명확하지 않습니다. 그러나 피고인이 자백 전에 위험을 신고한 기록, '그 사람은 건드리지 마'라는 메시지, 자백 직후 구조 요청을 한 사실이 있습니다.",
      },
      { speaker: '검사', text: '그중 일부는 범행을 계획한 사람이 남길 수도 있는 기록입니다.' },
      {
        speaker: '변호인',
        text: '그렇습니다. 단정할 수 없습니다. 그러나 검찰의 공모 주장도 같은 한계를 가집니다.',
      },
    ],
    mutation: {
      final_question: 'DEFENSE_CORROBORATION',
    },
    next: 'J100',
  },
];
