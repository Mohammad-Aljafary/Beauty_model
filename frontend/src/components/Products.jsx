import Reveal from './Reveal';
import { PRODUCTS } from '../data/projectData';
export default function Products() {
  return (
    <section id="products">
      <Reveal as="h2">Discover Products That Match Your Preferences.</Reveal>
      <p className="note" style={{ marginTop: '1rem' }}>
        Sample data for layout only. These are not real recommendations.
      </p>
      <div className="prods">
        {PRODUCTS.map(([n, b, c, p, i, col, s]) => (
          <div key={n} className="card">
            <div className="pic">
              <span className="tag">Sample</span>
              <div className="bt" style={{ '--c': col }} />
            </div>
            <h3>{n}</h3>
            <div className="meta">{b + ' · ' + c + ' · ' + p}</div>
            <p style={{ fontSize: '.92rem', marginTop: '.4rem' }}>{i}</p>
            <div className="sc" aria-label={'Sample compatibility ' + s + '%'}>
              <i style={{ '--w': s + '%' }} />
            </div>
            <div className="meta">{'Sample compatibility ' + s + '%'}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
