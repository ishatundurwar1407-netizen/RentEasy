import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Calendar,
  Clock,
  ShieldCheck,
  CreditCard,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Printer,
  Building2,
  Info,
  QrCode,
  DollarSign,
  ChevronRight,
} from 'lucide-react';
import { Button } from '../common/Button';
import showToast from '../common/Toast';
import { useAuth } from '../../context/AuthContext';
import bookingService from '../../services/bookingService';
import { getSocket } from '../../services/socket';

const BookingDrawer = ({ isOpen, onClose, listing = {} }) => {
  const { user, isAuthenticated } = useAuth();
  const socket = getSocket();

  // Form State
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateStr = tomorrow.toISOString().split('T')[0];

  const [checkInDate, setCheckInDate] = useState(minDateStr);
  const [durationMonths, setDurationMonths] = useState(6);
  const [occupancy, setOccupancy] = useState(
    listing.genderType === 'girls'
      ? 'Girls Sharing'
      : listing.genderType === 'boys'
      ? 'Boys Sharing'
      : 'Standard Bed'
  );
  const [notes, setNotes] = useState('');

  // Workflow State: 'form' | 'timeline' | 'mock_pay' | 'receipt'
  const [currentStep, setCurrentStep] = useState('form');
  const [booking, setBooking] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const monthlyRent = Number(listing.price) || 5500;
  const deposit = Number(listing.deposit) || Math.round(monthlyRent * 1.5);
  const tokenAdvance = 1000;
  const commission = 35; // Platform fee
  const balanceDueAtMoveIn = Math.max(0, monthlyRent + deposit - tokenAdvance);

  // Listen for real-time booking status change
  useEffect(() => {
    if (!booking?._id) return;

    const handleNotification = (notif) => {
      if (notif.type === 'booking_approved') {
        showToast.success('Host approved your request! Ready for token advance payment.');
        setBooking((prev) => (prev ? { ...prev, status: 'approved' } : prev));
      } else if (notif.type === 'booking_paid') {
        showToast.success('Token advance payment confirmed! Room is reserved.');
        setBooking((prev) => (prev ? { ...prev, status: 'paid' } : prev));
      }
    };

    socket.on('new_notification', handleNotification);
    return () => {
      socket.off('new_notification', handleNotification);
    };
  }, [booking?._id]);

  if (!isOpen) return null;

  // Step 1: Submit Booking Request
  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      showToast.error('Please sign in or register to reserve a room.');
      return;
    }

    if (user?.role === 'provider') {
      showToast.error('Service providers cannot book listings. Use a student account.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await bookingService.createBooking({
        listingId: listing._id,
        checkInDate,
        duration: Number(durationMonths),
        tokenAmount: tokenAdvance,
        notes: `${occupancy} - ${notes}`,
      });

      const newBooking = res.booking;
      setBooking(newBooking);
      setCurrentStep('timeline');
      showToast.success('Reservation request submitted to host!');
    } catch (err) {
      showToast.error(err.message || 'Failed to submit booking request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Open Mock Payment Dialog
  const handleInitiatePayment = async () => {
    try {
      setIsPaying(true);
      const res = await bookingService.createPaymentOrder(booking._id);
      setCurrentStep('mock_pay');
    } catch (err) {
      showToast.error(err.message || 'Payment initiation failed.');
    } finally {
      setIsPaying(false);
    }
  };

  // Step 3: Execute Mock / Razorpay Payment
  const handleConfirmMockPayment = async () => {
    try {
      setIsPaying(true);
      const mockPaymentId = `pay_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

      const res = await bookingService.verifyPayment(booking._id, {
        razorpayOrderId: booking.paymentDetails?.razorpayOrderId || `order_mock_${Date.now()}`,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: 'sig_mock_verified',
        isMock: true,
      });

      setBooking(res.booking);
      showToast.success('Payment verified! Bed reserved and locked.');

      // Load official receipt
      const receiptRes = await bookingService.getBookingReceipt(booking._id);
      setReceiptData(receiptRes.receipt);
      setCurrentStep('receipt');
    } catch (err) {
      showToast.error(err.message || 'Payment verification failed.');
    } finally {
      setIsPaying(false);
    }
  };

  // View Receipt
  const handleViewReceipt = async () => {
    try {
      const res = await bookingService.getBookingReceipt(booking._id);
      setReceiptData(res.receipt);
      setCurrentStep('receipt');
    } catch (err) {
      showToast.error('Failed to load receipt.');
    }
  };

  // Host quick simulated approval (for convenient demo evaluation)
  const handleSimulateHostApproval = async () => {
    try {
      setIsSubmitting(true);
      const res = await bookingService.updateBookingStatus(booking._id, 'approved');
      setBooking(res.booking);
      showToast.success('Host approved reservation request! Proceed to pay token advance.');
    } catch (err) {
      showToast.error(err.message || 'Approval simulation error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col justify-between overflow-y-auto"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-orange" />
              <span>Token Bed Escrow</span>
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1">
              {listing.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* ================= STEP 1: INITIAL BOOKING FORM ================= */}
          {currentStep === 'form' && (
            <form onSubmit={handleSubmitRequest} className="space-y-5">
              {/* Check-In Date */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Anticipated Check-In Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="date"
                    min={minDateStr}
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                  />
                </div>
              </div>

              {/* Stay Duration */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Stay Duration (Months)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 3, 6, 11].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMonths(m)}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                        durationMonths === m
                          ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-blue'
                      }`}
                    >
                      {m} {m === 1 ? 'Month' : 'Months'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Occupancy Preference */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Bed & Occupancy Type
                </label>
                <select
                  value={occupancy}
                  onChange={(e) => setOccupancy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                >
                  <option value="Single Room (Private)">Single Room (Private)</option>
                  <option value="2-Sharing Room">2-Sharing Room</option>
                  <option value="3-Sharing Room">3-Sharing Room</option>
                  <option value="Standard Student Bed">Standard Student Bed</option>
                </select>
              </div>

              {/* Special Requests / Notes */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Special Notes for Host (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Need study desk, ground floor preferred"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                />
              </div>

              {/* Financial Price Breakdown Card */}
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs uppercase tracking-wide">
                  Transparent Price Breakdown
                </span>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Monthly Rent:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ₹{monthlyRent.toLocaleString('en-IN')}/mo
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Refundable Security Deposit:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ₹{deposit.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>RentEasy Platform Fee:</span>
                  <span className="font-semibold text-emerald-600">₹{commission} (Waived / Included)</span>
                </div>

                <div className="pt-2 border-t border-blue-200/60 dark:border-blue-800/60 flex justify-between font-bold text-sm">
                  <span className="text-brand-blue">Token Advance Due Today:</span>
                  <span className="text-brand-blue">₹{tokenAdvance}</span>
                </div>

                <p className="text-[10px] text-slate-500 pt-1">
                  * Token advance is deducted from your 1st month rent. Balance of ₹{balanceDueAtMoveIn.toLocaleString('en-IN')} payable at check-in.
                </p>
              </div>

              {/* Cancellation Policy Badge */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  <strong>RentEasy Guarantee:</strong> 100% full refund on cancellation if requested within 24 hours of booking or up to 48 hours prior to move-in.
                </span>
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                isLoading={isSubmitting}
                className="py-3 shadow-md shadow-blue-600/20"
              >
                Request Reservation (₹{tokenAdvance} Token)
              </Button>
            </form>
          )}

          {/* ================= STEP 2: BOOKING STATUS TIMELINE ================= */}
          {currentStep === 'timeline' && booking && (
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-brand-blue text-xs font-bold rounded-full uppercase tracking-wider">
                  Booking #{booking.bookingCode}
                </span>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  Reservation Lifecycle
                </h4>
                <p className="text-xs text-slate-500">
                  Track the real-time progress of your bed reservation.
                </p>
              </div>

              {/* Timeline Stepper */}
              <div className="space-y-4 pl-3">
                {/* 1. Request Submitted */}
                <div className="flex items-start gap-3 relative">
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs">
                    ✓
                  </div>
                  <div className="border-l-2 border-emerald-500 absolute left-3.5 top-7 bottom-0 w-0.5 h-10 -z-0" />
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      Request Submitted
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      Transmitted to host {listing.provider?.name || 'Property Owner'}
                    </p>
                  </div>
                </div>

                {/* 2. Host Approval */}
                <div className="flex items-start gap-3 relative pt-4">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs ${
                      booking.status === 'approved' || booking.status === 'paid' || booking.status === 'completed'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-amber-500 text-white animate-pulse'
                    }`}
                  >
                    {booking.status === 'approved' || booking.status === 'paid' || booking.status === 'completed' ? '✓' : '2'}
                  </div>
                  <div
                    className={`border-l-2 absolute left-3.5 top-11 bottom-0 w-0.5 h-10 -z-0 ${
                      booking.status === 'paid' || booking.status === 'completed'
                        ? 'border-emerald-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      Host Approval
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      {booking.status === 'requested'
                        ? 'Awaiting host verification of bed vacancies...'
                        : 'Host approved your stay! Vacancy reserved.'}
                    </p>
                  </div>
                </div>

                {/* 3. Token Advance Payment */}
                <div className="flex items-start gap-3 relative pt-4">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs ${
                      booking.status === 'paid' || booking.status === 'completed'
                        ? 'bg-emerald-500 text-white'
                        : booking.status === 'approved'
                        ? 'bg-brand-blue text-white animate-bounce'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                    }`}
                  >
                    {booking.status === 'paid' || booking.status === 'completed' ? '✓' : '3'}
                  </div>
                  <div
                    className={`border-l-2 absolute left-3.5 top-11 bottom-0 w-0.5 h-10 -z-0 ${
                      booking.status === 'completed' ? 'border-emerald-500' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      Pay Token Advance (₹{tokenAdvance})
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      {booking.status === 'paid' || booking.status === 'completed'
                        ? 'Token advance received & escrow locked.'
                        : 'Pay advance via Razorpay / Test Gateway to secure booking.'}
                    </p>
                  </div>
                </div>

                {/* 4. Confirmed & Bed Secured */}
                <div className="flex items-start gap-3 relative pt-4">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs ${
                      booking.status === 'paid' || booking.status === 'completed'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                    }`}
                  >
                    {booking.status === 'paid' || booking.status === 'completed' ? '✓' : '4'}
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      Confirmed & Move-In Ready
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      Official booking receipt unlocked.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons based on status */}
              <div className="pt-4 space-y-3">
                {booking.status === 'requested' && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Host has been notified via real-time alert and email.
                    </p>
                    <button
                      type="button"
                      onClick={handleSimulateHostApproval}
                      disabled={isSubmitting}
                      className="text-xs font-bold text-brand-orange hover:text-brand-orangeHover bg-orange-50 dark:bg-orange-950/40 px-3 py-1.5 rounded-xl border border-orange-200 dark:border-orange-800 transition-all inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>[Test Helper] Simulate Host Approval</span>
                    </button>
                  </div>
                )}

                {booking.status === 'approved' && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleInitiatePayment}
                    isLoading={isPaying}
                    className="py-3 shadow-md shadow-blue-600/20"
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    <span>Pay ₹{tokenAdvance} Token Advance</span>
                  </Button>
                )}

                {(booking.status === 'paid' || booking.status === 'completed') && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleViewReceipt}
                    className="py-3 shadow-md shadow-blue-600/20"
                  >
                    <Printer className="w-4 h-4 mr-2" />
                    <span>View & Print Official Receipt</span>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 3: MOCK RAZORPAY PAYMENT MODAL ================= */}
          {currentStep === 'mock_pay' && (
            <div className="space-y-5 py-2">
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-mono text-[10px] font-bold">
                  MOCK PAYMENT MODE ACTIVE
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Razorpay Payment Gateway (Test Mode)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Simulating secure token payment escrow without requiring real card credentials.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Merchant:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">RentEasy Technologies</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Booking Reference:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{booking?.bookingCode}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Property:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">{listing.title}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Platform Commission:</span>
                  <span className="font-semibold text-emerald-600">₹{commission} (Recorded)</span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-sm">
                  <span>Total Payable:</span>
                  <span className="text-emerald-600">₹{tokenAdvance}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleConfirmMockPayment}
                  isLoading={isPaying}
                  className="py-3 bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  <span>Simulate Successful Payment (₹{tokenAdvance})</span>
                </Button>

                <Button
                  variant="ghost"
                  fullWidth
                  onClick={() => setCurrentStep('timeline')}
                  className="text-xs"
                >
                  Back to Status Timeline
                </Button>
              </div>
            </div>
          )}

          {/* ================= STEP 4: PRINTABLE BOOKING RECEIPT ================= */}
          {currentStep === 'receipt' && receiptData && (
            <div className="space-y-5 py-2">
              <div
                id="printable-receipt"
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 shadow-soft text-slate-900 dark:text-white space-y-4 text-xs"
              >
                {/* Receipt Brand Banner */}
                <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Rent<span className="text-brand-orange">Easy</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">Official Bed Reservation Voucher</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-xs text-brand-blue block">
                      {receiptData.receiptNumber}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">
                      ● {receiptData.status}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Student:</span>
                    <p className="font-bold">{receiptData.student?.name}</p>
                    <p className="text-slate-500">{receiptData.student?.phone}</p>
                    <p className="text-slate-400 text-[10px]">{receiptData.student?.college}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Host / Provider:</span>
                    <p className="font-bold">{receiptData.host?.name}</p>
                    <p className="text-slate-500">{receiptData.host?.phone}</p>
                  </div>
                </div>

                {/* Property Stay */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-[11px] space-y-1">
                  <p className="font-bold text-brand-blue">{receiptData.property?.title}</p>
                  <p className="text-slate-500">{receiptData.property?.address}</p>
                  <div className="flex justify-between pt-1 text-[10px] text-slate-400">
                    <span>Move-in: {new Date(receiptData.stayDetails?.checkInDate).toLocaleDateString()}</span>
                    <span>Duration: {receiptData.stayDetails?.durationMonths} Months</span>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="space-y-1.5 pt-1 text-[11px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Token Advance Paid:</span>
                    <span className="font-bold text-emerald-600">
                      ₹{receiptData.financialBreakdown?.tokenAdvancePaid}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Transaction ID:</span>
                    <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                      {receiptData.transactionId}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Platform Commission:</span>
                    <span className="text-slate-600 dark:text-slate-300">
                      ₹{receiptData.financialBreakdown?.platformFee}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-xs">
                    <span>Balance Due on Move-In:</span>
                    <span className="text-brand-blue">
                      ₹{receiptData.financialBreakdown?.balanceDueAtCheckIn?.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Stamp */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1 text-emerald-600 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Authentic Escrow</span>
                  </div>
                  <span>RentEasy &bull; MITAOE Alandi</span>
                </div>
              </div>

              {/* Print Actions */}
              <div className="flex gap-2">
                <Button variant="primary" fullWidth onClick={handlePrint} className="py-2.5 text-xs">
                  <Printer className="w-4 h-4 mr-2" />
                  <span>Print Voucher (PDF)</span>
                </Button>
                <Button variant="outline" onClick={() => setCurrentStep('timeline')} className="py-2.5 text-xs">
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default BookingDrawer;
