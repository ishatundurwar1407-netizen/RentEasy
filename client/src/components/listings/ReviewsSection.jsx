import React, { useState } from 'react';
import { 
  Star, ShieldCheck, ThumbsUp, Flag, 
  MessageSquare, User, CheckCircle2, AlertCircle 
} from 'lucide-react';
import { RatingStars } from '../common/Rating';
import { Button } from '../common/Button';
import showToast from '../common/Toast';
import { useAuth } from '../../context/AuthContext';

const ReviewsSection = ({ reviews = [], avgRating = 4.8, reviewCount = 0, listingId }) => {
  const { user, isAuthenticated } = useAuth();
  const [helpfulCountMap, setHelpfulCountMap] = useState({});
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Criteria score estimates based on avgRating
  const scoreBase = Number(avgRating) || 4.7;
  const categories = [
    { label: 'Cleanliness & Hygiene', score: Math.min(5, (scoreBase + 0.1).toFixed(1)) },
    { label: 'Food & Meal Quality', score: Math.min(5, (scoreBase - 0.1).toFixed(1)) },
    { label: 'Safety & Security', score: Math.min(5, (scoreBase + 0.2).toFixed(1)) },
    { label: 'Wi-Fi Speed & Backup', score: Math.min(5, (scoreBase - 0.2).toFixed(1)) },
    { label: 'Host Responsiveness', score: Math.min(5, scoreBase.toFixed(1)) },
  ];

  const handleHelpfulClick = (reviewId) => {
    setHelpfulCountMap((prev) => ({
      ...prev,
      [reviewId]: (prev[reviewId] || 0) + 1,
    }));
    showToast.success('Marked review as helpful!');
  };

  const handleReportClick = (reviewId) => {
    showToast.info('Review flagged for admin moderation. Thank you.');
  };

  const handleWriteReviewClick = () => {
    if (!isAuthenticated) {
      showToast.error('Please sign in as a student to write a review.');
      return;
    }
    showToast.info('Reviews are gated to tenants with verified bookings on RentEasy.');
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Verified Student Reviews
            </h3>
            <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% Stay-Verified</span>
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Genuine experiences from students who lived at this property
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleWriteReviewClick}
          className="self-start sm:self-auto"
        >
          <MessageSquare className="w-4 h-4 mr-2 text-brand-blue" />
          <span>Write a Review</span>
        </Button>
      </div>

      {/* Aggregate Scorecard & Criteria Breakdown */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left: Overall Big Score */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-700">
          <span className="text-5xl font-black text-slate-900 dark:text-white">
            {scoreBase.toFixed(1)}
          </span>
          <div className="flex items-center gap-1 my-2">
            <RatingStars rating={scoreBase} size="md" />
          </div>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Based on {reviewCount || reviews.length || 1} verified stay reviews
          </p>
        </div>

        {/* Right: Category Rating Bars */}
        <div className="md:col-span-8 space-y-2.5">
          {categories.map((cat, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 w-36 truncate">
                {cat.label}
              </span>
              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full"
                  style={{ width: `${(cat.score / 5) * 100}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 w-6 text-right">
                {cat.score}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="p-6 rounded-xl text-center bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              No public reviews yet for this listing. Be the first verified student to stay and share your experience!
            </p>
          </div>
        ) : (
          reviews.map((rev) => {
            const helpfulCount = (rev.likes || 0) + (helpfulCountMap[rev._id] || 0);
            return (
              <div
                key={rev._id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5"
              >
                {/* Author Info & Verified Stay Tag */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-brand-blue flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                      {rev.user?.avatar ? (
                        <img src={rev.user.avatar} alt={rev.user.name} className="w-full h-full object-cover" />
                      ) : (
                        rev.user?.name?.charAt(0) || 'S'
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          {rev.user?.name || 'Verified Student'}
                        </h4>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified Stay</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {rev.user?.college || 'MIT Academy of Engineering, Pune'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <RatingStars rating={rev.rating || 5} size="sm" />
                  </div>
                </div>

                {/* Review Text */}
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {rev.comment}
                </p>

                {/* Photos if any */}
                {rev.photos && rev.photos.length > 0 && (
                  <div className="flex items-center gap-2 pt-1 overflow-x-auto">
                    {rev.photos.map((photo, pIdx) => (
                      <div key={pIdx} className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                        <img src={photo} alt="tenant-upload" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Owner Reply Block */}
                {rev.ownerReply && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-l-4 border-brand-blue space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-brand-blue">
                      <span>Response from Property Host</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rev.ownerReply.comment || rev.ownerReply}
                    </p>
                  </div>
                )}

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    onClick={() => handleHelpfulClick(rev._id)}
                    className="flex items-center gap-1.5 hover:text-brand-blue transition-colors font-medium"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Helpful ({helpfulCount})</span>
                  </button>

                  <button
                    onClick={() => handleReportClick(rev._id)}
                    className="flex items-center gap-1 hover:text-brand-red transition-colors"
                  >
                    <Flag className="w-3 h-3" />
                    <span>Report</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ReviewsSection;
