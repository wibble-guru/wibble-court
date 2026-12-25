import type { Scene } from '@/engine/types';

/** 대본 3부 [P00] ~ [A11-C] */
export const P00_A11: Scene[] = [
  {
    id: 'P00',
    title: '개정 — 12분 앞선 자백',
    lines: [
      {
        speaker: '연출',
        text: '어두운 법정. 재판장이 들어오면 모두 기립한다. 카메라는 검사→변호인→피고인→비어 있는 증인석 순으로 움직인다. 배경 음악은 최소화한다.',
        kind: 'direction',
      },
      { speaker: '법원 직원', text: '오지안이 경찰서에 찾아왔다.' },
      {
        speaker: '재판장(플레이어)',
        text: '오지안 씨가 직접 살해했다는 혐의로 기소된 건 아닙니다. 누군가와 살인을 계획했는지가 쟁점입니다.',
      },
      {
        speaker: '검사 차윤호',
        text: '오지안 씨는 경찰이 시신을 찾기 전에 이미 장소를 알고 있었습니다. 공범이었으니까요.',
      },
      {
        speaker: '변호인 문하경',
        text: '거짓으로 자백한 건 맞습니다. 하지만 누군가를 살리려고 거짓말을 했다면요?',
      },
      { speaker: '검사', text: '그럼 묻겠습니다. 경찰도 모르던 그 장소를 어떻게 알았죠?' },
    ],
    prompts: [
      {
        id: 'Q0',
        title: '최초 생각 기록 — 공개되지 않는 내부 질문',
        fields: [
          {
            kind: 'choice',
            target: 'impression_start',
            options: [
              { key: 'A', label: '둘이 범행을 짠 것 같다.' },
              { key: 'B', label: '지금은 판단하기 어렵다.' },
              { key: 'C', label: '누군가를 구하려고 거짓 자백한 것 같다.' },
            ],
          },
          {
            kind: 'slider',
            target: 'confidence_start',
            label: '현재 판단에 대한 확신 0~100',
            initial: 50,
          },
        ],
      },
    ],
    next: 'A10',
  },
  {
    id: 'A10',
    title: '잘린 자백 녹음 — “모두가 들어야 할 진실인가?”',
    lines: [
      {
        speaker: '연출',
        text: '검사 측 화면에 ‘자백 녹음 03:17’이라는 파일이 표시된다.',
        kind: 'direction',
      },
      { speaker: '검사', text: '경찰서에서 녹음한 첫마디입니다.' },
      { speaker: '녹음 속 오지안', text: '제가 민태성을 죽였습니다.' },
      { speaker: '변호인', text: '잠깐만요. 3분 17초 중에 딱 5초만 들려주셨군요.' },
      {
        speaker: '변호인',
        text: '뒤에는 제보자로 보이는 사람의 이름이 나옵니다. 공개하면 그 사람이 위험해질 수 있어요.',
      },
      { speaker: '검사', text: '그 사람이 공범인지 알려면 이름을 가린 채로 어떻게 확인합니까?' },
    ],
    prompts: [
      {
        id: 'Q1',
        title: '녹음을 어디까지 공개할까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q1_audio',
            options: [
              {
                key: 'A',
                label: '모두가 듣도록 녹음 전체를 튼다.',
                judgeLine:
                  '핵심 증거를 공개적으로 검증할 필요가 있습니다. 제3자 정보의 공개 위험은 알고 있습니다.',
                benefit: '공개적 반박·교차검증.',
                cost: '참고인 신원 노출 및 증언 협조 약화 위험.',
                next: 'A11-A',
              },
              {
                key: 'B',
                label: '신원을 가리고 나머지를 듣는다.',
                judgeLine:
                  '핵심 진술은 확인하되, 관련성이 검증되지 않은 신원 정보의 공개는 제한하겠습니다.',
                benefit: '정보 보호와 검증의 절충.',
                cost: '인물 관계·이해관계의 공개 검증이 제한됨.',
                next: 'A11-B',
              },
              {
                key: 'C',
                label: '보호가 필요한지 확인할 때까지 보류한다.',
                judgeLine:
                  '먼저 해당 정보의 위험성과 관련성을 확인하겠습니다. 녹음의 실질적 평가는 그다음에 하겠습니다.',
                benefit: '회복 어려운 공개 피해 예방.',
                cost: '피고인에게 유리할 수도 있는 내용도 함께 늦게 다뤄짐.',
                next: 'A11-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['confession-audio'],
    next: 'B20',
  },
  {
    id: 'A11-A',
    title: '공개 재생',
    appearsIf: { key: 'q1_audio', eq: 'A' },
    lines: [
      { speaker: '검사', text: '녹음 전체를 재생하겠습니다.' },
      { speaker: '녹음 속 경찰관', text: '어떻게 죽였습니까?' },
      {
        speaker: '녹음 속 오지안',
        text: '아직 안 죽었을지도 몰라요. 제가 그 사람이 죽는다고 들었어요. 제발 방송국으로 가주세요.',
      },
      { speaker: '경찰관', text: '누구에게서 그런 말을 들었죠?' },
      {
        speaker: '오지안',
        text: '……제게 처음 연락하라고 한 사람은 방송국 자료팀의 이서원 씨였어요. 그런데 그 사람이 진짜 보낸 건지는 몰라요.',
      },
      {
        speaker: '연출',
        text: '이서원은 실존 인물이지만, 피고인의 진술만으로 메시지 발신자·제보자 X·범행 관련자와 동일하다고 단정하지 않는다. 그 사람을 어둡게 비추거나 악역처럼 클로즈업하지 않는다. 해당 이름의 공개가 후속 조사 협조에 불이익을 주었다는 점만 남긴다.',
        kind: 'direction',
      },
      { speaker: '검사', text: '오지안 씨가 또 다른 사람과 연락한 건 분명합니다.' },
      { speaker: '변호인', text: '같은 녹음에서 민태성 씨를 구해 달라고도 했습니다.' },
    ],
    mutation: {
      audio_policy: 'PUBLIC',
      audio_context: 'HEARD',
      witness_exposure: 'HIGH',
    },
    next: 'B20',
  },
  {
    id: 'A11-B',
    title: '제한 공개',
    appearsIf: { key: 'q1_audio', eq: 'B' },
    lines: [
      { speaker: '재판장', text: '이름은 가리고 나머지를 듣겠습니다.' },
      { speaker: '녹음 속 경찰관', text: '어떻게 죽였습니까?' },
      {
        speaker: '오지안',
        text: '아직 안 죽었을지도 몰라요. 제가 그 사람이 죽는다고 들었어요. 제발 방송국으로 가주세요.',
      },
      {
        speaker: '재판장',
        text: '이름은 따로 확인하겠습니다. 아직 누구와 어떤 사이였는지는 모릅니다.',
      },
    ],
    mutation: {
      audio_policy: 'PROTECTED',
      audio_context: 'HEARD',
      witness_exposure: 'LOW',
    },
    next: 'B20',
  },
  {
    id: 'A11-C',
    title: '녹음 심리 보류',
    appearsIf: { key: 'q1_audio', eq: 'C' },
    lines: [
      {
        speaker: '재판장',
        text: '그 사람을 보호해야 하는지 먼저 확인하겠습니다. 녹음은 여기까지 듣죠.',
      },
      { speaker: '오지안(작게)', text: '그런데 제가 왜 경찰서에 갔는지는 언제 듣나요?' },
      { speaker: '변호인', text: '그 부분도 이 법정에서 다룰 것입니다.' },
    ],
    mutation: {
      audio_policy: 'DEFER',
      audio_context: 'NOT_YET_HEARD',
      witness_exposure: 'LOW',
    },
    next: 'B20',
  },
];
