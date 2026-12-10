import { useEffect, useRef } from 'preact/hooks';
import { TITLE_COPY } from '@/data/title';
import { ConfirmRestart } from './ConfirmRestart';
import { TitleButton } from './TitleButton';

export type StartMode = 'new' | 'continue';

type Props = {
  onRequestStart: () => void;
  confirming: boolean;
  onConfirmingChange: (open: boolean) => void;
  onConfirmStart: () => void;
};

/** 시작 버튼과 저장된 진행 기록을 지우기 전 확인 창. */
export function TitleActions({
  onRequestStart,
  confirming,
  onConfirmingChange,
  onConfirmStart,
}: Props) {
  const startRef = useRef<HTMLButtonElement>(null);
  const wasConfirmingRef = useRef(false);

  // 확인 창을 닫고 돌아오면 [재판 시작]에 포커스를 돌려준다 (키보드 사용자가 길을 잃지 않게)
  useEffect(() => {
    if (wasConfirmingRef.current && !confirming) startRef.current?.focus();
    wasConfirmingRef.current = confirming;
  }, [confirming]);

  if (confirming) {
    return <ConfirmRestart onConfirm={onConfirmStart} onCancel={() => onConfirmingChange(false)} />;
  }

  return (
    <div className="title-actions">
      <TitleButton onClick={onRequestStart} buttonRef={startRef}>
        {TITLE_COPY.start}
      </TitleButton>
    </div>
  );
}
