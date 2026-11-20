import React from 'react';
import { 
  Clock, Users, Ban, ShieldAlert, 
  Calendar, CheckCircle2, AlertCircle, FileText 
} from 'lucide-react';

const RulesAndPolicies = ({ listing = {} }) => {
  const rules = listing.rules || [];
  const genderType = listing.genderType || 'all';

  const defaultPolicies = [
    {
      icon: Clock,
      title: 'Gate & Curfew Hours',
      desc: rules.find(r => /curfew|gate/i.test(r)) || '10:00 PM Gate Closure on weekdays; 10:30 PM on weekends',
      badge: 'Safety Rule',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
    {
      icon: Users,
      title: 'Visitor & Guest Policy',
      desc: rules.find(r => /visitor|guest|parent/i.test(r)) || 'Parents and college friends permitted in common lounge till 8:00 PM',
      badge: 'Permitted',
      badgeColor: 'bg-blue-500/10 text-brand-blue dark:text-blue-400',
    },
    {
      icon: Ban,
      title: 'Smoking & Substance Rule',
      desc: rules.find(r => /smok|alcohol|substance/i.test(r)) || 'Strictly Non-Smoking & Alcohol-Free premise. Zero tolerance.',
      badge: 'Zero Tolerance',
      badgeColor: 'bg-red-500/10 text-brand-red dark:text-red-400',
    },
    {
      icon: Calendar,
      title: 'Notice Period for Vacating',
      desc: listing.noticePeriod || rules.find(r => /notice/i.test(r)) || '30 days prior written notice required before end of stay',
      badge: 'Financial Term',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            House Rules & Campus Policies
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Transparent expectations set by the property host
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          <span>Tenant Code</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {defaultPolicies.map((pol, idx) => {
          const Icon = pol.icon;
          return (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-xs">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {pol.title}
                  </h4>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${pol.badgeColor}`}>
                  {pol.badge}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {pol.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Additional specific rules list if provided */}
      {rules.length > 0 && (
        <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-blue dark:text-blue-400 mb-2.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Additional Host Guidelines</span>
          </h4>
          <ul className="space-y-1.5">
            {rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span className="text-brand-blue font-bold">•</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default RulesAndPolicies;
