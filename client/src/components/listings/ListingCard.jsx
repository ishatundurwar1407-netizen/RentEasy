import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Heart, MapPin, Wifi, Utensils, Wind, ShieldCheck, 
  Sparkles, Bed, ArrowRight, Eye, CheckCircle2, CheckSquare, Square
} from 'lucide-react';
import { Card } from '../common/Card';
import { Badge, VerifiedBadge } from '../common/Badge';
import Rating from '../common/Rating';
import { useAuth } from '../../context/AuthContext';

/**
 * RentEasy High-Conversion Listing Card with Wishlist, Compare Checkbox & Map Sync
 */
export const ListingCard = ({ 
  listing, 
  className = '', 
  isCompared = false, 
  onCompareToggle, 
  showCompare = true,
  recommendationReason = '',
  recommendationScore = null,
  onMouseEnter,
  onMouseLeave
}) => {
  const { isSaved, toggleSaved } = useAuth();
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!listing) return null;

  const saved = isSaved(listing._id);

  const rawImages = listing.images && listing.images.length > 0 
    ? listing.images 
    : ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80'];
  const activeImg = rawImages[activeImageIndex];
  const imageSrc = typeof activeImg === 'string' ? activeImg : activeImg?.url || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaved(listing._id);
  };

  const handleCompareClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onCompareToggle) {
      onCompareToggle(listing);
    }
  };

  const getCategoryLabel = (cat) => {
    switch (cat) {
      case 'pg': return 'Boys/Girls PG';
      case 'hostel': return 'Student Hostel';
      case 'flat': return 'Room / Flat';
      case 'mess': return 'Mess & Tiffin';
      case 'laundry': return 'Laundry';
      case 'transport': return 'Transport';
      case 'healthcare': return 'Healthcare';
      default: return 'Service';
    }
  };

  return (
    <Card
      hoverable
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group flex flex-col h-full overflow-hidden border border-slate-200 dark:border-slate-800 transition-all ${
        isCompared ? 'ring-2 ring-brand-blue shadow-soft' : ''
      } ${className}`}
    >
      {/* Thumbnail & Overlays */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={imageSrc}
          alt={listing.title}
          width={400}
          height={192}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = '/og-image.svg';
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
          decoding="async"
        />

        {/* Gradient Shadow Top */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        {/* Top Badges & Actions */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
          <div className="flex items-center gap-1.5 flex-wrap pointer-events-auto">
            {listing.isFeatured && (
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide bg-brand-orange text-white px-2 py-1 rounded-lg shadow-sm">
                <Sparkles className="w-3 h-3" />
                Featured
              </span>
            )}
            <span className="text-[11px] font-bold uppercase tracking-wide bg-slate-900/80 backdrop-blur-md text-white px-2.5 py-1 rounded-lg">
              {getCategoryLabel(listing.category)}
            </span>

            {listing.verificationStatus === 'verified' && (
              <VerifiedBadge size="sm" className="shadow-sm" />
            )}
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {/* Compare Checkbox Trigger */}
            {showCompare && (
              <button
                type="button"
                onClick={handleCompareClick}
                aria-label={isCompared ? 'Remove from comparison' : 'Add to compare'}
                className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold backdrop-blur-md transition-all shadow-md ${
                  isCompared
                    ? 'bg-brand-blue text-white ring-2 ring-white'
                    : 'bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:text-brand-blue'
                }`}
              >
                {isCompared ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Compare</span>
              </button>
            )}

            {/* Heart Save Button */}
            <button
              type="button"
              onClick={handleWishlistClick}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className="p-2 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-500 shadow-md transition-all active:scale-90"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  saved ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Bottom Distance & Scarcity Pill Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white z-10">
          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-md font-medium text-[11px]">
            <MapPin className="w-3.5 h-3.5 text-brand-orange" />
            <span>
              {listing.distanceFromCollege !== undefined 
                ? `${listing.distanceFromCollege} km to MITAOE` 
                : `${listing.area || 'Alandi'}, Pune`}
            </span>
          </div>

          {listing.availableUnits !== undefined && listing.availableUnits > 0 && listing.availableUnits <= 3 && (
            <span className="bg-rose-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md animate-pulse">
              Only {listing.availableUnits} left!
            </span>
          )}
        </div>
      </div>

      {/* Card Content Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
        <div>
          {/* Rating & Gender Type */}
          <div className="flex items-center justify-between mb-1.5">
            <Rating
              value={listing.avgRating || 0}
              reviewCount={listing.reviewCount || 0}
              size="sm"
            />
            {listing.genderType && (
              <span className="text-[11px] font-semibold capitalize text-slate-500 dark:text-slate-400">
                {listing.genderType === 'all' ? 'Co-ed / All' : `${listing.genderType} only`}
              </span>
            )}
          </div>

          {/* Optional "Why recommended" chip */}
          {recommendationReason && (
            <div className="mb-2 flex items-center gap-1.5 flex-wrap">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-brand-orange border border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900"
                title={
                  Array.isArray(listing.whyRecommended) && listing.whyRecommended.length > 1
                    ? listing.whyRecommended.join(' • ')
                    : recommendationReason
                }
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="line-clamp-1">{recommendationReason}</span>
              </span>
              {recommendationScore !== null && (
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {Math.round(recommendationScore)}% match
                </span>
              )}
            </div>
          )}

          {/* Title */}
          <Link to={`/listings/${listing._id}`}>
            <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors line-clamp-1">
              {listing.title}
            </h3>
          </Link>

          {/* Area & Address */}
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
            {listing.address || `${listing.area}, Alandi`}
          </p>

          {/* Key Facilities Chips */}
          {listing.facilities && listing.facilities.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2">
              {listing.facilities.slice(0, 3).map((facility) => (
                <span
                  key={facility}
                  className="text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md capitalize"
                >
                  {facility.replace('-', ' ')}
                </span>
              ))}
              {listing.facilities.length > 3 && (
                <span className="text-[10px] font-medium text-slate-400">
                  +{listing.facilities.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Price & Action Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-black text-slate-900 dark:text-white">
                ₹{listing.price?.toLocaleString('en-IN')}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                /{listing.priceUnit === 'per_month' ? 'mo' : listing.priceUnit?.replace('per_', '') || 'mo'}
              </span>
            </div>
            {listing.deposit > 0 && (
              <span className="text-[10px] text-slate-400 block">
                ₹{listing.deposit?.toLocaleString('en-IN')} deposit
              </span>
            )}
          </div>

          <Link
            to={`/listings/${listing._id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-brand-blue dark:bg-blue-950/60 dark:hover:bg-brand-blue text-brand-blue hover:text-white dark:text-blue-300 dark:hover:text-white text-xs font-bold transition-all"
          >
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </Card>
  );
};

export default ListingCard;
