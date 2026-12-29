import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  XCircle,
  MessageSquarePlus,
  FileText,
  ExternalLink,
  Search,
  MapPin,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import adminService from '../../../services/adminService';
import Modal from '../../../components/common/Modal';
import showToast from '../../../components/common/Toast';

const STATUS_FILTERS = [
  { id: 'pending', label: 'Pending' },
  { id: 'info_requested', label: 'Info Requested' },
  { id: 'verified', label: 'Verified' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  info_requested: 'bg-blue-100 text-brand-blue dark:bg-blue-950/60 dark:text-blue-300',
  verified: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  rejected: 'bg-rose-100 text-brand-red dark:bg-rose-950/60 dark:text-rose-300',
};

const VerificationQueueTab = ({ onQueueChanged }) => {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [listings, setListings] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  // Action modal for reject / request_info
  const [modalState, setModalState] = useState({ open: false, listing: null, action: null });
  const [reasonText, setReasonText] = useState('');

  // Image/Document preview modal
  const [previewDoc, setPreviewDoc] = useState(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getVerificationQueue({
        status: statusFilter,
        search: search.trim(),
      });
      setListings(data?.listings || []);
      setCounts(data?.counts || {});
    } catch (err) {
      showToast.error(err.message || 'Could not load verification queue.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadQueue, 200);
    return () => clearTimeout(timer);
  }, [loadQueue]);

  const handleAction = async (listing, action, reason = '') => {
    setActingId(listing._id);
    try {
      await adminService.verifyListing(listing._id, {
        action,
        reason,
        auditChecklist: action === 'approve' ? { documentsVerified: true } : undefined,
      });
      showToast.success(
        action === 'approve'
          ? `Approved! "${listing.title}" now has the Verified badge and provider was notified.`
          : action === 'reject'
          ? `Rejected "${listing.title}" and notified provider.`
          : `Requested more info for "${listing.title}".`
      );
      setModalState({ open: false, listing: null, action: null });
      setReasonText('');
      loadQueue();
      onQueueChanged?.();
    } catch (err) {
      showToast.error(err.message || 'Verification action failed.');
    } finally {
      setActingId(null);
    }
  };

  const openReasonModal = (listing, action) => {
    setReasonText('');
    setModalState({ open: true, listing, action });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Verification Queue
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Inspect submitted photos and KYC documents. Approve to grant the RentEasy Verified badge and notify the provider.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-brand-blue text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-blue'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  {counts[f.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, area, category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
      </div>

      {/* Listings Queue */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-slate-900 dark:text-white">No listings in this queue</p>
          <p className="text-xs text-slate-500 mt-1">
            Switch filters above to inspect other verification statuses.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => {
            const docs = [
              ...(listing.verificationDocuments || []),
              ...(listing.provider?.providerDetails?.idDocumentUrl
                ? [
                    {
                      docType: 'provider_id',
                      title: 'Provider ID Proof',
                      documentUrl: listing.provider.providerDetails.idDocumentUrl,
                    },
                  ]
                : []),
              ...(listing.provider?.providerDetails?.propertyProofUrl
                ? [
                    {
                      docType: 'property_proof',
                      title: 'Property Proof',
                      documentUrl: listing.provider.providerDetails.propertyProofUrl,
                    },
                  ]
                : []),
            ];

            return (
              <div
                key={listing._id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Listing & Provider Info */}
                  <div className="flex flex-col sm:flex-row gap-4 min-w-0">
                    <div className="w-full sm:w-36 h-28 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                      {listing.images?.[0]?.url ? (
                        <img
                          src={listing.images[0].url}
                          alt={listing.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            STATUS_BADGE[listing.verificationStatus] || STATUS_BADGE.pending
                          }`}
                        >
                          {listing.verificationStatus.replace('_', ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {listing.category}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          ₹{Number(listing.price || 0).toLocaleString('en-IN')}/{listing.priceUnit || 'month'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {listing.title}
                      </h3>

                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                        <span className="truncate">
                          {listing.address}, {listing.area}
                        </span>
                      </p>

                      <p className="text-xs text-slate-500">
                        Provider:{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {listing.provider?.name || 'Unknown'}
                        </span>{' '}
                        ({listing.provider?.email || '—'})
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {listing.verificationStatus !== 'verified' && (
                      <button
                        type="button"
                        disabled={actingId === listing._id}
                        onClick={() => handleAction(listing, 'approve')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Approve
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actingId === listing._id}
                      onClick={() => openReasonModal(listing, 'request_info')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-brand-blue border border-blue-200 dark:border-blue-800 hover:bg-blue-100 disabled:opacity-50 transition-colors"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      Request Info
                    </button>

                    {listing.verificationStatus !== 'rejected' && (
                      <button
                        type="button"
                        disabled={actingId === listing._id}
                        onClick={() => openReasonModal(listing, 'reject')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-brand-red border border-rose-200 dark:border-rose-800 hover:bg-rose-100 disabled:opacity-50 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>

                {/* Previous Rejection / Info Note */}
                {listing.rejectionReason && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-brand-red" />
                    <div>
                      <span className="font-bold">Rejection Reason:</span> {listing.rejectionReason}
                    </div>
                  </div>
                )}
                {listing.infoRequestNote && (
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-brand-blue" />
                    <div>
                      <span className="font-bold">Info Requested:</span> {listing.infoRequestNote}
                    </div>
                  </div>
                )}

                {/* Photos & Documents Row */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Photos */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Listing Photos ({listing.images?.length || 0})
                    </p>
                    {listing.images?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {listing.images.slice(0, 5).map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setPreviewDoc({ title: `${listing.title} — Photo ${idx + 1}`, url: img.url })
                            }
                            className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-brand-blue transition-all"
                          >
                            <img src={img.url} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No photos uploaded.</p>
                    )}
                  </div>

                  {/* Verification Documents */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Submitted Documents ({docs.length})
                    </p>
                    {docs.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {docs.map((doc, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: doc.title || doc.docType.replace('_', ' '),
                                url: doc.documentUrl,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-blue border border-slate-200 dark:border-slate-700"
                          >
                            <FileText className="w-3.5 h-3.5 text-brand-blue" />
                            <span className="capitalize">
                              {doc.title || doc.docType.replace('_', ' ')}
                            </span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        No KYC documents uploaded yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject / Request Info Modal */}
      <Modal
        isOpen={modalState.open}
        onClose={() => setModalState({ open: false, listing: null, action: null })}
        title={
          modalState.action === 'reject'
            ? 'Reject Listing Verification'
            : 'Request More Information'
        }
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reasonText.trim()) {
              showToast.error('Please enter a message for the provider.');
              return;
            }
            handleAction(modalState.listing, modalState.action, reasonText.trim());
          }}
          className="space-y-4"
        >
          <p className="text-xs text-slate-500">
            Listing:{' '}
            <span className="font-bold text-slate-900 dark:text-white">
              {modalState.listing?.title}
            </span>
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {modalState.action === 'reject' ? 'Rejection Reason *' : 'Information Needed *'}
            </label>
            <textarea
              rows={4}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder={
                modalState.action === 'reject'
                  ? 'e.g., Submitted electricity bill does not match the property address...'
                  : 'e.g., Please upload a clearer copy of the property deed and bathroom photos...'
              }
              className="w-full p-3 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalState({ open: false, listing: null, action: null })}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actingId === modalState.listing?._id}
              className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
                modalState.action === 'reject'
                  ? 'bg-brand-red hover:bg-red-800'
                  : 'bg-brand-blue hover:bg-blue-800'
              }`}
            >
              {modalState.action === 'reject' ? 'Confirm Reject' : 'Send Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Document / Image Preview Modal */}
      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Preview'}
        size="lg"
      >
        {previewDoc && (
          <div className="space-y-3">
            <div className="max-h-[70vh] overflow-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-2">
              <img
                src={previewDoc.url}
                alt={previewDoc.title}
                className="max-w-full max-h-[65vh] rounded-xl object-contain"
              />
            </div>
            <div className="text-right">
              <a
                href={previewDoc.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:underline"
              >
                Open original file <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default VerificationQueueTab;
