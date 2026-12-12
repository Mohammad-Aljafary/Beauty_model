import { useEffect, useState } from 'react';
import { initScrollAnimations, refreshOnReady } from './animations/scrollAnimations';
import Progress from './components/Progress';
import Hero from './components/Hero';
import SkinTypes from './components/SkinTypes';
import Ingredients from './components/Ingredients';
import Problem from './components/Problem';
import Solution from './components/Solution';
import Process from './components/Process';
import Products from './components/Products';
import Assistant from './components/Assistant';
import Closing from './components/Closing';
export default function App() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    const mm = initScrollAnimations(),
      stop = refreshOnReady();
    return () => {
      stop();
      mm.revert();
    };
  }, []);
  return (
    <>
      <div className="trav" aria-hidden="true">
        <div className="bt" style={{ '--c': '#C99F9A' }} />
      </div>
      <Progress />
      <main>
        <Hero />
        <SkinTypes />
        <Ingredients />
        <Problem />
        <Solution />
        <Process />
        <Products onProfileChange={setProfile} />
        <Assistant profile={profile} />
        <Closing />
      </main>
      <footer>Cosmetic Product Recommender · Capstone project</footer>
    </>
  );
}
