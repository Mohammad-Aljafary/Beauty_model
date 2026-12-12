import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../animations/scrollAnimations';
import { SCENES } from '../data/projectData';
export default function Progress() {
  const bar = useRef(),
    [a, setA] = useState(0);
  useEffect(() => {
    const all = [
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        refreshPriority: -1,
        onUpdate: (s) => {
          bar.current.style.transform = 'scaleX(' + s.progress + ')';
        },
      }),
      ...SCENES.map((id, i) =>
        ScrollTrigger.create({
          trigger: '#' + id,
          start: 'top 50%',
          end: 'bottom 50%',
          refreshPriority: -1,
          onToggle: (s) => s.isActive && setA(i),
        }),
      ),
    ];
    return () => all.forEach((t) => t.kill());
  }, []);
  return (
    <>
      <div className="bar" ref={bar} aria-hidden="true" />
      <nav className="dots" aria-label="Story sections">
        {SCENES.map((id, i) => (
          <a key={id} href={'#' + id} className={i === a ? 'on' : ''} aria-label={'Go to ' + id} />
        ))}
      </nav>
    </>
  );
}
