import Reveal from './Reveal';
export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="orb o1" aria-hidden="true" />
      <div className="orb o2" aria-hidden="true" />
      <div className="leaf" aria-hidden="true" />
      <Reveal>
        <h1>
          Your Skin Deserves a Little More <em>Understanding.</em>
        </h1>
        <p>Every skin is different. So why should everyone follow the same skincare routine?</p>
        <a className="btn" href="#skin">
          Discover Your Skin Journey
        </a>
      </Reveal>
      <div className="scroll" aria-hidden="true">
        <i />
        Scroll
      </div>
    </section>
  );
}
