import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCENES } from '../data/projectData';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export { ScrollTrigger };

const I = '#F8F5F1',
  R = '#EADBD6',
  C = '#49413F';
const BG = {
  top: [I, C],
  skin: [R, C],
  ingredients: [I, C],
  problem: [C, I],
  solution: [I, C],
  how: [R, C],
  products: [I, C],
  assistant: [R, C],
  start: [I, C],
};
// x vw, y vh, scale, rotation — the travelling bottle's waypoint in each scene
const WP = [
  [74, 48, 2.1, -8],
  [90, 26, 0.9, 12],
  [50, 52, 1.5, 0],
  [88, 70, 0.8, -20],
  [24, 74, 1.5, 6],
  [93, 13, 0.6, 10],
  [7, 45, 0.9, -10],
  [10, 62, 1.3, 8],
  [50, 30, 1.6, 0],
];
// every scrubbed tween: higher scrub = more lag = calmer, more cinematic feel
const sc = (trigger, start, end, scrub = 1.8, more = {}) => ({
  trigger,
  start,
  end,
  scrub,
  invalidateOnRefresh: true,
  ...more,
});

export function initScrollAnimations() {
  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width:821px)', reduce: '(prefers-reduced-motion:reduce)' }, (ctx) => {
    const { desk, reduce } = ctx.conditions;
    if (reduce) return;
    const k = desk ? 1 : 0.65;
    const pin = (on) => (on ? { pin: true, anticipatePin: 1 } : {});
    gsap.set('.trav', {
      xPercent: -50,
      yPercent: -50,
      x: WP[0][0] + 'vw',
      y: WP[0][1] + 'vh',
      scale: WP[0][2] * k,
      rotation: WP[0][3],
    });

    // bottle leg + background morph from scene i-1 into scene i, both scrubbed
    const connect = (i) => {
      const id = '#' + SCENES[i],
        pos = (w) => ({ x: w[0] + 'vw', y: w[1] + 'vh', scale: w[2] * k, rotation: w[3] });
      gsap.fromTo('.trav', pos(WP[i - 1]), {
        ...pos(WP[i]),
        ease: 'none',
        immediateRender: false,
        scrollTrigger: sc(id, 'top 100%', 'top 15%', 2.2),
      });
      const [pb, pc] = BG[SCENES[i - 1]],
        [nb, nc] = BG[SCENES[i]];
      gsap.fromTo(
        'body',
        { backgroundColor: pb, color: pc },
        {
          backgroundColor: nb,
          color: nc,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: sc(id, 'top 90%', 'top 30%', 1.5),
        },
      );
    };

    // Scene 1 → 2: hero is pinned on desktop while its elements dissolve into the next chapter
    gsap
      .timeline({
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: sc('#top', 'top top', desk ? '+=110%' : 'bottom 20%', 2, pin(desk)),
      })
      .to('.hero h1', { scale: 0.62, yPercent: -30, transformOrigin: '0 50%', duration: 1 }, 0)
      .to('.hero .rv>:not(h1)', { yPercent: -50, opacity: 0, stagger: 0.1, duration: 0.6 }, 0)
      .to('.hero .o1', { y: -200, scale: 1.5, duration: 1 }, 0)
      .to('.hero .o2', { y: -90, x: -80, duration: 1 }, 0)
      .to('.hero .leaf', { y: -340, rotation: 50, duration: 1 }, 0)
      .to('.scroll', { opacity: 0, duration: 0.2 }, 0);

    connect(1);
    gsap.fromTo(
      '.sk',
      { clipPath: 'inset(100% -10% -10% -10%)', y: 80 },
      {
        clipPath: 'inset(-10% -10% -10% -10%)',
        y: 0,
        stagger: 0.18,
        ease: 'power2.out',
        scrollTrigger: sc('.row', 'top 100%', 'top 30%', 2),
      },
    );

    // Scene 2 → 3: droplets leave the cards and fall; ingredient labels drift in to meet them
    connect(2);
    gsap
      .timeline({
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: sc('#skin', 'bottom 95%', 'bottom -10%', 2.2),
      })
      .to(
        '.sk .dr',
        { y: () => innerHeight * 0.55, scale: 0.3, opacity: 0, stagger: 0.08, duration: 1 },
        0,
      )
      .to('.row', { scale: 0.95, opacity: 0.3, duration: 1 }, 0.5);
    gsap.fromTo(
      '.chip',
      { y: () => -innerHeight * 0.6, x: (i) => (i % 2 ? 1 : -1) * 110, scale: 0.3, opacity: 0 },
      {
        y: 0,
        x: 0,
        scale: 1,
        opacity: 1,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: sc('#ingredients', 'top 95%', 'top 15%', 2.2),
      },
    );

    // Scene 3 → 4: ingredients pinned, then gather into the centre
    gsap
      .timeline({
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: sc(
          '#ingredients',
          desk ? 'top top' : 'bottom 85%',
          desk ? '+=100%' : 'bottom 20%',
          2,
          pin(desk),
        ),
      })
      .fromTo(
        '.chip',
        { x: 0, y: 0, scale: 1, opacity: 1 },
        {
          x: (i, el) => el.parentNode.offsetWidth * 0.4 - el.offsetLeft,
          y: (i, el) => el.parentNode.offsetHeight * 0.5 - el.offsetTop,
          scale: 0.5,
          opacity: 0,
          stagger: 0.07,
          duration: 1,
          immediateRender: false,
        },
      );

    // Scene 4 → 5: product cards arrive scattered, then (problem pinned) settle into an ordered grid
    connect(3);
    gsap.fromTo(
      '.pc',
      {
        x: (i) => (i % 2 ? 1 : -1) * innerWidth * 0.5,
        y: -260,
        rotation: (i) => (i % 2 ? 1 : -1) * 40,
        opacity: 0,
      },
      {
        x: 0,
        y: 0,
        rotation: (i, el) => +el.dataset.r,
        opacity: 1,
        stagger: 0.14,
        ease: 'power2.out',
        scrollTrigger: sc('#problem', 'top 90%', 'top 20%', 2.2),
      },
    );
    gsap.from('.facts span', {
      y: 30,
      opacity: 0,
      stagger: 0.12,
      ease: 'power2.out',
      scrollTrigger: sc('.facts', 'top 105%', 'top 70%', 2),
    });
    const cols = (el) => Math.max(1, Math.floor(el.parentNode.offsetWidth / (el.offsetWidth + 14)));
    gsap.fromTo(
      '.pc',
      { x: 0, y: 0, rotation: (i, el) => +el.dataset.r },
      {
        x: (i, el) => (i % cols(el)) * (el.offsetWidth + 14) - el.offsetLeft,
        y: (i, el) => Math.floor(i / cols(el)) * 120 - el.offsetTop,
        rotation: 0,
        stagger: 0.08,
        ease: 'power2.inOut',
        immediateRender: false,
        scrollTrigger: sc(
          '#problem',
          desk ? 'top top' : 'bottom 90%',
          desk ? '+=100%' : 'bottom 25%',
          2.2,
          pin(desk),
        ),
      },
    );

    connect(4);
    gsap.fromTo(
      '.fl li',
      { x: 80, opacity: 0 },
      {
        x: 0,
        opacity: 1,
        stagger: 0.18,
        ease: 'power2.out',
        scrollTrigger: sc('.fl', 'top 92%', 'top 35%', 2),
      },
    );

    // Scene 6 → 7: the process stage dissolves and product cards emerge from its centre
    connect(5);
    // the two process columns rise in slowly as the solution scene hands over to the workflow
    gsap.fromTo(
      '.stick>div',
      { y: 90, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.25,
        ease: 'power2.out',
        scrollTrigger: sc('#how', 'top 95%', 'top 25%', 2.2),
      },
    );
    gsap.fromTo(
      '.stage',
      { scale: 1, y: 0, opacity: 1 },
      {
        scale: 0.85,
        y: -60,
        opacity: 0,
        ease: 'power1.in',
        immediateRender: false,
        scrollTrigger: sc('#how', 'bottom 100%', 'bottom 50%', 2),
      },
    );
    connect(6);
    gsap.fromTo(
      '.card',
      { y: () => -innerHeight * 0.5, x: (i) => (1 - i) * 180, scale: 0.4, opacity: 0 },
      {
        y: 0,
        x: 0,
        scale: 1,
        opacity: 1,
        stagger: 0.18,
        ease: 'power2.out',
        scrollTrigger: sc('.prods', 'top 105%', 'top 35%', 2.2),
      },
    );
    gsap.from('.sc i', {
      width: 0,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '.prods',
        start: 'top 45%',
        toggleActions: 'play none none reverse',
      },
    });

    // Scene 7 → 8: cards step aside, chat rises into the space
    connect(7);
    gsap.fromTo(
      '.card',
      { scale: 1, opacity: 1, x: 0, y: 0 },
      {
        scale: 0.82,
        opacity: 0.3,
        x: (i) => (i - 1) * 70,
        y: -40,
        ease: 'power1.inOut',
        immediateRender: false,
        scrollTrigger: sc('#assistant', 'top 100%', 'top 25%', 2.2),
      },
    );
    gsap.fromTo(
      '.chat',
      { y: 160, scale: 0.92, opacity: 0 },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        ease: 'power2.out',
        scrollTrigger: sc('#assistant', 'top 95%', 'top 25%', 2.2),
      },
    );

    // Scene 8 → 9: the chat shrinks away while a circle opens into the closing scene
    connect(8);
    gsap.fromTo(
      '.chat',
      { y: 0, scale: 1, opacity: 1 },
      {
        y: -140,
        scale: 0.5,
        opacity: 0,
        ease: 'power1.inOut',
        immediateRender: false,
        scrollTrigger: sc('#start', 'top 105%', 'top 30%', 2.2),
      },
    );
    gsap.fromTo(
      '.cta .o1',
      { scale: 0.1 },
      { scale: 1, ease: 'power1.out', scrollTrigger: sc('#start', 'top 100%', 'top 20%', 2) },
    );
  });
  return mm;
}

export function refreshOnReady() {
  const rf = () => ScrollTrigger.refresh();
  addEventListener('load', rf);
  document.fonts && document.fonts.ready.then(rf);
  return () => removeEventListener('load', rf);
}
