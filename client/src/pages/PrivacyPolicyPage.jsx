import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Mail } from 'lucide-react';

const SECTIONS = [
  {
    title: '1. Information We Collect',
    body: [
      'Account details such as your full name, email address, phone number, role (student or provider), and college affiliation (e.g., MITAOE, Alandi).',
      'Housing preferences (budget range, preferred property types, area, gender preference, and desired facilities) used exclusively to personalize recommendations.',
      'Booking and payment metadata processed securely through Razorpay. RentEasy never stores your card numbers, CVV, or UPI PINs.',
      'Verification documents uploaded by property/service providers (ID proofs, property deeds, utility bills) stored strictly for trust & safety audits.',
      'Optional activity logs (listings viewed, wishlists, searches) to display your Recently Viewed list and improve search relevance.',
    ],
  },
  {
    title: '2. How We Use Your Information',
    body: [
      'To authenticate your account, manage bookings, issue receipts, and send real-time notifications.',
      'To verify host identities and maintain accurate listing badges across Alandi, Pune.',
      'To prevent spam, fake reviews, and fraudulent activity across the Community forum and review system.',
      'To respond to support tickets, CSAT ratings, contact inquiries, and Campus Ambassador applications.',
    ],
  },
  {
    title: '3. Sharing & Third-Party Services',
    body: [
      'We only share relevant contact details between a student and provider after a booking request or inquiry is initiated.',
      'Payments are handled via Razorpay under their security and privacy compliance policies.',
      'We do not sell, rent, or trade your personal data to advertisers or third-party data brokers.',
    ],
  },
  {
    title: '4. Data Security & Retention',
    body: [
      'Passwords are encrypted using industry-standard bcrypt hashing, and sessions are authenticated with signed JSON Web Tokens (JWT).',
      'All admin moderation actions are recorded in immutable audit logs for accountability.',
      'You may request account updates or deletion by contacting support@renteasy.in.',
    ],
  },
  {
    title: '5. Cookies & Local Storage',
    body: [
      'RentEasy uses browser local storage to persist your login session token and light/dark theme preference.',
      'You can clear stored tokens anytime by signing out or clearing browser site data.',
    ],
  },
  {
    title: '6. Your Rights & Contact',
    body: [
      'You can view, edit, or update your profile and housing preferences anytime inside your Dashboard.',
      'For privacy questions or data removal requests, email support@renteasy.in or visit our Campus Desk near MITAOE Gate #2, Alandi, Pune.',
    ],
  },
];

const PrivacyPolicyPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
          <Shield className="w-4 h-4" />
          Legal &amp; Privacy
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 29, 2026 &bull; Applies to all RentEasy web services for Alandi &amp; Pune students and providers.
        </p>
      </header>

      <div className="rounded-3xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 p-5 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
        <Lock className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
        <p>
          <strong>Plain-language summary:</strong> We collect only what’s needed to connect MITAOE students with verified stays and services safely, never store card credentials, and never sell your data.
        </p>
      </div>

      <div className="space-y-6">
        {SECTIONS.map((sec) => (
          <section
            key={sec.title}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-3"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{sec.title}</h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
              {sec.body.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="w-4 h-4 text-brand-blue" />
          Questions? Email{' '}
          <a href="mailto:support@renteasy.in" className="font-bold text-brand-blue hover:underline">
            support@renteasy.in
          </a>
        </span>
        <div className="flex gap-4">
          <Link to="/terms" className="font-bold text-slate-700 dark:text-slate-200 hover:text-brand-blue">
            Terms of Service
          </Link>
          <Link to="/contact" className="font-bold text-slate-700 dark:text-slate-200 hover:text-brand-blue">
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
