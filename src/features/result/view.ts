/**
 * 결과 보기 데이터 (#117). 게임 안 계산(score + result-copy)과 결과 API 응답을 같은 모양으로 바꿔
 * 결과 화면(ResultScreen·ResultDetails)과 사이트 결과 전송이 하나만 보게 한다.
 * 화면 위 질문·내레이션·소제목·버튼 글자는 어느 쪽이든 result-copy 그대로.
 */
import type { ResultContent } from '@wibble-guru/boilerplate';
import { promptTitle } from '@/data/prompt-title';
import type * as ResultCopyModule from '@/data/result-copy';
import { SCENES } from '@/data/scenes';
import {
  FINAL_REASON_AXIS,
  analyze,
  resultId,
  supportingChoices,
  type Analysis,
  type Axis,
} from '@/engine/score';
import type { Prompt, StoryState } from '@/engine/types';
import type { ApiResult } from './api';

type Copy = typeof ResultCopyModule;

export type ResultView = {
  /** 어디서 왔는지 (확인·디버깅용) */
  source: 'api' | 'local';
  /** 사이트로 보내는 결과 id (court-o, court-ol, court-mixed …) */
  id: string;
  /** 사이트로 보내는 결과 내용 */
  content: ResultContent;
  insufficient: boolean;
  title: string;
  /** 한 문장 요약 (#113: 제목 바로 아래). 없으면 그 줄을 그리지 않는다 */
  summary: string;
  /** 소개 단락. 첫째가 굵은 소개(lead) */
  intro: string[];
  thinking: string[];
  persuasion: string;
  strength: string;
  caution: string;
  /** 아래 메모 줄 (추가 근거 문장 등) */
  notes: string[];
  /** 확신 변화 한 줄 (5.6, 게임 안 계산만) */
  change: string | null;
  details: {
    /** 성향 이름 (접이식 근거에서만) */
    axes: string[];
    /** 결과에 반영된 선택: 질문 제목 — 고른 것 */
    picks: { title: string; label: string }[];
    facts: { label: string; value: string | number }[];
    note: string;
  };
};

const prompts: Prompt[] = Object.values(SCENES).flatMap((scene) => scene?.prompts ?? []);

/** 데이터의 질문 제목과 고른 선택지 문장 (대본 그대로) */
function choiceOf(target: string, value: string | undefined) {
  for (const prompt of prompts) {
    for (const field of prompt.fields) {
      if (field.kind !== 'choice' || field.target !== target) continue;
      const option = field.options.find((o) => (o.value ?? o.key) === value);
      return { title: promptTitle(prompt), label: option?.label ?? '' };
    }
  }
  return null;
}

/** 질문 id(`M65-4` 처럼 항목 번호가 붙을 수 있음)의 질문 제목 */
function titleOfQuestion(questionId: string): string {
  const prompt = prompts.find(
    (p) => p.id === questionId.replace(/-\d+$/, '') || p.id === questionId,
  );
  return prompt ? promptTitle(prompt) : questionId;
}

function axesOf(a: Pick<Analysis, 'status' | 'blended' | 'primary' | 'secondary'>): Axis[] {
  if (a.status !== 'READY') return [];
  return a.blended ? [a.primary, a.secondary] : [a.primary];
}

/** 접이식 근거의 숫자·판결 (어느 쪽이든 이번 판의 기록) */
function factsOf(story: StoryState, verdict: string | undefined): ResultView['details']['facts'] {
  const facts: ResultView['details']['facts'] = [];
  const q0 = prompts.find((p) => p.id === 'Q0');
  const q10_2 = prompts.find((p) => p.id === 'Q10-2');
  const { confidence_start, confidence_final } = story.judgment;
  if (q0 && confidence_start !== undefined)
    facts.push({ label: promptTitle(q0), value: confidence_start });
  if (q10_2 && confidence_final !== undefined)
    facts.push({ label: promptTitle(q10_2), value: confidence_final });
  const v = choiceOf('verdict', verdict);
  if (v?.label) facts.push({ label: v.title, value: v.label });
  return facts;
}

/** 게임 안 계산 (API 가 없거나 실패했을 때) — 예전 ResultScreen 의 조립 그대로 (5.7) */
export function localView(story: StoryState, copy: Copy): ResultView {
  const { AXIS_COPY, AXIS_LABEL, BLEND_COPY, DETAILS_COPY, RESULT_COPY, resultContent } = copy;
  const { answers, judgment } = story;
  const analysis = analyze(answers);
  const insufficient = analysis.status === 'INSUFFICIENT';
  const main = AXIS_COPY[analysis.primary];
  const blend = analysis.blended ? BLEND_COPY[resultId(analysis).replace('court-', '')] : null;

  const start = judgment.confidence_start;
  const final = judgment.confidence_final;
  const change =
    start === undefined || final === undefined
      ? null
      : final - start >= 20
        ? RESULT_COPY.confidenceUp
        : start - final >= 20
          ? RESULT_COPY.confidenceDown
          : null;

  // 5.7 조립 5번: Q10-3 이 가리키는 축이 주 성향과 다르면 보조 문장 한 줄 (빈칸 = Q10-3 선택지 문장)
  const reasonAxis = answers.final_reason ? FINAL_REASON_AXIS[answers.final_reason] : undefined;
  const axes = axesOf(analysis);
  const reasonLabel =
    !insufficient && reasonAxis && !axes.includes(reasonAxis)
      ? choiceOf('final_reason', answers.final_reason)?.label
      : undefined;

  const picks = (analysis.status === 'READY' ? supportingChoices(answers, axes) : [])
    .map((pick) => choiceOf(pick.key, pick.value))
    .filter((c): c is { title: string; label: string } => !!c);

  const details: ResultView['details'] = {
    axes: axes.map((a) => AXIS_LABEL[a]),
    picks,
    facts: factsOf(story, judgment.verdict),
    note: DETAILS_COPY.note,
  };
  const base = {
    source: 'local' as const,
    id: resultId(analysis),
    content: resultContent(analysis),
    change,
    details,
  };

  if (insufficient) {
    return {
      ...base,
      insufficient,
      title: RESULT_COPY.insufficient,
      summary: '',
      intro: [RESULT_COPY.insufficientDetail],
      thinking: [],
      persuasion: '',
      strength: '',
      caution: '',
      notes: [],
    };
  }
  return {
    ...base,
    insufficient,
    title: blend?.title ?? main.headline,
    summary: blend?.oneLine ?? main.oneLine,
    intro: blend
      ? [
          blend.first,
          AXIS_COPY[analysis.primary].introShort,
          AXIS_COPY[analysis.secondary].introShort,
        ]
      : [main.intro],
    thinking: blend ? blend.thinking : [main.thinking],
    persuasion: blend?.persuasion ?? main.persuasion,
    strength: blend?.strength ?? main.strength,
    caution: blend?.caution ?? main.caution,
    notes: reasonLabel
      ? [`${DETAILS_COPY.finalReason[0]}${reasonLabel}${DETAILS_COPY.finalReason[1]}`]
      : [],
  };
}

/** 결과 API 응답 → 결과 보기 데이터. 소제목·질문 같은 화면 글자는 게임 쪽 그대로 */
export function apiView(result: ApiResult, story: StoryState, copy: Copy): ResultView {
  const { report, analysis } = result;
  const axes = axesOf(result);
  return {
    source: 'api',
    id: resultId(result),
    content: {
      intro: copy.RESULT_COPY.question,
      title: report.title,
      summary: report.introduction,
    },
    insufficient: result.status === 'INSUFFICIENT',
    title: report.title,
    summary: report.summary,
    // 서버는 단일 성향에도 둘째 성향 소개를 보낸다 — 화면은 게임 안 계산처럼 복합일 때만 (#119)
    intro: [report.introduction, result.blended ? report.secondaryDescription : ''].filter(Boolean),
    thinking: report.thinkingStyle ? [report.thinkingStyle] : [],
    persuasion: report.persuasion,
    strength: report.strengths,
    caution: report.cautions,
    notes: report.notes,
    change: null,
    details: {
      axes: axes.map((a) => copy.AXIS_LABEL[a]),
      picks: analysis.evidence.map((e) => ({
        title: titleOfQuestion(e.questionId),
        label: e.description,
      })),
      facts: factsOf(story, analysis.verdict ?? story.judgment.verdict),
      note: analysis.notice || copy.DETAILS_COPY.note,
    },
  };
}
