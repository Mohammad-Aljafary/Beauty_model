import Reveal from './Reveal';
import { FEATURES } from '../data/projectData';
export default function Solution() {
  return (
    <section id="solution" className="sol">
      <Reveal>
        <h2>Meet Your Personal Cosmetic Product Recommender.</h2>
        <p style={{ marginTop: '1.2rem' }}>
          A smarter way to explore cosmetic products based on your skin type, preferences, and
          budget.
        </p>
      </Reveal>
      <ul className="fl">
        {FEATURES.map(([a, b]) => (
          <li key={a}>
            <b>{a}</b>
            {b}
          </li>
        ))}
      </ul>
    </section>
  );
}
