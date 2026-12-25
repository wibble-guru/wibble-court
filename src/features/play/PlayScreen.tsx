import { isGavelCue, music, playEffect } from '@/features/audio/audio';
import { promptTitle } from '@/data/prompt-title';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { evidenceObjectSrc } from '@/data/assets';
import { Backdrop } from '@/components/Backdrop';
import { SceneBackground } from '@/components/SceneBackground';
import { INSERTS, messageView } from '@/data/evidence';
import { sceneTitle } from '@/data/scene-title';
import { JUDGE_AT_PROMPT } from '@/data/characters';
import { poseAt, poseSrcsIn } from '@/data/line-poses';
import { nextScenes, upcomingBackgrounds } from '@/data/scene-bg';
import { SCENES } from '@/data/scenes';
import { EvidenceBar } from '@/features/evidence/EvidenceBar';
import { Messenger } from '@/features/evidence/Messenger';
import { Epilogue } from '@/features/epilogue/Epilogue';
import { Notebook } from '@/features/notebook/Notebook';
import { loadResult } from '@/features/result/load';
import { isThoughtPrompt } from '@/features/thought/thought';
import type {
  InkEntry,
  NotebookInk as NotebookInkComponent,
  ThoughtRecord as ThoughtRecordComponent,
} from '@/features/thought/ThoughtRecord';
import type { PeopleData } from '@/components/SceneBackground';
import { cx } from '@/lib/cx';
import { preloadBackground, preloadImage } from '@/lib/preload';
import { useStory } from '@/store/story';
import type { AnswerInput } from '@/engine/engine';
import type { EvidenceId } from '@/engine/types';
import type { EvidenceModal as EvidenceModalComponent } from '@/features/evidence/EvidenceModal';
import { DialogueBox } from './DialogueBox';
import { keyAction, keyTargetOf } from './keys';
import { PromptPanel } from './PromptPanel';
import {
  answerWalk,
  backdropOf,
  currentPrompt,
  lineKeyOf,
  stepBack,
  stepForward,
  visibleLines,
  walkFrom,
  type Play,
  type Walk,
} from './runner';
import { Emphasis, Typewriter } from './Typewriter';
import './play.css';

type Props = {
  /** 처음부터면 startPlay(), 이어서면 저장된 진행 */
  start: Play;
  /** 장면이 더 없을 때 (엔딩 뒤 → RESULT, 에필로그 뒤 → 결과 전송) */
  onEnd: (play: Play) => void;
};

/** 대본에 없는 화면 문구. 한곳에 모은다 (보조기기용 대화창 이름, 확정 버튼) */
const UI_COPY = { nextLine: '다음 대사', confirm: '기록하기' };

/**
 * 플레이 화면 (P00 ~ 엔딩). 진행은 runner 가, 이 화면은 배치와 입력만.
 * - 대사 단계: 대화창(이름표 + 타자 효과). 누르면 다 안 나왔으면 전부 표시, 다 나왔으면 다음 대사
 * - 법정 질문: 대화창에 질문 제목·메모, 선택지는 PC 오른쪽 열·모바일 세로 대화창 위
 * - 생각 기록 질문(Q0, M65 …): 기록장 배경 위 종이 한 장 (features/thought)
 * - 왼쪽 위 저울 엠블럼(기록장, features/notebook) + 장면 제목 막대. 기록장이 열려 있는 동안 대사 넘김을 막는다
 * - 왼쪽 위 장면 제목 아래 증거 상자 (features/evidence). 칸·갈매기를 누르면 증거 모달, 떠 있는 동안 대사 넘김을 막는다
 * - PC 키: Space 는 클릭과 같이 글자를 먼저 전부 표시하고, Enter·→ 는 다음 대사, ← 는 이전 대사.
 *   ← 는 마지막으로 답한 질문 뒤까지 (앞 장면 포함). 돌아간 대사와
 *   돌아온 뒤 다시 지나는 대사는 타자 효과 없이 전부 보인다 (runner Walk)
 * 바뀔 때마다 이어하기용으로 저장하고, 끝나면 저장을 지운다.
 */
export function PlayScreen({ start, onEnd }: Props) {
  const saveStory = useStory((s) => s.saveStory);
  const [walk, setWalk] = useState<Walk>(() => walkFrom(start));
  const { play } = walk;
  const { cursor } = play;
  const lineKey = lineKeyOf(play);
  /** 끝까지 나타난 대사의 key (타자 효과가 끝났거나 눌러서 건너뜀) */
  const [revealed, setRevealed] = useState('');
  const done = lineKey !== '' && revealed === lineKey;
  const [notebookOpen, setNotebookOpen] = useState(false);
  /** 증거 모달: 닫힘 = null, { id: null } = 목록 */
  const [evidenceView, setEvidenceView] = useState<{ id: EvidenceId | null } | null>(null);
  const closeEvidence = useCallback(() => setEvidenceView(null), []);
  const modalOpen = notebookOpen || evidenceView !== null;
  /** 증거 모달은 별도 청크 (본편 번들 50KB 한도, 계획서 71) — 첫 증거가 생기면 미리 받아 둔다 */
  const [EvidenceModal, setEvidenceModal] = useState<typeof EvidenceModalComponent | null>(null);
  /** 배경 공책 펜 자국 (#131): 생각 기록마다 쌓이고, 기록장 배경이 사라진 뒤 지운다 */
  const [NotebookInk, setNotebookInk] = useState<typeof NotebookInkComponent | null>(null);
  const [ink, setInk] = useState<InkEntry[]>([]);
  const addInk = useCallback(
    (entry: InkEntry) => setInk((list) => [...list.filter((e) => e.id !== entry.id), entry]),
    [],
  );
  /** 생각 기록 시트도 별도 청크 (#98, 본편 번들 50KB 한도) — 플레이 화면에 들어오면 바로 받아 둔다 */
  const [ThoughtRecord, setThoughtRecord] = useState<typeof ThoughtRecordComponent | null>(null);
  useEffect(() => {
    void import('@/features/thought/ThoughtRecord').then((m) => {
      setThoughtRecord(() => m.ThoughtRecord);
      setNotebookInk(() => m.NotebookInk);
    });
  }, []);
  /** 배경 속 픽셀 인물 겹도 별도 청크 (#105, 본편 번들 50KB 한도) — 플레이 화면에 들어오면 바로 받는다 */
  const [people, setPeople] = useState<PeopleData | null>(null);
  useEffect(() => {
    void import('@/data/scene-people').then((m) => setPeople(() => m));
  }, []);

  // 진행할 때마다 저장. 끝(엔딩 뒤 RESULT, 에필로그 뒤)도 저장해 두고 App 이 다음 화면을 정한다
  useEffect(() => {
    saveStory(play);
    if (cursor.at === 'end') onEnd(play);
  }, [play, cursor.at, saveStory, onEnd]);

  // 증거 화면: 정해진 대사부터 그 장면의 대사가 끝날 때까지 (질문 단계에서는 숨김)
  const sceneLines = cursor.at === 'line' ? visibleLines(cursor.sceneId, play.story) : [];
  const cue = cursor.at === 'line' ? INSERTS[cursor.sceneId as keyof typeof INSERTS] : undefined;
  const cueAt = cue
    ? sceneLines.findIndex((l) => l.speaker === cue.speaker && l.text.startsWith(cue.starts ?? ''))
    : -1;
  const insert =
    cue && cursor.at === 'line' && cueAt >= 0 && cursor.index >= cueAt ? cue.insert : null;
  // 메시지는 메신저 화면: 말풍선 대사 동안은 대화창 대신 화면을 차지한다 (계획서 78)
  const message =
    insert?.kind === 'message' && cursor.at === 'line'
      ? messageView(insert, sceneLines, cueAt, cursor.index)
      : null;
  const messengerFull = message?.full ?? false;

  /** 에필로그는 타자 효과 없이 기록 카드라 한 번 누르면 다음 (features/epilogue) */
  const opening = cursor.at === 'line' && cursor.sceneId === 'P00' && cursor.index === 0;
  const epilogue = cursor.at === 'line' && cursor.sceneId === 'EPILOGUE';
  /** 다음 대사로 (타자 효과가 진행 중이어도). PC 키 Enter·→ */
  const next = useCallback(() => {
    if (!lineKey) return;
    // ← 로 돌아왔던 길이면 이미 본 대사라 바로 전부
    if (walk.ahead.length > 0) setRevealed(lineKeyOf(walk.ahead[walk.ahead.length - 1]));
    setWalk(stepForward(walk));
  }, [lineKey, walk]);

  /** 대화창 누름(마우스·터치·Space): 글자가 다 안 나왔으면 그 줄을 먼저 전부, 다 나왔으면 다음 대사 */
  const press = useCallback(() => {
    if (!lineKey) return;
    // 메신저가 화면을 차지한 대사와 에필로그 카드는 타자 효과가 없어 한 번에 다음
    if (!opening && !epilogue && !messengerFull && revealed !== lineKey)
      return setRevealed(lineKey);
    next();
  }, [lineKey, revealed, opening, epilogue, messengerFull, next]);

  /** ← : 이전 대사를 타자 효과 없이 */
  const back = useCallback(() => {
    const prev = walk.back[walk.back.length - 1];
    if (!lineKey || !prev) return;
    setRevealed(lineKeyOf(prev));
    setWalk(stepBack(walk));
  }, [lineKey, walk]);

  const reveal = useCallback(() => setRevealed(lineKey), [lineKey]);

  const panelRef = useRef<HTMLButtonElement>(null);
  // PC 키 (features/play/keys): Space = 대화창 누름, Enter·→ = 다음 대사, ← = 이전 대사. 길게 눌러 반복은 무시.
  // 레이아웃 효과로 다시 다는 이유: useEffect 는 다음 프레임에야 돌아, 한 프레임 안에 두 번 누르면
  // 두 번째가 지난 walk 로 넘겨 제자리가 된다 (빠르게 연타할 때)
  useLayoutEffect(() => {
    if (!lineKey || modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      const action = keyAction(e, keyTargetOf(e.target, panelRef.current));
      if (!action) return;
      // 대화창 버튼의 기본 클릭(Enter·Space)도 막아 누름(press)과 겹치지 않게
      e.preventDefault();
      if (e.repeat) return;
      if (action === 'back') back();
      else if (action === 'press') press();
      else next();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lineKey, next, press, back, modalOpen]);

  // 대사 단계에선 대화창에, 질문 단계에선 질문 제목에 포커스 (키보드·스크린리더가 길을 잃지 않게)
  const titleRef = useRef<HTMLHeadingElement>(null);
  const prompt = currentPrompt(play);
  useEffect(() => {
    (lineKey ? panelRef.current : titleRef.current)?.focus({ preventScroll: true });
  }, [lineKey, prompt, messengerFull, ThoughtRecord]);

  // 배경: 장면이 바뀌면 다음에 올 수 있는 장면들의 배경을 미리 받는다 (이미 받은 것은 캐시)
  const sceneId = cursor.at === 'end' ? null : cursor.sceneId;
  useEffect(() => {
    music.setQuiet(sceneId === 'P00');
  }, [sceneId]);
  useEffect(() => {
    if (sceneId) upcomingBackgrounds(sceneId).forEach((id) => void preloadBackground(id));
    // 배경 속 픽셀 인물 조각 (#105, 데이터는 별도 청크)
    if (sceneId && people) people.preloadPeople(upcomingBackgrounds(sceneId));
    // 인물 포즈: 이 장면과 다음에 올 수 있는 장면에서 쓰는 포즈 그림만 (계획서 71)
    if (sceneId)
      [sceneId, ...nextScenes(sceneId)]
        .flatMap(poseSrcsIn)
        .forEach((src) => void preloadImage(src));
    // 결과 문구는 별도 청크 — 최후 변론(J100)부터 미리 받아 둔다
    if (sceneId === 'J100' || sceneId === 'J110') void loadResult();
  }, [sceneId, people]);
  const [backdrop, setBackdrop] = useState(() => backdropOf(start));
  const current = backdropOf(play);
  if (current && (current.bg !== backdrop?.bg || current.effect !== backdrop?.effect)) {
    setBackdrop(current); // 끝(end)에서는 마지막 배경을 그대로 둔 채 암전
  }

  const line = cursor.at === 'line' ? (sceneLines[cursor.index] ?? null) : null;
  /** 지금 대사의 대본 줄 번호 (조건부 대사를 빼고 보여 주므로 화면 순번과 다를 수 있다) */
  const lineIndex = line && sceneId ? (SCENES[sceneId]?.lines.indexOf(line) ?? -1) : -1;
  const gavelPlayed = useRef(new Set<string>());
  useEffect(() => {
    if (!sceneId || !isGavelCue(sceneId, lineIndex) || gavelPlayed.current.has(sceneId)) return;
    gavelPlayed.current.add(sceneId);
    playEffect('gavel');
  }, [sceneId, lineIndex]);

  // 증거: 이미 얻은 것 + 지금 장면에서 얻는 것 (장면에 들어가는 순간 나타남)
  const sceneGain = sceneId ? (SCENES[sceneId]?.gain ?? []) : [];
  const evidence = [...new Set([...play.story.acquired, ...sceneGain])];
  const hasEvidence = evidence.length > 0;
  useEffect(() => {
    if (!hasEvidence || EvidenceModal) return;
    void import('@/features/evidence/EvidenceModal').then((m) =>
      setEvidenceModal(() => m.EvidenceModal),
    );
  }, [hasEvidence, EvidenceModal]);
  const thought = prompt !== null && isThoughtPrompt(prompt);
  // 기록장 배경이 사라지고(0.6s) 나면 펜 자국을 지운다. 생각 기록이 이어지면 남겨 둔다
  useEffect(() => {
    if (thought) return;
    const clear = setTimeout(() => setInk([]), 700);
    return () => clearTimeout(clear);
  }, [thought]);
  const promptKey = prompt && cursor.at === 'prompt' ? `${cursor.sceneId}:${prompt.id}` : '';
  // 분기마다 질문 수가 달라 판에서 실제로 표시된 항목의 순번을 사용한다.
  const fieldSteps = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    if (!promptKey || !prompt) return;
    for (const field of prompt.fields) {
      const key = promptKey + ':' + field.target;
      if (fieldSteps.current.has(key)) continue;
      const step = fieldSteps.current.size + 1;
      fieldSteps.current.set(key, step);
      window.dispatchEvent(new CustomEvent('game:step', { detail: { step } }));
    }
  }, [prompt, promptKey]);
  const onSubmit = (input: AnswerInput) => {
    for (const field of prompt?.fields ?? []) {
      const step = fieldSteps.current.get(promptKey + ':' + field.target);
      const value = input[field.target];
      const option =
        field.kind === 'slider'
          ? Math.min(5, 1 + Math.floor(Number(value) / 20))
          : 1 + field.options.findIndex((o) => (o.value ?? o.key) === value);
      if (step && option > 0) {
        window.dispatchEvent(new CustomEvent('game:answer', { detail: { step, option } }));
      }
    }
    setWalk((w) => answerWalk(w, input));
  };

  return (
    <main className="play-screen">
      {backdrop && <Backdrop bg={backdrop.bg} effect={backdrop.effect} people={people} />}
      {/* 생각 기록 질문 동안 재판장 기록장(L-08)이 법정 위로 페이드. 이어지는 생각 기록 사이에는 깜빡이지 않는다 */}
      <div className={cx('scene-layer notebook-layer', thought && 'is-on')} aria-hidden="true">
        <SceneBackground id="L-08_judge-notebook" people={people} />
        {NotebookInk && ink.length > 0 && <NotebookInk entries={ink} />}
      </div>

      {/* 메신저가 무대를 차지하는 동안 뒤 장면을 흐리게 (계획서 78) */}
      {messengerFull && <div className="messenger-veil" aria-hidden="true" />}
      <div
        className="play-stage"
        data-mode={opening ? 'brief' : line ? 'line' : thought ? 'thought' : 'prompt'}
      >
        {insert?.kind === 'message' && message && (
          <Messenger
            key={cursor.at === 'line' ? cursor.sceneId : ''}
            insert={insert}
            shown={message.shown}
            onPress={messengerFull ? press : undefined}
            pressLabel={UI_COPY.nextLine}
            buttonRef={panelRef}
          />
        )}
        {line && opening && (
          <article className="brief-wrap" aria-labelledby="brief-title">
            <SceneBackground id="E-02_statements" />
            <div className="case-brief">
              <img src={evidenceObjectSrc('paper')} alt="" draggable={false} />
              <div className="brief-copy">
                <h1 id="brief-title">사건 개요</h1>
                <dl>
                  <dt>죄명</dt>
                  <dd>살인 공모</dd>
                  <dt>피고인</dt>
                  <dd>오지안</dd>
                  <dt>피해자</dt>
                  <dd>민태성 (방송국 PD)</dd>
                </dl>
                <p>11월 14일 밤, 두 사람은 방송 내용을 두고 말다툼을 벌였다.</p>
                <div className="brief-entry">
                  <time>22:08</time>
                  <div>
                    {line.text}
                    <q>제가 민태성을 죽였습니다.</q>
                  </div>
                </div>
                <div className="brief-entry">
                  <time>22:20</time>
                  <div>방송국 17층에서 민태성이 숨진 채 발견됐다.</div>
                </div>
              </div>
            </div>
            <button className="brief-next" type="button" ref={panelRef} onClick={press}>
              심리 시작
              <svg viewBox="0 0 32 12" aria-hidden="true">
                <path d="M0 9H30L22 2" />
              </svg>
            </button>
          </article>
        )}
        {line && !opening && !epilogue && !messengerFull && (
          <DialogueBox
            speaker={line.speaker}
            pose={sceneId ? poseAt(sceneId, lineIndex) : 0}
            showNext={done}
            onPress={press}
            pressLabel={UI_COPY.nextLine}
            panelRef={panelRef}
          >
            <span className="dialogue-text">
              <Typewriter key={lineKey} text={line.text} done={done} onDone={reveal} />
            </span>
          </DialogueBox>
        )}

        {promptKey && prompt && thought && ThoughtRecord && (
          <ThoughtRecord
            key={promptKey}
            prompt={prompt}
            confirmLabel={UI_COPY.confirm}
            onSubmit={onSubmit}
            titleRef={titleRef}
            onInk={addInk}
          />
        )}

        {promptKey && prompt && !thought && (
          <>
            <DialogueBox key={`${promptKey}:box`} figure={JUDGE_AT_PROMPT}>
              <h2 id="prompt-title" ref={titleRef} tabIndex={-1} className="prompt-title">
                <Emphasis text={promptTitle(prompt)} />
              </h2>
              {prompt.memo && (
                <p className="prompt-memo">
                  <Emphasis text={prompt.memo} />
                </p>
              )}
            </DialogueBox>
            <PromptPanel
              key={`${promptKey}:panel`}
              prompt={prompt}
              confirmLabel={UI_COPY.confirm}
              onSubmit={onSubmit}
            />
          </>
        )}
      </div>
      {epilogue && cursor.at === 'line' ? (
        <Epilogue
          lines={visibleLines('EPILOGUE', play.story)}
          index={cursor.index}
          onPress={press}
          pressLabel={UI_COPY.nextLine}
          buttonRef={panelRef}
          people={people}
        />
      ) : (
        <>
          <EvidenceBar ids={evidence} onOpen={(id) => setEvidenceView({ id })} />
          {evidenceView && EvidenceModal && (
            <EvidenceModal
              ids={evidence}
              view={evidenceView.id}
              visited={sceneId ? [...play.story.visited, sceneId] : play.story.visited}
              cursor={
                sceneId
                  ? {
                      sceneId,
                      // 대사 단계는 지금 대사까지, 질문 단계는 장면 끝까지 (대본 줄 번호)
                      upTo: line ? lineIndex : Infinity,
                    }
                  : null
              }
              onView={(id) => setEvidenceView({ id })}
              onClose={closeEvidence}
              returnFocusRef={lineKey ? panelRef : undefined}
            />
          )}
          {!opening && (
            <Notebook
              story={play.story}
              open={notebookOpen}
              onOpenChange={setNotebookOpen}
              title={sceneId ? sceneTitle(sceneId) : null}
            />
          )}
        </>
      )}
    </main>
  );
}
