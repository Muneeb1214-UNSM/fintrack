import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Stability: if the browser draws no animation frames (hidden tab, battery
// saver, embedded viewers), switch animations off so nothing stays invisible.
function watchFrames() {
  let drawn = false;
  requestAnimationFrame(() => (drawn = true));
  setTimeout(() => document.documentElement.classList.toggle('no-anim', !drawn), 1200);
}
watchFrames();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') watchFrames();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
