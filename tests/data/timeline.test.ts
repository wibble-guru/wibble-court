import { expect, it } from 'vitest';
import { timeline } from '@/data/timeline';
it('기록장은 이미 본 단서만 시간순으로 정리한다', () => {
  expect(timeline([])).toEqual([]);
  expect(timeline(['P00', 'C30']).map((row) => row[1])).toEqual(['22:08', '22:12', '22:20']);
  expect(timeline(['P00', 'C30', 'E50', 'F60']).map((row) => row[1])).toEqual([
    '21:54',
    '21:58',
    '22:00',
    '22:08',
    '22:12',
    '22:20',
  ]);
});
