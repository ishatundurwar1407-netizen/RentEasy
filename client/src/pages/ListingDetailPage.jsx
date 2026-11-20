import React, { useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  MapPin, Heart, Share2, ShieldCheck, 
  MessageSquare, Phone, ExternalLink, Calendar, 
  Sparkles, CheckCircle2, AlertCircle, ArrowLeft,
  Clock, Users, Home, Layers, ChevronRight
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Badge, VerifiedBadge } from '../components/common/Badge';
import { RatingScore } from '../components/common/Rating';
import { SkeletonCard } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import showToast from '../components/common/Toast';
import ListingGallery from '../components/listings/ListingGallery';
import AmenitiesGrid from '../components/listings/AmenitiesGrid';
import RulesAndPolicies from '../components/listings/RulesAndPolicies';
import NeighborhoodMap from '../components/listings/NeighborhoodMap';
import ReviewsSection from '../components/listings/ReviewsSection';
import BookingDrawer from '../components/bookings/BookingDrawer';
import InquiryModal from '../components/chat/InquiryModal';
import ListingCard from '../components/listings/ListingCard';

const ListingDetailPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isSaved, toggleSavedListing } = useAuth();

  const autoBook = searchParams.get('book') === 'true';
  const autoInquire = searchParams.get('inquire') === 'true';

  const [isBookingDrawerOpen, setIsBookingDrawerOpen] = useState(autoBook);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(autoInquire);

  // Fetch Listing Details from Backend
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await api.get(`/listings/${id}`);
      return res?.data || res;
    },
    staleTime: 1000 * 60 * 3, // 3 minutes
  });

  const listing = data?.listing;
  const nearbyServices = data?.nearbyServices || [];
  const similarListings = data?.similarListings || [];
  const reviews = data?.reviews || [];

  const saved = listing ? isSaved(listing._id) : false;

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: listing?.title || 'RentEasy Property',
        text: `Check out this verified stay near MITAOE on RentEasy: ${listing?.title}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast.success('Listing link copied to clipboard!');
    }
  };

  const handleToggleWishlist = async () => {
    if (!listing) return;
    await toggleSavedListing(listing._id);
  };

  const handleOpenWhatsApp = () => {
    const providerPhone = listing?.provider?.phone || '9876543210';
    const providerName = listing?.provider?.name || 'Property Host';
    const text = encodeURIComponent(
      `Hi ${providerName}, I found your property "${listing.title}" on RentEasy (https://renteasy.in/listings/${listing._id}). I'd like to ask about availability and move-in details.`
    );
    window.open(`https://wa.me/91${providerPhone}?text=${text}`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="h-6 w-64 bg-slate-200 dark:bg-slate-800 rounded-md animate-pulse" />
        <div className="h-10 w-96 bg-slate-200 dark:bg-slate-800 rounded-md animate-pulse" />
        <div className="h-[420px] bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
          <div className="lg:col-span-8 space-y-6">
            <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
            <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          </div>
          <div className="lg:col-span-4 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !listing) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          title="Listing Not Found"
          description="The property you are looking for may have been unlisted, filled, or moved."
          actionText="Explore All Listings"
          onAction={() => navigate('/listings')}
        />
      </div>
    );
  }

  // Scarcity and availability metrics
  const availableUnits = listing.availableUnits !== undefined ? listing.availableUnits : 2;
  const totalUnits = listing.totalUnits || 10;
  const isUrgent = availableUnits > 0 && availableUnits <= 3;
  const isSoldOut = availableUnits === 0;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 pb-24 lg:pb-16">
      {/* ================= BREADCRUMBS & TOP ACTIONS ================= */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-brand-blue flex items-center gap-1">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <Link to="/listings" className="hover:text-brand-blue">
              Listings
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <Link to={`/listings?types=${listing.category}`} className="hover:text-brand-blue capitalize">
              {listing.category}
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="text-slate-800 dark:text-slate-200 font-bold truncate max-w-[200px]">
              {listing.title}
            </span>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
              title="Share Listing"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleToggleWishlist}
              className={`p-2 rounded-xl border transition-colors ${
                saved
                  ? 'border-brand-red bg-red-50 dark:bg-red-950/40 text-brand-red'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title={saved ? 'Remove from Saved' : 'Save Property'}
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-brand-red' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* ================= TITLE & OVERVIEW HEADER ================= */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
              {listing.category}
            </span>

            {listing.genderType && (
              <span className={`text-xs font-bold px-3 py-1 rounded-lg capitalize ${
                listing.genderType === 'girls'
                  ? 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                  : listing.genderType === 'boys'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}>
                {listing.genderType === 'all' ? 'Co-Ed / All Welcome' : `${listing.genderType} Only`}
              </span>
            )}

            {listing.verificationStatus === 'verified' && (
              <VerifiedBadge size="md" />
            )}

            <div className="flex items-center gap-1 ml-auto">
              <RatingScore rating={listing.avgRating || 4.8} size="sm" />
              <span className="text-xs font-medium text-slate-500">
                ({listing.reviewCount || reviews.length || 0} reviews)
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white leading-tight">
            {listing.title}
          </h1>

          <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4 text-brand-blue shrink-0" />
              <span>{listing.address}, {listing.area || 'Alandi'}, Pune</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-brand-blue dark:text-blue-400 font-bold text-xs">
              <span>🎓 {listing.distanceFromCollege ? `${listing.distanceFromCollege} km to MITAOE Gate` : 'Near MITAOE Campus'}</span>
            </span>
          </div>
        </div>

        {/* ================= PHOTO GALLERY ================= */}
        <ListingGallery images={listing.images} title={listing.title} />

        {/* ================= 2-COLUMN MAIN CONTENT & SIDEBAR ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: 7 OF 12 COLS */}
          <div className="lg:col-span-8 space-y-10">
            {/* Live Scarcity & Availability Banner */}
            <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
              isSoldOut
                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/40 text-brand-red'
                : isUrgent
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${
                  isSoldOut
                    ? 'bg-red-100 dark:bg-red-900/40 text-brand-red'
                    : isUrgent
                    ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600'
                    : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600'
                }`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm leading-tight">
                    {isSoldOut
                      ? 'Fully Booked for Current Term'
                      : isUrgent
                      ? `High Demand: Only ${availableUnits} Beds Left!`
                      : 'Vacancies Available for Immediate Move-In'}
                  </h4>
                  <p className="text-xs opacity-80 mt-0.5">
                    {isSoldOut
                      ? 'Join the waitlist to receive instant notifications if vacancies open.'
                      : `Updated live • ${availableUnits} of ${totalUnits} units available`}
                  </p>
                </div>
              </div>

              {!isSoldOut && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsBookingDrawerOpen(true)}
                  className="shrink-0"
                >
                  Reserve Now
                </Button>
              )}
            </div>

            {/* Quick Property Highlights Key-Value Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="p-2 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deposit</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  ₹{Number(listing.deposit || listing.price * 1.5).toLocaleString('en-IN')}
                </p>
                <span className="text-[10px] text-emerald-600 font-semibold block">100% Refundable</span>
              </div>

              <div className="p-2 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Notice Period</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {listing.noticePeriod || '30 Days'}
                </p>
                <span className="text-[10px] text-slate-400 block">Prior written notice</span>
              </div>

              <div className="p-2 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Furnishing</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Fully Furnished
                </p>
                <span className="text-[10px] text-slate-400 block">Bed, desk, wardrobe</span>
              </div>

              <div className="p-2 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Brokerage</span>
                <p className="text-sm font-bold text-emerald-600">
                  ₹0 Zero
                </p>
                <span className="text-[10px] text-emerald-600 font-semibold block">Direct Host Deal</span>
              </div>
            </div>

            {/* Description Section */}
            <div className="space-y-3">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                About this Property
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {listing.description || 
                  `${listing.title} is a premier student accommodation situated in the heart of Alandi, Pune, specifically curated for students of MIT Academy of Engineering (MITAOE) and nearby institutions. Offering modern amenities, round-the-clock safety, homestyle hygienic meals, and zero brokerage.`}
              </p>
            </div>

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Amenities & Facilities Grid */}
            <AmenitiesGrid facilities={listing.facilities} />

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* House Rules & Policies */}
            <RulesAndPolicies listing={listing} />

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Neighborhood & Embedded Leaflet Mini-Map */}
            <NeighborhoodMap listing={listing} nearbyServices={nearbyServices} />

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Reviews Section */}
            <ReviewsSection
              reviews={reviews}
              avgRating={listing.avgRating || 4.8}
              reviewCount={listing.reviewCount || reviews.length}
              listingId={listing._id}
            />
          </div>

          {/* RIGHT COLUMN: 5 OF 12 COLS (STICKY SIDEBAR) */}
          <div className="lg:col-span-4 sticky top-24 space-y-6">
            {/* Booking Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-6">
              {/* Price Display */}
              <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Monthly Rent</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">
                      ₹{listing.price?.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      /{listing.priceUnit || 'month'}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md">
                    Zero Brokerage
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">Direct Landlord Agreement</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isSoldOut}
                  onClick={() => setIsBookingDrawerOpen(true)}
                  className="shadow-md shadow-blue-600/20"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  <span>{isSoldOut ? 'Sold Out' : 'Book Now (Token ₹1,000)'}</span>
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => setIsInquiryModalOpen(true)}
                    className="text-xs"
                  >
                    <MessageSquare className="w-4 h-4 mr-1 text-brand-blue" />
                    <span>Chat Host</span>
                  </Button>

                  <Button
                    variant="outline"
                    fullWidth
                    onClick={handleOpenWhatsApp}
                    className="text-xs text-emerald-600 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    <span>WhatsApp</span>
                  </Button>
                </div>
              </div>

              {/* Provider Info Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-900/40 text-brand-blue flex items-center justify-center font-black text-sm">
                    {listing.provider?.name?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      {listing.provider?.name || 'Verified Property Host'}
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      Verified Host • Alandi Desk
                    </p>
                    <span className="text-[10px] font-semibold text-emerald-600">
                      ⚡ Replies within 15 mins
                    </span>
                  </div>
                </div>

                {listing.provider?.phone && (
                  <a
                    href={`tel:${listing.provider.phone}`}
                    className="p-2.5 rounded-full bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-xs hover:text-brand-blue"
                    title="Call Host"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>

              {/* RentEasy Student Security Guarantee */}
              <div className="space-y-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                  <span><strong>Physical Verification:</strong> Property physically inspected by RentEasy campus staff.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                  <span><strong>Escrow Protection:</strong> Token advance held safely until room key handover.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                  <span><strong>Transparent Terms:</strong> No surprise maintenance charges or hidden deductions.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= SIMILAR LISTINGS CAROUSEL ================= */}
        {similarListings.length > 0 && (
          <div className="pt-10 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  Similar Student Stays in Alandi
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Other verified options within comparable budget & distance
                </p>
              </div>
              <Link
                to={`/listings?types=${listing.category}`}
                className="text-xs font-bold text-brand-blue hover:underline"
              >
                View all in {listing.category} →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarListings.map((simListing) => (
                <ListingCard
                  key={simListing._id}
                  listing={simListing}
                  showCompare={false}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= MOBILE STICKY BOTTOM BOOKING BAR ================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3.5 px-5 flex items-center justify-between shadow-2xl">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly Rent</span>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              ₹{listing.price?.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500">/{listing.priceUnit || 'mo'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsInquiryModalOpen(true)}
          >
            <MessageSquare className="w-4 h-4" />
          </Button>

          <Button
            variant="primary"
            size="sm"
            disabled={isSoldOut}
            onClick={() => setIsBookingDrawerOpen(true)}
          >
            <span>{isSoldOut ? 'Sold Out' : 'Reserve Bed'}</span>
          </Button>
        </div>
      </div>

      {/* ================= BOOKING DRAWER & INQUIRY MODALS ================= */}
      <BookingDrawer
        isOpen={isBookingDrawerOpen}
        onClose={() => setIsBookingDrawerOpen(false)}
        listing={listing}
      />

      <InquiryModal
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
        listing={listing}
      />
    </div>
  );
};

export default ListingDetailPage;
