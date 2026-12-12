import { useEffect, useRef } from 'react';
export default function Reveal({ as: T = 'div', className = '', children, ...p }) {
  const r = useRef();
  useEffect(() => {
    const o = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          r.current.classList.add('in');
          o.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    o.observe(r.current);
    return () => o.disconnect();
  }, []);
  return (
    <T ref={r} className={('rv ' + className).trim()} {...p}>
      {children}
    </T>
  );
}
