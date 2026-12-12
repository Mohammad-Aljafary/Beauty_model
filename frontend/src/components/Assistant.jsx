import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Reveal from './Reveal';
import { post } from '../api';

const markdownPlugins = [remarkGfm];

export default function Assistant({ profile }) {
  const [v, setV] = useState('');
  const [loading, setLoading] = useState(false);
  const [m, setM] = useState([
    {
      u: 0,
      t: 'Ask me for products by skin type, category, price, or ingredients. You can change any preference in your next message.',
    },
  ]);
  const end = useRef();
  useEffect(() => {
    const b = end.current;
    b.scrollTop = b.scrollHeight;
  }, [m]);
  const send = async (e) => {
    e.preventDefault();
    const t = v.trim();
    if (!t || loading) return;
    setM((x) => [...x, { u: 1, t }]);
    setV('');
    setLoading(true);
    try {
      const history = m
        .slice(1)
        .slice(-8)
        .map((item) => ({
          role: item.u ? 'user' : 'assistant',
          content: item.t.slice(0, 2000),
        }));
      const data = await post('/api/v1/chat', { ...(profile || {}), message: t, history });
      setM((x) => [...x, { u: 0, t: data.answer }]);
    } catch (error) {
      setM((x) => [...x, { u: 0, t: error.message }]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <section id="assistant" className="assist">
      <Reveal as="h2">Still Have Questions? Let’s Talk.</Reveal>
      <Reveal as="p">
        Understanding your recommendations should be just as simple as discovering them. Our
        generative AI assistant will explain recommendations using available product information.
      </Reveal>
      <div className="chat">
        <div className="ch">Skin assistant</div>
        {!profile && (
          <p className="note">You can ask for products here, even before using the form.</p>
        )}
        <div className="msgs" aria-live="polite" ref={end}>
          {m.map((x, i) => (
            <div key={i} className={'m' + (x.u ? ' u' : '') + (!x.u ? ' assistant-message' : '')}>
              {x.u ? (
                x.t
              ) : (
                <ReactMarkdown
                  remarkPlugins={markdownPlugins}
                  components={{
                    table: ({ node, ...props }) => (
                      <div className="chat-table-scroll">
                        <table {...props} />
                      </div>
                    ),
                  }}
                >
                  {x.t}
                </ReactMarkdown>
              )}
            </div>
          ))}
        </div>
        <form className="inp" onSubmit={send}>
          <input
            value={v}
            onChange={(e) => setV(e.target.value)}
            placeholder="Ask about a recommendation"
            aria-label="Message"
            disabled={loading}
          />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Thinking…' : 'Send'}
          </button>
        </form>
      </div>
    </section>
  );
}
