import { useEffect, useRef, useState } from 'preact/hooks';
import { PORTRAIT_MEDIA, bgFocus, bgPortrait } from '@/data/assets';

/**
 * 배경(L-08) 책상 위 공책 왼쪽 면 (#123 에서 잰 값, #131 에서 다시 씀). 배경 그림 크기 대비 %
 * [첫 괘선 왼쪽 끝, 첫 괘선 오른쪽 끝, 마지막 괘선 오른쪽 끝, 마지막 괘선 왼쪽 끝]. 그 사이 18칸 (원근은 matrix3d 가 맡는다)
 */
type Point = [number, number];
type Quad = [Point, Point, Point, Point];
const BG = 'L-08_judge-notebook';
const PAGE: Record<'landscape' | 'portrait', Quad> = {
  landscape: [[26.03, 56.85], [42.56, 55.14], [42.43, 78.27], [20.3, 80.68]],
  portrait: [[23.73, 60.52], [44.46, 60.16], [44.46, 72.33], [15.59, 73.09]],
}; // prettier-ignore
/** L-08 그림 비율 (가로 1920×1081, 세로 941×1671). data/scene-people 를 불러오면 본편이 그 청크를 같이 챙겨 커져서 여기 둔다 */
const LANDSCAPE_RATIO = 1920 / 1081;
const PORTRAIT_RATIO = 941 / 1671;
const BOOK_RULES = 18;
/** 배경 공책 물결 줄: 한 줄은 괘선 두 칸, 셋째 괘선부터. 왼쪽·오른쪽 여백 (면 폭 대비) */
const BOOK_FIRST = 2;
const BOOK_STEP = 2;
const BOOK_MARGIN = 0.05;

/** 정사각형 → 사각형 네 점 원근 변환 (Heckbert). ew × eh px 상자를 공책 면(W × H px 틀 기준)에 눕히는 matrix3d */
function pageMatrix(quad: Quad, W: number, H: number, ew: number, eh: number): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad.map(([x, y]) => [x / 100, y / 100]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3; // prettier-ignore
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3; // prettier-ignore
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3; // prettier-ignore
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3; // prettier-ignore
  const m = [W * a / ew, H * d / ew, 0, g / ew, W * b / eh, H * e / eh, 0, h / eh, 0, 0, 1, 0, W * x0, H * y0, 0, 1]; // prettier-ignore
  return `matrix3d(${m.map((v) => +v.toFixed(6)).join(',')})`;
}

/** 기록장 배경 겹(.notebook-layer, host) 안에서 L-08 그림이 깔린 틀 (SceneBackground 의 cover 와 같은 크기·자리)과 공책 면 */
function bookLayout(host: Element) {
  const rect = host.getBoundingClientRect();
  const vw = rect.width || window.innerWidth;
  const vh = rect.height || window.innerHeight;
  const portrait = bgPortrait(BG);
  const vertical = portrait !== null && window.matchMedia(PORTRAIT_MEDIA).matches;
  const ar = vertical ? PORTRAIT_RATIO : LANDSCAPE_RATIO;
  const [fx = '50', fy = '50'] = (vertical && portrait ? portrait.focus : bgFocus(BG)).split(' ');
  const W = Math.max(vw, vh * ar);
  const H = Math.max(vh, vw / ar);
  const quad = PAGE[vertical ? 'portrait' : 'landscape'];
  const [[x0, y0], [x1, y1], , [x3, y3]] = quad;
  // 상자 크기 = 면의 윗변·왼변 길이 (px) → 물결 줄이 화면에서 거의 같은 크기로 보인다
  const ew = Math.hypot(((x1 - x0) * W) / 100, ((y1 - y0) * H) / 100);
  const eh = Math.hypot(((x3 - x0) * W) / 100, ((y3 - y0) * H) / 100);
  return {
    left: (vw - W) * (parseFloat(fx) / 100),
    top: (vh - H) * (parseFloat(fy) / 100),
    ew,
    eh,
    matrix: pageMatrix(quad, W, H, ew, eh),
  };
}

/** 매번 같은 값이 나오는 작은 흔들림 (-1 ~ 1) */
export function jitter(n: number, k: number): number {
  return (Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1;
}

/**
 * 배경 공책에 펜으로 그은 흘림 줄 (#131). 멀리서 본 손글씨처럼 낱말마다 펜을 대고 뗀다.
 * - 획: 폭·높이가 들쭉날쭉한 아치(ㅁ·ㄴ 이음 같은)를 잇고, 위로 긴 획이 가끔, 오른쪽으로 살짝 기울고 기준선이 흔들린다
 * - 필압: 대는 곳은 곧 굵어지고 떼는 곳은 가늘게 빠지며 중간에도 조금씩 굵기가 변한다 → 선이 아니라 채운 모양(윤곽)으로 그린다
 * words 는 줄 안 낱말 자리 (x, 폭), unit 은 괘선 간격, mid 는 기준선 높이. 같은 줄은 늘 같은 모양 (jitter)
 */
function penPath(words: Word[], unit: number, mid: number, seed: number): string {
  const f = (v: number) => v.toFixed(2);
  return words
    .map((word, wi) => {
      const r = (i: number, k: number) => jitter(seed * 131 + wi * 17 + i, k);
      const len = Math.max(word.w, unit * 0.6);
      // 아치: [시작 x, 폭, 높이]
      const arches: [number, number, number][] = [];
      for (let x = 0, i = 0; x < len; i++) {
        const w = unit * (0.24 + 0.2 * Math.abs(r(i, 1)));
        const tall = r(i, 3) > 0.7;
        const h = unit * (tall ? 0.7 + 0.15 * r(i, 4) : 0.26 + 0.2 * Math.abs(r(i, 2)));
        arches.push([x, Math.min(w, len - x + unit * 0.05), h]);
        x += w;
      }
      // 가운데 선을 촘촘히 따고, 점마다 필압 굵기
      const center: Point[] = [];
      const widths: number[] = [];
      const step = unit * 0.035;
      for (let x = 0, a = 0; x <= len; x += step) {
        while (a < arches.length - 1 && x > arches[a][0] + arches[a][1]) a++;
        const [ax, aw, ah] = arches[a];
        const p = Math.min(1, Math.max(0, (x - ax) / aw));
        const lift = ah * Math.pow(Math.sin(Math.PI * p), 0.85);
        const drift = unit * 0.05 * Math.sin((x / unit) * 0.8 + seed + wi) + unit * 0.02 * r(a, 5);
        const y = mid - lift + drift;
        center.push([word.x + x + lift * 0.2, y]);
        const t = x / len;
        const press = Math.min(1, t / 0.07 + 0.25) * (t > 0.68 ? 1 - ((t - 0.68) / 0.32) * 0.8 : 1);
        widths.push(unit * 0.12 * press * (0.8 + 0.2 * Math.sin((x / unit) * 2.7 + wi * 1.3)));
      }
      // 윤곽: 가운데 선 양쪽으로 굵기의 반씩
      const left: string[] = [];
      const right: string[] = [];
      center.forEach(([x, y], i) => {
        const [px, py] = center[Math.max(0, i - 1)];
        const [nx, ny] = center[Math.min(center.length - 1, i + 1)];
        const dx = nx - px;
        const dy = ny - py;
        const n = Math.hypot(dx, dy) || 1;
        const ox = (-dy / n) * (widths[i] / 2);
        const oy = (dx / n) * (widths[i] / 2);
        left.push(`${f(x + ox)} ${f(y + oy)}`);
        right.push(`${f(x - ox)} ${f(y - oy)}`);
      });
      return `M${left.join('L')}L${right.reverse().join('L')}Z`;
    })
    .join('');
}

export type Word = { x: number; w: number };

/** 생각 기록 한 번이 남긴 줄들. 낱말 자리·줄 폭은 글 쓸 폭 대비 비율, 줄마다 쓰기 시작·쓰는 시간 (ms, 클로즈업과 같은 값) */
export type InkEntry = {
  id: string;
  rows: { width: number; words: Word[] }[];
  starts: number[];
  writes: number[];
};

const BOOK_LINES = (BOOK_RULES - BOOK_FIRST) / BOOK_STEP + 1;

/**
 * 배경 공책 면에 남는 펜 자국 (#131). 기록장 배경 겹(.notebook-layer) 안에 놓여, 클로즈업이 물러난 뒤에도 남고
 * 배경 겹과 함께 사라진다. 이어지는 생각 기록은 아래 줄에 이어 쓴다.
 * 줄마다 클로즈업 글줄과 같은 시작·길이·곡선으로 왼쪽부터 드러난다 (창 밀기, transform)
 */
export function NotebookInk({ entries }: { entries: InkEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [book, setBook] = useState<ReturnType<typeof bookLayout> | null>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const read = () => setBook(bookLayout(host));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const lines = entries
    .flatMap((e) =>
      e.rows.map((row, n) => ({ key: `${e.id}:${n}`, row, d: e.writes[n], t: e.starts[n] })),
    )
    .slice(0, BOOK_LINES);
  const unit = book ? book.eh / BOOK_RULES : 0;
  const span = book ? book.ew * (1 - BOOK_MARGIN * 2) : 0;
  const stroke = unit * 0.11;
  const top = unit * 1.3; // 기준선 위로 굽이가 올라가는 여유
  const box = top + unit * 0.5;

  return (
    <div ref={ref} className="notebook-ink" aria-hidden="true">
      {book && (
        <div
          className="notebook-book-page"
          style={{
            left: `${book.left}px`,
            top: `${book.top}px`,
            width: `${book.ew}px`,
            height: `${book.eh}px`,
            transform: book.matrix,
          }}
        >
          {lines.map(({ key, row, d, t }, n) => (
            <span
              key={key}
              className="notebook-book-line"
              style={{
                left: `${book.ew * BOOK_MARGIN}px`,
                top: `${unit * (BOOK_FIRST + BOOK_STEP * n) - unit * 0.08 - top}px`,
                '--d': `${d}ms`,
                '--t': `${t}ms`,
              }}
            >
              <span className="notebook-text-window">
                <span className="notebook-text-ink">
                  <svg width={Math.max(unit, row.width * span) + stroke} height={box}>
                    <path
                      d={penPath(
                        row.words.map((w) => ({ x: w.x * span, w: w.w * span })),
                        unit,
                        top,
                        n + 1,
                      )}
                      transform={`translate(${stroke / 2} 0)`}
                    />
                  </svg>
                </span>
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
