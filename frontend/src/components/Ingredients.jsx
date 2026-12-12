import { useState } from 'react';
import Reveal from './Reveal';
import { INGREDIENTS } from '../data/projectData';
export default function Ingredients() {
  const [s, setS] = useState({});
  const next = (n) => setS((x) => ({ ...x, [n]: !x[n] ? 'inc' : x[n] === 'inc' ? 'avo' : null }));
  return (
    <section id="ingredients" className="ing">
      <Reveal as="h2">It’s Not Just About the Product. It’s What’s Inside.</Reveal>
      <Reveal as="p" style={{ marginTop: '1rem' }}>
        Ingredient lists help you compare formulations. Some people look for certain ingredients;
        others prefer to skip them. Tap a name to include it, tap again to avoid it.
      </Reveal>
      <div className="cloud">
        {INGREDIENTS.map(([n, x, y, d]) => (
          <button
            key={n}
            className={'chip ' + (s[n] || '')}
            style={{ left: x + '%', top: y + '%', '--d': d }}
            onClick={() => next(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="key">
        Filled rose: include. Struck through: avoid. Illustrative only. This is not medical advice
        and does not predict how your skin will react.
      </p>
    </section>
  );
}
