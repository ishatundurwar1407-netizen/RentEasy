import React from 'react';
import { Star, StarHalf } from 'lucide-react';

/**
 * Reusable Star Rating Component with fractional fill support and count display.
 */
export const Rating = ({
  value = 0,
  reviewCount,
  showCount = true,
  size = 'md',
  showBadge = true,
  className = '',
}) => {
  const normalizedValue = Math.min(5, Math.max(0, Number(value) || 0));

  const starSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base font-semibold',
  };

  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(normalizedValue);
    const hasHalfStar = normalizedValue - fullStars >= 0.4 && normalizedValue - fullStars < 0.9;

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(
          <Star
            key={i}
            className={`${starSizes[size]} fill-amber-400 text-amber-400 shrink-0`}
            aria-hidden="true"
          />
        );
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(
          <StarHalf
            key={i}
            className={`${starSizes[size]} fill-amber-400 text-amber-400 shrink-0`}
            aria-hidden="true"
          />
        );
      } else {
        stars.push(
          <Star
            key={i}
            className={`${starSizes[size]} text-slate-300 dark:text-slate-700 shrink-0`}
            aria-hidden="true"
          />
        );
      }
    }
    return stars;
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 select-none ${className}`}
      aria-label={`Rating: ${normalizedValue.toFixed(1)} out of 5 stars`}
    >
      <div className="flex items-center gap-0.5">{renderStars()}</div>

      {showBadge && (
        <span className={`font-bold text-slate-900 dark:text-white ${textSizes[size]}`}>
          {normalizedValue.toFixed(1)}
        </span>
      )}

      {showCount && reviewCount !== undefined && (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ({reviewCount})
        </span>
      )}
    </div>
  );
};

export const RatingStars = ({ rating = 0, size = 'sm', className = '' }) => (
  <Rating value={rating} size={size} showBadge={false} showCount={false} className={className} />
);

export const RatingScore = ({ rating = 0, size = 'md', className = '' }) => (
  <Rating value={rating} size={size} showBadge={true} showCount={false} className={className} />
);

export default Rating;
