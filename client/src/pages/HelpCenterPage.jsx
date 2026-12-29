import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  LifeBuoy,
  Star,
  Send,
  CheckCircle2,
  MessageCircle,
  X,
  ThumbsUp,
} from 'lucide-react';
import supportService from '../services/supportService';
import { useAuth } from '../context/AuthContext';
import SupportTicketsPanel from '../components/support/SupportTicketsPanel';
import CsatFeedbackModal from '../components/support/CsatFeedbackModal';
import Button from '../components/common/Button';
import showToast from '../components/common/Toast';

const TABS = [
  { id: 'faq', label: 'Searchable FAQ', icon: HelpCircle },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
  { id: 'feedback', label: 'Feedback & CSAT', icon: Star },
];

const HelpCenterPage = () => {
  const { isAuthenticated, isStudent } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const initialCategory = searchParams.get('category') || 'all';

  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'faq'
  );

  // FAQ state
  const [faqs, setFaqs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [faqCategory, setFaqCategory] = useState(initialCategory);
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState('faq-1');
  const [loadingFaqs, setLoadingFaqs] = useState(true);

  // CSAT & Feedback state
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [feedbackHistory, setFeedbackHistory] = useState([]);
  const [csatTarget, setCsatTarget] = useState(null);
  const [generalForm, setGeneralForm] = useState({
    score: 5,
    category: 'booking_experience',
    comments: '',
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next);
  };

  const fetchFaqs = useCallback(async () => {
    setLoadingFaqs(true);
    try {
      const data = await supportService.getFaqs({
        q: faqSearch.trim(),
        category: faqCategory,
      });
      setFaqs(data?.faqs || []);
      if (data?.categories?.length) setCategories(data.categories);
    } catch (err) {
      showToast.error(err.message || 'Could not load FAQs.');
    } finally {
      setLoadingFaqs(false);
    }
  }, [faqSearch, faqCategory]);

  useEffect(() => {
    const t = setTimeout(fetchFaqs, 200);
    return () => clearTimeout(t);
  }, [fetchFaqs]);

  const fetchCsat = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await supportService.getEligibleCsatBookings();
      setEligibleBookings(data?.pendingBookings || []);
      setFeedbackHistory(data?.feedbackHistory || []);
    } catch {
      // silent fallback
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (activeTab === 'feedback' && isAuthenticated) {
      fetchCsat();
    }
  }, [activeTab, isAuthenticated, fetchCsat]);

  const handleGeneralFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast.error('Please sign in to submit feedback.');
      return;
    }
    if (generalForm.comments.trim().length < 5) {
      showToast.error('Please share a short comment with your rating.');
      return;
    }
    setSubmittingFeedback(true);
    try {
      await supportService.submitFeedback({
        feedbackType: 'general',
        score: generalForm.score,
        category: generalForm.category,
        comments: generalForm.comments.trim(),
      });
      showToast.success('Thank you for your feedback!');
      setGeneralForm({ score: 5, category: 'booking_experience', comments: '' });
      fetchCsat();
    } catch (err) {
      showToast.error(err.message || 'Could not submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const whatsappUrl = `https://wa.me/${(import.meta.env.VITE_SUPPORT_WHATSAPP || '919823077889').replace(/\D/g, '')}?text=${encodeURIComponent('Hi RentEasy Support, I need help with my account/booking near MITAOE.')}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-blue via-blue-700 to-indigo-800 text-white p-6 sm:p-10 shadow-soft text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
          <LifeBuoy className="w-3.5 h-3.5 text-brand-orange" />
          RentEasy Help Center
        </span>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          How can we help you today?
        </h1>
        <p className="text-sm text-blue-100 max-w-2xl mx-auto">
          Search Alandi-specific housing FAQs, raise and track support tickets, or share feedback after your stay.
        </p>

        {/* Quick FAQ Search Bar */}
        <div className="max-w-xl mx-auto relative pt-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-4" />
          <input
            type="text"
            value={faqSearch}
            onChange={(e) => {
              setFaqSearch(e.target.value);
              if (activeTab !== 'faq') switchTab('faq');
            }}
            placeholder="Search token refund, deposit, verified badge, mess..."
            className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-white text-slate-900 placeholder-slate-400 text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-brand-orange"
          />
          {faqSearch && (
            <button
              type="button"
              onClick={() => setFaqSearch('')}
              aria-label="Clear FAQ search"
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition-all ${
                active
                  ? 'bg-brand-blue text-white border-brand-blue shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-blue/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* FAQ TAB */}
      {activeTab === 'faq' && (
        <div className="space-y-5">
          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFaqCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                faqCategory === 'all'
                  ? 'bg-brand-orange text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFaqCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  faqCategory.toLowerCase() === cat.toLowerCase()
                    ? 'bg-brand-orange text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loadingFaqs ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : faqs.length === 0 ? (
            <div className="p-10 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="font-bold text-slate-900 dark:text-white">No FAQs matched your search</p>
              <p className="text-xs text-slate-500">
                Try another keyword or submit a support ticket directly.
              </p>
              <Button variant="accent" size="sm" onClick={() => switchTab('tickets')}>
                Open Support Ticket
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue">
                          {faq.category}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {faq.question}
                        </h3>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-brand-blue shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Direct Escalation Strip */}
          <div className="rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Still have a question?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Raise a tracked support ticket or chat directly with our Alandi desk on WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button variant="primary" size="sm" icon={LifeBuoy} onClick={() => switchTab('tickets')}>
                Submit Ticket
              </Button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Support
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT TICKETS TAB */}
      {activeTab === 'tickets' && (
        <SupportTicketsPanel defaultShowForm={true} />
      )}

      {/* FEEDBACK & CSAT TAB */}
      {activeTab === 'feedback' && (
        <div className="space-y-6">
          {/* Post-booking CSAT Prompts */}
          {isAuthenticated && isStudent && eligibleBookings.length > 0 && (
            <div className="rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Rate Your Completed Bookings (CSAT)
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your quick star rating verifies whether listing photos matched reality and helps MITAOE students choose safely.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {eligibleBookings.map((b) => (
                  <div
                    key={b._id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        {b.bookingCode}
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {b.listing?.title || 'Completed Stay'}
                      </p>
                      <p className="text-[11px] text-slate-500">{b.listing?.area || 'Alandi'}</p>
                    </div>
                    <Button
                      variant="accent"
                      size="sm"
                      icon={Star}
                      onClick={() => setCsatTarget(b)}
                    >
                      Rate Now
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* General Feedback Form */}
          <form
            onSubmit={handleGeneralFeedbackSubmit}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Share General Platform Feedback
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tell us how we can make RentEasy better for students and owners in Alandi.
              </p>
            </div>

            {!isAuthenticated ? (
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-xs text-brand-blue flex items-center justify-between gap-3">
                <span>Please sign in to submit feedback and rate completed stays.</span>
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-xl bg-brand-blue text-white font-bold shrink-0"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Overall Satisfaction
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setGeneralForm((p) => ({ ...p, score: star }))}
                        aria-label={`Rate ${star} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            star <= generalForm.score
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                      {generalForm.score} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Topic
                  </label>
                  <select
                    value={generalForm.category}
                    onChange={(e) => setGeneralForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full sm:w-64 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="booking_experience">Booking Experience</option>
                    <option value="housing_quality">Housing Quality</option>
                    <option value="owner_behavior">Owner Behavior</option>
                    <option value="mess_food">Mess &amp; Services</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Your Feedback *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={generalForm.comments}
                    onChange={(e) => setGeneralForm((p) => ({ ...p, comments: e.target.value }))}
                    placeholder="What did you love or what should we improve?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <Button
                  variant="accent"
                  size="sm"
                  type="submit"
                  icon={Send}
                  isLoading={submittingFeedback}
                >
                  Submit Feedback
                </Button>
              </>
            )}
          </form>

          {/* Past Feedback History */}
          {isAuthenticated && feedbackHistory.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Your Submitted Ratings ({feedbackHistory.length})
              </h3>
              {feedbackHistory.map((f) => (
                <div
                  key={f._id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {f.score}/5
                      </span>
                      <span className="text-[11px] font-semibold uppercase text-slate-400">
                        {f.feedbackType === 'csat' ? 'Post-Booking CSAT' : 'General Feedback'}
                      </span>
                      {f.booking?.bookingCode && (
                        <span className="font-mono text-[11px] text-brand-blue font-bold">
                          {f.booking.bookingCode}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(f.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  {f.comments && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">{f.comments}</p>
                  )}
                  {f.feedbackType === 'csat' && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                      {f.photosMatchedReality ? (
                        <>
                          <ThumbsUp className="w-3 h-3" /> Photos matched reality
                        </>
                      ) : (
                        <>Flagged: photos did not fully match reality</>
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <CsatFeedbackModal
        isOpen={Boolean(csatTarget)}
        onClose={() => setCsatTarget(null)}
        booking={csatTarget}
        onSubmitted={() => {
          fetchCsat();
        }}
      />
    </div>
  );
};

export default HelpCenterPage;
