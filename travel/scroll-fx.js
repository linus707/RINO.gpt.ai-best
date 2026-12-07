// 여행 홈 스크롤 애니메이션 (GSAP + ScrollTrigger)
// ① 히어로 사진 패럴랙스 + 제목 페이드  ② 아래 카드들이 스크롤에 맞춰 차례로 올라옴
// 움직임 줄이기 설정이면 아무 효과도 안 넣어요. GSAP이 안 불러와져도 페이지는 그대로 동작해요.
(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // ① 히어로 — 스크롤하면 사진은 천천히, 제목은 위로 사라져요
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#v-trip', start: 'top top', end: '+=70%', scrub: 0.6 } });
    tl.fromTo('#hero-img', { yPercent: 0, scale: 1.04 }, { yPercent: 14, scale: 1.14, ease: 'none' }, 0)
      .to('.hero-txt', { y: -50, opacity: 0, ease: 'none' }, 0);

    // ② 카드들 — 화면에 들어올 때 부드럽게 등장 (한 번만)
    const items = ['#route-card', '.day-head', '#stay', '.wishsec', '.foot'];
    gsap.set(items, { opacity: 0, y: 32 });
    ScrollTrigger.batch(items, {
      start: 'top 92%',
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12, overwrite: true, clearProps: 'transform' })
    });

    // 하단 숙소 버튼은 살짝 늦게 올라와요
    gsap.from('#cta', { y: 40, opacity: 0, duration: 0.7, delay: 0.6, ease: 'back.out(1.6)' });

    // 도시를 바꾸면 내용 길이가 달라지므로 위치를 다시 계산해요
    let t;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250); };
    const ro = new ResizeObserver(refresh);
    ro.observe(document.getElementById('sheet'));
    return () => { ro.disconnect(); clearTimeout(t); gsap.set(items.concat(['#cta', '.hero-txt']), { clearProps: 'opacity,transform' }); gsap.set('#hero-img', { clearProps: 'transform' }); };
  });
})();
