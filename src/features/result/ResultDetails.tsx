import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import type * as ResultCopyModule from '@/data/result-copy';
import { Emphasis } from '@/features/play/Typewriter';
import type { ResultView } from './view';

type Props = {
  details: ResultView['details'];
  copy: typeof ResultCopyModule;
};

/**
 * "내 선택이 어떻게 반영됐나요?" (RESULT 추가 보기, 5.3 하단 접이식). 누를 때만 펼친다.
 * 근거는 결과에 반영된 선택 (사용자 결정: 질문 제목 — 고른 선택지). 결과 API 면 서버가 준 근거.
 * 확신도와 판결은 여기서만 보인다 (5.2: 후일담·접이식 근거에서만).
 */
export function ResultDetails({ details, copy }: Props) {
  const [open, setOpen] = useState(false);
  const { DETAILS_COPY } = copy;

  return (
    <section className="result-details">
      <button
        type="button"
        className="result-toggle"
        aria-expanded={open}
        aria-controls="result-details-body"
        onClick={() => setOpen((v) => !v)}
      >
        {DETAILS_COPY.toggle}
      </button>

      {open && (
        <div id="result-details-body" className="result-details-body">
          <h2>{DETAILS_COPY.title}</h2>
          {details.axes.map((axis) => (
            <p key={axis} className="result-axes">
              {axis}
            </p>
          ))}

          {details.picks.length > 0 && (
            <ul className="result-picks">
              {details.picks.map((pick, i) => (
                <li key={i}>
                  <span>{pick.title}</span>
                  {/* 한 요소로 감싼다 — li 가 grid 라 글자 조각과 강조가 따로 칸이 되지 않게 */}
                  <p>
                    <Emphasis text={pick.label} />
                  </p>
                </li>
              ))}
            </ul>
          )}

          {details.facts.length > 0 && (
            <dl className="result-facts">
              {details.facts.map((fact) => (
                <Fragment key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </Fragment>
              ))}
            </dl>
          )}

          <p className="result-note">{details.note}</p>
        </div>
      )}
    </section>
  );
}
