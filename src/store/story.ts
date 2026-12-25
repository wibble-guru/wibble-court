import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Play } from '@/features/play/runner';
import { safeStorage } from '@/lib/safe-storage';

/** 이어하기용 저장: 보고 있던 장면의 대사·질문 위치와 그때까지의 진행 상태 */
export type StorySave = Play;

type StoryStore = {
  save: StorySave | null;
  saveStory: (save: StorySave) => void;
  clearStory: () => void;
};

/**
 * 대본 진행 저장소. 구독은 셀렉터로 필요한 값만: `useStory((s) => s.save !== null)`.
 * 저장소 접근이 막히면(iframe 서드파티 저장소 차단 등) safeStorage 가 예외를 삼켜
 * 이어하기만 없어지고 게임은 계속된다.
 */
export const useStory = create<StoryStore>()(
  persist(
    (set) => ({
      save: null,
      saveStory: (save) => set({ save }),
      clearStory: () => set({ save: null }),
    }),
    {
      name: 'wibble-court:story',
      // 대사 번호가 달라진 판은 현재 장면만 다시 읽고, 앞선 판단과 질문 위치는 유지한다.
      version: 3,
      migrate: (state, version) => {
        const save = (state as { save?: StorySave } | null)?.save;
        if (version !== 2 || !save?.cursor) return { save: null };
        if (save.cursor.at !== 'line') return { save };
        return { save: { ...save, cursor: { ...save.cursor, index: 0 } } };
      },
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ save: s.save }),
    },
  ),
);
