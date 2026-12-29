import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Gift,
  Users,
  BadgeCheck,
  Sparkles,
  CheckCircle2,
  Send,
  GraduationCap,
  Clock,
} from 'lucide-react';
import ambassadorService from '../services/ambassadorService';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import showToast from '../components/common/Toast';

const BENEFITS = [
  {
    icon: Gift,
    title: 'Cash & Referral Rewards',
    text: 'Earn rewards for every student who books a verified stay or mess using your campus referral code.',
    tint: 'bg-orange-50 dark:bg-orange-950/60 text-brand-orange',
  },
  {
    icon: BadgeCheck,
    title: 'Verified Ambassador Badge',
    text: 'Stand out across the RentEasy Community forum with an official golden Campus Ambassador badge.',
    tint: 'bg-blue-50 dark:bg-blue-950/60 text-brand-blue',
  },
  {
    icon: Award,
    title: 'Certificates & LORs',
    text: 'Receive an official leadership certificate and internship recommendation letter from the RentEasy founders.',
    tint: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: Users,
    title: 'Founder Network',
    text: 'Collaborate directly with Isha, Sanket, and Aniruddh on product feedback, events, and campus growth.',
    tint: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
  },
];

const STEPS = [
  { step: '01', title: 'Apply Online', desc: 'Share your branch, year, and how you’d help freshers in Alandi.' },
  { step: '02', title: 'Quick Chat', desc: 'A 10-minute intro call with our MITAOE operations team.' },
  { step: '03', title: 'Lead & Earn', desc: 'Get your Ambassador badge, referral kit, and start earning rewards.' },
];

const AmbassadorPage = () => {
  const { user, isAuthenticated } = useAuth();
  const [existingApp, setExistingApp] = useState(null);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    college: user?.college || 'MIT Academy of Engineering (MITAOE), Alandi',
    year: 'SE',
    branch: '',
    area: 'Alandi',
    socialHandle: '',
    motivation: '',
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
        college: user.college || prev.college,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoadingStatus(true);
    ambassadorService
      .getMyApplication()
      .then((data) => {
        if (data?.application) setExistingApp(data.application);
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.motivation.trim().length < 20) {
      showToast.error('Please write at least 20 characters about why you want to join.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await ambassadorService.apply(form);
      setSubmittedApp(data.application);
      showToast.success('Application received! We’ll reach out soon.');
    } catch (err) {
      showToast.error(err.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeApp = submittedApp || existingApp;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-14">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-blue via-blue-700 to-indigo-800 text-white p-8 sm:p-12 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-4 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
            <Award className="w-3.5 h-3.5 text-amber-300" />
            RentEasy Student Ambassador Program
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Lead Your Campus. Help Juniors Settle Smarter.
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            Become the go-to housing &amp; campus services guide at MITAOE Alandi and nearby Pune colleges. Earn rewards, leadership certificates, and an exclusive Ambassador badge.
          </p>
        </div>

        <div className="shrink-0 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xs p-5 space-y-2 text-xs min-w-[240px]">
          <p className="font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Cohort 2026–27
          </p>
          <p className="text-white text-lg font-black">Applications Open</p>
          <p className="text-blue-100">MITAOE Alandi &amp; Pune campuses</p>
          <p className="text-blue-100">3–5 hrs/week &bull; Flexible schedule</p>
        </div>
      </section>

      {/* Benefits */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {BENEFITS.map((b) => {
          const Icon = b.icon;
          return (
            <div
              key={b.title}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-3"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${b.tint}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-slate-900 dark:text-white">{b.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{b.text}</p>
            </div>
          );
        })}
      </section>

      {/* How it works + Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-brand-orange" />
              How It Works
            </h2>
            <div className="space-y-4">
              {STEPS.map((s) => (
                <div key={s.step} className="flex items-start gap-3.5">
                  <span className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue font-black text-xs flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/60 p-6 space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              What Ambassadors Do
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>&bull; Answer fresher questions in the Community forum.</li>
              <li>&bull; Share verified stays &amp; mess tips using your referral code.</li>
              <li>&bull; Flag outdated or misleading listings around Alandi.</li>
              <li>&bull; Help organize orientation &amp; housing-help booths.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-soft">
            {loadingStatus ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Checking application status...
              </div>
            ) : activeApp ? (
              <div className="py-10 text-center space-y-4">
                <div
                  className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
                    activeApp.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-blue-50 text-brand-blue'
                  }`}
                >
                  {activeApp.status === 'approved' ? (
                    <CheckCircle2 className="w-8 h-8" />
                  ) : (
                    <Clock className="w-8 h-8" />
                  )}
                </div>
                <div className="space-y-1">
                  <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    Status: {activeApp.status}
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white pt-1">
                    {activeApp.status === 'approved'
                      ? 'You’re a RentEasy Ambassador!'
                      : 'Application Submitted!'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    Thanks, <strong>{activeApp.name}</strong>. Our MITAOE campus team has received your application for <strong>{activeApp.college}</strong> and will reach out to <strong>{activeApp.email}</strong> within 3–5 business days.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    to="/community"
                    className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blueHover transition-colors"
                  >
                    Visit Community
                  </Link>
                  {isAuthenticated && (
                    <Link
                      to="/dashboard?tab=referrals"
                      className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-brand-blue transition-colors"
                    >
                      Get Referral Code
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Apply to Become an Ambassador
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Takes less than 2 minutes. Open to all undergraduate &amp; postgraduate students.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      College Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@mitaoe.ac.in"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={10}
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Area You Stay In
                    </label>
                    <input
                      type="text"
                      value={form.area}
                      onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                      placeholder="Alandi / Kelgaon Road"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    College *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.college}
                    onChange={(e) => setForm((p) => ({ ...p, college: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Year of Study *
                    </label>
                    <select
                      value={form.year}
                      onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    >
                      <option value="FE">First Year (FE)</option>
                      <option value="SE">Second Year (SE)</option>
                      <option value="TE">Third Year (TE)</option>
                      <option value="BE">Final Year (BE)</option>
                      <option value="PG">Postgraduate (PG)</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Branch / Department *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.branch}
                      onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                      placeholder="e.g. Computer Engineering"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Instagram / LinkedIn Handle (optional)
                  </label>
                  <input
                    type="text"
                    value={form.socialHandle}
                    onChange={(e) => setForm((p) => ({ ...p, socialHandle: e.target.value }))}
                    placeholder="@yourhandle or linkedin.com/in/..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Why do you want to be a RentEasy Campus Ambassador? *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={20}
                    value={form.motivation}
                    onChange={(e) => setForm((p) => ({ ...p, motivation: e.target.value }))}
                    placeholder="Share any campus clubs, student groups, or experience helping peers find housing in Alandi..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <Button
                  variant="accent"
                  size="md"
                  type="submit"
                  icon={Send}
                  isLoading={submitting}
                  className="w-full sm:w-auto"
                >
                  Submit Application
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AmbassadorPage;
