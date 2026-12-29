import React from 'react';
import {
  Eye,
  MessageSquare,
  CalendarCheck,
  IndianRupee,
  Star,
  PlusCircle,
  ShieldCheck,
  Crown,
  ArrowRight,
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const OverviewTab = ({
  user,
  overview,
  isLoading,
  onNavigateTab,
  onOpenCreateListing,
}) => {
  const stats = overview?.stats || {};
  const sub = overview?.subscription || {};
  const verStatus = overview?.verificationStatus || 'unverified';
  const topListings = overview?.topListings || [];

  const statCards = [
    {
      label: 'Total Views',
      value: Number(stats.views || 0).toLocaleString('en-IN'),
      hint: `${stats.activeListings || 0} active listings`,
      icon: Eye,
      color: 'text-brand-blue bg-blue-50 dark:bg-blue-950/60',
      tab: 'listings',
    },
    {
      label: 'Inquiries',
      value: Number(stats.inquiries || 0).toLocaleString('en-IN'),
      hint: 'Active student chats',
      icon: MessageSquare,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
      tab: 'messages',
    },
    {
      label: 'Bookings',
      value: Number(stats.bookings || 0).toLocaleString('en-IN'),
      hint: `${stats.pendingBookings || 0} pending action`,
      icon: CalendarCheck,
      color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
      tab: 'bookings',
    },
    {
      label: 'Net Earnings',
      value: formatCurrency(stats.earnings || 0),
      hint: `${stats.confirmedBookings || 0} confirmed stays`,
      icon: IndianRupee,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
      tab: 'earnings',
    },
    {
      label: 'Average Rating',
      value: stats.averageRating ? `${Number(stats.averageRating).toFixed(1)}★` : '—',
      hint: `${stats.totalReviews || 0} verified reviews`,
      icon: Star,
      color: 'text-brand-orange bg-orange-50 dark:bg-orange-950/60',
      tab: 'reviews',
    },
  ];

  const verMeta = {
    verified: {
      label: 'Verified Host',
      variant: 'success',
      icon: CheckCircle2,
      text: 'Your KYC and property proof have been verified.',
    },
    pending: {
      label: 'Verification Pending',
      variant: 'warning',
      icon: Clock,
      text: 'Our operations team is reviewing your submitted documents.',
    },
    rejected: {
      label: 'Action Needed',
      variant: 'danger',
      icon: AlertTriangle,
      text: 'Verification was rejected. Re-upload corrected documents.',
    },
    unverified: {
      label: 'Not Verified',
      variant: 'neutral',
      icon: ShieldCheck,
      text: 'Upload ID & property proof to earn the Verified Host badge.',
    },
  }[verStatus] || {
    label: 'Not Verified',
    variant: 'neutral',
    icon: ShieldCheck,
    text: 'Upload ID & property proof to earn the Verified Host badge.',
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-blue via-blue-700 to-indigo-800 text-white p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
            Provider Dashboard · {user?.providerDetails?.businessName || 'Host Console'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black">
            Welcome back, {(user?.name || 'Host').split(' ')[0]}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
            Manage listings, update live bed availability, approve student bookings, and grow occupancy near MITAOE.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button
            variant="accent"
            size="sm"
            icon={PlusCircle}
            onClick={onOpenCreateListing}
          >
            Add Listing
          </Button>
          <button
            type="button"
            onClick={() => onNavigateTab('availability')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-xs transition-colors"
          >
            Update Beds
          </button>
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-blue hover:shadow-soft transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {card.value}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {card.hint}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Status Row: Verification + Subscription */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Verification Status
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{verMeta.text}</p>
            </div>
            <Badge variant={verMeta.variant} size="sm" icon={verMeta.icon}>
              {verMeta.label}
            </Badge>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('verification')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:underline w-fit"
          >
            Manage KYC & Documents <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-brand-orange" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Current Plan: <span className="capitalize">{sub.planName || 'Free'}</span>
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {sub.isUnlimited
                  ? `${sub.activeListingsCount || 0} active listings (Unlimited)`
                  : `${sub.activeListingsCount || 0} / ${sub.maxListings || 1} active listings used`}
              </p>
            </div>
            <Badge variant={sub.tier === 'free' ? 'neutral' : 'featured'} size="sm" icon={Sparkles}>
              {sub.tier || 'free'}
            </Badge>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('subscription')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:underline w-fit"
          >
            {sub.tier === 'premium' ? 'View Plan Benefits' : 'Upgrade Plan'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top Performing Listings */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Top Performing Listings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked by total student page views
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('listings')}
            className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {topListings.length === 0 ? (
          <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
            <Building2 className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No listings published yet
            </p>
            <Button variant="primary" size="sm" icon={PlusCircle} onClick={onOpenCreateListing}>
              Create Your First Listing
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topListings.map((listing) => {
              const imgUrl = listing.images?.[0]?.url || listing.images?.[0] || '';
              return (
                <div
                  key={listing._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                      {imgUrl ? (
                        <img src={imgUrl} alt={listing.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Building2 className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {listing.title}
                        </p>
                        {listing.isFeatured && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-brand-orange dark:bg-orange-950/60">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {listing.category} · {formatCurrency(listing.price)}/mo · {listing.availableUnits}/{listing.totalUnits} available
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-brand-blue" />
                      {listing.views || 0} views
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                      {listing.avgRating ? listing.avgRating.toFixed(1) : '—'}
                    </span>
                    <Badge
                      variant={listing.status === 'active' ? 'success' : 'neutral'}
                      size="sm"
                    >
                      {listing.status === 'active' ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewTab;
