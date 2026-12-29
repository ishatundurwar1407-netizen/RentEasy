import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, MapPin, ArrowRight } from 'lucide-react';
import { VerifiedBadge } from '../../../components/common/Badge';
import Rating from '../../../components/common/Rating';
import { EmptyState } from '../../../components/common/EmptyState';

const getListingImage = (listing) => {
  const first = listing?.images?.[0];
  if (typeof first === 'string' && first) return first;
  if (first?.url) return first.url;
  return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';
};

const SavedTab = ({ savedListings, isLoading, onToggleSave }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Saved Listings</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your bookmarked PGs, hostels, flats, and student services.
          </p>
        </div>
        <Link
          to="/listings"
          className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1 self-start"
        >
          Browse More Listings <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : savedListings.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any listing to save it here for quick comparison."
          actionLabel="Explore Accommodations"
          onAction={() => {
            window.location.href = '/listings';
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedListings.map((item) => (
            <div
              key={item._id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-soft flex flex-col justify-between group"
            >
              <div className="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                  src={getListingImage(item)}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-900/80 text-white px-2 py-0.5 rounded-md">
                    {item.category}
                  </span>
                  {item.verificationStatus === 'verified' && <VerifiedBadge size="sm" />}
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSave(item._id)}
                  aria-label="Remove from saved"
                  title="Remove from saved"
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-rose-500 hover:bg-rose-500 hover:text-white shadow-sm transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <Rating value={item.avgRating || 0} reviewCount={item.reviewCount || 0} size="sm" />
                  <Link
                    to={`/listings/${item._id}`}
                    className="block font-bold text-sm text-slate-900 dark:text-white hover:text-brand-blue line-clamp-1"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                    <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                    <span>{item.area || 'Alandi'}, Pune</span>
                    {typeof item.distanceFromCollege === 'number' && (
                      <span>· {item.distanceFromCollege} km</span>
                    )}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-slate-900 dark:text-white">
                      ₹{Number(item.price || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-400">/{item.priceUnit || 'mo'}</span>
                  </div>
                  <Link
                    to={`/listings/${item._id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white text-xs font-bold transition-colors"
                  >
                    View <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedTab;
