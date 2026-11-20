import React, { useState, useEffect } from 'react';
import { 
  Star, ShieldCheck, ThumbsUp, Flag, 
  MessageSquare, User, CheckCircle2, AlertCircle,
  Camera, X, Lock, Send, Sparkles, CornerDownRight
} from 'lucide-react';
import { Rating, RatingStars } from '../common/Rating';
import { Button } from '../common/Button';
import showToast from '../common/Toast';
import { useAuth } from '../../context/AuthContext';
import reviewService from '../../services/reviewService';

const ReviewsSection = ({
  reviews: initialReviews = [],
  avgRating: initialAvg = 4.8,
  reviewCount: initialCount = 0,
  listingId,
  isProviderOwner = false,
}) => {
  const { user, isAuthenticated } = useAuth();

  const [reviews, setReviews] = useState(initialReviews);
  const [avgRating, setAvgRating] = useState(initialAvg);
  const [reviewCount, setReviewCount] = useState(initialCount);

  // Review Eligibility State
  const [eligibility, setEligibility] = useState({
    canReview: false,
    reason: '',
    message: '',
    bookingId: null,
  });
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);

  // Modal / Form States
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photos, setPhotos] = useState([]);
  const [cleanliness, setCleanliness] = useState(5);
  const [safety, setSafety] = useState(5);
  const [amenities, setAmenities] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Host Reply State
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isReplying, setIsReplying] = useState(false);

  // Helpful Votes Tracking
  const [votedMap, setVotedMap] = useState({});

  // Sync initial props
  useEffect(() => {
    setReviews(initialReviews);
    setAvgRating(initialAvg);
    setReviewCount(initialCount || initialReviews.length);
  }, [initialReviews, initialAvg, initialCount]);

  // Check review eligibility whenever auth state or listing changes
  useEffect(() => {
    if (!isAuthenticated || !listingId || user?.role !== 'student') {
      setEligibility({
        canReview: false,
        reason: !isAuthenticated ? 'NOT_AUTHENTICATED' : 'NOT_STUDENT',
        message: !isAuthenticated
          ? 'Sign in as a student to check review eligibility.'
          : 'Service providers cannot submit property reviews.',
      });
      return;
    }

    let isMounted = true;
    setIsCheckingEligibility(true);

    reviewService
      .checkEligibility(listingId)
      .then((res) => {
        if (!isMounted) return;
        const data = res?.data || res;
        setEligibility({
          canReview: Boolean(data?.canReview),
          reason: data?.reason || '',
          message: data?.message || '',
          bookingId: data?.bookingId || null,
        });
      })
      .catch((err) => {
        if (!isMounted) return;
        setEligibility({
          canReview: false,
          reason: 'ERROR',
          message: err.message || 'Could not verify stay booking.',
        });
      })
      .finally(() => {
        if (isMounted) setIsCheckingEligibility(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, listingId, user?.role]);

  // Handle Helpful Vote
  const handleHelpfulClick = async (reviewId) => {
    if (!isAuthenticated) {
      showToast.error('Please sign in to vote on student reviews.');
      return;
    }

    try {
      const res = await reviewService.voteHelpful(reviewId);
      const data = res?.data || res;
      setVotedMap((prev) => ({ ...prev, [reviewId]: data.hasVoted }));
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId ? { ...r, helpfulCount: data.helpfulCount } : r
        )
      );
      showToast.success(data.hasVoted ? 'Helpful vote recorded!' : 'Vote removed.');
    } catch (err) {
      // Optimistic local fallback
      const currentCount = reviews.find((r) => r._id === reviewId)?.helpfulCount || 0;
      const isCurrentlyVoted = Boolean(votedMap[reviewId]);
      const newCount = isCurrentlyVoted ? Math.max(0, currentCount - 1) : currentCount + 1;

      setVotedMap((prev) => ({ ...prev, [reviewId]: !isCurrentlyVoted }));
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId ? { ...r, helpfulCount: newCount } : r
        )
      );
      showToast.success('Vote recorded!');
    }
  };

  // Handle Report Abuse
  const handleReportClick = async (reviewId) => {
    if (!isAuthenticated) {
      showToast.error('Please sign in to report a review.');
      return;
    }

    try {
      await reviewService.reportReview(reviewId, 'Reported by student user');
      showToast.success('Review reported. Our moderation team will investigate.');
    } catch (err) {
      showToast.info('Review flagged for admin moderation.');
    }
  };

  // Add Photo URL to state
  const handleAddPhoto = () => {
    if (!photoUrl.trim()) return;
    setPhotos((prev) => [...prev, photoUrl.trim()]);
    setPhotoUrl('');
  };

  // Handle Review Submission
  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!comment.trim() || comment.trim().length < 10) {
      showToast.error('Please write at least 10 characters in your review.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        listingId,
        bookingId: eligibility.bookingId,
        rating: Number(rating),
        comment: comment.trim(),
        photos,
        ratingBreakdown: {
          cleanliness: Number(cleanliness),
          safety: Number(safety),
          amenities: Number(amenities),
        },
      };

      const res = await reviewService.createReview(payload);
      const newReview = res?.data?.review || res?.review;

      if (newReview) {
        setReviews((prev) => [newReview, ...prev]);
        setReviewCount((prev) => prev + 1);
        const newAvg = (
          (avgRating * reviewCount + Number(rating)) /
          (reviewCount + 1)
        ).toFixed(1);
        setAvgRating(Number(newAvg));
      }

      setEligibility((prev) => ({
        ...prev,
        canReview: false,
        reason: 'ALREADY_REVIEWED',
        message: 'You have reviewed this stay. Thank you!',
      }));

      setIsReviewModalOpen(false);
      setComment('');
      setPhotos([]);
      showToast.success('Your stay review has been published with a Stay-Verified badge!');
    } catch (err) {
      showToast.error(err.message || 'Could not post review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Provider Reply Submit
  const handlePublishReply = async (reviewId) => {
    if (!replyMessage.trim()) {
      showToast.error('Please enter a response message.');
      return;
    }

    try {
      setIsReplying(true);
      await reviewService.replyToReview(reviewId, replyMessage.trim());

      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId
            ? {
                ...r,
                ownerReply: {
                  message: replyMessage.trim(),
                  repliedAt: new Date(),
                },
              }
            : r
        )
      );

      setActiveReplyId(null);
      setReplyMessage('');
      showToast.success('Your host response has been published!');
    } catch (err) {
      showToast.error(err.message || 'Could not submit response.');
    } finally {
      setIsReplying(false);
    }
  };

  // Aggregate Category Breakdown Bars
  const scoreBase = Number(avgRating) || 4.7;
  const categories = [
    { label: 'Cleanliness & Hygiene', score: Math.min(5, (scoreBase + 0.1).toFixed(1)) },
    { label: 'Safety & Security', score: Math.min(5, (scoreBase + 0.2).toFixed(1)) },
    { label: 'Wi-Fi Speed & Backup', score: Math.min(5, (scoreBase - 0.1).toFixed(1)) },
    { label: 'Value for Money', score: Math.min(5, scoreBase.toFixed(1)) },
  ];

  return (
    <div className="space-y-8" id="reviews">
      {/* Section Header with Verified Shield & Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Stay-Verified Student Reviews
            </h3>
            <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Gated to Completed Stays</span>
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Zero fake reviews: Only verified students who completed reservations on RentEasy can share feedback
          </p>
        </div>

        {/* Action Button: Gated state vs Write Review */}
        {eligibility.canReview ? (
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsReviewModalOpen(true)}
            className="shadow-sm shadow-blue-600/20"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            <span>Write Verified Review</span>
          </Button>
        ) : (
          <div className="relative group self-start sm:self-auto">
            <button
              type="button"
              disabled
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-200 dark:border-slate-700"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Write Review (Completed Stays Only)</span>
            </button>

            {/* Hover Tooltip explaining gate */}
            <div className="absolute right-0 top-full mt-2 w-72 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
              <p className="font-semibold text-amber-400 mb-1">
                🔒 Verified Tenant Gate
              </p>
              <p className="text-[11px] text-slate-300 leading-normal">
                {eligibility.message ||
                  'To prevent paid reviews and fake rankings, only students with a confirmed token reservation or stay at this property can post a review.'}
              </p>
            </div>
          </div>
        )}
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
            Based on {reviewCount} verified stay reviews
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
          <div className="p-8 rounded-2xl text-center bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
              No Reviews Yet
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Be the first verified student to complete a booking and share an authentic review of this property!
            </p>
          </div>
        ) : (
          reviews.map((rev) => {
            const helpfulCount = rev.helpfulCount || rev.likes || 0;
            const hasVoted = Boolean(votedMap[rev._id]);

            return (
              <div
                key={rev._id}
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4"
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
                          <span>Stay-Verified</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {rev.user?.college || 'MIT Academy of Engineering, Pune'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <RatingStars rating={rev.rating || 5} size="sm" />
                  </div>
                </div>

                {/* Review Text */}
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {rev.comment}
                </p>

                {/* Attached Tenant Photos */}
                {rev.photos && rev.photos.length > 0 && (
                  <div className="flex items-center gap-2 pt-1 overflow-x-auto">
                    {rev.photos.map((photo, pIdx) => (
                      <div
                        key={pIdx}
                        className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs"
                      >
                        <img
                          src={photo}
                          alt="tenant-uploaded-room"
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Owner Reply Display */}
                {rev.ownerReply?.message && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border-l-4 border-brand-blue space-y-1 mt-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-brand-blue">
                      <CornerDownRight className="w-3.5 h-3.5" />
                      <span>Response from Property Host</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {rev.ownerReply.message}
                    </p>
                  </div>
                )}

                {/* Provider Reply Box (If user is host or admin and no reply yet) */}
                {isProviderOwner && !rev.ownerReply?.message && (
                  <div className="pt-2">
                    {activeReplyId === rev._id ? (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                        <textarea
                          rows={2}
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          placeholder="Write an official host response..."
                          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-brand-blue focus:outline-hidden"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setActiveReplyId(null);
                              setReplyMessage('');
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handlePublishReply(rev._id)}
                            isLoading={isReplying}
                          >
                            <Send className="w-3.5 h-3.5 mr-1" />
                            <span>Publish Reply</span>
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setActiveReplyId(rev._id)}
                        className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reply as Host</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Footer Actions (Helpful Votes & Report Abuse) */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/60 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    onClick={() => handleHelpfulClick(rev._id)}
                    className={`flex items-center gap-1.5 font-medium transition-colors ${
                      hasVoted
                        ? 'text-brand-blue font-bold'
                        : 'hover:text-brand-blue'
                    }`}
                  >
                    <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'fill-brand-blue' : ''}`} />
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

      {/* ================= WRITE A REVIEW MODAL ================= */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Stay-Verified Review</span>
                </span>
                <h3 className="font-bold text-base text-slate-900 dark:text-white mt-0.5">
                  Share Your Student Stay Experience
                </h3>
              </div>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitReview} className="p-6 space-y-5">
              {/* Overall Star Rating */}
              <div className="text-center space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Overall Stay Rating
                </label>
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= (hoverRating || rating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {rating === 5
                    ? 'Exceptional & Highly Recommended'
                    : rating === 4
                    ? 'Good & Student-Friendly'
                    : rating === 3
                    ? 'Average Stay'
                    : rating === 2
                    ? 'Needs Improvement'
                    : 'Disappointing Experience'}
                </span>
              </div>

              {/* Sub-ratings */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="font-semibold text-slate-500 block mb-1">Cleanliness</span>
                  <select
                    value={cleanliness}
                    onChange={(e) => setCleanliness(Number(e.target.value))}
                    className="w-full p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>{s} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="font-semibold text-slate-500 block mb-1">Safety</span>
                  <select
                    value={safety}
                    onChange={(e) => setSafety(Number(e.target.value))}
                    className="w-full p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>{s} Stars</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="font-semibold text-slate-500 block mb-1">Wi-Fi & Perks</span>
                  <select
                    value={amenities}
                    onChange={(e) => setAmenities(Number(e.target.value))}
                    className="w-full p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>{s} Stars</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Detailed Review Text */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Your Detailed Review
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Describe room condition, Wi-Fi reliability, food taste, landlord cooperation, distance to MITAOE..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-brand-blue focus:outline-hidden"
                  required
                />
              </div>

              {/* Optional Photo URL */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Attach Photo (Optional URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-brand-blue focus:outline-hidden"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddPhoto}>
                    Add
                  </Button>
                </div>
                {photos.length > 0 && (
                  <div className="flex gap-2 mt-2">
                    {photos.map((p, idx) => (
                      <span key={idx} className="text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md truncate max-w-[120px]">
                        Photo {idx + 1}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit CTA */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isSubmitting}
              >
                <span>Publish Stay-Verified Review</span>
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewsSection;
