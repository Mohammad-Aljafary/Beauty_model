import Reveal from './Reveal';
import { PILE, FACTORS } from '../data/projectData';
export default function Problem() {
  return (
    <section id="problem" className="prob">
      <Reveal as="h2">So Many Products. How Do You Find the Right One?</Reveal>
      <div className="pile">
        {PILE.map(([n, m, l, t, r]) => (
          <div key={n} className="pc" data-r={r} style={{ left: l, top: t }}>
            <b>{n}</b>
            {m}
            <div style={{ opacity: 0.6, marginTop: '.4rem' }}>Ingredients: 24+ listed</div>
          </div>
        ))}
      </div>
      <Reveal as="p">Choosing means weighing several things at once:</Reveal>
      <div className="facts">
        {FACTORS.map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </section>
  );
}
