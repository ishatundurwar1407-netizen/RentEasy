import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  CalendarCheck,
  Star,
  Clock,
  ArrowRight,
  Sparkles,
  MapPin,
  Eye,
} from 'lucide-react';
import ListingCard from '../../../components/listings/ListingCard';
import { SkeletonCard } from '../../../components/common/Skeleton';

const getListingImage = (listing) => {
  const first = listing?.images?.[0];
  if (typeof first === 'string' && first) return first;
  if (first?.url) return first.url;
  return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';
};

const OverviewTab = ({
  user,
  stats,
  recentlyViewed,
  recommendations,
  isColdStart,
  pendingCsatBookings = [],
  isLoading,
  onNavigateTab,
}) => {
  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'Student';

  const statCards = [
    {
      label: 'Saved',
      value: stats.savedCount,
      subtitle: 'Wishlist listings',
      icon: Heart,
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
      tab: 'saved',
    },
    {
      label: 'Bookings',
      value: stats.bookingsCount,
      subtitle: stats.activeBookingsCount > 0 ? `${stats.activeBookingsCount} active` : 'All reservations',
      icon: CalendarCheck,
      color: 'text-brand-blue bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
      tab: 'bookings',
    },
    {
      label: 'Reviews',
      value: stats.reviewsCount,
      subtitle: 'Verified stay reviews',
      icon: Star,
      color: 'text-brand-orange bg-orange-50 dark:bg-orange-950/60 dark:text-orange-400',
      tab: 'reviews',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Greeting Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-blue to-blue-800 text-white p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
            Student Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Hello, {user?.name || firstName}
          </h1>
          <p className="text-sm text-blue-100 max-w-xl">
            {user?.college || 'MIT Academy of Engineering (MITAOE), Alandi'} · Track your bookings, saved stays, reviews, and personalized picks in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-sm transition-colors"
          >
            <span>Explore Stays</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => onNavigateTab('preferences')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-xs transition-colors"
          >
            <span>Update Preferences</span>
          </button>
        </div>
      </div>

      {/* Post-Booking CSAT Reminder Banner */}
      {pendingCsatBookings.length > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Share your post-booking rating ({pendingCsatBookings.length} pending)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Let us know if {pendingCsatBookings[0]?.listing?.title || 'your completed stay'} matched its listing photos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shrink-0 transition-colors"
          >
            <span>Rate Stay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Stat Cards: Saved, Bookings, Reviews */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="group text-left p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft hover:border-brand-blue/40 hover:shadow-soft-lg transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {card.label}
                  </p>
                  <p className="text-3xl font-black text-slate-900 dark:text-white mt-1.5">
                    {isLoading ? '–' : card.value}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {card.subtitle}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1 text-xs font-bold text-brand-blue group-hover:translate-x-0.5 transition-transform">
                <span>View {card.label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Recently Viewed Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-brand-orange" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Recently Viewed
            </h2>
          </div>
          <Link
            to="/listings"
            className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
          >
            Browse All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : recentlyViewed.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2.5">
            <Eye className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No recently viewed listings yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Explore PGs, hostels, and messes near MITAOE — listings you open while signed in will show up here.
            </p>
            <Link
              to="/listings"
              className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blueHover transition-colors"
            >
              <span>Discover Listings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
            {recentlyViewed.map((item) => (
              <Link
                key={item._id}
                to={`/listings/${item._id}`}
                className="snap-start shrink-0 w-64 sm:w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-soft hover:border-brand-blue/40 transition-all group"
              >
                <div className="relative h-36 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={getListingImage(item)}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-900/80 text-white backdrop-blur-xs">
                    {item.category}
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-blue transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                    <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                    <span>{item.area || 'Alandi'}</span>
                    {typeof item.distanceFromCollege === 'number' && (
                      <span>· {item.distanceFromCollege} km</span>
                    )}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      ₹{Number(item.price || 0).toLocaleString('en-IN')}
                      <span className="text-[11px] font-medium text-slate-400">
                        /{item.priceUnit || 'mo'}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-brand-blue">View →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Top Recommendations Preview */}
      {recommendations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-orange" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {isColdStart ? 'Popular Near MITAOE' : 'Recommended For You'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('recommendations')}
              className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
            >
              See All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.slice(0, 3).map((item) => (
              <ListingCard
                key={item._id}
                listing={item}
                showCompare={false}
                recommendationReason={item.primaryReason}
                recommendationScore={isColdStart ? null : item.recommendationScore}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default OverviewTab;
