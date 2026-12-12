import { useState } from 'react';
import Reveal from './Reveal';
import { SKINS } from '../data/projectData';
export default function SkinTypes() {
  const [o, setO] = useState(0);
  return (
    <section id="skin">
      <Reveal as="h2">Every Skin Tells a Different Story.</Reveal>
      <Reveal as="p" style={{ marginTop: '1rem' }}>
        Our system supports five skin types. Select one to read about it.
      </Reveal>
      <div className="row">
        {SKINS.map(([n, c, d], i) => (
          <button
            key={n}
            className={'sk' + (o === i ? ' on' : '')}
            onClick={() => setO(i)}
            onMouseEnter={() => setO(i)}
            aria-expanded={o === i}
          >
            <div className="dr" style={{ '--c': c }} aria-hidden="true" />
            <h3>{n} skin</h3>
            <span>{d}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
