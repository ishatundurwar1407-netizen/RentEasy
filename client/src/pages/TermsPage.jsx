import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Mail } from 'lucide-react';

const SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    paragraphs: [
      'By accessing or using RentEasy, you agree to comply with these Terms of Service and our Privacy Policy. RentEasy serves as a discovery, verification, and booking-facilitation platform connecting students with local housing and service providers around Alandi, Pune.',
    ],
  },
  {
    id: 'accounts',
    title: '2. Accounts & User Roles',
    paragraphs: [
      'Users must provide accurate registration details and safeguard their login credentials. RentEasy maintains three roles: Student, Provider, and Admin.',
      'RentEasy reserves the right to suspend or block accounts that submit false information, engage in harassment, or attempt to bypass platform safety measures.',
    ],
  },
  {
    id: 'bookings',
    title: '3. Token Bookings & Platform Commission',
    paragraphs: [
      'A booking request is not confirmed until approved by the provider and the token advance is paid through our checkout flow. The remaining rent and security deposit are settled directly between student and provider at move-in.',
      'A transparent platform convenience fee (displayed before checkout and set within ₹20–₹50 per booking, discounted on paid provider plans) supports verification audits, support ticketing, and hosting.',
    ],
  },
  {
    id: 'refund',
    title: '4. Cancellations & Refund Policy',
    paragraphs: [
      'Cancellations requested before a host approves your booking incur no charge.',
      'Paid token advances cancelled in accordance with the listing policy (at least 48 hours before move-in) are eligible for refund initiation, and the reserved bed/unit is automatically released back into availability.',
      'For disputes regarding security deposits or move-in mismatches, students may submit a support ticket in the Help Center within 48 hours of check-in.',
    ],
  },
  {
    id: 'providers',
    title: '5. Provider Responsibilities & Subscriptions',
    paragraphs: [
      'Providers must accurately represent pricing, amenities, rules, photos, and live bed availability. Misleading listings may lose their Verified badge or be deactivated.',
      'Subscription tiers (Free, Basic, Premium) control active listing limits, featured placement, and commission discounts for the active billing period.',
    ],
  },
  {
    id: 'community',
    title: '6. Reviews & Community Conduct',
    paragraphs: [
      'Property reviews may only be submitted for verified completed bookings. Abusive, defamatory, or spam content posted in reviews or the Community forum may be reported, hidden, or removed by moderators.',
    ],
  },
  {
    id: 'liability',
    title: '7. Limitation of Liability',
    paragraphs: [
      'While RentEasy performs document and basic amenity verification where badged, final rental agreements exist directly between the student and property/service owner. Students are encouraged to review house rules and receipt breakdowns carefully before check-in.',
    ],
  },
];

const TermsPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
          <FileText className="w-4 h-4" />
          Terms &amp; Conditions
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Terms of Service
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 29, 2026 &bull; Includes Cancellation &amp; Refund Policy (#refund).
        </p>
      </header>

      <div className="space-y-6">
        {SECTIONS.map((sec) => (
          <section
            key={sec.id}
            id={sec.id}
            className="scroll-mt-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-3"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{sec.title}</h2>
            <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {sec.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="w-4 h-4 text-brand-blue" />
          Legal inquiries:{' '}
          <a href="mailto:support@renteasy.in" className="font-bold text-brand-blue hover:underline">
            support@renteasy.in
          </a>
        </span>
        <div className="flex gap-4">
          <Link to="/privacy" className="font-bold text-slate-700 dark:text-slate-200 hover:text-brand-blue">
            Privacy Policy
          </Link>
          <Link to="/help" className="font-bold text-slate-700 dark:text-slate-200 hover:text-brand-blue">
            Help Center
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;
