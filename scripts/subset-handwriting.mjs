// 생각 기록 공책 손글씨 폰트(#109)를 적힐 수 있는 글자만 남겨 woff2 로 줄인다.
// 사용법: node scripts/subset-handwriting.mjs
//  - 원본: raw-assets/fonts/NanumPenScript-Regular.ttf (Google Fonts 저장소 ofl/nanumpenscript, SIL OFL 1.1)
//  - 필요: fonttools + brotli 가 깔린 pyftsubset (PYFTSUBSET 환경변수로 경로 지정 가능)
//  - 글자 목록은 생각 기록 질문 데이터에서 뽑는다 (features/thought/written 의 handwritingText). 보기·판결 대사를 바꾸면 다시 돌린다
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const SRC = 'raw-assets/fonts/NanumPenScript-Regular.ttf';
const OUT = 'public/assets/fonts/nanum-pen.woff2';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
const { SCENES } = await server.ssrLoadModule('/src/data/scenes/index.ts');
const { handwritingText } = await server.ssrLoadModule('/src/features/thought/written.ts');
await server.close();

const prompts = Object.values(SCENES).flatMap((scene) => scene?.prompts ?? []);
const text = handwritingText(prompts) + ' .,?!·~';
writeFileSync('scripts/handwriting-chars.txt', text);

execFileSync(process.env.PYFTSUBSET ?? 'pyftsubset', [
  SRC,
  `--text=${text}`,
  '--flavor=woff2',
  '--layout-features=*',
  '--no-hinting',
  '--desubroutinize',
  `--output-file=${OUT}`,
]);
console.log(`${OUT} (${[...text].length} 글자)`);
