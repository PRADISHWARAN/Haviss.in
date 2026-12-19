import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import IntroReveal from './components/IntroReveal';
import { SiteContentProvider } from './lib/content-context';
import './fonts.css';
import './styles.css';
import './mobile.css';
import './haviss.css';
import './motion.css';
import './experience.css';
import './theme.css';
import './components/layout.css';
import './pages/home.css';

// React replaces the prerendered markup. Its entrance animations have already been playing since
// the first paint, so continue them from that point instead of replaying them (see experience.css).
const firstPaint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
if (firstPaint !== undefined) {
  document.documentElement.style.setProperty('--boot-elapsed', `${Math.round(Math.max(0, performance.now() - firstPaint))}ms`);
  window.setTimeout(() => document.documentElement.style.setProperty('--boot-elapsed', '0ms'), 4000);
}

const app =<React.StrictMode><BrowserRouter><SiteContentProvider><IntroReveal /><App /></SiteContentProvider></BrowserRouter></React.StrictMode>;
ReactDOM.createRoot(document.getElementById('root')!).render(app);
