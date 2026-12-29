import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  XCircle,
  AlertTriangle,
  Receipt,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  UserCheck,
  ExternalLink,
  Star,
} from 'lucide-react';
import bookingService from '../../../services/bookingService';
import { Badge } from '../../../components/common/Badge';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { EmptyState } from '../../../components/common/EmptyState';
import CsatFeedbackModal from '../../../components/support/CsatFeedbackModal';
import showToast from '../../../components/common/Toast';

const TIMELINE_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'approved', label: 'Approved' },
  { key: 'paid', label: 'Paid & Confirmed' },
  { key: 'completed', label: 'Completed' },
];

const STATUS_META = {
  requested: { label: 'Pending Approval', variant: 'warning', icon: Clock },
  approved: { label: 'Approved · Pay Token', variant: 'verified', icon: CheckCircle2 },
  paid: { label: 'Paid · Confirmed', variant: 'success', icon: CreditCard },
  completed: { label: 'Completed Stay', variant: 'success', icon: UserCheck },
  rejected: { label: 'Rejected', variant: 'danger', icon: XCircle },
  cancelled: { label: 'Cancelled', variant: 'neutral', icon: AlertTriangle },
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const getListingImage = (listing) => {
  const first = listing?.images?.[0];
  if (typeof first === 'string' && first) return first;
  if (first?.url) return first.url;
  return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80';
};

const StatusTimeline = ({ status }) => {
  const isTerminalFail = status === 'rejected' || status === 'cancelled';
  const currentIdx = TIMELINE_STEPS.findIndex((s) => s.key === status);

  if (isTerminalFail) {
    return (
      <div className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
        {status === 'rejected' ? (
          <XCircle className="w-4 h-4 text-brand-red shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-slate-500 shrink-0" />
        )}
        <span>
          Booking {status === 'rejected' ? 'declined by host' : 'cancelled'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-1 pt-1">
      {TIMELINE_STEPS.map((step, idx) => {
        const done = idx <= currentIdx;
        const active = idx === currentIdx;
        return (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center gap-1 min-w-[60px]">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                  done
                    ? 'bg-brand-blue text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                } ${active ? 'ring-4 ring-blue-100 dark:ring-blue-950' : ''}`}
              >
                {done ? '✓' : idx + 1}
              </div>
              <span
                className={`text-[10px] font-semibold text-center leading-tight ${
                  done ? 'text-brand-blue dark:text-blue-400' : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < TIMELINE_STEPS.length - 1 && (
              <div
                className={`flex-1 h-0.5 mb-4 rounded-full ${
                  idx < currentIdx ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const BookingsTab = ({ bookings, ratedBookingIds = [], onCsatSubmitted, isLoading, onRefresh }) => {
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [csatTarget, setCsatTarget] = useState(null);
  const ratedSet = new Set(ratedBookingIds.map(String));

  // Payment confirmation modal
  const [payModal, setPayModal] = useState({ open: false, booking: null, order: null });
  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  // Receipt modal
  const [receiptModal, setReceiptModal] = useState({ open: false, loading: false, receipt: null });

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const handleStartPayment = async (booking) => {
    setBusyId(booking._id);
    try {
      const order = await bookingService.createPaymentOrder(booking._id);
      setPayModal({ open: true, booking, order });
    } catch (err) {
      showToast.error(err.message || 'Could not initialize payment order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPayment = async () => {
    const { booking, order } = payModal;
    if (!booking || !order) return;

    setBusyId(booking._id);
    try {
      await bookingService.verifyPayment(booking._id, {
        razorpayOrderId: order.orderId,
        razorpayPaymentId: order.isMock ? `pay_mock_${Date.now()}` : undefined,
        razorpaySignature: order.isMock ? 'sig_mock_verified' : undefined,
        isMock: order.isMock,
      });
      showToast.success('Token payment verified! Your room is confirmed.');
      setPayModal({ open: false, booking: null, order: null });
      onRefresh();
    } catch (err) {
      showToast.error(err.message || 'Payment verification failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setBusyId(cancelTarget._id);
    try {
      await bookingService.cancelBooking(
        cancelTarget._id,
        cancelReason.trim() || 'Cancelled by student from dashboard'
      );
      showToast.success('Booking cancelled successfully.');
      setCancelTarget(null);
      setCancelReason('');
      onRefresh();
    } catch (err) {
      showToast.error(err.message || 'Failed to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handleViewReceipt = async (bookingId) => {
    setReceiptModal({ open: true, loading: true, receipt: null });
    try {
      const data = await bookingService.getBookingReceipt(bookingId);
      setReceiptModal({ open: true, loading: false, receipt: data.receipt });
    } catch (err) {
      showToast.error(err.message || 'Could not load booking receipt.');
      setReceiptModal({ open: false, loading: false, receipt: null });
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'requested', label: 'Pending' },
    { id: 'approved', label: 'Approved' },
    { id: 'paid', label: 'Confirmed' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">My Bookings</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track status timelines, pay token advance for approved stays, cancel, or download receipts.
          </p>
        </div>
        <Link
          to="/listings"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-300 text-xs font-bold hover:bg-brand-blue hover:text-white transition-colors self-start"
        >
          <span>Find Another Stay</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {filterTabs.map((tab) => {
          const count =
            tab.id === 'all'
              ? bookings.length
              : bookings.filter((b) => b.status === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-brand-blue text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand-blue/40'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={filter === 'all' ? 'No bookings yet' : `No ${filter} bookings`}
          description="Browse verified PGs, hostels, and messes near MITAOE to submit your first reservation request."
          actionLabel="Explore Listings"
          onAction={() => {
            window.location.href = '/listings';
          }}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const meta = STATUS_META[booking.status] || STATUS_META.requested;
            const canPay = booking.status === 'approved';
            const canCancel = ['requested', 'approved', 'paid'].includes(booking.status);
            const hasReceipt = ['approved', 'paid', 'completed', 'cancelled'].includes(booking.status);

            return (
              <div
                key={booking._id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4"
              >
                <div className="flex flex-col md:flex-row gap-4">
                  <img
                    src={getListingImage(booking.listing)}
                    alt={booking.listing?.title || 'Listing'}
                    className="w-full md:w-36 h-28 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-slate-400">
                          {booking.bookingCode}
                        </span>
                        <Link
                          to={booking.listing?._id ? `/listings/${booking.listing._id}` : '#'}
                          className="block text-base font-bold text-slate-900 dark:text-white hover:text-brand-blue transition-colors"
                        >
                          {booking.listing?.title || 'Listing unavailable'}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{booking.listing?.address || 'Alandi, Pune'}</span>
                        </p>
                      </div>
                      <Badge variant={meta.variant} icon={meta.icon} size="sm">
                        {meta.label}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                      <div>
                        <span className="text-slate-400 block">Move-in Date</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {formatDate(booking.checkInDate)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Duration</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {booking.duration} {booking.duration === 1 ? 'month' : 'months'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Token Advance</span>
                        <span className="font-bold text-brand-blue">
                          {formatCurrency(booking.tokenAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Host</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                          {booking.provider?.name || 'Host'}
                        </span>
                      </div>
                    </div>

                    {booking.rejectionReason && booking.status === 'rejected' && (
                      <p className="text-xs text-brand-red bg-red-50 dark:bg-red-950/40 px-3 py-1.5 rounded-lg">
                        Reason: {booking.rejectionReason}
                      </p>
                    )}
                    {booking.cancellationReason && booking.status === 'cancelled' && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                        Cancellation note: {booking.cancellationReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Status Timeline */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <StatusTimeline status={booking.status} />
                </div>

                {/* Post-Booking CSAT Prompt */}
                {booking.status === 'completed' && !ratedSet.has(String(booking._id)) && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs">
                    <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                      How was your move-in? Rate this stay to help fellow MITAOE students.
                    </span>
                    <button
                      type="button"
                      onClick={() => setCsatTarget(booking)}
                      className="font-bold text-brand-orange hover:underline shrink-0 text-left sm:text-right"
                    >
                      Give Star Rating →
                    </button>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                    {booking.provider?.phone && (
                      <a
                        href={`tel:${booking.provider.phone}`}
                        className="inline-flex items-center gap-1 hover:text-brand-blue font-medium"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {booking.provider.phone}
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {booking.status === 'completed' && !ratedSet.has(String(booking._id)) && (
                      <Button
                        variant="accent"
                        size="sm"
                        icon={Star}
                        onClick={() => setCsatTarget(booking)}
                      >
                        Rate Stay (CSAT)
                      </Button>
                    )}
                    {booking.status === 'completed' && ratedSet.has(String(booking._id)) && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        Rated
                      </span>
                    )}
                    {hasReceipt && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Receipt}
                        onClick={() => handleViewReceipt(booking._id)}
                      >
                        Receipt
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={XCircle}
                        className="text-brand-red hover:bg-red-50 dark:hover:bg-red-950/40"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Cancel
                      </Button>
                    )}
                    {canPay && (
                      <Button
                        variant="accent"
                        size="sm"
                        icon={CreditCard}
                        isLoading={busyId === booking._id}
                        onClick={() => handleStartPayment(booking)}
                      >
                        Pay {formatCurrency(booking.tokenAmount)}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pay Token Advance Modal */}
      <Modal
        isOpen={payModal.open}
        onClose={() => setPayModal({ open: false, booking: null, order: null })}
        title="Pay Token Advance"
        subtitle={payModal.booking?.listing?.title}
        size="sm"
      >
        {payModal.order && (
          <div className="space-y-4 text-sm">
            {payModal.order.isMock && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                <strong>Test Payment Mode:</strong> No real money will be charged. Confirming verifies the mock Razorpay order.
              </div>
            )}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Code</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {payModal.order.bookingCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                  {payModal.order.orderId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Platform Fee (Included)</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {formatCurrency(payModal.order.commissionAmount)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm">
                <span className="font-bold text-slate-900 dark:text-white">Token Payable</span>
                <span className="font-black text-brand-blue">
                  {formatCurrency(payModal.order.tokenAmount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPayModal({ open: false, booking: null, order: null })}
              >
                Cancel
              </Button>
              <Button
                variant="accent"
                size="sm"
                icon={ShieldCheck}
                isLoading={busyId === payModal.booking?._id}
                onClick={handleConfirmPayment}
              >
                Confirm Payment
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Booking Modal */}
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => {
          setCancelTarget(null);
          setCancelReason('');
        }}
        title="Cancel Booking"
        subtitle={cancelTarget ? `Booking ${cancelTarget.bookingCode}` : ''}
        size="sm"
      >
        <form onSubmit={handleConfirmCancel} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Are you sure you want to cancel your reservation for{' '}
            <strong>{cancelTarget?.listing?.title}</strong>?
            {cancelTarget?.status === 'paid' && ' Your token advance refund will be initiated automatically.'}
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Reason (optional)
            </label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Change in move-in date or selected another stay"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => {
                setCancelTarget(null);
                setCancelReason('');
              }}
            >
              Keep Booking
            </Button>
            <Button
              variant="danger"
              size="sm"
              type="submit"
              isLoading={busyId === cancelTarget?._id}
            >
              Confirm Cancellation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Receipt Modal */}
      <Modal
        isOpen={receiptModal.open}
        onClose={() => setReceiptModal({ open: false, loading: false, receipt: null })}
        title="Official Booking Receipt"
        subtitle={receiptModal.receipt?.receiptNumber || 'Loading voucher...'}
        size="md"
      >
        {receiptModal.loading ? (
          <div className="py-10 text-center text-xs text-slate-500">Generating receipt...</div>
        ) : receiptModal.receipt ? (
          <div className="space-y-4 text-xs print:text-black">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <div>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  Rent<span className="text-brand-orange">Easy</span>
                </p>
                <p className="text-slate-500">MITAOE Campus Desk · Alandi, Pune</p>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-slate-900 dark:text-white">
                  {receiptModal.receipt.receiptNumber}
                </p>
                <p className="text-slate-500">{formatDate(receiptModal.receipt.issueDate)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="uppercase text-[10px] font-bold text-slate-400">Student</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {receiptModal.receipt.student.name}
                </p>
                <p className="text-slate-500">{receiptModal.receipt.student.email}</p>
                <p className="text-slate-500">{receiptModal.receipt.student.phone || 'N/A'}</p>
              </div>
              <div className="space-y-1">
                <p className="uppercase text-[10px] font-bold text-slate-400">Property & Host</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {receiptModal.receipt.property.title}
                </p>
                <p className="text-slate-500">{receiptModal.receipt.property.address}</p>
                <p className="text-slate-500">Host: {receiptModal.receipt.host.name}</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Monthly Rent</span>
                <span className="font-semibold">
                  {formatCurrency(receiptModal.receipt.financialBreakdown.monthlyRent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Security Deposit</span>
                <span className="font-semibold">
                  {formatCurrency(receiptModal.receipt.financialBreakdown.securityDeposit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Token Advance ({receiptModal.receipt.paymentStatus})</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(receiptModal.receipt.financialBreakdown.tokenAdvancePaid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Platform Fee</span>
                <span className="font-semibold">
                  {formatCurrency(receiptModal.receipt.financialBreakdown.platformFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm">
                <span className="font-bold">Balance Due at Check-in</span>
                <span className="font-black text-brand-blue">
                  {formatCurrency(receiptModal.receipt.financialBreakdown.balanceDueAtCheckIn)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-mono text-slate-400">
                Txn: {receiptModal.receipt.transactionId}
              </span>
              <Button variant="primary" size="sm" icon={Printer} onClick={() => window.print()}>
                Print Receipt
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <CsatFeedbackModal
        isOpen={Boolean(csatTarget)}
        onClose={() => setCsatTarget(null)}
        booking={csatTarget}
        onSubmitted={() => {
          onCsatSubmitted?.();
        }}
      />
    </div>
  );
};

export default BookingsTab;
