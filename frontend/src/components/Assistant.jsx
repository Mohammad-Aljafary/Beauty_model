import { useEffect, useRef, useState } from 'react';
import Reveal from './Reveal';
export default function Assistant() {
  const [v, setV] = useState('');
  const [m, setM] = useState([
    {
      u: 0,
      t: 'Welcome. Every recommendation has a reason, and I’m happy to walk you through it. Ask me about any product you see.',
    },
  ]);
  const end = useRef();
  useEffect(() => {
    const b = end.current;
    b.scrollTop = b.scrollHeight;
  }, [m]);
  const send = (e) => {
    e.preventDefault();
    const t = v.trim();
    if (!t) return;
    // UI prototype only: no AI backend. Replace this with a real API call later.
    setM((x) => [
      ...x,
      { u: 1, t },
      { u: 0, t: 'Thanks for your message. I’m still under development, so I can’t answer yet.' },
    ]);
    setV('');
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
        <div className="msgs" aria-live="polite" ref={end}>
          {m.map((x, i) => (
            <div key={i} className={'m' + (x.u ? ' u' : '')}>
              {x.t}
            </div>
          ))}
        </div>
        <form className="inp" onSubmit={send}>
          <input
            value={v}
            onChange={(e) => setV(e.target.value)}
            placeholder="Ask about a recommendation"
            aria-label="Message"
          />
          <button className="btn" type="submit">
            Send
          </button>
        </form>
      </div>
    </section>
  );
}
