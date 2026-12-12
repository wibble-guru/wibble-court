import { useCallback, useEffect } from 'preact/hooks';
import { SceneBackground } from '@/components/SceneBackground';
import { TITLE_BG } from '@/data/assets';
import { TITLE_COPY } from '@/data/title';
import { PreloadBar } from './PreloadBar';
import './title.css';

type Props = {
  onStart: () => void;
  onBackgroundReady: () => void;
  /** 시작을 눌러 암전 중이면 더 이상 입력을 받지 않는다 */
  leaving: boolean;
};

/** 타이틀에서 시작 버튼, 배경 클릭 또는 Enter로 새 재판을 시작한다. */
export function TitleScreen({ onStart, onBackgroundReady, leaving }: Props) {
  const activate = useCallback(() => {
    if (!leaving) onStart();
  }, [leaving, onStart]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // 버튼에 포커스가 있으면 Enter 는 그 버튼이 처리한다 (두 번 시작하지 않게)
      const onButton = e.target instanceof HTMLElement && e.target.closest('button');
      if (e.key === 'Enter' && !onButton && !e.repeat) activate();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activate]);

  return (
    <main className="title-screen" onClick={activate}>
      <div className="scene-layer">
        <SceneBackground id={TITLE_BG} onReady={onBackgroundReady} />
      </div>
      <div className="title-scrim" aria-hidden="true" />

      <div className="title-content">
        <div className="title-copy">
          <h1 className="title-name">{TITLE_COPY.title}</h1>
          <p className="title-logline">
            <q>{TITLE_COPY.logline}</q>
          </p>
        </div>

        <div className="title-controls">
          <button
            className="title-btn"
            type="button"
            disabled={leaving}
            onClick={(e) => {
              e.stopPropagation();
              activate();
            }}
          >
            {TITLE_COPY.start}
          </button>
          <PreloadBar />
        </div>
      </div>
    </main>
  );
}
