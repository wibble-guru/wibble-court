import { useCallback, useEffect, useState } from 'preact/hooks';
import { SceneBackground } from '@/components/SceneBackground';
import { TITLE_BG } from '@/data/assets';
import { TITLE_COPY } from '@/data/title';
import { useStory } from '@/store/story';
import { PreloadBar } from './PreloadBar';
import { TitleActions, type StartMode } from './TitleActions';
import './title.css';

type Props = {
  onStart: (mode: StartMode) => void;
  onBackgroundReady: () => void;
  /** 시작을 눌러 암전 중이면 더 이상 입력을 받지 않는다 */
  leaving: boolean;
};

/** 타이틀에서 시작 버튼, 배경 클릭 또는 Enter로 새 재판을 시작한다. */
export function TitleScreen({ onStart, onBackgroundReady, leaving }: Props) {
  const hasSave = useStory((s) => s.save !== null);
  const [confirming, setConfirming] = useState(false);

  const activate = useCallback(() => {
    if (leaving || confirming) return;
    if (hasSave) {
      setConfirming(true);
      return;
    }
    onStart('new');
  }, [leaving, confirming, hasSave, onStart]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && confirming) {
        setConfirming(false);
        return;
      }
      // 버튼에 포커스가 있으면 Enter 는 그 버튼이 처리한다 (두 번 시작하지 않게)
      const onButton = e.target instanceof HTMLElement && e.target.closest('button');
      if (e.key === 'Enter' && !onButton && !e.repeat) activate();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirming, activate]);

  return (
    <main className="title-screen" onClick={activate}>
      <div className="scene-layer">
        <SceneBackground id={TITLE_BG} onReady={onBackgroundReady} />
      </div>
      <div className="title-scrim" aria-hidden="true" />

      <div className="title-ui">
        <div className="title-bottom">
          <h1 className="title-name">{TITLE_COPY.title}</h1>

          <div className="title-controls">
            <TitleActions
              onRequestStart={activate}
              confirming={confirming}
              onConfirmingChange={setConfirming}
              onConfirmStart={() => !leaving && onStart('new')}
            />
            <PreloadBar />
          </div>
        </div>
      </div>
    </main>
  );
}
