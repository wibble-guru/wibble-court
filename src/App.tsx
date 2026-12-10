import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { music, playEffect } from '@/features/audio/audio';
import { FIRST_SCENE_BG, PRELOAD_BGS, UI_IMAGES } from '@/data/assets';
import type { StoryState } from '@/engine/types';
import { loadResult, loadView, type ResultChunk, type ResultView } from '@/features/result/load';
import { loadTruth, truthUnlocked, type Truth } from '@/features/truth/load';
import type { Play } from '@/features/play/runner';
import type { StartMode } from '@/features/title/TitleActions';
import { TitleScreen } from '@/features/title/TitleScreen';
import { cx } from '@/lib/cx';
import { delay, prefersReducedMotion } from '@/lib/motion';
import { preloadAll, preloadBackground } from '@/lib/preload';
import { useStory } from '@/store/story';
import { game } from '@/wibble';

/** 받아 둔 결과 화면 청크 (#115)와 판마다의 결과 보기 데이터 (#117). 결과 화면으로 넘어가기 전에 채운다 */
let result: ResultChunk | null = null;
const views = new WeakMap<StoryState, ResultView>();
const withResult = (story: StoryState) =>
  Promise.all([loadResult(), loadView(story)]).then(([chunk, view]) => {
    result = chunk;
    views.set(story, view);
    return view;
  });

/** 암전 시간 (index.css 의 .curtain transition 과 같게) */
const CURTAIN_MS = 600;
/** 시작용 청크와 배경을 기다리는 한도. 네트워크가 멈춰도 암전에 갇히지 않게 한다 */
const FIRST_SCENE_WAIT_MS = 8000;

const loadPlay = () => import('@/features/play/play-chunk');
type PlayChunk = Awaited<ReturnType<typeof loadPlay>>;

/** 타이틀 그림이 준비되면 본편 코드와 다음에 열 장면을 나머지 그림보다 먼저 받는다 */
function preloadAfterTitle() {
  const { save } = useStory.getState();
  if (!save) void preloadBackground(FIRST_SCENE_BG);
  const priority = loadPlay()
    .then((chunk) => {
      const resumed = save && chunk.resumePlay(save);
      return preloadBackground((resumed ? chunk.backdropOf(resumed)?.bg : null) ?? FIRST_SCENE_BG);
    })
    .catch(() => undefined);
  // 우선 요청이 멈춰도 나머지 그림은 준비한다.
  void Promise.race([priority, delay(FIRST_SCENE_WAIT_MS)]).then(() =>
    preloadAll(PRELOAD_BGS, UI_IMAGES),
  );
}

type Action = { label: string; onClick: () => void };
type Screen =
  | { kind: 'title' }
  | { kind: 'play'; start: Play; PlayScreen: PlayChunk['PlayScreen'] }
  /** after = 진실 공개 선택 이후(단독 실행)에 다시 보는 결과. 재계산 없음 */
  | { kind: 'result'; story: StoryState; after?: { truth: Truth; truthSeen: boolean } }
  | { kind: 'truth'; story: StoryState; truth: Truth; skipGate?: boolean };

/** 대본에 없는 문구 (사용자 승인): 결과 화면 다음 버튼, 보조기기용 "다음 대사" */
const COPY = { next: '다음', nextLine: '다음 대사' };

/** 장면을 끝낸 상태 저장 (이어하기) */
function saveEnd(next: 'RESULT' | 'TRUTH-GATE', story: StoryState) {
  useStory.getState().saveStory({ cursor: { at: 'end', next }, story });
}

/**
 * 화면 전환만 맡는다: 타이틀 → 플레이 → 엔딩 → 결과(RESULT) → 에필로그 → 진실 공개 선택(TRUTH-GATE)
 *   → (A) TRUTH-01 ~ TRUTH-END → "결과 다시 보기" / "처음부터 재판하기"   (B) "결과만 보관하고 종료하기"
 * 결과 전송은 마지막에 한 번 (사용자 결정): 사이트 안이면 sendResult 하자마자 사이트가 결과 페이지로 이동하므로,
 * 진실 공개 선택 뒤 이야기를 떠나는 버튼(B, 결과 다시 보기, 처음부터)에서 보낸다.
 * 단독 실행이면 결과 화면으로 돌아오고, 진실을 안 봤으면 "진실 보기"가 남는다 (대본 TRUTH-GATE B).
 * 사이트 연결·막힌 화면·테마 반영은 main.tsx 의 WibbleFrame(@wibble-guru/boilerplate)이 맡는다.
 */
export function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'title' });
  const [curtain, setCurtain] = useState(false);
  const [startError, setStartError] = useState(false);
  const busyRef = useRef(false);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('button'))
        playEffect(target.closest('.is-confirm') ? 'confirm' : 'click');
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  useEffect(() => {
    if (screen.kind === 'title' || screen.kind === 'truth') music.stop();
    else music.start();
  }, [screen.kind]);

  /** 검게 덮고, 기다릴 것을 기다린 뒤 화면을 바꾸고, 걷는다 */
  const transition = useCallback(
    async (next: Screen | Promise<Screen | null>, waitFor?: Promise<unknown>) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setCurtain(true);
      try {
        const [ready] = await Promise.all([
          next,
          delay(prefersReducedMotion() ? 0 : CURTAIN_MS),
          waitFor,
        ]);
        if (ready) setScreen(ready);
      } finally {
        setCurtain(false);
        busyRef.current = false;
      }
    },
    [],
  );

  const preparePlay = useCallback(async (timeout: Promise<void>): Promise<PlayChunk | null> => {
    const chunk = await Promise.race([loadPlay(), timeout.then(() => null)]).catch(() => null);
    if (!chunk) setStartError(true);
    return chunk;
  }, []);

  function start(mode: StartMode) {
    if (busyRef.current) return;
    setStartError(false);
    music.start();
    const { save, clearStory } = useStory.getState();
    if (mode === 'continue' && save?.cursor.at === 'end') {
      // 결과 화면 / 진실 공개 선택에서 닫았으면 거기부터
      if (save.cursor.next === 'RESULT') {
        void transition({ kind: 'result', story: save.story }, withResult(save.story));
        return;
      }
      if (save.cursor.next === 'TRUTH-GATE' && truthUnlocked(save.story)) {
        void openTruth(save.story);
        return;
      }
    }
    async function prepare(): Promise<Screen | null> {
      if (mode === 'new' || !save) void preloadBackground(FIRST_SCENE_BG);
      // 청크를 기다린 시간도 배경을 포함한 전체 대기 한도에 넣는다.
      const timeout = delay(FIRST_SCENE_WAIT_MS);
      const chunk = await preparePlay(timeout);
      if (!chunk) {
        music.stop();
        return null;
      }
      const resumed = mode === 'continue' && save ? chunk.resumePlay(save) : null;
      const play = resumed ?? chunk.startPlay();
      const bg = chunk.backdropOf(play)?.bg ?? FIRST_SCENE_BG;
      await Promise.race([preloadBackground(bg), timeout]);
      if (!resumed) clearStory();
      return { kind: 'play', start: play, PlayScreen: chunk.PlayScreen };
    }
    void transition(prepare());
  }

  /** 진실 공개 청크를 받아 TRUTH-GATE (또는 결과 화면의 진실 보기면 TRUTH-01) 로. 결과 미완료면 결과 화면으로 (11.2) */
  const openTruth = useCallback(
    async (story: StoryState, skipGate = false) => {
      if (!truthUnlocked(story)) {
        void transition({ kind: 'result', story }, withResult(story));
        return;
      }
      const truth = await loadTruth();
      void transition({ kind: 'truth', story, truth, skipGate });
    },
    [transition],
  );

  /**
   * 결과 전송 (진실 공개 선택 뒤, 이야기를 떠날 때). 사이트면 사이트가 이동한다.
   * 단독 실행이면 처음부터는 타이틀, 그 밖에는 결과 화면(진실을 안 봤으면 진실 보기 버튼)으로.
   */
  const finish = useCallback(
    async (story: StoryState, then: 'result' | 'title', truthSeen: boolean) => {
      const [view, truth] = await Promise.all([withResult(story), loadTruth()]);
      const sent = game.sendResult(view.id, view.content);
      useStory.getState().clearStory();
      if (sent) return;
      void transition(
        then === 'title'
          ? { kind: 'title' }
          : { kind: 'result', story, after: { truth, truthSeen } },
      );
    },
    [transition],
  );

  const end = useCallback(
    (play: Play) => {
      if (play.cursor.at !== 'end') return;
      if (play.cursor.next === 'RESULT') {
        const story = { ...play.story, flags: { ...play.story.flags, result_completed: true } };
        saveEnd('RESULT', story);
        void transition({ kind: 'result', story }, withResult(story));
      } else {
        // 에필로그 끝 → 진실 공개 선택 (TRUTH-GATE)
        const story = { ...play.story, flags: { ...play.story.flags, epilogue_completed: true } };
        saveEnd('TRUTH-GATE', story);
        void openTruth(story);
      }
    },
    [transition, openTruth],
  );

  const toEpilogue = useCallback(
    (story: StoryState) => {
      if (busyRef.current) return;
      setStartError(false);
      void transition(
        preparePlay(delay(FIRST_SCENE_WAIT_MS)).then((chunk) => {
          if (!chunk) return null;
          const { PlayScreen, resumePlay } = chunk;
          const play = resumePlay({ cursor: { sceneId: 'EPILOGUE', at: 'line', index: 0 }, story });
          return play ? { kind: 'play', start: play, PlayScreen } : null;
        }),
      );
    },
    [preparePlay, transition],
  );

  function resultActions(screen: Extract<Screen, { kind: 'result' }>): Action[] {
    const { story, after } = screen;
    if (!after) return [{ label: COPY.next, onClick: () => toEpilogue(story) }];
    const B = after.truth.TRUTH_BUTTONS;
    return [
      ...(after.truthSeen ? [] : [{ label: B.view, onClick: () => void openTruth(story, true) }]),
      { label: B.restart, onClick: () => void transition({ kind: 'title' }) },
    ];
  }

  return (
    <>
      {screen.kind === 'title' && (
        <TitleScreen onStart={start} onBackgroundReady={preloadAfterTitle} leaving={curtain} />
      )}
      {screen.kind === 'play' && <screen.PlayScreen start={screen.start} onEnd={end} />}
      {screen.kind === 'result' && result && views.has(screen.story) && (
        <result.ResultScreen view={views.get(screen.story)!} actions={resultActions(screen)} />
      )}
      {screen.kind === 'truth' && (
        <screen.truth.TruthFlow
          truth={screen.truth}
          story={screen.story}
          skipGate={screen.skipGate}
          nextLabel={COPY.nextLine}
          onSkip={() => void finish(screen.story, 'result', false)}
          onResult={() => void finish(screen.story, 'result', true)}
          onRestart={() => void finish(screen.story, 'title', true)}
        />
      )}
      {startError && !curtain && (
        <p
          role="alert"
          className="fixed inset-x-0 bottom-4 z-20 mx-auto w-fit max-w-[90%] rounded bg-surface p-3 text-center text-ink"
        >
          게임을 불러오지 못했어요. 페이지를 새로고침해 주세요.
        </p>
      )}
      <div className={cx('curtain', curtain && 'is-on')} aria-hidden="true" />
    </>
  );
}
