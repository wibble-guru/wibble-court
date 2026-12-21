import { useEffect, useRef, useState } from 'preact/hooks';
import type * as ResultCopyModule from '@/data/result-copy';
import { Emphasis } from '@/features/play/Typewriter';
import { useScrollFade } from '@/lib/scroll-fade';
import { ResultDetails } from './ResultDetails';
import type { ResultView } from './view';
import { ResultTools } from '@/ResultTools';
import { verdictCard } from './verdictCard';
import './result.css';

type Copy = typeof ResultCopyModule;

/** 결과 문구 청크 (J100 에서 미리 받기 시작 — loadResultCopy) */
let copyPromise: Promise<Copy> | null = null;
export function loadResultCopy(): Promise<Copy> {
  copyPromise ??= import('@/data/result-copy');
  return copyPromise;
}

type Props = {
  /** 결과 보기 데이터 (view.ts — 결과 API 응답 또는 게임 안 계산) */
  view: ResultView;
  /** 에필로그로 진행하거나 건너뛴 진실을 확인한다. 끝까지 읽은 뒤에는 판정만 남는다. */
  actions: { label: string; onClick: () => void }[];
};

/**
 * RESULT (대본 5부). 법정 배경이 사라진 자리에 질문 → 내레이션 → 결과 카드(5.7 템플릿 순서).
 * 판결·사건 이름·퍼센트는 메인에 없다 (5.3). 확신 변화는 ±20 이상일 때 한 줄만 (5.6).
 * 가독성(#113): 결과 제목이 첫 시선, "한 문장으로"는 제목 바로 아래로 올린다 (사용자 결정 — 5.7 순서에서 이것만 바뀜).
 * 강점·유의는 PC 에서 나란히 (result-pair).
 * 내용은 결과 보기 데이터(#117)에서, 화면 위 질문·소제목은 결과 문구(result-copy)에서.
 */
export function ResultScreen({ view, actions }: Props) {
  const [copy, setCopy] = useState<Copy | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const fadeRef = useScrollFade<HTMLElement>();

  useEffect(() => {
    let alive = true;
    void loadResultCopy().then((m) => alive && setCopy(m));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), [copy]);

  if (!copy) {
    return (
      <div className="result-page">
        <main className="result-screen" aria-busy="true" />
      </div>
    );
  }
  const { RESULT_COPY } = copy;
  const h = RESULT_COPY.headings;

  // 바탕색은 바깥(result-page)에: 스크롤 칸 끝을 흐려도(.scroll-quiet) 바탕은 그대로
  return (
    <div className="result-page">
      <main ref={fadeRef} className="result-screen scroll-quiet">
        <header className="result-head">
          <p className="result-question">{RESULT_COPY.question}</p>
          <p className="result-narration">{RESULT_COPY.narration}</p>
        </header>

        <article className="result-card" aria-labelledby="result-title">
          <h1 id="result-title" ref={titleRef} tabIndex={-1}>
            {view.title}
          </h1>

          {!view.insufficient && view.summary && (
            <section className="result-summary">
              <h2>{h.oneLine}</h2>
              <p className="result-one">{view.summary}</p>
            </section>
          )}
          <ResultTools text={`12분 앞선 자백 · ${view.title}`} draw={() => verdictCard(view)} />
          {view.intro.map((paragraph, i) => (
            <p key={i} className={i === 0 ? 'result-lead' : undefined}>
              {paragraph}
            </p>
          ))}

          {!view.insufficient && (
            <>
              {view.thinking.length > 0 && (
                <section>
                  <h2>{h.thinking}</h2>
                  <div className="result-thinking">
                    {view.thinking.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              )}
              {view.persuasion && (
                <section>
                  <h2>{h.persuasion}</h2>
                  <p>
                    <Emphasis text={view.persuasion} />
                  </p>
                </section>
              )}
              <div className="result-pair">
                {view.strength && (
                  <section>
                    <h2>{h.strength}</h2>
                    <p>{view.strength}</p>
                  </section>
                )}
                {view.caution && (
                  <section>
                    <h2>{h.caution}</h2>
                    <p>{view.caution}</p>
                  </section>
                )}
              </div>
            </>
          )}

          {view.notes.map((note, i) => (
            <p key={i} className="result-reason">
              {note}
            </p>
          ))}
          {view.change && <p className="result-change">{view.change}</p>}
        </article>

        <ResultDetails details={view.details} copy={copy} />

        {actions.length > 0 && (
          <div className="result-actions">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                className="result-next"
                onClick={action.onClick}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
