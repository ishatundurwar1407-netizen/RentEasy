import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search, Utensils, HelpCircle, Compass } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center space-y-6">
      <div className="w-20 h-20 rounded-3xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue mx-auto flex items-center justify-center shadow-soft">
        <Compass className="w-10 h-10 text-brand-orange" />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-orange">
          Error 404
        </p>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white">
          Looks like this room isn’t listed
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
          The page you’re looking for may have been moved or doesn’t exist. Head back to explore verified stays and services near MITAOE, Alandi.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white text-sm font-bold shadow-sm transition-colors"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </Link>
        <Link
          to="/listings"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-bold shadow-sm transition-colors"
        >
          <Search className="w-4 h-4" />
          Browse Listings
        </Link>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-blue text-sm font-bold transition-colors"
        >
          <Utensils className="w-4 h-4" />
          Services
        </Link>
        <Link
          to="/help"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-blue text-sm font-bold transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
          Help Center
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
