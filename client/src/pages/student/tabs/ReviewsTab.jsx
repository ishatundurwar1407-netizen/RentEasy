import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Trash2, ThumbsUp, MessageSquareReply, ExternalLink, ShieldCheck } from 'lucide-react';
import reviewService from '../../../services/reviewService';
import Rating from '../../../components/common/Rating';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/Button';
import showToast from '../../../components/common/Toast';

const formatDate = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const ReviewsTab = ({ reviews, isLoading, onRefresh }) => {
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Delete this review permanently?')) return;
    setDeletingId(reviewId);
    try {
      await reviewService.deleteReview(reviewId);
      showToast.success('Review deleted.');
      onRefresh();
    } catch (err) {
      showToast.error(err.message || 'Could not delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">My Reviews</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Verified stay reviews you have published across RentEasy listings.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews written yet"
          description="After completing a verified booking, visit the listing page to share an honest review and help fellow MITAOE students."
          actionLabel="View Listings"
          onAction={() => {
            window.location.href = '/listings';
          }}
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={review.listing?._id ? `/listings/${review.listing._id}` : '#'}
                      className="text-base font-bold text-slate-900 dark:text-white hover:text-brand-blue inline-flex items-center gap-1"
                    >
                      {review.listing?.title || 'Listing'}
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <ShieldCheck className="w-3 h-3" /> Verified Stay
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {review.listing?.area || 'Alandi'} · Posted {formatDate(review.createdAt)}
                    {review.booking?.bookingCode && ` · ${review.booking.bookingCode}`}
                  </p>
                </div>

                <Rating value={review.rating} showCount={false} size="sm" />
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {review.comment}
              </p>

              {/* Breakdown chips */}
              {review.ratingBreakdown && (
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  {['cleanliness', 'food', 'safety', 'amenities'].map((key) => {
                    const val = review.ratingBreakdown[key];
                    if (!val) return null;
                    return (
                      <span
                        key={key}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize"
                      >
                        {key}: {val}/5
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Owner reply */}
              {review.ownerReply?.message && (
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 p-3 space-y-1">
                  <p className="text-[11px] font-bold text-brand-blue flex items-center gap-1">
                    <MessageSquareReply className="w-3.5 h-3.5" />
                    Host Reply
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {review.ownerReply.message}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5" />
                  {review.helpfulCount || 0} found helpful
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  isLoading={deletingId === review._id}
                  onClick={() => handleDelete(review._id)}
                  className="text-brand-red hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsTab;
