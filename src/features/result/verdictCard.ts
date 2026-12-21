import type { ResultView } from './view';

// 사건의 진실이나 개별 답변을 노출하지 않고 판정과 기존 해설만 옮긴다.
export async function verdictCard(view: ResultView) {
  await document.fonts.ready;
  const c = canvasCard(675);
  const ink = '#151210',
    paper = '#f5eddd',
    brass = '#c5a476',
    red = '#ba4e39';
  c.fillStyle = ink;
  c.fillRect(0, 0, 540, 675);
  c.strokeStyle = brass;
  c.lineWidth = 1;
  c.strokeRect(22, 22, 496, 631);
  c.fillStyle = paper;
  c.font = '700 21px "SUIT Variable",sans-serif';
  c.fillText('12분 앞선 자백', 51, 75);
  c.fillStyle = brass;
  c.font = '600 16px "SUIT Variable",sans-serif';
  c.fillText('재판 기록', 418, 75);
  c.fillRect(50, 100, 440, 1);
  c.strokeStyle = brass;
  c.lineWidth = 2;
  // 저울의 양쪽 접시와 중심축
  c.beginPath();
  c.moveTo(270, 127);
  c.lineTo(270, 204);
  c.moveTo(246, 204);
  c.lineTo(294, 204);
  c.moveTo(212, 144);
  c.lineTo(328, 144);
  for (const x of [222, 318]) {
    c.moveTo(x, 144);
    c.lineTo(x - 20, 182);
    c.lineTo(x + 20, 182);
    c.closePath();
    c.moveTo(x - 20, 182);
    c.quadraticCurveTo(x, 208, x + 20, 182);
  }
  c.stroke();
  c.beginPath();
  c.arc(270, 144, 6, 0, Math.PI * 2);
  c.fillStyle = red;
  c.fill();
  c.font = '800 31px "SUIT Variable",sans-serif';
  const title = lines(c, view.title, 408);
  c.fillRect(50, 250, 5, title.length * 41);
  c.fillStyle = paper;
  title.forEach((line, i) => c.fillText(line, 74, 280 + i * 41, 410));
  const y = 284 + title.length * 41;
  c.fillStyle = brass;
  c.font = '700 17px "SUIT Variable",sans-serif';
  c.fillText(view.insufficient ? '판정 기록' : '한 문장으로', 50, y, 437);
  c.fillStyle = paper;
  c.font = '600 22px "SUIT Variable",sans-serif';
  const summary = view.summary || view.intro[0] || view.content.summary || '';
  const rows = lines(c, summary, 436);
  rows.forEach((row, i) =>
    c.fillText(row, 50, y + 38 + i * Math.min(34, (548 - y) / rows.length), 438),
  );
  c.fillStyle = brass;
  c.fillRect(50, 586, 440, 1);
  c.font = '600 16px "SUIT Variable",sans-serif';
  c.fillText('WIBBLE      /      wibble.guru', 50, 624);
  c.fillStyle = red;
  c.fillRect(446, 603, 44, 28);
  c.fillStyle = paper;
  c.fillText('기록', 454, 623);
  return c.canvas.toDataURL('image/png');
}
function canvasCard(height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = height * 2;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('카드를 그릴 수 없어요.');
  c.scale(2, 2);
  return c;
}

function lines(c: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? row + ' ' + word : word;
    if (row && c.measureText(next).width > width) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}
