import { afterEach, describe, expect, it, vi } from 'vitest';
import * as copy from '@/data/result-copy';
import { initialState } from '@/engine/engine';
import { analyze, resultId } from '@/engine/score';
import type { StoryState } from '@/engine/types';
import { newPlayId } from '@/features/play/runner';
import { apiBase, buildRequest, fetchResult, parseResult } from '@/features/result/api';
import { apiView, localView } from '@/features/result/view';

/** 끝까지 답한 판 (분기로 건너뛴 질문 없이) */
const story: StoryState = {
  ...initialState(),
  playId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  answers: {
    q1_audio: 'A', q2_memory: 'B', q3_call: 'A', q4_witness: 'C', q5_sms: 'A', q6_motive: 'B',
    q7_priority: 'A', q8_inference: 'A', q9_last_question: 'C',
    qm_basis: 'A', qg_reconsider: 'B', qj_persuasion: 'C', final_reason: 'D',
  },
  judgment: {
    impression_start: 'B', confidence_start: 40, impression_mid: 'D', guilt_probability_mid: 50,
    confidence_mid: 55, anchor_mid: 'G', verdict: 'NOT_GUILTY', confidence_final: 75,
    remaining_question: 'A',
  },
}; // prettier-ignore

const response = {
  status: 'READY',
  primary: 'O',
  secondary: 'L',
  blended: true,
  report: {
    title: '서버 제목',
    introduction: '서버 소개',
    secondaryDescription: '둘째 소개',
    thinkingStyle: '사고방식',
    persuasion: '설득',
    strengths: '강점',
    cautions: '유의',
    summary: '한 문장',
    notes: ['메모'],
  },
  analysis: {
    evidence: [{ questionId: 'M65-4', choice: 'G', description: '해당 없음' }],
    verdict: 'NOT_GUILTY',
    notice: '안내',
  },
};

afterEach(() => vi.unstubAllGlobals());

describe('결과 API 요청', () => {
  it('answers 는 서버가 채점하는 질문만 (질문 id 키), 판결·확신·playId 는 최상위', () => {
    const body = buildRequest(story);
    expect(body.answers).toEqual({
      Q1: 'A', Q2: 'B', Q3: 'A', Q4: 'C', Q5: 'A', Q6: 'B', Q7: 'A', Q8: 'A', Q9: 'C',
      QM: 'A', QG: 'B', QJ: 'C', 'Q10-3': 'D',
    }); // prettier-ignore
    // 서버가 모르는 문항 (#119)
    for (const id of ['Q0', 'M65', 'M65-4', 'Q10-4', 'Q10-1'])
      expect(body.answers).not.toHaveProperty(id);
    expect(body).toMatchObject({
      verdict: 'NOT_GUILTY',
      confidenceStart: 40,
      confidenceMid: 55,
      confidenceFinal: 75,
      playId: story.playId,
    });
  });

  it('답하지 않은 질문은 빼고 보낸다', () => {
    const answers = { ...story.answers };
    delete answers.q7_priority;
    expect(buildRequest({ ...story, answers }).answers).not.toHaveProperty('Q7');
  });

  it('playId 는 UUID 모양', () => {
    expect(newPlayId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('서버 주소 끝의 / 는 뺀다', () => {
    expect(apiBase({ VITE_API_BASE_URL: ' https://api.example.com/ ' })).toBe(
      'https://api.example.com',
    );
    expect(apiBase({})).toBe('');
  });
});

describe('결과 API 응답', () => {
  it('모양이 맞으면 그대로, 필요한 글이 빠지면 null', () => {
    expect(parseResult(response)?.report.title).toBe('서버 제목');
    expect(parseResult({ ...response, status: 'DONE' })).toBeNull();
    expect(parseResult({ ...response, primary: 'X' })).toBeNull();
    expect(parseResult({ ...response, report: { ...response.report, title: 1 } })).toBeNull();
    expect(parseResult(null)).toBeNull();
  });

  it('주소가 없으면 부르지 않는다', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(await fetchResult(story, '')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('200 이면 응답, 400·네트워크 오류·시간 초과면 null', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ok = vi.fn(async () => new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', ok);
    expect((await fetchResult(story, 'https://api.test'))?.primary).toBe('O');
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/api/psychology-tests/12-minute-confession/results');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string).playId).toBe(story.playId);

    vi.stubGlobal('fetch', async () => new Response('{}', { status: 400 }));
    expect(await fetchResult(story, 'https://api.test')).toBeNull();

    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('network')));
    expect(await fetchResult(story, 'https://api.test')).toBeNull();

    // 응답이 오지 않으면 시간 초과로 끊는다
    vi.stubGlobal(
      'fetch',
      (_: string, init: RequestInit) =>
        new Promise((_resolve, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('abort', 'AbortError')),
          ),
        ),
    );
    expect(await fetchResult(story, 'https://api.test', 20)).toBeNull();
  });
});

describe('결과 보기 데이터', () => {
  it('API 응답: 리포트 글과 결과 id', () => {
    const parsed = parseResult(response)!;
    const view = apiView(parsed, story, copy);
    expect(view).toMatchObject({
      source: 'api',
      id: 'court-ol',
      title: '서버 제목',
      summary: '한 문장',
      intro: ['서버 소개', '둘째 소개'],
      thinking: ['사고방식'],
      notes: ['메모'],
      content: { title: '서버 제목', summary: '서버 소개' },
    });
    expect(view.details.picks[0].label).toBe('해당 없음');
    expect(view.details.note).toBe('안내');
    expect(view.details.facts.map((f) => f.value)).toEqual([40, 75, '무죄']);
  });

  it('단일 성향이어도 서버가 보낸 둘째 성향 소개를 소개 아래에 보인다 (#182)', () => {
    const single = parseResult({ ...response, blended: false })!;
    expect(apiView(single, story, copy)).toMatchObject({
      id: 'court-o',
      intro: ['서버 소개', '둘째 소개'],
    });
  });

  it('게임 안 계산: 지금 규칙의 결과 id·제목', () => {
    const analysis = analyze(story.answers);
    const view = localView(story, copy);
    expect(view.source).toBe('local');
    expect(view.id).toBe(resultId(analysis));
    expect(view.content).toEqual(copy.resultContent(analysis));
  });
});
