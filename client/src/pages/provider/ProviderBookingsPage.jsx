import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Search,
  RefreshCw,
  MapPin,
  Mail,
  Phone,
  GraduationCap,
  Calendar,
  IndianRupee,
  ExternalLink,
  AlertTriangle,
  Building2,
  UserCheck,
} from 'lucide-react';
import bookingService from '../../services/bookingService';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import showToast from '../../components/common/Toast';

const STATUS_META = {
  requested: { label: 'Pending Approval', variant: 'warning', icon: Clock },
  approved: { label: 'Approved · Awaiting Token', variant: 'verified', icon: CheckCircle2 },
  paid: { label: 'Paid · Confirmed', variant: 'success', icon: CreditCard },
  completed: { label: 'Completed Stay', variant: 'success', icon: UserCheck },
  rejected: { label: 'Rejected', variant: 'danger', icon: XCircle },
  cancelled: { label: 'Cancelled', variant: 'neutral', icon: AlertTriangle },
};

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'requested', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'paid', label: 'Paid' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'cancelled', label: 'Cancelled' },
];

const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const getListingImage = (listing) => {
  const first = listing?.images?.[0];
  if (typeof first === 'string' && first) return first;
  if (first?.url) return first.url;
  return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80';
};

/**
 * Provider Booking Requests management page (/provider/bookings).
 * Allows providers (and admins) to inspect incoming reservations and approve or reject them.
 */
const ProviderBookingsPage = ({ embedded = false }) => {
  const { user, isAdmin } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Action states
  const [processingId, setProcessingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchBookings = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError('');
    try {
      const res = await bookingService.getProviderBookings();
      setBookings(res?.bookings || []);
    } catch (err) {
      const message = err?.message || 'Failed to load booking requests.';
      setError(message);
      showToast.error(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Auto-refresh when a booking-related Socket.io notification arrives
  useEffect(() => {
    const socket = getSocket();
    const currentUserId = user?.id || user?._id;
    if (currentUserId) {
      socket.emit('join_user', currentUserId);
    }

    const handleNotification = (notif) => {
      if (['booking_request', 'booking_paid', 'booking_cancelled'].includes(notif?.type)) {
        fetchBookings({ silent: true });
      }
    };

    socket.on('new_notification', handleNotification);
    return () => {
      socket.off('new_notification', handleNotification);
    };
  }, [user, fetchBookings]);

  const counts = useMemo(() => {
    const map = { all: bookings.length, requested: 0, approved: 0, paid: 0, completed: 0, rejected: 0, cancelled: 0 };
    bookings.forEach((b) => {
      if (map[b.status] !== undefined) map[b.status] += 1;
    });
    return map;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (activeTab !== 'all' && b.status !== activeTab) return false;
      if (!q) return true;
      return (
        (b.bookingCode || '').toLowerCase().includes(q) ||
        (b.student?.name || '').toLowerCase().includes(q) ||
        (b.student?.email || '').toLowerCase().includes(q) ||
        (b.listing?.title || '').toLowerCase().includes(q) ||
        (b.listing?.area || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, activeTab, searchQuery]);

  const handleApprove = async (booking) => {
    setProcessingId(booking._id);
    try {
      await bookingService.updateBookingStatus(booking._id, 'approved');
      setBookings((prev) =>
        prev.map((item) => (item._id === booking._id ? { ...item, status: 'approved' } : item))
      );
      showToast.success(`Approved booking ${booking.bookingCode}. Student has been notified.`);
    } catch (err) {
      showToast.error(err?.message || 'Could not approve booking.');
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (booking) => {
    setRejectTarget(booking);
    setRejectionReason('');
  };

  const closeRejectModal = () => {
    if (processingId) return;
    setRejectTarget(null);
    setRejectionReason('');
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;

    setProcessingId(rejectTarget._id);
    try {
      const trimmedReason = rejectionReason.trim();
      await bookingService.updateBookingStatus(rejectTarget._id, 'rejected', trimmedReason);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === rejectTarget._id
            ? { ...item, status: 'rejected', rejectionReason: trimmedReason }
            : item
        )
      );
      showToast.success(`Rejected booking ${rejectTarget.bookingCode}. Student has been notified.`);
      setRejectTarget(null);
      setRejectionReason('');
    } catch (err) {
      showToast.error(err?.message || 'Could not reject booking.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-blue">
            <CalendarCheck className="w-4 h-4 text-brand-orange" />
            <span>{isAdmin ? 'Admin · All Provider Bookings' : 'Provider Console'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Booking Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Review incoming student reservation requests, approve stays, or decline with a reason.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={RefreshCw}
          isLoading={isRefreshing}
          onClick={() => fetchBookings({ silent: true })}
        >
          Refresh
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Requests
          </p>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            {counts.all}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 shadow-soft">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Pending Action
          </p>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {counts.requested}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 shadow-soft">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-blue dark:text-blue-400">
            Approved · Awaiting Pay
          </p>
          <p className="text-2xl sm:text-3xl font-black text-brand-blue dark:text-blue-400 mt-1">
            {counts.approved}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 shadow-soft">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Confirmed / Completed
          </p>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {counts.paid + counts.completed}
          </p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-brand-blue text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-brand-blue'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {counts[tab.id] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code, student, or listing..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load booking requests"
          description={error}
          actionLabel="Try Again"
          onAction={() => fetchBookings()}
        />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={activeTab === 'all' && !searchQuery ? 'No booking requests yet' : 'No matching booking requests'}
          description={
            activeTab === 'all' && !searchQuery
              ? 'When students request to book one of your listings, their requests will appear here for approval.'
              : 'Try switching status tabs or clearing your search query.'
          }
          actionLabel={activeTab !== 'all' || searchQuery ? 'Show All Requests' : undefined}
          onAction={
            activeTab !== 'all' || searchQuery
              ? () => {
                  setActiveTab('all');
                  setSearchQuery('');
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const meta = STATUS_META[booking.status] || STATUS_META.requested;
            const isBusy = processingId === booking._id;
            const ownerReceivable = Math.max(
              0,
              Number(booking.tokenAmount || 0) - Number(booking.commissionAmount || 0)
            );

            return (
              <article
                key={booking._id}
                data-testid={`booking-card-${booking.bookingCode}`}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden transition-shadow hover:shadow-soft-lg"
              >
                {/* Top Card Strip */}
                <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-black text-slate-900 dark:text-white tracking-wide">
                      #{booking.bookingCode}
                    </span>
                    <Badge variant={meta.variant} size="sm" icon={meta.icon}>
                      {meta.label}
                    </Badge>
                    {booking.paymentDetails?.paymentStatus === 'captured' && (
                      <Badge variant="success" size="sm">
                        Token Captured
                      </Badge>
                    )}
                    {booking.paymentDetails?.paymentStatus === 'refunded' && (
                      <Badge variant="warning" size="sm">
                        Refunded
                      </Badge>
                    )}
                  </div>

                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Requested {formatDate(booking.createdAt)}
                  </span>
                </div>

                {/* Main Body */}
                <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Listing Snapshot (5 cols) */}
                  <div className="lg:col-span-5 flex gap-4">
                    <Link
                      to={`/listings/${booking.listing?._id}`}
                      className="w-24 h-24 sm:w-28 sm:h-24 rounded-2xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700"
                    >
                      <img
                        src={getListingImage(booking.listing)}
                        alt={booking.listing?.title || 'Listing'}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-brand-blue bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">
                        {booking.listing?.category || 'listing'}
                      </span>
                      <Link
                        to={`/listings/${booking.listing?._id}`}
                        className="block font-bold text-sm sm:text-base text-slate-900 dark:text-white hover:text-brand-blue transition-colors line-clamp-1"
                      >
                        {booking.listing?.title || 'Removed Listing'}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                        <span>{booking.listing?.address || booking.listing?.area || 'Alandi, Pune'}</span>
                      </p>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Rent: {formatCurrency(booking.listing?.price)}/mo
                        {booking.listing?.deposit > 0 && (
                          <span className="text-slate-400 font-normal">
                            {' '}
                            · Deposit {formatCurrency(booking.listing.deposit)}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Student Details (4 cols) */}
                  <div className="lg:col-span-4 space-y-2 lg:border-l lg:border-slate-100 lg:dark:border-slate-800 lg:pl-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Student Applicant
                    </p>
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-brand-blue/10 dark:bg-brand-blue/20 text-brand-blue font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                        {booking.student?.avatar ? (
                          <img
                            src={booking.student.avatar}
                            alt={booking.student.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (booking.student?.name || 'S').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {booking.student?.name || 'Unknown Student'}
                        </p>
                        {booking.student?.college && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                            <GraduationCap className="w-3 h-3 shrink-0" />
                            <span>{booking.student.college}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                      {booking.student?.email && (
                        <p className="flex items-center gap-1.5 truncate">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{booking.student.email}</span>
                        </p>
                      )}
                      {booking.student?.phone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{booking.student.phone}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Stay & Token Breakdown (3 cols) */}
                  <div className="lg:col-span-3 space-y-2 lg:border-l lg:border-slate-100 lg:dark:border-slate-800 lg:pl-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Stay & Token Details
                    </p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Move-in
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {formatDate(booking.checkInDate)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Duration</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {booking.duration || 1} {booking.duration === 1 ? 'month' : 'months'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 flex items-center gap-1">
                          <IndianRupee className="w-3.5 h-3.5" />
                          Token Advance
                        </span>
                        <span className="font-black text-brand-blue dark:text-blue-400">
                          {formatCurrency(booking.tokenAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>Net Payout (after ₹{booking.commissionAmount || 35} fee)</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(ownerReceivable)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rejection / Cancellation Reason */}
                {(booking.rejectionReason || booking.cancellationReason) && (
                  <div className="mx-4 sm:mx-6 mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-bold">
                      {booking.status === 'rejected' ? 'Rejection Reason: ' : 'Cancellation Reason: '}
                    </span>
                    {booking.rejectionReason || booking.cancellationReason}
                  </div>
                )}

                {/* Action Footer */}
                <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    {booking.listing?._id && (
                      <Link
                        to={`/listings/${booking.listing._id}`}
                        className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-blue transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Listing</span>
                      </Link>
                    )}
                    {isAdmin && booking.provider?.name && (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Building2 className="w-3.5 h-3.5" />
                        Host: {booking.provider.name}
                      </span>
                    )}
                  </div>

                  {booking.status === 'requested' ? (
                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={XCircle}
                        disabled={isBusy}
                        onClick={() => openRejectModal(booking)}
                        className="flex-1 sm:flex-initial border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        Reject
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={CheckCircle2}
                        isLoading={isBusy}
                        onClick={() => handleApprove(booking)}
                        className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/50"
                      >
                        Approve Request
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      {booking.status === 'approved' && 'Waiting for student to complete token payment.'}
                      {booking.status === 'paid' && 'Token received. Bed reserved for student.'}
                      {booking.status === 'completed' && 'Stay completed.'}
                      {booking.status === 'rejected' && 'Request declined.'}
                      {booking.status === 'cancelled' && 'Booking cancelled.'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={closeRejectModal}
        title="Reject Booking Request"
        subtitle={
          rejectTarget
            ? `#${rejectTarget.bookingCode} · ${rejectTarget.student?.name || 'Student'} for ${rejectTarget.listing?.title || 'Listing'}`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="rejection-reason"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Reason for declining (optional)
            </label>
            <textarea
              id="rejection-reason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. No vacant beds remaining for the selected move-in date."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={closeRejectModal} disabled={Boolean(processingId)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              icon={XCircle}
              isLoading={Boolean(rejectTarget && processingId === rejectTarget._id)}
            >
              Confirm Reject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProviderBookingsPage;
