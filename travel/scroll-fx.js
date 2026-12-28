// 여행 홈 스크롤 애니메이션 (GSAP + ScrollTrigger)
// 아래 구역들이 화면에 들어올 때 짧게 올라와요
// 움직임 줄이기 설정이면 아무 효과도 안 넣어요. GSAP이 안 불러와져도 페이지는 그대로 동작해요.
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // 구역들 — 화면에 들어올 때 짧게 등장 (한 번만). 큰 여행 그림은 가만히 둬요.
    const items = gsap.utils.toArray('.sheet > .sec, .foot').filter((el) => el.getBoundingClientRect().top > innerHeight);
    gsap.set(items, { opacity: 0, y: 16 });
    ScrollTrigger.batch(items, {
      start: 'top 96%',
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.06, overwrite: true, clearProps: 'transform' })
    });

    // 도시를 바꾸면 내용 길이가 달라지므로 위치를 다시 계산해요
    let t;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250); };
    const ro = new ResizeObserver(refresh);
    ro.observe(document.getElementById('sheet'));
    return () => { ro.disconnect(); clearTimeout(t); gsap.set(items, { clearProps: 'opacity,transform' }); };
  });
})();
