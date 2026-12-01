import { useEffect, useRef, useState } from 'preact/hooks';
import { PORTRAIT_MEDIA, bgFocus, bgPortrait } from '@/data/assets';

const BASE = import.meta.env.BASE_URL;
const PAGE_SRC = `${BASE}assets/ui/notebook-page.webp`;
const PEN_SRC = `${BASE}assets/ui/pen.webp`;

/** 손글씨 폰트 (#109)와 클로즈업 그림 (#127). 생각 기록 청크가 불릴 때 미리 받아 둔다 */
const FONT = 'wibble-pen';
if (typeof FontFace !== 'undefined') {
  const face = new FontFace(FONT, `url(${BASE}assets/fonts/nanum-pen.woff2)`);
  document.fonts.add(face);
  void face.load().catch(() => undefined);
}
for (const src of [PAGE_SRC, PEN_SRC]) new Image().src = src;

/**
 * 공책 한 면 그림(notebook-page, 2:3)의 괘선 — 그림 높이 대비 %. 첫 괘선, 간격, 개수.
 * 글은 둘째 괘선부터 한 줄에 한 칸, 왼쪽 여백선 오른쪽에서 시작 (그림 폭 대비 %)
 */
const RULE_FIRST = 11.33;
const RULE_STEP = 4.232;
const RULES = 20;
const TEXT_LEFT = 8.5;
const TEXT_RIGHT = 91.5;
/** 손글씨 폰트(나눔손글씨 펜) 세로 값 (em): 줄 상자 안 기준선 = ascent */
const FONT_ASCENT = 0.8;
const FONT_DESCENT = 0.2;
/** 펜 그림(pen, 정사각형)에서 펜 끝 자리 (그림 대비 비율)와 종이 폭 대비 펜 크기 */
const PEN_TIP = [0, 0.9966];
const PEN_SIZE = 0.42;

/** 펜 속도: 한 줄을 쓰는 시간(짧은 줄 ~ 꽉 찬 줄), 줄을 옮기는 시간, 펜이 종이 밖에서 들어와 첫 줄 위에 오기까지, 다 쓴 뒤 머무는 시간(펜이 빠지는 시간 포함), 물러나는 시간 (ms) */
const WRITE_MIN = 350;
const WRITE_FULL = 750;
const MOVE = 170;
const START = 560;
const HOLD = 1000;
const LEAVE = 300;
/** 글줄이 드러나는 속도 곡선 — 펜도 같은 곡선으로 움직여 펜 끝과 글씨가 맞는다 (thought.css 와 같은 값) */
const WRITE_EASE = 'cubic-bezier(0.4, 0.1, 0.4, 1)';

/** 펜 속도 (#131): 종이 밖에서 들어오는 시간은 START 안, 다 쓰고 들어 올리는 시간, 종이 밖으로 빠지는 시간 (ms) */
const LIFT = 180;
const EXIT = 420;
/** 손으로 쓰는 떨림: 펜 끝이 한 번 까딱이는 간격(ms), 높이(괘선 간격 대비), 펜대 기울기(도) */
const STROKE = 85;
const BOB = 0.22;
const TILT = 3;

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

/** 지금 화면에서 L-08 그림이 깔린 틀 (SceneBackground 의 cover 와 같은 크기·자리). 기록장 배경 겹(.notebook-layer)으로 잰다 */
function bookLayout() {
  const host = document.querySelector('.notebook-layer')?.getBoundingClientRect();
  const vw = host?.width || window.innerWidth;
  const vh = host?.height || window.innerHeight;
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
    left: (host?.left ?? 0) + (vw - W) * (parseFloat(fx) / 100),
    top: (host?.top ?? 0) + (vh - H) * (parseFloat(fy) / 100),
    ew,
    eh,
    matrix: pageMatrix(quad, W, H, ew, eh),
  };
}

/** 매번 같은 값이 나오는 작은 흔들림 (-1 ~ 1) */
function jitter(n: number, k: number): number {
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

type Word = { x: number; w: number };
type Row = { text: string; width: number; words: Word[] };

/** 글을 실제 글자 폭으로 재어 화면 줄을 나눈다 (줄마다 펜이 한 번씩 지나간다). 낱말 안에서는 줄을 바꾸지 않는다 */
function wrap(lines: string[], font: number, max: number): Row[] {
  const ctx = document.createElement('canvas').getContext('2d');
  const measure = (t: string) => {
    if (!ctx) return t.length * font * 0.95;
    ctx.font = `${font}px ${FONT}, sans-serif`;
    return ctx.measureText(t).width;
  };
  const toRow = (words: string[]): Row => ({
    text: words.join(' '),
    width: measure(words.join(' ')),
    words: words.map((word, i) => ({
      x: i ? measure(words.slice(0, i).join(' ') + ' ') : 0,
      w: measure(word),
    })),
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

type Props = { lines: string[]; onDone: () => void };

/**
 * 생각 기록을 공책에 적는 연출 (#109, #127). 기록하면 판사 책상 공책의 한 면이 정면 클로즈업으로 다가오고,
 * 만년필이 줄을 따라 움직이며 고른 답이 손글씨로 적힌 뒤 물러난다 (게임 레퍼런스: Obra Dinn·Life is Strange 의 정면 공책, Psychomancer 의 쓰는 펜).
 * 종이는 평평한 정면 그림이라 글씨가 괘선에 그대로 놓인다. 움직임은 opacity·transform 만:
 * 글줄 = 창과 글을 반대로 밀어 왼쪽부터 드러남, 펜 = 같은 시간·같은 곡선으로 그 줄 위를 이동.
 * 다 쓰고 머문 뒤 onDone. 화면을 누르거나 Enter·Space 면 바로
 */
export function NotebookWriting({ lines, onDone }: Props) {
  const doneRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const penRef = useRef<HTMLSpanElement>(null);
  const nibRef = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState(0); // 종이 폭 (px)
  const [leaving, setLeaving] = useState(false);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  // 종이 크기 (화면에 맞춰 CSS 가 정한다) → 글자 크기·줄 위치
  useEffect(() => {
    const paper = paperRef.current;
    if (!paper) return;
    const read = () => setSize(paper.getBoundingClientRect().width);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(paper);
    buttonRef.current?.focus({ preventScroll: true });
    return () => observer.disconnect();
  }, []);

  const height = size * 1.5;
  const rule = (height * RULE_STEP) / 100;
  const font = rule * 0.95;
  const left = (size * TEXT_LEFT) / 100;
  const maxWidth = (size * (TEXT_RIGHT - TEXT_LEFT)) / 100;
  const rows = size ? wrap(lines, font, maxWidth).slice(0, RULES - 2) : [];
  // 기준선을 줄 상자 바닥(괘선)에: 줄 상자 안 기준선 = 반 행간 + ascent
  const baseline = (rule - (FONT_ASCENT + FONT_DESCENT) * font) / 2 + FONT_ASCENT * font;
  const ruleY = (k: number) => (height * (RULE_FIRST + RULE_STEP * k)) / 100;

  // 줄마다: 펜을 줄 처음으로 옮기고(MOVE) 줄을 쓴다(d). 긴 줄일수록 조금 더 오래
  const writes = rows.map((row) =>
    reduced ? 0 : WRITE_MIN + (WRITE_FULL - WRITE_MIN) * Math.min(1, row.width / maxWidth),
  );
  const begin = reduced ? 0 : START;
  const starts = writes.map((_, n) =>
    writes.slice(0, n).reduce((sum, d) => sum + MOVE + d, begin + MOVE),
  );
  const total = begin + writes.reduce((sum, d) => sum + MOVE + d, 0);

  // 펜 (#131): 바깥 겹은 줄을 따라 옮기고, 안쪽 겹은 펜 끝을 축으로 글자마다 까딱이며 기운다 (둘 다 transform, 같은 길이).
  // 종이 오른쪽 아래 밖에서 들어와 첫 줄에 내려앉고, 줄을 바꿀 땐 살짝 들었다 놓고, 다 쓰면 들어 올려 다시 밖으로
  const rowsKey = rows.map((r) => r.text).join('\n');
  useEffect(() => {
    const pen = penRef.current;
    const nib = nibRef.current;
    if (!pen || !nib || !rows.length) return;
    const penSize = size * PEN_SIZE;
    const at = (x: number, y: number, lift = 0) =>
      `translate(${x - PEN_TIP[0] * penSize + lift}px, ${y - PEN_TIP[1] * penSize - lift}px)`;
    const end = rows.length - 1;
    const lastX = left + rows[end].width;
    // 손이 있는 오른쪽 아래, 종이 밖. 들어오며 나타나고 빠지며 사라진다 (opacity)
    const away = (y: number) => at(size * 1.15, y + height * 0.22, rule * 2);
    if (reduced) {
      pen.style.transform = at(lastX, ruleY(end + 1), rule * 0.6);
      return;
    }
    const span = total + LIFT + EXIT;
    const o = (t: number) => Math.min(1, t / span);
    const frames: Keyframe[] = [
      {
        transform: away(ruleY(1)),
        opacity: 0,
        offset: 0,
        easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)',
      },
      {
        transform: at(left, ruleY(1), rule * 1.2),
        opacity: 1,
        offset: o(START),
        easing: 'ease-in-out',
      },
    ];
    rows.forEach((row, n) => {
      const y = ruleY(n + 1);
      if (n > 0) {
        // 줄 끝 → 다음 줄 처음: 가운데에서 살짝 들어 올림
        const prev = rows[n - 1];
        frames.push({
          transform: at((left + prev.width + left) / 2, (ruleY(n) + y) / 2, rule * 0.7),
          offset: o(starts[n] - MOVE / 2),
          easing: 'ease-in-out',
        });
      }
      frames.push({ transform: at(left, y), offset: o(starts[n]), easing: WRITE_EASE });
      frames.push({
        transform: at(left + row.width, y),
        offset: o(starts[n] + writes[n]),
        easing: 'ease-out',
      });
    });
    frames.push({
      transform: at(lastX, ruleY(end + 1), rule * 0.8),
      opacity: 1,
      offset: o(total + LIFT),
      easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)',
    });
    frames.push({ transform: away(ruleY(end + 1)), opacity: 0, offset: 1 });

    // 안쪽 겹: 쓰는 동안 STROKE 마다 펜 끝이 위·아래로, 펜대가 좌우로 조금. 줄을 쓰는 동안 손목이 돌아 펜대가 점점 오른쪽으로 기운다
    const bob = rule * BOB;
    const wiggle: Keyframe[] = [{ transform: 'none', offset: 0 }];
    rows.forEach((_, n) => {
      const count = Math.max(4, Math.round(writes[n] / STROKE));
      for (let i = 0; i <= count; i++) {
        const p = i / count;
        const base = -TILT * 0.6 + TILT * 1.4 * p;
        const r = jitter(n * 17 + i, 2);
        const edge = i === 0 || i === count;
        const up = i % 2 === 1;
        const dy = edge ? 0 : up ? -bob * (0.7 + 0.3 * Math.abs(r)) : bob * 0.25;
        const dx = edge ? 0 : up ? bob * 0.35 : -bob * 0.15;
        const tilt = base + (edge ? 0 : up ? -TILT * 0.5 : TILT * 0.3 * r);
        wiggle.push({
          transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`,
          offset: o(starts[n] + writes[n] * p),
          easing: 'ease-in-out',
        });
      }
    });
    wiggle.push({ transform: 'none', offset: o(total + LIFT) });
    wiggle.push({ transform: 'none', offset: 1 });
    const moving = pen.animate(frames, { duration: span, fill: 'forwards' });
    const writing = nib.animate(wiggle, { duration: span, fill: 'forwards' });
    return () => {
      moving.cancel();
      writing.cancel();
    };
  }, [size, rowsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // 배경 공책 면 (#131): 클로즈업 글줄과 같은 시작·길이·곡선으로 물결 줄이 왼쪽부터 생긴다
  const book = size ? bookLayout() : null;
  const bookRow = book ? book.eh / BOOK_RULES : 0;
  const bookRows = book
    ? rows.slice(0, (BOOK_RULES - BOOK_FIRST) / BOOK_STEP + 1).map((row, n) => {
        // 클로즈업 글줄의 낱말 자리를 공책 면 폭에 맞춰 줄인다
        const scale = (book.ew * (1 - BOOK_MARGIN * 2)) / maxWidth;
        const words = row.words.map((w) => ({ x: w.x * scale, w: w.w * scale }));
        const len = Math.max(bookRow, row.width * scale);
        const stroke = bookRow * 0.11;
        const top = bookRow * 1.3; // 기준선 위로 굽이가 올라가는 여유
        const box = top + bookRow * 0.5;
        return {
          len,
          box,
          stroke,
          y: bookRow * (BOOK_FIRST + BOOK_STEP * n) - bookRow * 0.08 - top,
          d: penPath(words, bookRow, top, n + 1),
        };
      })
    : [];

  // 다 쓰고 머문 뒤 물러나고 넘어간다
  const ready = size > 0;
  useEffect(() => {
    if (!ready) return;
    const leave = setTimeout(() => setLeaving(true), total + HOLD);
    const done = setTimeout(finish, total + HOLD + (reduced ? 0 : LEAVE));
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <button
      ref={buttonRef}
      type="button"
      className={leaving ? 'notebook-closeup is-leaving' : 'notebook-closeup'}
      onClick={finish}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finish();
        }
      }}
    >
      {book && (
        <div
          className="notebook-book"
          style={{ left: `${book.left}px`, top: `${book.top}px` }}
          aria-hidden="true"
        >
          <div
            className="notebook-book-page"
            style={{ width: `${book.ew}px`, height: `${book.eh}px`, transform: book.matrix }}
          >
            {bookRows.map((r, n) => (
              <span
                key={n}
                className="notebook-book-line"
                style={{
                  left: `${book.ew * BOOK_MARGIN}px`,
                  top: `${r.y}px`,
                  '--d': `${writes[n]}ms`,
                  '--t': `${starts[n]}ms`,
                }}
              >
                <span className="notebook-text-window">
                  <span className="notebook-text-ink">
                    <svg width={r.len + r.stroke} height={r.box} aria-hidden="true">
                      <path d={r.d} transform={`translate(${r.stroke / 2} 0)`} />
                    </svg>
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
      {/* 배경 공책 물결 줄도 같이 어둡게 — 물결 위에 깐다 */}
      <span className="notebook-dim" aria-hidden="true" />
      <div ref={paperRef} className="notebook-paper">
        <img className="notebook-paper-img" src={PAGE_SRC} alt="" draggable={false} />
        <span
          className="notebook-text"
          style={{
            left: `${left}px`,
            top: `${ruleY(1) - baseline}px`,
            fontSize: `${font}px`,
            lineHeight: `${rule}px`,
          }}
        >
          {rows.map((row, n) => (
            <span
              key={n}
              className="notebook-text-line"
              style={{ '--d': `${writes[n]}ms`, '--t': `${starts[n]}ms` }}
            >
              {/* 창(바깥)은 오른쪽으로, 글(안)은 그만큼 왼쪽으로 움직여 글은 제자리, 보이는 곳만 왼쪽부터 넓어진다 */}
              <span className="notebook-text-window">
                <span className="notebook-text-ink">{row.text}</span>
              </span>
            </span>
          ))}
          {/* 보조기기용: 잘린 줄 없이 고른 답 전체 */}
          <span className="sr-only">{lines.join(' ')}</span>
        </span>
        <span
          ref={penRef}
          className="notebook-pen"
          style={{ width: `${size * PEN_SIZE}px`, height: `${size * PEN_SIZE}px` }}
        >
          <img ref={nibRef} className="notebook-pen-img" src={PEN_SRC} alt="" draggable={false} />
        </span>
      </div>
    </button>
  );
}
