import type { Scene } from '@/engine/types';

/** 대본 3부 [F60] ~ [F61-C] */
export const F60_F61: Scene[] = [
  {
    id: 'F60',
    title: '17층에서 만나자는 문자 — 같은 다툼, 세 가지 질문',
    lines: [
      {
        speaker: '연출',
        text: '방송국 내 탐사보도 프로그램 관련 문서가 등장한다. 방송 제작에 관여한 여러 직원의 이해관계가 얽혀 있다는 정도만 드러낸다. 이 단계에서 특정 편집자만을 유력 용의자처럼 비추지 않는다.',
        kind: 'direction',
      },
      {
        speaker: '검사',
        text: '민태성 PD는 방송국의 과거 보도 조작 의혹을 취재했습니다. 오지안 씨와 다툰 게 바로 그 방송 때문입니다.',
      },
      {
        speaker: '검사',
        text: '밤 9시 54분, 오지안 씨가 민태성 씨에게 보낸 문자입니다. “17층에 계세요. 제가 곧 갈게요.”',
      },
      {
        speaker: '오지안',
        text: '그 문자는 제가 보낸 게 맞아요. 당시에는 이야기를 더 하려고 했습니다.',
      },
      {
        speaker: '변호인',
        text: '익명 메시지가 오기 **4분 전**이네요. 그때는 만나서 얘기하려던 걸 수도 있죠.',
      },
      {
        speaker: '변호인',
        text: '방송을 걱정했다는 이유만으로 살해할 마음까지 먹었다고 볼 수 있을까요?',
      },
      {
        speaker: '검사',
        text: '그럼 “방송이 나가면 사람이 죽는다”는 말은 협박이었습니까, 경고였습니까?',
      },
    ],
    prompts: [
      {
        id: 'Q6',
        title: '방송을 두고 왜 다퉜을까요?',
        fields: [
          {
            kind: 'choice',
            target: 'q6_motive',
            options: [
              {
                key: 'A',
                label: '방송을 막으면 오지안에게 어떤 이득이 있을까?',
                benefit: '가능한 범행 동기를 검증한다.',
                cost: '피해를 우려한 행동을 이익 추구로 과잉 해석할 위험.',
                next: 'F61-A',
              },
              {
                key: 'B',
                label: '오지안은 무엇을 두려워했을까?',
                benefit: '경고성 발언과 이후 신고 행동 사이의 관련성을 검증한다.',
                cost: '피고인의 해명에 지나치게 주목할 위험.',
                next: 'F61-B',
              },
              {
                key: 'C',
                label: '목격자는 어디까지 들었을까?',
                benefit: '동기 추론의 출발점 자체를 점검한다.',
                cost: '다툼의 실질적 이유가 끝내 드러나지 않을 수 있음.',
                next: 'F61-C',
              },
            ],
          },
        ],
      },
    ],
    gain: ['text-2154'],
    next: 'M65',
  },
  {
    id: 'F61-A',
    title: '이해관계를 조사한다',
    appearsIf: { key: 'q6_motive', eq: 'A' },
    lines: [
      {
        speaker: '검사',
        text: '담당자였던 오지안 씨도 방송이 나가면 불이익을 받을 수 있었습니다.',
      },
      { speaker: '변호인', text: '같은 처지인 제작진이 여럿이었죠.' },
      {
        speaker: '재판장',
        text: '개인적인 이유는 있을 수 있습니다. 누군가와 범행을 짰다는 증거는 더 필요합니다.',
      },
    ],
    mutation: {
      motive_focus: 'SELF_INTEREST',
    },
    next: 'M65',
  },
  {
    id: 'F61-B',
    title: '위험 인지를 조사한다',
    appearsIf: { key: 'q6_motive', eq: 'B' },
    lines: [
      {
        speaker: '오지안',
        text: '누군가를 찾는 사람들이 있었어요. 방송이 나가면 그 사람이 들킬 것 같았어요. 그래서 PD님을 만나려 했죠.',
      },
      { speaker: '검사', text: '그 누군가가 실제 존재했다는 증거는 있습니까?' },
      { speaker: '오지안', text: '명확하게 보여드릴 건 없습니다.' },
      {
        speaker: '재판장',
        text: '피고인이 위험을 느꼈다는 진술과 실제 위험의 존재는 구분하겠습니다.',
      },
    ],
    mutation: {
      motive_focus: 'PERCEIVED_RISK',
    },
    next: 'M65',
  },
  {
    id: 'F61-C',
    title: '증인의 신뢰성을 재점검한다',
    appearsIf: { key: 'q6_motive', eq: 'C' },
    lines: [
      { speaker: '검사', text: '다툰 건 분명합니다. 그 뒤 17층에 있으라고 문자까지 보냈죠.' },
      { speaker: '재판장', text: '쟁점은 언쟁의 존재가 아니라 그 의미입니다.' },
      {
        speaker: '한유라',
        text: '피고인이 화를 낸 건 확실했습니다. 하지만 누굴 위협하는 말이었는지, 누굴 걱정하는 말이었는지는 모르겠습니다.',
      },
    ],
    mutation: {
      motive_focus: 'TESTIMONY_LIMIT',
    },
    next: 'M65',
  },
];
