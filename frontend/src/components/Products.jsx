import { useEffect, useState } from 'react';
import { api, post } from '../api';
import Reveal from './Reveal';

const SKIN_TYPES = ['Combination', 'Dry', 'Normal', 'Oily', 'Sensitive'];
const splitIngredients = (value) =>
  value
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export default function Products({ onProfileChange }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    skin_type: 'Combination',
    category: '',
    max_price: '',
    preferred_ingredients: '',
    excluded_ingredients: '',
  });
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/api/v1/categories')
      .then((data) => setCategories(data.items))
      .catch(() => {
        setError('The recommendation service is unavailable. Start the backend and try again.');
      });
  }, []);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const profile = {
      skin_type: form.skin_type,
      category: form.category || null,
      max_price: form.max_price === '' ? null : Number(form.max_price),
      preferred_ingredients: splitIngredients(form.preferred_ingredients),
      excluded_ingredients: splitIngredients(form.excluded_ingredients),
    };
    setLoading(true);
    setError('');
    try {
      const data = await post('/api/v1/recommendations', profile);
      setResults(data);
      onProfileChange(profile);
    } catch (failure) {
      setError(failure.message);
      setResults(null);
      onProfileChange(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="products">
      <Reveal as="h2">Discover Products That Match Your Preferences.</Reveal>
      <p className="note" style={{ marginTop: '1rem' }}>
        Choose your preferences to rank products from the available catalog.
      </p>
      <form className="recommend-form" onSubmit={submit}>
        <label>
          Skin type
          <select value={form.skin_type} onChange={(e) => update('skin_type', e.target.value)}>
            {SKIN_TYPES.map((skin) => (
              <option key={skin}>{skin}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select value={form.category} onChange={(e) => update('category', e.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Maximum price ($)
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.max_price}
            onChange={(e) => update('max_price', e.target.value)}
            placeholder="Any price"
          />
        </label>
        <label>
          Preferred ingredients
          <input
            value={form.preferred_ingredients}
            onChange={(e) => update('preferred_ingredients', e.target.value)}
            placeholder="glycerin, niacinamide"
          />
        </label>
        <label>
          Ingredients to exclude
          <input
            value={form.excluded_ingredients}
            onChange={(e) => update('excluded_ingredients', e.target.value)}
            placeholder="fragrance"
          />
        </label>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Finding products…' : 'Find products'}
        </button>
      </form>
      {error && (
        <p className="note" role="alert">
          {error}
        </p>
      )}
      {results && (
        <div aria-live="polite">
          <p className="note" style={{ marginTop: '2rem' }}>
            {results.score_meaning}
          </p>
          {results.items.length === 0 && <p>No products match these preferences.</p>}
          <div className="prods">
            {results.items.map(({ product, matched_preferred_ingredients }, index) => (
              <article key={product.id} className="card">
                <div className="pic">
                  <span className="tag">Rank #{index + 1}</span>
                  <div
                    className="bt"
                    style={{ '--c': ['#C99F9A', '#927477', '#DDBFA9'][index % 3] }}
                  />
                </div>
                <h3>{product.name}</h3>
                <div className="meta">
                  {product.brand} · {product.category} ·{' '}
                  {product.price == null ? 'Price unavailable' : `$${product.price}`}
                </div>
                <p style={{ fontSize: '.92rem', marginTop: '.4rem' }}>
                  {matched_preferred_ingredients.length
                    ? `Contains preferred: ${matched_preferred_ingredients.join(', ')}`
                    : 'No preferred ingredients matched.'}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
