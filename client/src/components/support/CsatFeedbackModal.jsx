import React, { useState } from 'react';
import { Star, ThumbsUp, ThumbsDown, Send } from 'lucide-react';
import supportService from '../../services/supportService';
import Modal from '../common/Modal';
import Button from '../common/Button';
import showToast from '../common/Toast';

const SCORE_LABELS = {
  1: 'Very Poor',
  2: 'Poor',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
};

/**
 * Post-booking CSAT star rating modal.
 * Asks for 1-5 stars, whether photos matched reality, and optional comments.
 */
const CsatFeedbackModal = ({ isOpen, onClose, booking, onSubmitted }) => {
  const [score, setScore] = useState(5);
  const [hoverScore, setHoverScore] = useState(0);
  const [photosMatchedReality, setPhotosMatchedReality] = useState(true);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!booking?._id) return;
    setSubmitting(true);
    try {
      await supportService.submitFeedback({
        bookingId: booking._id,
        feedbackType: 'csat',
        score,
        photosMatchedReality,
        comments: comments.trim(),
        category: 'booking_experience',
      });
      showToast.success('Thanks for rating your stay experience!');
      setScore(5);
      setPhotosMatchedReality(true);
      setComments('');
      onSubmitted?.(booking._id);
      onClose?.();
    } catch (err) {
      showToast.error(err.message || 'Could not submit rating.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeScore = hoverScore || score;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rate Your Stay Experience"
      subtitle={booking?.listing?.title ? `${booking.listing.title} (${booking.bookingCode})` : ''}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Star Rating */}
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            How satisfied were you with your booking & move-in?
          </p>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setScore(star)}
                onMouseEnter={() => setHoverScore(star)}
                onMouseLeave={() => setHoverScore(0)}
                aria-label={`Rate ${star} out of 5 stars`}
                className="p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-blue rounded-lg"
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= activeScore
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
            {SCORE_LABELS[activeScore]} ({activeScore}/5)
          </p>
        </div>

        {/* Did photos match reality? */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Did the listing photos match reality?
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPhotosMatchedReality(true)}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                photosMatchedReality
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <ThumbsUp className="w-4 h-4" /> Yes, Matched
            </button>
            <button
              type="button"
              onClick={() => setPhotosMatchedReality(false)}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                !photosMatchedReality
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-brand-red text-brand-red'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <ThumbsDown className="w-4 h-4" /> Not Quite
            </button>
          </div>
        </div>

        {/* Comments */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Comments (optional)
          </label>
          <textarea
            rows={3}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Share anything that stood out during move-in..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" type="button" onClick={onClose}>
            Later
          </Button>
          <Button variant="accent" size="sm" type="submit" icon={Send} isLoading={submitting}>
            Submit Rating
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CsatFeedbackModal;
