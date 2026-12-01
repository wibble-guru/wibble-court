import { promptTitle } from '@/data/prompt-title';
import type { Ref } from 'preact';
import { useState } from 'preact/hooks';
import type { AnswerInput } from '@/engine/engine';
import type { Field, Prompt } from '@/engine/types';
import { cx } from '@/lib/cx';
import { Emphasis } from '@/features/play/Typewriter';
import { usePromptInput } from '@/features/play/usePromptInput';
import type { InkEntry } from './NotebookInk';
import { NotebookWriting } from './NotebookWriting';
import { needsConfirm } from './thought';
import { writtenLines } from './written';
import './thought.css';

/** 배경 공책 펜 자국 겹 (#131) — PlayScreen 이 이 청크에서 같이 받아 기록장 배경 겹에 놓는다 */
export { NotebookInk, type InkEntry } from './NotebookInk';

/** 보기 글자가 모두 이만큼 이하로 짧으면 두 칸씩 놓아 시트가 덜 길어지게 한다 (#98) */
const SHORT_LABEL = 6;
const isShort = (field: Extract<Field, { kind: 'choice' }>) =>
  field.options.every((o) => o.label.length <= SHORT_LABEL);

type Props = {
  prompt: Prompt;
  /** 확정 버튼 글자 (대본에 없는 문구 — PlayScreen 의 UI_COPY) */
  confirmLabel: string;
  onSubmit: (input: AnswerInput) => void;
  titleRef?: Ref<HTMLHeadingElement>;
  /** 공책에 적은 줄을 배경 공책에도 남긴다 (#131) */
  onInk?: (entry: InkEntry) => void;
};

/**
 * 생각 기록 화면: 재판장 책상의 기록장(L-08) 위에 놓인 종이 한 장.
 * 법정 UI(숯색·금 테두리)와 반대로 밝은 종이·먹 글자 — 검사·변호인에게 보이지 않는 내 기록.
 * 고르면 빈 동그라미를 먹으로 채운다. 정답 표시·점수 힌트 없음.
 * 판결(Q10-1)은 두 칸을 같은 모양으로 두고, 고르면 대본의 판결 대사를 보인 뒤 [기록하기]로 확정.
 * 기록하면 종이가 사라지고 배경 공책에 고른 답이 손글씨로 적힌 뒤 넘어간다 (#109, NotebookWriting).
 */
export function ThoughtRecord({ prompt, confirmLabel, onSubmit, titleRef, onInk }: Props) {
  const verdict = needsConfirm(prompt);
  // 기록한 답: 공책에 다 적고 나서 onSubmit 으로 넘긴다
  const [written, setWritten] = useState<AnswerInput | null>(null);
  const { input, set, ready, immediate, submit } = usePromptInput(
    prompt,
    (answer) => setWritten((prev) => prev ?? answer),
    verdict,
  );
  const verdictLine = verdict
    ? prompt.fields
        .flatMap((f) => (f.kind === 'choice' ? f.options : []))
        .find((o) => (o.value ?? o.key) === input.verdict)?.judgeLine
    : undefined;
  // 아직 고르지 않은 질문 (#98): [기록하기]를 누르면 그 질문으로 내려 보여 주고 표시한다
  const [missing, setMissing] = useState<string | null>(null);

  function confirm() {
    if (ready) return submit();
    const field = prompt.fields.find((f) => input[f.target] === undefined);
    if (!field) return;
    setMissing(field.target);
    const first = document.querySelector<HTMLElement>(`[data-field="${field.target}"] .mark`);
    first?.scrollIntoView({ block: 'center' });
    first?.focus({ preventScroll: true });
  }

  return (
    <>
      <section
        className={cx('sheet', written && 'is-written')}
        aria-labelledby="prompt-title"
        inert={written !== null}
      >
        <h2 id="prompt-title" ref={titleRef} tabIndex={-1} className="sheet-title">
          <Emphasis text={promptTitle(prompt)} />
        </h2>
        {prompt.memo && (
          <p className="sheet-memo">
            <Emphasis text={prompt.memo} />
          </p>
        )}

        <div className="sheet-body">
          {prompt.fields.map((field) =>
            field.kind === 'choice' ? (
              <fieldset
                key={field.target}
                data-field={field.target}
                className={cx(
                  'sheet-field',
                  verdict && 'is-verdict',
                  !verdict && isShort(field) && 'is-short',
                  missing === field.target && input[field.target] === undefined && 'is-missing',
                )}
              >
                {field.label && <legend>{field.label}</legend>}
                {field.options.map((option) => {
                  const value = option.value ?? option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      className="mark"
                      aria-pressed={immediate ? undefined : input[field.target] === value}
                      onClick={() => set(field, value)}
                    >
                      <Emphasis text={option.label} />
                    </button>
                  );
                })}
              </fieldset>
            ) : (
              <label key={field.target} className="sheet-field sheet-slider">
                {field.label && <span className="sheet-label">{field.label}</span>}
                <span className="sheet-slider-row">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Number(input[field.target])}
                    style={{ '--v': Number(input[field.target]) }}
                    onInput={(e) => set(field, Number(e.currentTarget.value))}
                  />
                  <output>{input[field.target]}</output>
                </span>
                {field.hint && (
                  <small>
                    <Emphasis text={field.hint} />
                  </small>
                )}
              </label>
            ),
          )}

          {verdictLine && (
            <p className="sheet-verdict-line" aria-live="polite">
              {verdictLine}
            </p>
          )}
        </div>

        {!immediate && (
          // disabled 대신 aria-disabled: 눌렀을 때 빠진 질문을 알려 줄 수 있게
          <button
            type="button"
            className="sheet-confirm"
            aria-disabled={!ready || undefined}
            onClick={confirm}
          >
            {confirmLabel}
          </button>
        )}
      </section>
      {written && (
        <NotebookWriting
          lines={writtenLines(prompt, written)}
          onDone={() => onSubmit(written)}
          inkId={prompt.id}
          onInk={onInk}
        />
      )}
    </>
  );
}
