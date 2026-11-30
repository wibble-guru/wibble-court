/**
 * 결과 API (#117): `POST {VITE_API_BASE_URL}/api/psychology-tests/12-minute-confession/results`
 * 답을 보내 판단 성향과 결과 리포트를 받는다. 실패하면 null — 부르는 쪽(view.ts)이 게임 안 계산으로 넘어간다.
 * 결과 청크에만 들어간다 (본편 번들 50KB 한도).
 */
import { SCENES } from '@/data/scenes';
import { AXES, type Axis } from '@/engine/score';
import type { Prompt, StoryState } from '@/engine/types';

const PATH = '/api/psychology-tests/12-minute-confession/results';
/** 이보다 오래 기다리지 않는다 (암전 중이라 화면이 멈춘 것처럼 보이지 않게) */
export const API_TIMEOUT_MS = 6000;

export type ApiRequest = {
  answers: Record<string, string>;
  verdict?: 'GUILTY' | 'NOT_GUILTY';
  confidenceStart?: number;
  confidenceMid?: number;
  confidenceFinal?: number;
  playId?: string;
};

export type ApiResult = {
  status: 'READY' | 'INSUFFICIENT';
  primary: Axis;
  secondary: Axis;
  blended: boolean;
  report: {
    title: string;
    introduction: string;
    secondaryDescription: string;
    thinkingStyle: string;
    persuasion: string;
    strengths: string;
    cautions: string;
    summary: string;
    notes: string[];
  };
  analysis: {
    evidence: { questionId: string; choice: string; description: string }[];
    verdict?: 'GUILTY' | 'NOT_GUILTY';
    notice: string;
  };
};

const prompts: Prompt[] = Object.values(SCENES).flatMap((scene) => scene?.prompts ?? []);

/**
 * answers 키 = 대본의 질문 id. 한 질문에 선택 항목이 여럿이면(M65) 둘째부터 `질문id-항목번호` (M65 4번 → `M65-4`).
 * 판결(verdict)과 확신 슬라이더는 최상위 값으로 따로 보낸다. 답하지 않은 질문(분기로 건너뜀)은 뺀다
 */
export function buildRequest(story: StoryState): ApiRequest {
  const values: Record<string, unknown> = { ...story.answers, ...story.judgment };
  const answers: Record<string, string> = {};
  for (const prompt of prompts) {
    let first = true;
    prompt.fields.forEach((field, index) => {
      if (field.kind !== 'choice' || field.target === 'verdict') return;
      const value = values[field.target];
      const key = first ? prompt.id : `${prompt.id}-${index + 1}`;
      first = false;
      if (typeof value === 'string') answers[key] = value;
    });
  }
  const { judgment } = story;
  return {
    answers,
    verdict: judgment.verdict,
    confidenceStart: judgment.confidence_start,
    confidenceMid: judgment.confidence_mid,
    confidenceFinal: judgment.confidence_final,
    playId: story.playId,
  };
}

const isText = (v: unknown): v is string => typeof v === 'string';
const isAxis = (v: unknown): v is Axis => AXES.includes(v as Axis);

/** 응답 모양 확인. 필요한 글이 빠졌으면 null (게임 안 계산으로) */
export function parseResult(data: unknown): ApiResult | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const report = (d.report ?? {}) as Record<string, unknown>;
  const analysis = (d.analysis ?? {}) as Record<string, unknown>;
  if (d.status !== 'READY' && d.status !== 'INSUFFICIENT') return null;
  if (!isAxis(d.primary) || !isAxis(d.secondary) || typeof d.blended !== 'boolean') return null;
  if (!isText(report.title) || !isText(report.introduction)) return null;
  const text = (v: unknown) => (isText(v) ? v : '');
  const evidence = Array.isArray(analysis.evidence) ? analysis.evidence : [];
  return {
    status: d.status,
    primary: d.primary,
    secondary: d.secondary,
    blended: d.blended,
    report: {
      title: report.title,
      introduction: report.introduction,
      secondaryDescription: text(report.secondaryDescription),
      thinkingStyle: text(report.thinkingStyle),
      persuasion: text(report.persuasion),
      strengths: text(report.strengths),
      cautions: text(report.cautions),
      summary: text(report.summary),
      notes: Array.isArray(report.notes) ? report.notes.filter(isText) : [],
    },
    analysis: {
      evidence: evidence
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .map((e) => ({
          questionId: text(e.questionId),
          choice: text(e.choice),
          description: text(e.description),
        }))
        .filter((e) => e.description),
      verdict:
        analysis.verdict === 'GUILTY' || analysis.verdict === 'NOT_GUILTY'
          ? analysis.verdict
          : undefined,
      notice: text(analysis.notice),
    },
  };
}

/** 서버 주소 (끝의 / 는 뺀다). 비어 있으면 API 를 부르지 않는다 */
export function apiBase(env: { VITE_API_BASE_URL?: string } = import.meta.env): string {
  return (env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
}

/** API 를 부른다. 주소가 없거나, 오류·시간 초과·모양이 다르면 null */
export async function fetchResult(
  story: StoryState,
  base = apiBase(),
  timeoutMs = API_TIMEOUT_MS,
): Promise<ApiResult | null> {
  if (!base) return null;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}${PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(buildRequest(story)),
      signal: abort.signal,
    });
    if (!res.ok) {
      console.warn(`[result-api] ${res.status} — 게임 안 계산으로 보여 줍니다`);
      return null;
    }
    const parsed = parseResult(await res.json());
    if (!parsed) console.warn('[result-api] 응답 모양이 달라 게임 안 계산으로 보여 줍니다');
    return parsed;
  } catch (error) {
    console.warn('[result-api] 요청 실패 — 게임 안 계산으로 보여 줍니다', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
