import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Sliders, RefreshCw, Compass, Eye, ArrowRight } from 'lucide-react';
import ListingCard from '../../../components/listings/ListingCard';
import { SkeletonCard } from '../../../components/common/Skeleton';
import { Button } from '../../../components/common/Button';

const RecommendationsTab = ({
  recommendations,
  becauseYouViewed,
  isColdStart,
  meta,
  isLoading,
  onRefresh,
  onNavigateTab,
}) => {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-orange" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {isColdStart ? 'Popular Near MITAOE' : 'Recommended For You'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hybrid ranking based on budget fit, distance, facilities, ratings, verification, availability, and your activity history.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={onRefresh}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Sliders}
            onClick={() => onNavigateTab('preferences')}
          >
            Tune Preferences
          </Button>
        </div>
      </div>

      {/* Cold Start Banner */}
      {isColdStart && !isLoading && (
        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Compass className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-white">
                Showing popular verified listings near MITAOE campus
              </p>
              <p>
                Save your budget, preferred facilities, and gender preference to unlock personalized match scores.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('preferences')}
            className="text-xs font-bold text-brand-blue hover:underline shrink-0 inline-flex items-center gap-1"
          >
            Set Preferences <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Recommendations Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            No matching recommendations found
          </p>
          <p className="text-xs text-slate-500">
            Try relaxing your gender preference or increasing your budget range.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recommendations.map((item) => (
            <div key={item._id} className="flex flex-col h-full">
              <ListingCard
                listing={item}
                showCompare={false}
                recommendationReason={item.primaryReason || 'Popular near MITAOE'}
                recommendationScore={isColdStart ? null : item.recommendationScore}
              />
            </div>
          ))}
        </div>
      )}

      {/* "Because you viewed..." Section */}
      {becauseYouViewed?.seedListing && becauseYouViewed.listings?.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-brand-blue" />
                <span>
                  Because you viewed{' '}
                  <Link
                    to={`/listings/${becauseYouViewed.seedListing._id}`}
                    className="text-brand-blue hover:underline"
                  >
                    {becauseYouViewed.seedListing.title}
                  </Link>
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Similar listings matched by category, price range, facilities, and distance.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {becauseYouViewed.listings.map((item) => (
              <ListingCard
                key={item._id}
                listing={item}
                showCompare={false}
                recommendationReason={item.primaryReason || `Similar to ${becauseYouViewed.seedListing.title}`}
                recommendationScore={item.similarityScore}
              />
            ))}
          </div>
        </section>
      )}

      {/* Signal Summary Footer */}
      {meta && (
        <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span>Candidates evaluated: {meta.evaluatedCount ?? meta.totalCandidates ?? 0}</span>
          <span>Views tracked: {meta.viewedCount ?? 0}</span>
          <span>Saved items: {meta.savedCount ?? 0}</span>
          <span>Bookings: {meta.bookingCount ?? 0}</span>
        </div>
      )}
    </div>
  );
};

export default RecommendationsTab;
