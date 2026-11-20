import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Building2, Home, Utensils, Shirt, Bus, HeartPulse, 
  Sparkles, ShieldCheck, CheckCircle2, Search, ArrowRight, Activity
} from 'lucide-react';
import api from '../services/api';

const categories = [
  { id: 'pg', name: 'PGs & Coliving', count: '120+ beds', icon: Home, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60' },
  { id: 'hostel', name: 'Student Hostels', count: '45+ rooms', icon: Building2, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60' },
  { id: 'flat', name: 'Rooms & Flats', count: '30+ 1RK/1BHK', icon: Sparkles, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60' },
  { id: 'mess', name: 'Messes & Tiffins', count: '25+ mess spots', icon: Utensils, color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/60' },
  { id: 'laundry', name: 'Laundry Services', count: 'Doorstep pickup', icon: Shirt, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60' },
  { id: 'transport', name: 'Transport & Auto', count: 'Campus shuttles', icon: Bus, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60' },
  { id: 'healthcare', name: 'Healthcare & Meds', count: '24/7 clinics', icon: HeartPulse, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60' },
  { id: 'other', name: 'Daily Essentials', count: 'Xerox, water, etc.', icon: ShieldCheck, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60' }
];

const HomePage = () => {
  // Query backend health to verify fullstack integration
  const { data: health, isLoading, isError } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => api.get('/health'),
    retry: 1,
  });

  return (
    <div className="space-y-16 py-10">
      
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-brand-blue dark:text-blue-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-brand-blue" />
          <span>Verified Student Housing Near MITAOE, Alandi</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-tight">
          Affordable Student Housing & Local Services <span className="text-brand-blue">in One Place.</span>
        </h1>

        <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          Find verified PGs, hostels, messes, and laundry around your campus with zero brokerage, genuine reviews, and real-time availability.
        </p>

        {/* Hero Search Box Placeholder */}
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl shadow-soft-lg border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl">
            <Search className="w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search area (e.g. Near MITAOE, Markal Road, Alandi)..."
              className="w-full bg-transparent text-sm focus:outline-none dark:text-white"
              readOnly
              defaultValue="Near MIT Academy of Engineering (MITAOE)"
            />
          </div>
          <button className="bg-brand-orange hover:bg-brand-orangeHover text-white font-semibold px-6 py-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors text-sm">
            <span>Find Housing</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 8 Category Tiles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Explore by Category
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Everything an engineering student needs within walking distance
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="group p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue/40 dark:hover:border-brand-blue/40 shadow-sm hover:shadow-soft transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${cat.color} group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {cat.count}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors text-base">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Verified local partners
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backend API Connection Status Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Backend API Connection</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" /> Live
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isLoading && 'Testing connection to Node.js backend...'}
                {isError && 'Backend is offline or starting up.'}
                {health && `Connected to ${health.data?.service} (v${health.data?.version}) • Uptime: ${health.data?.uptime}`}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Initial Area: <strong className="text-brand-blue">Alandi, Pune</strong>
          </div>
        </div>
      </section>

    </div>
  );
};

export default HomePage;
