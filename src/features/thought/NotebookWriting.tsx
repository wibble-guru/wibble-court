import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { PORTRAIT_MEDIA, bgFocus, bgPortrait } from '@/data/assets';

const BG = 'L-08_judge-notebook';
/** L-08 그림 비율 (가로 1920×1081, 세로 941×1671). data/scene-people 를 불러오면 본편이 그 청크를 같이 챙겨 커져서 여기 둔다 */
const LANDSCAPE_RATIO = 1920 / 1081;
const PORTRAIT_RATIO = 941 / 1671;

/** 손글씨 폰트 (#109). 생각 기록 청크가 불릴 때 미리 받아 둔다 — 적을 때 글씨체가 바뀌어 보이지 않게 */
const FONT = 'wibble-pen';
if (typeof FontFace !== 'undefined') {
  const face = new FontFace(FONT, `url(${import.meta.env.BASE_URL}assets/fonts/nanum-pen.woff2)`);
  document.fonts.add(face);
  void face.load().catch(() => undefined);
}

type Point = [number, number];
/** 공책 왼쪽 면에서 글을 적을 자리. 배경 그림 크기 대비 % [왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래] */
type Quad = [Point, Point, Point, Point];
const PAGE: Record<'landscape' | 'portrait', Quad> = {
  landscape: [[26.6, 57.5], [42.2, 56.3], [42.2, 80.2], [19.8, 81.8]],
  portrait: [[23.5, 61.0], [43.8, 60.4], [43.8, 73.3], [13.5, 73.6]],
}; // prettier-ignore

/** 한 글자씩 나타나는 간격과 다 적은 뒤 머무는 시간 (ms) */
const STEP_MAX = 45;
const WRITE_MAX = 1100;
const HOLD = 700;

/**
 * 정사각형 (0,0)(1,0)(1,1)(0,1) → 사각형 네 점 원근 변환 (Heckbert).
 * 글 덩어리(ew × eh px)를 공책 면에 눕히는 matrix3d 를 만든다. 틀 크기(W × H px)가 바뀌면 다시 계산
 */
function pageMatrix(quad: Quad, W: number, H: number, ew: number, eh: number): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad.map(([x, y]) => [x / 100, y / 100]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3; // prettier-ignore
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3; // prettier-ignore
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3; // prettier-ignore
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3; // prettier-ignore
  // 열 우선: [W·a/ew, H·d/ew, 0, g/ew,  W·b/eh, H·e/eh, 0, h/eh,  0,0,1,0,  W·x0, H·y0, 0, 1]
  const m = [W * a / ew, H * d / ew, 0, g / ew, W * b / eh, H * e / eh, 0, h / eh, 0, 0, 1, 0, W * x0, H * y0, 0, 1]; // prettier-ignore
  return `matrix3d(${m.map((v) => +v.toFixed(6)).join(',')})`;
}

/** 지금 화면에서 L-08 그림이 깔린 틀 (SceneBackground 의 cover 와 같은 크기·자리) */
function layout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const portrait = bgPortrait(BG);
  const vertical = portrait !== null && window.matchMedia(PORTRAIT_MEDIA).matches;
  const ar = vertical ? PORTRAIT_RATIO : LANDSCAPE_RATIO;
  const [fx = '50', fy = '50'] = (vertical && portrait ? portrait.focus : bgFocus(BG)).split(' ');
  const W = Math.max(vw, vh * ar);
  const H = Math.max(vh, vw / ar);
  return {
    quad: PAGE[vertical ? 'portrait' : 'landscape'],
    W,
    H,
    left: (vw - W) * (parseFloat(fx) / 100),
    top: (vh - H) * (parseFloat(fy) / 100),
  };
}

/** 띄어쓰기로 나눈 낱말과 줄 안에서의 시작 글자 번호 (낱말 안에서는 줄을 바꾸지 않게 묶는다) */
function words(line: string) {
  let at = 0;
  return line.split(' ').map((word) => {
    const item = { word, at };
    at += word.length + 1;
    return item;
  });
}

type Props = { lines: string[]; onDone: () => void };

/**
 * 생각 기록을 공책에 적는 연출 (#109). 재판장 기록장(L-08) 그림의 펼친 공책 왼쪽 면에 고른 답이 손글씨로 한 자씩 적힌다.
 * 다 적고 잠깐 머문 뒤 onDone. 화면을 누르거나 Enter·Space 면 바로. 움직임은 opacity 만 (공책 면 기울기는 고정 transform)
 */
export function NotebookWriting({ lines, onDone }: Props) {
  const [box, setBox] = useState(layout);
  const doneRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  const count = lines.reduce((n, l) => n + l.length, 0);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = reduced ? 0 : Math.min(STEP_MAX, WRITE_MAX / Math.max(count, 1));

  useEffect(() => {
    const onResize = () => setBox(layout());
    window.addEventListener('resize', onResize);
    buttonRef.current?.focus({ preventScroll: true });
    const timer = setTimeout(finish, count * step + HOLD + (reduced ? 300 : 200));
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 글 덩어리 크기: 공책 면의 평균 폭·높이. 글자 크기는 글이 길수록 작게 (면 안에 다 들어가게)
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = box.quad;
  const ew = (((x1 - x0 + (x2 - x3)) / 2) * box.W) / 100;
  const eh = (((y3 - y0 + (y2 - y1)) / 2) * box.H) / 100;
  const font = Math.min(ew / 8, Math.sqrt((ew * eh * 0.55) / (Math.max(count, 8) * 1.25)));

  // 글자마다 몇 번째로 적히는지 (줄을 넘어 이어진다)
  const starts = lines.map((_, n) => lines.slice(0, n).reduce((sum, l) => sum + l.length, 0));
  return (
    <button
      ref={buttonRef}
      type="button"
      className="notebook-writing"
      onClick={finish}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finish();
        }
      }}
    >
      <span
        className="notebook-writing-page"
        style={{
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${ew}px`,
          height: `${eh}px`,
          fontSize: `${font}px`,
          transform: pageMatrix(box.quad, box.W, box.H, ew, eh),
        }}
      >
        {lines.map((line, n) => (
          <span key={n} className="notebook-writing-line">
            {words(line).map(({ word, at }) => (
              <Fragment key={at}>
                <span className="notebook-writing-word">
                  {[...word].map((ch, c) => (
                    <span key={c} style={{ animationDelay: `${(starts[n] + at + c) * step}ms` }}>
                      {ch}
                    </span>
                  ))}
                </span>{' '}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </button>
  );
}
