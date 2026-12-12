import { useState } from 'react';
import Reveal from './Reveal';
export default function Closing() {
  const [note, setNote] = useState('');
  return (
    <section id="start" className="cta">
      <div className="orb o1" aria-hidden="true" />
      <Reveal as="h2">Your Skincare Journey Starts Here.</Reveal>
      <Reveal as="p">
        Explore, understand, and discover cosmetic products that match your preferences.
      </Reveal>
      {/* <a className="btn" href="#recommender" onClick={e=>{e.preventDefault();setNote('The recommendation experience isn’t connected to this page yet. Point this button to its route when ready.')}}>Start Your Recommendation</a> */}
      {/* <p className="note" role="status">{note}</p> */}
    </section>
  );
}
