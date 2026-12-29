import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Edit3,
  PauseCircle,
  PlayCircle,
  Trash2,
  Eye,
  Star,
  ExternalLink,
  Sparkles,
  Building2,
  Crown,
  MapPin,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge, VerifiedBadge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';
import { EmptyState } from '../../../components/common/EmptyState';
import providerService from '../../../services/providerService';
import showToast from '../../../components/common/Toast';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const MyListingsTab = ({
  listings = [],
  quota,
  isLoading,
  onRefresh,
  onCreateListing,
  onEditListing,
  onNavigateSubscription,
}) => {
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isAtLimit =
    quota && !quota.isUnlimited && quota.activeListingsCount >= quota.maxListings;

  const handleToggleStatus = async (listing) => {
    const nextStatus = listing.status === 'active' ? 'inactive' : 'active';
    setBusyId(listing._id);
    try {
      await providerService.updateListing(listing._id, { status: nextStatus });
      showToast.success(
        nextStatus === 'active'
          ? `"${listing.title}" is now active and visible to students.`
          : `"${listing.title}" has been paused.`
      );
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBoost = async (listing) => {
    setBusyId(listing._id);
    try {
      const data = await providerService.toggleBoost(listing._id);
      showToast.success(
        data?.listing?.isFeatured
          ? `"${listing.title}" is now featured!`
          : `Boost removed from "${listing.title}".`
      );
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not toggle boost.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await providerService.deleteListing(deleteTarget._id);
      showToast.success(`"${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not delete listing.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            My Listings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Create, edit, pause, boost, or remove your properties and student services.
          </p>
        </div>

        <Button
          variant="accent"
          size="sm"
          icon={PlusCircle}
          onClick={onCreateListing}
        >
          New Listing
        </Button>
      </div>

      {/* Quota Banner */}
      {quota && (
        <div
          className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isAtLimit
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {quota.planName} Plan ·{' '}
                {quota.isUnlimited
                  ? `${quota.activeListingsCount} active listings (Unlimited)`
                  : `${quota.activeListingsCount} of ${quota.maxListings} active listings used`}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAtLimit
                  ? 'Active limit reached. Pause an existing listing or upgrade your plan to publish more.'
                  : quota.tier === 'basic'
                  ? 'Includes 1 featured listing boost for higher search ranking.'
                  : quota.tier === 'premium'
                  ? 'All active listings automatically receive Featured placement & top ranking.'
                  : 'Upgrade to Basic (5 listings + boost) or Premium (unlimited + featured).'}
              </p>
            </div>
          </div>

          <Button
            variant={isAtLimit ? 'accent' : 'outline'}
            size="sm"
            onClick={onNavigateSubscription}
          >
            {quota.tier === 'premium' ? 'Manage Plan' : 'Upgrade Plan'}
          </Button>
        </div>
      )}

      {/* Listings Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No listings yet"
          description="Publish your first PG, hostel, flat, mess, or campus service to start receiving student inquiries."
          actionLabel="Create First Listing"
          onAction={onCreateListing}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {listings.map((listing) => {
            const imgUrl = listing.images?.[0]?.url || listing.images?.[0] || '';
            const isPaused = listing.status === 'inactive';
            const isBusy = busyId === listing._id;

            return (
              <article
                key={listing._id}
                className={`rounded-3xl bg-white dark:bg-slate-900 border shadow-soft overflow-hidden flex flex-col justify-between transition-all ${
                  isPaused
                    ? 'border-slate-200 dark:border-slate-800 opacity-85'
                    : listing.isFeatured
                    ? 'border-brand-orange/50'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="p-4 flex gap-4">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 relative">
                    {imgUrl ? (
                      <img src={imgUrl} alt={listing.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Building2 className="w-6 h-6" />
                      </div>
                    )}
                    {listing.isFeatured && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-brand-orange text-white text-[9px] font-black uppercase">
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant={isPaused ? 'warning' : 'success'} size="sm">
                        {isPaused ? 'Paused' : 'Active'}
                      </Badge>
                      {listing.verificationStatus === 'verified' && <VerifiedBadge size="sm" />}
                      {listing.verificationStatus === 'pending' && (
                        <Badge variant="neutral" size="sm">Pending Audit</Badge>
                      )}
                      {listing.verificationStatus === 'rejected' && (
                        <Badge variant="danger" size="sm">Rejected</Badge>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {listing.title}
                    </h3>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                      <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                      <span>{listing.address || listing.area}</span>
                    </p>

                    <div className="flex items-center flex-wrap gap-3 text-xs pt-0.5">
                      <span className="font-black text-slate-900 dark:text-white">
                        {formatCurrency(listing.price)}
                        <span className="font-normal text-slate-400">/{listing.priceUnit || 'mo'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Eye className="w-3.5 h-3.5" /> {listing.views || 0}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        {listing.avgRating ? listing.avgRating.toFixed(1) : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      variant="outline"
                      size="xs"
                      icon={Edit3}
                      disabled={isBusy}
                      onClick={() => onEditListing(listing)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      icon={isPaused ? PlayCircle : PauseCircle}
                      disabled={isBusy}
                      onClick={() => handleToggleStatus(listing)}
                    >
                      {isPaused ? 'Resume' : 'Pause'}
                    </Button>
                    {quota?.tier === 'basic' && !isPaused && (
                      <Button
                        variant={listing.isFeatured ? 'accent' : 'outline'}
                        size="xs"
                        icon={Sparkles}
                        disabled={isBusy}
                        onClick={() => handleToggleBoost(listing)}
                      >
                        {listing.isFeatured ? 'Boosted' : 'Boost'}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={Trash2}
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(listing)}
                      className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      Delete
                    </Button>
                  </div>

                  <Link
                    to={`/listings/${listing._id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirm Delete Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => (busyId ? null : setDeleteTarget(null))}
        title="Delete Listing"
        subtitle={deleteTarget?.title}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to delete this listing? It will be archived and removed from student search results.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={Boolean(busyId)}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={Trash2}
              isLoading={Boolean(deleteTarget && busyId === deleteTarget._id)}
              onClick={handleConfirmDelete}
            >
              Delete Listing
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MyListingsTab;
