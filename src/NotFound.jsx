import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from './LanguageContext';

const NotFound = () => {
  const { t } = useLanguage();

  useEffect(() => {
    const robotsMeta = document.createElement('meta');
    robotsMeta.name = 'robots';
    robotsMeta.content = 'noindex';
    document.head.appendChild(robotsMeta);

    return () => robotsMeta.remove();
  }, []);

  return (
    <section className="min-h-screen bg-white px-6 py-24 flex items-center justify-center font-sans text-slate-900">
      <div className="w-full max-w-xl text-center">
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-blue-600">404</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t.notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-prose text-base leading-relaxed text-slate-600">{t.notFound.body}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white transition-colors hover:bg-blue-700">{t.notFound.home}</Link>
          <Link to="/resume" className="rounded-xl border border-slate-200 px-5 py-3 font-bold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700">{t.notFound.resume}</Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
