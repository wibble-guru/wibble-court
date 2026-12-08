import { useCallback, useRef } from 'preact/hooks';

/**
 * 스크롤 칸의 위·아래에 글이 더 있는지 data-more-up / data-more-down 으로 알린다.
 * `.scroll-quiet`(styles/index.css)가 막대를 숨기고, 더 있는 쪽 끝만 흐리게 한다.
 * 클래스가 아니라 data 속성이라 Preact 가 className 을 다시 써도 지워지지 않는다.
 * 돌려준 함수를 스크롤 칸의 ref 로 넘긴다.
 */
export function useScrollFade<T extends HTMLElement>() {
  const stopRef = useRef<(() => void) | null>(null);

  return useCallback((el: T | null) => {
    stopRef.current?.();
    stopRef.current = null;
    if (!el) return;

    const update = () => {
      const rest = el.scrollHeight - el.clientHeight - el.scrollTop;
      el.toggleAttribute('data-more-up', el.scrollTop > 1);
      el.toggleAttribute('data-more-down', rest > 1);
    };
    // 칸 크기·내용 크기(글꼴·그림 로딩, 탭 바꿈)가 바뀌어도 다시 잰다
    const resize = new ResizeObserver(update);
    const watch = () => {
      resize.disconnect();
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
      update();
    };
    const mutate = new MutationObserver(watch);
    mutate.observe(el, { childList: true });
    el.addEventListener('scroll', update, { passive: true });
    watch();

    stopRef.current = () => {
      el.removeEventListener('scroll', update);
      resize.disconnect();
      mutate.disconnect();
    };
  }, []);
}
