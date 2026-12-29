import React, { useState, useMemo } from 'react';
import { Star, MessageSquareReply, Send, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import reviewService from '../../../services/reviewService';
import showToast from '../../../components/common/Toast';

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

const ReviewsTab = ({ reviews = [], summary, listings = [], isLoading, onRefresh }) => {
  const [filterMode, setFilterMode] = useState('all'); // all | unreplied
  const [selectedListingId, setSelectedListingId] = useState('all');
  const [replyOpenId, setReplyOpenId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (filterMode === 'unreplied' && r.providerReply?.message) return false;
      if (selectedListingId !== 'all' && String(r.listing?._id) !== String(selectedListingId)) {
        return false;
      }
      return true;
    });
  }, [reviews, filterMode, selectedListingId]);

  const handleOpenReply = (review) => {
    setReplyOpenId(review._id);
    setReplyDraft(review.providerReply?.message || '');
  };

  const handleSubmitReply = async (e, reviewId) => {
    e.preventDefault();
    const message = replyDraft.trim();
    if (!message) {
      showToast.error('Please enter a reply message.');
      return;
    }

    setSubmittingId(reviewId);
    try {
      await reviewService.replyToReview(reviewId, message);
      showToast.success('Your reply has been published.');
      setReplyOpenId(null);
      setReplyDraft('');
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not post reply.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Student Reviews
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Respond publicly to stay-verified student reviews across all your listings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{summary?.avgRating ? summary.avgRating.toFixed(1) : '—'}</span>
            <span className="text-slate-400 font-normal">({summary?.totalReviews || 0})</span>
          </div>
          {summary?.unrepliedCount > 0 && (
            <Badge variant="warning" size="sm">
              {summary.unrepliedCount} unreplied
            </Badge>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All Reviews' },
            { id: 'unreplied', label: 'Needs Reply' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                filterMode === tab.id
                  ? 'bg-brand-blue text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {listings.length > 1 && (
          <select
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <option value="all">All Listings</option>
            {listings.map((l) => (
              <option key={l._id} value={l._id}>
                {l.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Reviews List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title={reviews.length === 0 ? 'No reviews yet' : 'No matching reviews'}
          description={
            reviews.length === 0
              ? 'Once students complete stays at your listings, their verified reviews will appear here.'
              : 'All filtered reviews have been handled.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((review) => {
            const isReplying = replyOpenId === review._id;
            const hasReply = Boolean(review.providerReply?.message);

            return (
              <article
                key={review._id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-blue/10 text-brand-blue font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
                      {review.user?.avatar ? (
                        <img
                          src={review.user.avatar}
                          alt={review.user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (review.user?.name || 'S').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {review.user?.name || 'Student'}
                        </p>
                        <Badge variant="verified" size="sm">Verified Stay</Badge>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {review.listing?.title || 'Listing'} · {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 text-xs font-black">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>{Number(review.rating || 0).toFixed(1)}</span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {review.comment}
                </p>

                {/* Existing Reply */}
                {hasReply && !isReplying && (
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/60 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Your Reply
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatDate(review.providerReply.repliedAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {review.providerReply.message}
                    </p>
                  </div>
                )}

                {/* Reply Form */}
                {isReplying ? (
                  <form onSubmit={(e) => handleSubmitReply(e, review._id)} className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write a polite, helpful owner response..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setReplyOpenId(null)}
                        disabled={submittingId === review._id}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        size="xs"
                        icon={Send}
                        isLoading={submittingId === review._id}
                      >
                        Publish Reply
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex justify-end">
                    <Button
                      variant={hasReply ? 'ghost' : 'outline'}
                      size="xs"
                      icon={MessageSquareReply}
                      onClick={() => handleOpenReply(review)}
                    >
                      {hasReply ? 'Edit Reply' : 'Reply to Review'}
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewsTab;
