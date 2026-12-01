import { useEffect, useRef, useState } from 'preact/hooks';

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
const TEXT_LEFT = 9.5;
const TEXT_RIGHT = 93;
/** 손글씨 폰트(나눔손글씨 펜) 세로 값 (em): 줄 상자 안 기준선 = ascent */
const FONT_ASCENT = 0.8;
const FONT_DESCENT = 0.2;
/** 펜 그림(pen, 정사각형)에서 펜 끝 자리 (그림 대비 비율)와 종이 폭 대비 펜 크기 */
const PEN_TIP = [0, 0.9966];
const PEN_SIZE = 0.42;

/** 펜 속도: 한 줄을 쓰는 시간(짧은 줄 ~ 꽉 찬 줄), 줄을 옮기는 시간, 종이가 다가온 뒤 시작, 다 쓴 뒤 머무는 시간, 물러나는 시간 (ms) */
const WRITE_MIN = 350;
const WRITE_FULL = 750;
const MOVE = 170;
const START = 420;
const HOLD = 800;
const LEAVE = 300;
/** 글줄이 드러나는 속도 곡선 — 펜도 같은 곡선으로 움직여 펜 끝과 글씨가 맞는다 (thought.css 와 같은 값) */
const WRITE_EASE = 'cubic-bezier(0.4, 0.1, 0.4, 1)';

type Row = { text: string; width: number };

/** 글을 실제 글자 폭으로 재어 화면 줄을 나눈다 (줄마다 펜이 한 번씩 지나간다). 낱말 안에서는 줄을 바꾸지 않는다 */
function wrap(lines: string[], font: number, max: number): Row[] {
  const ctx = document.createElement('canvas').getContext('2d');
  const measure = (t: string) => {
    if (!ctx) return t.length * font * 0.95;
    ctx.font = `${font}px ${FONT}, sans-serif`;
    return ctx.measureText(t).width;
  };
  const rows: Row[] = [];
  for (const line of lines) {
    let row: string[] = [];
    for (const word of line.split(' ')) {
      const next = [...row, word];
      if (row.length && measure(next.join(' ')) > max) {
        rows.push({ text: row.join(' '), width: measure(row.join(' ')) });
        row = [word];
      } else row = next;
    }
    rows.push({ text: row.join(' '), width: measure(row.join(' ')) });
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
  const penRef = useRef<HTMLImageElement>(null);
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

  // 펜: 줄마다 처음으로 옮겼다가 같은 시간·같은 곡선으로 줄 끝까지. 다 쓰면 살짝 들어 올린다
  const rowsKey = rows.map((r) => r.text).join('\n');
  useEffect(() => {
    const pen = penRef.current;
    if (!pen || !rows.length) return;
    const penSize = size * PEN_SIZE;
    const at = (x: number, y: number, lift = 0) =>
      `translate(${x - PEN_TIP[0] * penSize + lift}px, ${y - PEN_TIP[1] * penSize - lift}px)`;
    const end = rows.length - 1;
    const lastX = left + rows[end].width;
    if (reduced) {
      pen.style.transform = at(lastX, ruleY(end + 1), rule * 0.6);
      return;
    }
    const span = total + 260;
    const frames: Keyframe[] = [{ transform: at(left - rule, ruleY(1), rule * 1.4), offset: 0 }];
    rows.forEach((row, n) => {
      const y = ruleY(n + 1);
      frames.push({
        transform: at(left, y),
        offset: (starts[n] - MOVE) / span,
        easing: 'ease-in-out',
      });
      frames.push({ transform: at(left, y), offset: starts[n] / span, easing: WRITE_EASE });
      frames.push({ transform: at(left + row.width, y), offset: (starts[n] + writes[n]) / span });
    });
    frames.push({ transform: at(lastX, ruleY(end + 1), rule * 0.6), offset: 1 });
    const animation = pen.animate(frames, { duration: span, fill: 'forwards' });
    return () => animation.cancel();
  }, [size, rowsKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
      className={`notebook-closeup${leaving ? 'is-leaving' : ''}`}
      onClick={finish}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finish();
        }
      }}
    >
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
        <img
          ref={penRef}
          className="notebook-pen"
          src={PEN_SRC}
          alt=""
          draggable={false}
          style={{ width: `${size * PEN_SIZE}px`, height: `${size * PEN_SIZE}px` }}
        />
      </div>
    </button>
  );
}
