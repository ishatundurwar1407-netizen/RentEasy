import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Users,
  AlertTriangle,
  Target,
  GraduationCap,
  HeartHandshake,
  Utensils,
  ArrowRight,
  Award,
} from 'lucide-react';

const TEAM_MEMBERS = [
  {
    name: 'Isha Tundurwar',
    role: 'Co-Founder & Student Experience',
    initials: 'IT',
    color: 'from-brand-blue to-indigo-600',
    bio: 'Focused on solving student relocation pain points, community safety, and seamless discovery around MITAOE.',
  },
  {
    name: 'Sanket Suradkar',
    role: 'Co-Founder & Engineering',
    initials: 'SS',
    color: 'from-brand-orange to-rose-500',
    bio: 'Architecting verified booking workflows, real-time messaging, and transparent host monetization tools.',
  },
  {
    name: 'Aniruddh Jirange',
    role: 'Co-Founder & Operations',
    initials: 'AJ',
    color: 'from-emerald-600 to-teal-600',
    bio: 'Driving on-ground verification in Alandi, partner onboarding for messes and PGs, and student trust.',
  },
];

const PROBLEMS = [
  {
    title: 'Brokerage & Hidden Fees',
    description:
      'First-year students often lose half a month’s rent to middlemen and discover surprise electricity, water, or deposit terms only after moving in.',
  },
  {
    title: 'Fake Photos & Unverified Reviews',
    description:
      'Outdated listings and anonymous ratings make it hard to judge Wi-Fi reliability, hygiene, curfew rules, or actual distance from MITAOE gates.',
  },
  {
    title: 'Fragmented Daily Essentials',
    description:
      'Finding a good veg mess, doorstep laundry, campus shuttle, or nearby clinic usually takes weeks of asking around WhatsApp groups.',
  },
];

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Zero Brokerage',
    text: 'Direct connections between students and verified property owners with upfront pricing.',
    tint: 'bg-blue-50 dark:bg-blue-950/60 text-brand-blue',
  },
  {
    icon: MapPin,
    title: 'MITAOE Alandi First',
    text: 'Geo-mapped distances from MITAOE campus gates, covering Kelgaon Road, Markal Road, Indrayani Ghat & Dighi.',
    tint: 'bg-orange-50 dark:bg-orange-950/60 text-brand-orange',
  },
  {
    icon: Users,
    title: 'Stay-Verified Reviews',
    text: 'Only students with a completed booking on RentEasy can rate food, cleanliness, Wi-Fi, and safety.',
    tint: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: Utensils,
    title: 'All-in-One Ecosystem',
    text: 'Beyond housing, students discover messes, laundry, campus shuttles, healthcare, and daily needs on one map.',
    tint: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
  },
];

const AboutPage = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
      {/* Hero / Mission */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-blue via-blue-700 to-indigo-800 text-white p-8 sm:p-12 shadow-soft text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
          <GraduationCap className="w-3.5 h-3.5 text-brand-orange" />
          Built at MITAOE, Alandi, Pune
        </span>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight max-w-3xl mx-auto">
          Making Student Living Simple, Safe &amp; Zero-Brokerage
        </h1>
        <p className="text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed">
          Our mission is to give every student moving to Alandi, Pune a single trusted platform to discover verified PGs, hostels, flats, messes, and daily campus services — without middlemen or guesswork.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <span>Explore Verified Stays</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            Contact Our Team
          </Link>
        </div>
      </section>

      {/* The Problem */}
      <section className="space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-orange">
            <AlertTriangle className="w-4 h-4" />
            The Problem We Saw
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Moving away from home shouldn’t feel stressful
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Every academic year, thousands of students arrive in Alandi facing the exact same roadblocks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROBLEMS.map((item, idx) => (
            <div
              key={item.title}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-3"
            >
              <span className="inline-flex w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-brand-orange font-black text-sm items-center justify-center">
                0{idx + 1}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Our Solution / Pillars */}
      <section id="safety" className="space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
            <Target className="w-4 h-4" />
            Our Mission in Action
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            How RentEasy Fixes It
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div
                key={v.title}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-3"
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${v.tint}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">{v.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {v.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Meet the Team */}
      <section className="space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
            <HeartHandshake className="w-4 h-4" />
            Meet the Team
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Built by Students of MITAOE Alandi, Pune
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            MIT Academy of Engineering (MITAOE), Alandi (D), Pune — solving a campus problem we experienced firsthand.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft text-center space-y-4 hover:border-brand-blue/40 transition-all"
            >
              <div
                className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${member.color} text-white mx-auto flex items-center justify-center text-2xl font-black shadow-md`}
              >
                {member.initials}
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {member.name}
                </h3>
                <p className="text-xs font-bold text-brand-blue">{member.role}</p>
                <p className="text-[11px] font-semibold text-slate-400 flex items-center justify-center gap-1">
                  <MapPin className="w-3 h-3 text-brand-orange" />
                  MITAOE Alandi, Pune
                </p>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {member.bio}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Ambassador CTA */}
      <section className="rounded-3xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/60 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange uppercase tracking-wider">
            <Award className="w-4 h-4" />
            Join Our Mission
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white">
            Want to represent RentEasy on your campus?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            Apply for our Student Ambassador Program to earn rewards, get certified, and help incoming students settle safely.
          </p>
        </div>
        <Link
          to="/ambassador"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-bold shadow-sm transition-colors shrink-0"
        >
          <span>Apply Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
};

export default AboutPage;
