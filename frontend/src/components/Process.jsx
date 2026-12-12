import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../animations/scrollAnimations';
import { STEPS } from '../data/projectData';
export default function Process() {
  const r = useRef(),
    [a, setA] = useState(0);
  useEffect(() => {
    const t = ScrollTrigger.create({
      trigger: r.current,
      start: 'top top',
      end: 'bottom bottom',
      refreshPriority: -1,
      onUpdate: (s) => {
        setA(Math.min(4, Math.floor(s.progress * 5)));
        r.current.style.setProperty('--p', s.progress);
      },
    });
    return () => t.kill();
  }, []);
  const [t, d, chips] = STEPS[a];
  return (
    <section id="how" className="proc" ref={r}>
      <div className="stick">
        <div>
          <h2>How the Recommendation System Works</h2>
          <ol className="steps">
            {STEPS.map(([n], i) => (
              <li key={n} className={i === a ? 'on' : ''}>
                <i>{i + 1}</i>
                {n}
              </li>
            ))}
          </ol>
        </div>
        <div className="stage" aria-live="polite">
          <h3>{t}</h3>
          <p>{d}</p>
          {a === 2 ? (
            <div style={{ display: 'grid', gap: '.8rem' }}>
              <div className="note">
                <b>Bayesian ingredient–skin affinity: </b>estimates how ingredients relate to
                skin-type labels in the available dataset.
              </div>
              <div className="note">
                <b>Logistic regression: </b>predicts skin-type compatibility from product features.
              </div>
            </div>
          ) : (
            <div className="mini">
              {chips.map((c, i) => (
                <span key={c} className={a === 1 && (i === 1 || i === 2) ? 'gone' : ''}>
                  {c}
                </span>
              ))}
            </div>
          )}
          <p className="note">
            The models choose and rank the products. Generative AI is only used to explain the
            results, never to pick or rank.
          </p>
        </div>
      </div>
    </section>
  );
}
