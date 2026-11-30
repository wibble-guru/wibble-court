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
/**
 * 공책 왼쪽 면 괘선의 첫 줄·마지막 줄이 이루는 사각형 (#123). 배경 그림 크기 대비 %
 * [첫 괘선 왼쪽 끝, 첫 괘선 오른쪽 끝, 마지막 괘선 오른쪽 끝, 마지막 괘선 왼쪽 끝]. 그 사이 괘선은 RULES 칸으로 고르게 (원근은 변환이 맡는다)
 */
type Quad = [Point, Point, Point, Point];
const PAGE: Record<'landscape' | 'portrait', Quad> = {
  landscape: [[26.03, 56.85], [42.56, 55.14], [42.43, 78.27], [20.3, 80.68]],
  portrait: [[23.73, 60.52], [44.46, 60.16], [44.46, 72.33], [15.59, 73.09]],
}; // prettier-ignore
/** 첫 괘선과 마지막 괘선 사이 칸 수 (괘선 19개) */
const RULES = 18;
/** 한 줄은 괘선 두 칸, 글자 바닥은 괘선 위 */
const RULES_PER_LINE = 2;
/** 손글씨 폰트(나눔손글씨 펜) 세로 값 (em): 줄 상자 안 기준선 = ascent, 글자 몸통 높이 ≈ 0.61 */
const FONT_ASCENT = 0.8;
const FONT_DESCENT = 0.2;
const GLYPH_HEIGHT = 0.61;
/** 왼쪽·오른쪽 여백 (공책 면 폭 대비) */
const MARGIN_X = 0.05;

/** 펜 속도: 한 줄을 그리는 시간(짧은 줄 ~ 꽉 찬 줄), 줄 사이 쉼, 종이가 사라진 뒤 시작, 다 쓴 뒤 머무는 시간 (ms) */
const DRAW_MIN = 220;
const DRAW_FULL = 520;
const GAP = 60;
const START = 250;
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

/**
 * 지금 화면에서 L-08 그림이 깔린 틀 (SceneBackground 의 cover 와 같은 크기·자리).
 * 창 크기가 아니라 기록장 배경 겹(.notebook-layer)의 실제 크기로 잰다 — iframe·모바일 주소창 등으로 다를 수 있어서 (#123)
 */
function layout() {
  const host = document.querySelector('.notebook-layer')?.getBoundingClientRect();
  const vw = host?.width || window.innerWidth;
  const vh = host?.height || window.innerHeight;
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
    left: (host?.left ?? 0) + (vw - W) * (parseFloat(fx) / 100),
    top: (host?.top ?? 0) + (vh - H) * (parseFloat(fy) / 100),
  };
}

/** 매번 같은 값이 나오는 작은 흔들림 (-1 ~ 1). 줄 번호·자리로 정한다 */
function jitter(n: number, k: number): number {
  return (Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1;
}

type Word = { x: number; w: number };
type Row = { words: Word[]; width: number };

/**
 * 글을 실제 글자 폭으로 재어 화면 줄을 나눈다. 낱말마다 자리(x)와 폭(w)도 — 흘림 줄을 낱말 길이만큼 긋고 낱말 사이에서 펜을 뗀다.
 * 낱말 안에서는 줄을 바꾸지 않는다
 */
function wrap(lines: string[], font: number, max: number): Row[] {
  const ctx = document.createElement('canvas').getContext('2d');
  const measure = (t: string) => {
    if (!ctx) return t.length * font * 0.95;
    ctx.font = `${font}px ${FONT}, sans-serif`;
    return ctx.measureText(t).width;
  };
  const toRow = (words: string[]): Row => ({
    words: words.map((word, i) => ({
      x: i ? measure(words.slice(0, i).join(' ') + ' ') : 0,
      w: measure(word),
    })),
    width: measure(words.join(' ')),
  });
  const rows: Row[] = [];
  for (const line of lines) {
    let row: string[] = [];
    for (const word of line.split(' ')) {
      const next = [...row, word];
      if (row.length && measure(next.join(' ')) > max) {
        rows.push(toRow(row));
        row = [word];
      } else row = next;
    }
    rows.push(toRow(row));
  }
  return rows;
}

/**
 * 흘림체 같은 구불구불한 줄 (#123 사용자 요청: 글씨 대신 줄, 흘려 쓴 느낌).
 * 낱말마다 펜을 대고 위·아래를 오가며 오른쪽으로 흘린다: 몸통 높이는 조금씩 다르고, 가끔 위로 길게(ㄹ·ㅎ 같은 획)·아래로 내려간다.
 * 위쪽 점은 오른쪽으로 조금 밀어 기울인다. 점들을 Catmull-Rom 곡선으로 부드럽게 잇는다. 같은 줄은 늘 같은 모양 (jitter)
 */
function scribblePath(row: Row, seed: number, base: number, font: number): string {
  const body = font * 0.3; // 몸통 높이
  const step = font * 0.2; // 위·아래를 한 번 오가는 반 폭
  const f = (v: number) => v.toFixed(1);
  return row.words
    .map((word, wi) => {
      const n = Math.max(2, Math.round(word.w / step));
      const pts: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const r = (k: number) => jitter(seed * 97 + wi * 13 + i, k);
        const up = i % 2 === 1;
        let h = up ? body * (0.75 + 0.45 * Math.abs(r(1))) : body * 0.08 * r(2);
        if (up && r(3) > 0.72) h = body * (1.7 + 0.3 * r(4)); // 위로 긴 획
        if (!up && r(5) > 0.8) h = -body * 0.7; // 아래로 내려가는 획
        const x = word.x + (word.w * i) / n + (up ? h * 0.22 : 0);
        pts.push([x, base - h]);
      }
      // Catmull-Rom → 3차 베지어
      let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const [p0, p1, p2, p3] = [
          pts[i - 1] ?? pts[i],
          pts[i],
          pts[i + 1],
          pts[i + 2] ?? pts[i + 1],
        ];
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
      }
      return d;
    })
    .join(' ');
}

type Props = { lines: string[]; onDone: () => void };

/**
 * 생각 기록을 공책에 적는 연출 (#109). 재판장 기록장(L-08) 그림의 펼친 공책 왼쪽 면에 펜으로 흘려 쓴 줄을 그린다 (#123, 사용자 요청: 글씨 대신 줄).
 * 줄 수·낱말 길이는 고른 답을 손글씨로 썼을 때와 같다 (실제 글자 폭으로 잰다). 글은 보조기기에만.
 * 줄은 괘선에 맞추고(두 칸에 한 줄, 바닥이 괘선 위), 공책 면 원근을 따르며 면 밖으로 나가지 않는다.
 * 그리기는 펜 끝이 길을 따라가는 선 그리기(stroke-dashoffset) — AGENTS 성능 규칙 3 의 예외 (사용자 승인).
 * 다 쓰고 잠깐 머문 뒤 onDone. 화면을 누르거나 Enter·Space 면 바로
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

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 글 덩어리 = 괘선 사각형을 평평하게 편 것 (공책 면의 평균 폭·높이). 한 칸 = 괘선 간격
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = box.quad;
  const ew = (((x1 - x0 + (x2 - x3)) / 2) * box.W) / 100;
  const eh = (((y3 - y0 + (y2 - y1)) / 2) * box.H) / 100;
  const rule = eh / RULES;
  const lineBox = rule * RULES_PER_LINE;
  const width = ew * (1 - 2 * MARGIN_X);
  // 글자 몸통이 두 칸의 약 3/4. 글이 길어 줄이 모자라면 (괘선은 그대로 두고) 글자만 줄인다
  const maxLines = Math.floor(RULES / RULES_PER_LINE) - 1;
  let font = (lineBox * 0.75) / GLYPH_HEIGHT;
  let rows = wrap(lines, font, width);
  while (font > rule && rows.length > maxLines) {
    font *= 0.92;
    rows = wrap(lines, font, width);
  }
  // 기준선을 줄 상자 바닥(괘선)에: 줄 상자 안 기준선 = 반 행간 + ascent
  const baseline = (lineBox - (FONT_ASCENT + FONT_DESCENT) * font) / 2 + FONT_ASCENT * font;
  const shift = lineBox - baseline;

  // 줄마다 펜으로 그린다: 긴 줄일수록 조금 더 오래, 줄 사이엔 잠깐 쉰다
  const durations = rows.map((row) =>
    reduced ? 0 : DRAW_MIN + (DRAW_FULL - DRAW_MIN) * Math.min(1, row.width / width),
  );
  const begin = reduced ? 0 : START;
  const draws = durations.map((d, n) => ({
    d,
    t: begin + durations.slice(0, n).reduce((sum, x) => sum + x + GAP, 0),
  }));
  const total = begin + durations.reduce((sum, x) => sum + x + GAP, 0);

  useEffect(() => {
    const onResize = () => setBox(layout());
    window.addEventListener('resize', onResize);
    buttonRef.current?.focus({ preventScroll: true });
    const timer = setTimeout(finish, total + HOLD + (reduced ? 300 : 0));
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
          // 첫 줄의 글자 바닥은 셋째 괘선(두 칸 아래) 위
          padding: `${shift}px ${ew * MARGIN_X}px 0`,
          fontSize: `${font}px`,
          lineHeight: `${lineBox}px`,
          transform: pageMatrix(box.quad, box.W, box.H, ew, eh),
        }}
      >
        {rows.map((row, n) => {
          // 줄 상자 안에서 괘선 자리 (첫 줄 상자는 shift 만큼 내려와 있다)
          const base = lineBox - shift;
          const w = row.width + font * 0.4;
          return (
            <svg
              key={n}
              className="notebook-writing-ink"
              width={w}
              height={lineBox}
              viewBox={`0 0 ${w} ${lineBox}`}
              aria-hidden="true"
              style={{ '--d': `${draws[n].d}ms`, '--t': `${draws[n].t}ms` }}
            >
              <path
                d={scribblePath(row, n + 1, base, font)}
                pathLength={1}
                stroke-width={Math.max(1.1, font * 0.075)}
              />
            </svg>
          );
        })}
        {/* 화면에는 줄만 보이고, 고른 답 글은 보조기기에 */}
        <span className="sr-only">{lines.join(' ')}</span>
      </span>
    </button>
  );
}
