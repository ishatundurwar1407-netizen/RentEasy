const mongoose = require('mongoose');
const SupportTicket = require('../models/SupportTicket');
const Feedback = require('../models/Feedback');
const Booking = require('../models/Booking');
const ContactMessage = require('../models/ContactMessage');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

const FAQS = [
  {
    id: 'faq-1',
    category: 'Booking & Token',
    question: 'How does the ₹1,000 token advance work on RentEasy?',
    answer:
      'When you reserve a PG, hostel, or flat, you pay a refundable ₹1,000 token advance through RentEasy (Razorpay) only after the host approves your request. The remaining rent and deposit are paid directly at check-in, and the token is adjusted against your first month’s rent.',
  },
  {
    id: 'faq-2',
    category: 'Booking & Token',
    question: 'Is there any brokerage fee for MITAOE students?',
    answer:
      'Zero brokerage! RentEasy connects students directly with property and service owners around Alandi, Pune. A small transparent platform convenience fee (shown upfront in the booking breakdown) is included in the token.',
  },
  {
    id: 'faq-3',
    category: 'Deposits & Refunds',
    question: 'What is the refund policy if I cancel a booking?',
    answer:
      'Cancellations made before host approval incur zero charge. If you cancel after paying the token advance and at least 48 hours before your move-in date, your token refund is initiated automatically and units are restored immediately.',
  },
  {
    id: 'faq-4',
    category: 'Deposits & Refunds',
    question: 'How much security deposit do Alandi PGs typically ask for?',
    answer:
      'Most PGs and hostels near MITAOE charge 1 month’s rent as a refundable security deposit, while 1RK/1BHK flats may ask for 2 months. Always confirm the notice period (usually 30 days) on the listing detail page before moving in.',
  },
  {
    id: 'faq-5',
    category: 'Verification & Safety',
    question: 'What does the blue "RentEasy Verified" badge mean?',
    answer:
      'A blue Verified badge means our team has reviewed the owner’s ID proof, property/utility documents, and basic amenity claims. We also audit reported listings and only allow stay-verified students to leave reviews.',
  },
  {
    id: 'faq-6',
    category: 'Verification & Safety',
    question: 'Who can post reviews on RentEasy?',
    answer:
      'Only students with a completed booking on RentEasy can submit a review for that stay. This prevents fake reviews and ensures honest feedback on cleanliness, Wi-Fi speed, mess food, and safety.',
  },
  {
    id: 'faq-7',
    category: 'Services',
    question: 'Can I find messes, laundry, and campus shuttles on RentEasy?',
    answer:
      'Yes! Visit the Services page (/services) to filter messes/tiffins, doorstep laundry, campus shuttles, clinics, and daily essentials using the same map and filters as housing listings.',
  },
  {
    id: 'faq-8',
    category: 'For Owners',
    question: 'How do property or service owners list on RentEasy?',
    answer:
      'Create a Provider account and open your Host Dashboard (/provider). The Free plan includes 1 active listing; Basic (₹499/mo) unlocks 5 listings + featured boost; Premium (₹999/mo) gives unlimited featured listings and analytics.',
  },
  {
    id: 'faq-9',
    category: 'Account',
    question: 'How do I report a dispute or misleading listing?',
    answer:
      'Submit a support ticket right here in the Help Center under "Owner Dispute" or "Verification", or click the floating WhatsApp support button for urgent help near MITAOE campus.',
  },
  {
    id: 'faq-10',
    category: 'Booking & Token',
    question: 'Why am I asked for a CSAT rating after my booking is completed?',
    answer:
      'Your quick 1–5 star rating and "Did photos match reality?" confirmation helps us keep Alandi listings accurate and penalize misleading photos or poor service.',
  },
];

const TICKET_CATEGORIES = [
  'booking_issue',
  'deposit_refund',
  'owner_dispute',
  'verification',
  'technical',
  'other',
];
const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

/**
 * @desc    Searchable FAQs
 * @route   GET /api/v1/support/faqs
 * @access  Public
 */
const getFaqs = asyncHandler(async (req, res) => {
  const { q = '', category = 'all' } = req.query;
  const query = q.trim().toLowerCase();

  const filtered = FAQS.filter((faq) => {
    const matchCategory = category === 'all' || faq.category.toLowerCase() === category.toLowerCase();
    const matchQuery =
      !query ||
      faq.question.toLowerCase().includes(query) ||
      faq.answer.toLowerCase().includes(query) ||
      faq.category.toLowerCase().includes(query);
    return matchCategory && matchQuery;
  });

  const categories = [...new Set(FAQS.map((f) => f.category))];
  return ApiResponse.success(res, { faqs: filtered, categories }, 'FAQs retrieved successfully.');
});

/**
 * @desc    Create a support ticket (student/provider/admin)
 * @route   POST /api/v1/support/tickets
 * @access  Private
 */
const createTicket = asyncHandler(async (req, res, next) => {
  const {
    subject,
    message,
    category = 'booking_issue',
    priority = 'medium',
  } = req.body;

  if (!subject || subject.trim().length < 5) {
    return next(new ApiError(400, 'Subject must be at least 5 characters long.'));
  }
  if (!message || message.trim().length < 15) {
    return next(new ApiError(400, 'Please describe your issue in at least 15 characters.'));
  }

  const validCategory = TICKET_CATEGORIES.includes(category) ? category : 'other';
  const validPriority = TICKET_PRIORITIES.includes(priority) ? priority : 'medium';

  const ticket = await SupportTicket.create({
    user: req.user._id,
    subject: subject.trim().slice(0, 150),
    message: message.trim().slice(0, 2000),
    category: validCategory,
    priority: validPriority,
    status: 'open',
  });

  return ApiResponse.created(
    res,
    { ticket },
    `Support ticket ${ticket.ticketId} created. Our team will respond shortly.`
  );
});

/**
 * @desc    Get authenticated user's support tickets
 * @route   GET /api/v1/support/tickets/my
 * @access  Private
 */
const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  const summary = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
  };

  return ApiResponse.success(
    res,
    { tickets, summary },
    'Your support tickets retrieved successfully.'
  );
});

/**
 * @desc    Get completed bookings eligible for post-booking CSAT rating
 * @route   GET /api/v1/support/csat/eligible
 * @access  Private
 */
const getEligibleCsatBookings = asyncHandler(async (req, res) => {
  const [completedBookings, existingFeedback] = await Promise.all([
    Booking.find({ student: req.user._id, status: 'completed' })
      .sort({ updatedAt: -1 })
      .populate('listing', 'title category area images price priceUnit')
      .lean(),
    Feedback.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'booking',
        select: 'bookingCode listing checkInDate',
        populate: { path: 'listing', select: 'title area' },
      })
      .lean(),
  ]);

  const ratedBookingIds = new Set(
    existingFeedback
      .filter((f) => f.booking)
      .map((f) => (f.booking._id || f.booking).toString())
  );

  const pendingBookings = completedBookings.filter(
    (b) => !ratedBookingIds.has(b._id.toString())
  );

  return ApiResponse.success(
    res,
    {
      pendingBookings,
      ratedBookingIds: [...ratedBookingIds],
      feedbackHistory: existingFeedback,
    },
    'CSAT eligibility retrieved.'
  );
});

/**
 * @desc    Submit post-booking CSAT or general platform feedback
 * @route   POST /api/v1/support/feedback
 * @access  Private
 */
const submitFeedback = asyncHandler(async (req, res, next) => {
  const {
    bookingId = null,
    feedbackType = bookingId ? 'csat' : 'general',
    score,
    photosMatchedReality = true,
    comments = '',
    category = 'booking_experience',
  } = req.body;

  const numericScore = Number(score);
  if (!Number.isFinite(numericScore) || numericScore < 1 || numericScore > 5) {
    return next(new ApiError(400, 'Please select a star rating between 1 and 5.'));
  }

  let linkedBooking = null;
  if (feedbackType === 'csat' || bookingId) {
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return next(new ApiError(400, 'A valid completed booking ID is required for CSAT rating.'));
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return next(new ApiError(404, 'Booking not found.'));
    }
    if (booking.student.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'You can only rate your own bookings.'));
    }
    if (booking.status !== 'completed') {
      return next(new ApiError(400, 'CSAT ratings are available after a booking is completed.'));
    }

    const duplicate = await Feedback.findOne({ booking: bookingId, user: req.user._id });
    if (duplicate) {
      return next(new ApiError(409, 'You have already submitted a rating for this booking.'));
    }
    linkedBooking = booking._id;
  }

  const allowedCategories = [
    'housing_quality',
    'owner_behavior',
    'booking_experience',
    'mess_food',
    'other',
  ];

  const feedback = await Feedback.create({
    booking: linkedBooking,
    user: req.user._id,
    feedbackType: linkedBooking ? 'csat' : 'general',
    score: Math.round(numericScore),
    photosMatchedReality: Boolean(photosMatchedReality),
    comments: String(comments || '').trim().slice(0, 1000),
    category: allowedCategories.includes(category) ? category : 'other',
  });

  return ApiResponse.created(
    res,
    { feedback },
    'Thank you for your feedback! It helps us improve RentEasy.'
  );
});

/**
 * @desc    Submit public contact inquiry from /contact
 * @route   POST /api/v1/support/contact
 * @access  Public
 */
const submitContactMessage = asyncHandler(async (req, res, next) => {
  const { name, email, phone = '', topic = 'general', subject, message } = req.body;

  if (!name || name.trim().length < 2) {
    return next(new ApiError(400, 'Please enter your name.'));
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return next(new ApiError(400, 'Please enter a valid email address.'));
  }
  if (!subject || subject.trim().length < 4) {
    return next(new ApiError(400, 'Please enter a subject.'));
  }
  if (!message || message.trim().length < 10) {
    return next(new ApiError(400, 'Message must be at least 10 characters long.'));
  }

  const allowedTopics = ['general', 'housing', 'provider', 'partnership', 'safety'];
  const inquiry = await ContactMessage.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: String(phone || '').trim(),
    topic: allowedTopics.includes(topic) ? topic : 'general',
    subject: subject.trim().slice(0, 150),
    message: message.trim().slice(0, 2000),
  });

  return ApiResponse.created(
    res,
    { inquiryId: inquiry._id, status: inquiry.status },
    'Message received! Our Alandi campus desk will reply within 24 hours.'
  );
});

module.exports = {
  getFaqs,
  createTicket,
  getMyTickets,
  getEligibleCsatBookings,
  submitFeedback,
  submitContactMessage,
};
