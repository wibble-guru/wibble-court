import { useEffect, useRef, useState } from 'preact/hooks';
import { cx } from '@/lib/cx';
import { BG_SIZES, PORTRAIT_MEDIA, bgFocus, bgPortrait, bgSrcSet, type BgId } from '@/data/assets';
import type { CharacterId } from '@/data/characters';
import type * as ScenePeopleData from '@/data/scene-people';

/** 배경 속 픽셀 인물 데이터 (별도 청크 — PlayScreen 이 불러와 넘긴다. 본편 번들 50KB 한도) */
export type PeopleData = typeof ScenePeopleData;

type Props = {
  id: BgId;
  onReady?: () => void;
  /** 픽셀 인물 데이터. 없으면 배경 그림만 (타이틀·진실 공개) */
  people?: PeopleData | null;
  /** 숨길 픽셀 인물 (지금 말하는 사람 — 큰 인물 그림과 겹치지 않게) */
  hidden?: CharacterId | null;
};

/**
 * 장면 배경 겹. 1920×1080 비율 그림을 화면을 꽉 채우도록 확대한다(cover).
 * 가로 화면은 거의 그대로, 세로 화면은 높이에 맞춰 키우고 양옆을 자른다 (남길 중심은 bgFocus).
 * 세로 전용 그림이 있는 배경은 세로 화면에서 그 그림으로 바꾼다 (<picture> + media).
 * 해상도는 srcset + sizes 로 브라우저가 고른다 — lib/preload 도 같은 값을 써서 미리 받은 파일을 그대로 쓴다.
 *
 * 픽셀 인물(#105)은 그림 위에 조각으로 얹고, 지금 말하는 사람(hidden)의 조각만 opacity 로 숨긴다.
 * 틀은 그림과 같은 비율·같은 중심으로 늘어난다(index.css .scene-people-frame). 가로·세로 그림의 틀을 둘 다 두고
 * CSS 미디어 쿼리로 하나만 보인다 — 안 보이는 쪽 조각은 loading="lazy" 라 받지 않는다.
 */
export function SceneBackground({ id, onReady, people = null, hidden = null }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const portrait = bgPortrait(id);

  useEffect(() => {
    // 캐시에서 바로 뜨면 load 이벤트가 렌더 전에 지나갈 수 있다
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, [id]);

  useEffect(() => {
    if (loaded) onReady?.();
  }, [loaded, onReady]);

  const frames = people?.peopleFrames(id) ?? [];

  return (
    <>
      <picture>
        {portrait && <source media={PORTRAIT_MEDIA} srcSet={portrait.src} />}
        <img
          ref={ref}
          className={cx('scene-bg', loaded && 'is-loaded')}
          srcSet={bgSrcSet(id)}
          sizes={BG_SIZES}
          style={{ '--focus': bgFocus(id), '--focus-portrait': portrait?.focus }}
          alt=""
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
        />
      </picture>
      {frames.length > 0 && (
        <div className={cx('scene-people', loaded && 'is-loaded')}>
          {frames.map((frame) => (
            <div
              key={frame.key}
              className="scene-people-frame"
              data-frame={frame.key}
              style={frame.style}
            >
              {frame.people.map(({ who, src, style }) => (
                <img
                  key={who}
                  className={cx('scene-person', who === hidden && 'is-hidden')}
                  src={src}
                  style={style}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
