import { MotionConfig } from 'framer-motion';
import Header from './components/Header';
import TransitMap from './components/Map';
import PhoneLine from './components/PhoneLine';
import Stops from './components/Stops';

function App() {
  return (
    // "user": honour prefers-reduced-motion. Transforms are dropped, opacity fades stay.
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">Skip to content</a>
      <TransitMap />
      <Header />
      <PhoneLine />
      <main id="main">
        <Stops />
      </main>
    </MotionConfig>
  );
}

export default App;
