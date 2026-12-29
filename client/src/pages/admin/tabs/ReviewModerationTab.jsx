import React, { useState, useEffect, useCallback } from 'react';
import {
  EyeOff,
  RotateCcw,
  Flag,
  Star,
  Search,
  CheckCircle2,
} from 'lucide-react';
import adminService from '../../../services/adminService';
import showToast from '../../../components/common/Toast';

const FILTERS = [
  { id: 'reported', label: 'Reported / Hidden' },
  { id: 'hidden', label: 'Hidden Only' },
  { id: 'all', label: 'All Reviews' },
];

const ReviewModerationTab = ({ onModerationChanged }) => {
  const [filter, setFilter] = useState('reported');
  const [search, setSearch] = useState('');
  const [reviews, setReviews] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getModerationReviews({
        filter,
        search: search.trim(),
      });
      setReviews(data?.reviews || []);
      setCounts(data?.counts || {});
    } catch (err) {
      showToast.error(err.message || 'Could not load reviews.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const t = setTimeout(loadReviews, 200);
    return () => clearTimeout(t);
  }, [loadReviews]);

  const handleModerate = async (review, action) => {
    setActingId(review._id);
    try {
      await adminService.moderateReview(review._id, { action });
      showToast.success(
        action === 'hide' ? 'Review hidden from public listings.' : 'Review restored.'
      );
      loadReviews();
      onModerationChanged?.();
    } catch (err) {
      showToast.error(err.message || 'Moderation action failed.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Review Moderation
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Review flagged student comments and hide abusive content or restore valid feedback. Listing ratings recalculate automatically.
        </p>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-brand-blue text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-blue'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  {counts[f.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search comment, user, listing..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
      </div>

      {/* Review List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-slate-900 dark:text-white">No reviews match this filter</p>
          <p className="text-xs text-slate-500 mt-1">
            Switch to "All Reviews" to inspect published student feedback.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className={`rounded-3xl bg-white dark:bg-slate-900 border p-5 shadow-soft space-y-3 ${
                review.isHidden
                  ? 'border-rose-200 dark:border-rose-900/60 opacity-90'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {review.rating}.0
                    </span>

                    {review.reportedCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-brand-red text-xs font-bold">
                        <Flag className="w-3 h-3" />
                        {review.reportedCount} report{review.reportedCount > 1 ? 's' : ''}
                      </span>
                    )}

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        review.isHidden
                          ? 'bg-rose-100 text-brand-red dark:bg-rose-950/60'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {review.isHidden ? 'Hidden' : 'Visible'}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {review.listing?.title || 'Deleted Listing'}
                  </p>
                  <p className="text-xs text-slate-500">
                    By <span className="font-semibold text-slate-700 dark:text-slate-300">{review.user?.name || 'User'}</span> ({review.user?.email || '—'}) &bull;{' '}
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="shrink-0">
                  {review.isHidden ? (
                    <button
                      type="button"
                      disabled={actingId === review._id}
                      onClick={() => handleModerate(review, 'restore')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Restore
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actingId === review._id}
                      onClick={() => handleModerate(review, 'hide')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-brand-red border border-rose-200 dark:border-rose-800 hover:bg-rose-100 disabled:opacity-50 transition-colors"
                    >
                      <EyeOff className="w-4 h-4" />
                      Hide Review
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {review.comment}
              </p>

              {review.photos?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {review.photos.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewModerationTab;
