import React, { useEffect, useRef, lazy, Suspense } from 'react';
import {
  BrowserRouter as Router, Routes, Route, Navigate, useLocation
} from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Analytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/react"
import { useLanguage } from './LanguageContext';
import { trackEvent } from './lib/track';
import { usePageMeta } from './lib/seo';
import { isDoNotTrackEnabled } from './lib/visitor';
import { SITE_VARIANT } from './data/profile';
import { pageTransition } from './motion-variants';
import Home from './home/Home';

const Resume = lazy(() => import('./Resume'));
const Portfolio = lazy(() => import('./Portfolio'));
const Gallery = lazy(() => import('./Gallery'));
const ProjectDemo = lazy(() => import('./ProjectDemo'));
const ChatbotWidget = lazy(() => import('./chatbot/ChatbotWidget'));
const NotFound = lazy(() => import('./NotFound'));

const RESUME_VARIANT = SITE_VARIANT;
const TRACKED_SECTIONS = ['arc', 'systems', 'coverage', 'principles', 'history', 'content', 'contact'];
// A chapter counts as seen once it fills this share of the screen (or of itself, when it is shorter than the screen).
const SEEN_SHARE = 0.4;

const SectionViewTracker = () => {
  const firedSections = useRef(new Set());

  useEffect(() => {
    if (isDoNotTrackEnabled() || typeof IntersectionObserver === 'undefined') return undefined;

    const observedElements = new WeakSet();
    let mutationObserver;
    const intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const section = entry.target.id;
        if (!entry.isIntersecting || firedSections.current.has(section)) continue;
        const basis = Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? window.innerHeight);
        if (entry.intersectionRect.height < basis * SEEN_SHARE) continue;

        firedSections.current.add(section);
        intersectionObserver.unobserve(entry.target);
        trackEvent('section_view', { section });
      }

      if (firedSections.current.size === TRACKED_SECTIONS.length) {
        intersectionObserver.disconnect();
        mutationObserver?.disconnect();
      }
    }, { threshold: [0.02, 0.05, 0.1, 0.2, 0.4] });

    const observeSections = () => {
      for (const id of TRACKED_SECTIONS) {
        const element = document.getElementById(id);
        if (!element || observedElements.has(element) || firedSections.current.has(id)) continue;
        observedElements.add(element);
        intersectionObserver.observe(element);
      }
    };

    mutationObserver = new MutationObserver(observeSections);
    observeSections();
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      intersectionObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return null;
};

// Reset scroll on route change (AnimatePresence keeps the old scroll offset otherwise).
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
};

const PageMeta = () => {
  usePageMeta();
  return null;
};

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="w-10 h-10 border-4 border-brand/20 border-t-brand rounded-full animate-spin" />
  </div>
);

// The home page pins a canvas and a header to the viewport. A transform on an
// ancestor would re-anchor them to the page, so this route fades without moving.
const homeTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } },
};

const HomePage = () => (
  <motion.div variants={homeTransition} initial="initial" animate="animate" exit="exit">
    <Home />
  </motion.div>
);

const Page = ({ children }) => (
  <motion.div
    variants={pageTransition}
    initial="initial"
    animate="animate"
    exit="exit"
  >
    <Suspense fallback={<RouteFallback />}>{children}</Suspense>
  </motion.div>
);

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/resume" element={<Navigate to={`/resume/${RESUME_VARIANT}`} replace />} />
        <Route path="/resume/:variantSlug" element={<Page><Resume /></Page>} />
        <Route path="/portfolio" element={<Page><Portfolio /></Page>} />
        <Route path="/gallery" element={<Page><Gallery /></Page>} />
        <Route path="/demo" element={<Page><ProjectDemo /></Page>} />
        <Route path="*" element={<Page><NotFound /></Page>} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => {
  const analyticsEnabled = !isDoNotTrackEnabled();
  const { t } = useLanguage();

  return (
    <Router>
      <PageMeta />
      <ScrollToTop />
      <SectionViewTracker />
      <a className="skip-link" href="#main">{t.a11y.skipToMain}</a>
      <main id="main"><AnimatedRoutes /></main>
      <Suspense fallback={null}>
        <ChatbotWidget />
      </Suspense>
      {analyticsEnabled && <Analytics />}
      {analyticsEnabled && <SpeedInsights />}
    </Router>
  );
};

export default App;
