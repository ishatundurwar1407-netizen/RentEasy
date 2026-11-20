import React from 'react';
import { ShieldCheck, MapPin, Users, Heart } from 'lucide-react';
import Card from '../components/common/Card';

const AboutPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 space-y-12">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
          Our Mission
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          About RentEasy
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          RentEasy was built to solve the painful experience university students face when moving away from home for the first time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-brand-blue mx-auto flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold dark:text-white">Zero Brokerage</h3>
          <p className="text-xs text-slate-500">Direct owner listings with zero middleman broker fees.</p>
        </Card>

        <Card className="p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-brand-orange mx-auto flex items-center justify-center font-bold">
            <MapPin className="w-6 h-6" />
          </div>
          <h3 className="font-bold dark:text-white">Campus Centric</h3>
          <p className="text-xs text-slate-500">Exclusively focused on Alandi & MITAOE student needs.</p>
        </Card>

        <Card className="p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="font-bold dark:text-white">Stay-Verified Reviews</h3>
          <p className="text-xs text-slate-500">Only verified students can review food, WiFi, and hygiene.</p>
        </Card>
      </div>
    </div>
  );
};

export default AboutPage;
