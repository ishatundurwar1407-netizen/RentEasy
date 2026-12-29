import React, { useState } from 'react';
import { BedDouble, Minus, Plus, Radio, Save, Building2, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import providerService from '../../../services/providerService';
import showToast from '../../../components/common/Toast';

const AvailabilityTab = ({ listings = [], isLoading, onRefresh, onCreateListing }) => {
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [lastUpdatedId, setLastUpdatedId] = useState(null);

  const getDraft = (listing) =>
    drafts[listing._id] || {
      availableUnits: Number(listing.availableUnits ?? 0),
      totalUnits: Number(listing.totalUnits ?? 1),
    };

  const updateDraft = (listing, field, rawVal) => {
    const current = getDraft(listing);
    const val = Math.max(field === 'totalUnits' ? 1 : 0, Number(rawVal) || 0);
    const next = { ...current, [field]: val };
    if (field === 'totalUnits' && next.availableUnits > val) {
      next.availableUnits = val;
    }
    if (field === 'availableUnits' && val > next.totalUnits) {
      next.availableUnits = next.totalUnits;
    }
    setDrafts((prev) => ({ ...prev, [listing._id]: next }));
  };

  const handleSave = async (listing) => {
    const draft = getDraft(listing);
    setSavingId(listing._id);
    try {
      const res = await providerService.updateAvailability(listing._id, {
        availableUnits: draft.availableUnits,
        totalUnits: draft.totalUnits,
      });
      setLastUpdatedId(listing._id);
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[listing._id];
        return copy;
      });
      showToast.success(
        `Availability updated (${res.availableUnits}/${res.totalUnits}) and broadcast live!`
      );
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not update availability.');
    } finally {
      setSavingId(null);
    }
  };

  const getAvailabilityBadge = (available) => {
    if (available === 0) return { label: 'Fully Booked', variant: 'danger' };
    if (available <= 2) return { label: `Only ${available} Left!`, variant: 'warning' };
    return { label: 'Vacancies Available', variant: 'success' };
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
          <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
          <span>Live Socket.io Sync</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Availability Manager
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Update vacant beds or units in real time. Changes immediately broadcast to students viewing your listings.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No listings to manage"
          description="Add a listing first to control real-time bed or unit availability."
          actionLabel="Create Listing"
          onAction={onCreateListing}
        />
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => {
            const draft = getDraft(listing);
            const dirty =
              draft.availableUnits !== Number(listing.availableUnits ?? 0) ||
              draft.totalUnits !== Number(listing.totalUnits ?? 1);
            const badge = getAvailabilityBadge(draft.availableUnits);
            const occupied = Math.max(0, draft.totalUnits - draft.availableUnits);
            const occupancyPct =
              draft.totalUnits > 0 ? Math.round((occupied / draft.totalUnits) * 100) : 0;
            const imgUrl = listing.images?.[0]?.url || listing.images?.[0] || '';

            return (
              <div
                key={listing._id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                {/* Listing Info */}
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    {imgUrl ? (
                      <img src={imgUrl} alt={listing.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Building2 className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {listing.title}
                      </h3>
                      <Badge variant={badge.variant} size="sm">
                        {badge.label}
                      </Badge>
                      {listing.status === 'inactive' && (
                        <Badge variant="neutral" size="sm">Paused</Badge>
                      )}
                    </div>
                    <div className="space-y-1 max-w-sm">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Occupancy: {occupied}/{draft.totalUnits} occupied</span>
                        <span className="font-bold">{occupancyPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            occupancyPct >= 90
                              ? 'bg-rose-500'
                              : occupancyPct >= 60
                              ? 'bg-brand-orange'
                              : 'bg-brand-blue'
                          }`}
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Counters */}
                <div className="flex flex-wrap items-end gap-4 shrink-0">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Available Units
                    </label>
                    <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(listing, 'availableUnits', draft.availableUnits - 1)
                        }
                        disabled={draft.availableUnits <= 0}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
                        aria-label="Decrease available units"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={draft.totalUnits}
                        value={draft.availableUnits}
                        onChange={(e) =>
                          updateDraft(listing, 'availableUnits', e.target.value)
                        }
                        className="w-12 text-center bg-transparent text-sm font-black text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(listing, 'availableUnits', draft.availableUnits + 1)
                        }
                        disabled={draft.availableUnits >= draft.totalUnits}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
                        aria-label="Increase available units"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total Units
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={draft.totalUnits}
                      onChange={(e) => updateDraft(listing, 'totalUnits', e.target.value)}
                      className="w-20 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>

                  <Button
                    variant={dirty ? 'accent' : 'outline'}
                    size="sm"
                    icon={lastUpdatedId === listing._id && !dirty ? CheckCircle2 : Save}
                    isLoading={savingId === listing._id}
                    disabled={!dirty}
                    onClick={() => handleSave(listing)}
                    className="h-10"
                  >
                    {lastUpdatedId === listing._id && !dirty ? 'Live' : 'Broadcast'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AvailabilityTab;
