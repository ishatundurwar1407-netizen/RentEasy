import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  MapPin, Heart, Share2, ShieldCheck, 
  MessageSquare, Phone, ExternalLink, Calendar, 
  Sparkles, CheckCircle2, AlertCircle, ArrowLeft,
  Clock, Users, Home, Layers, ChevronRight, Zap,
  Wifi, HelpCircle
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Badge, VerifiedBadge } from '../components/common/Badge';
import { Rating, RatingStars, RatingScore } from '../components/common/Rating';
import { SkeletonCard } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import showToast from '../components/common/Toast';
import ListingGallery from '../components/listings/ListingGallery';
import AmenitiesGrid from '../components/listings/AmenitiesGrid';
import RulesAndPolicies from '../components/listings/RulesAndPolicies';
import NeighborhoodMap from '../components/listings/NeighborhoodMap';
import ReviewsSection from '../components/listings/ReviewsSection';
import BookingDrawer from '../components/bookings/BookingDrawer';
import ChatModal from '../components/chat/ChatModal';
import ListingCard from '../components/listings/ListingCard';

const ListingDetailPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isSaved, toggleSavedListing } = useAuth();

  const autoBook = searchParams.get('book') === 'true';
  const autoInquire = searchParams.get('inquire') === 'true';

  const [isBookingDrawerOpen, setIsBookingDrawerOpen] = useState(autoBook);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(autoInquire);

  // Sidebar Booking Customization State
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateStr = tomorrow.toISOString().split('T')[0];

  const [sidebarCheckInDate, setSidebarCheckInDate] = useState(minDateStr);
  const [sidebarDuration, setSidebarDuration] = useState(6);

  // Real-time live inventory override state (from Socket.io)
  const [liveAvailableUnits, setLiveAvailableUnits] = useState(null);
  const [liveTotalUnits, setLiveTotalUnits] = useState(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  // Fetch Listing Details from Backend
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await api.get(`/listings/${id}`);
      return res?.data || res;
    },
    staleTime: 1000 * 60 * 3,
  });

  const listing = data?.listing;
  const nearbyServices = data?.nearbyServices || [];
  const similarListings = data?.similarListings || [];
  const reviews = data?.reviews || [];

  const saved = listing ? isSaved(listing._id) : false;
  const isProviderOwner = Boolean(
    user && listing && listing.provider && (listing.provider._id === user._id || listing.provider === user._id)
  );

  // Available units calculation (with real-time Socket.io fallback)
  const availableUnits = liveAvailableUnits !== null 
    ? liveAvailableUnits 
    : (listing?.availableUnits !== undefined ? listing.availableUnits : 2);

  const totalUnits = liveTotalUnits !== null 
    ? liveTotalUnits 
    : (listing?.totalUnits || 10);

  const isUrgent = availableUnits > 0 && availableUnits <= 3;
  const isSoldOut = availableUnits === 0;

  // Real-time Socket.io Listener for Live Availability
  useEffect(() => {
    if (!listing?._id) return;

    const socket = getSocket();
    setIsLiveConnected(socket.connected);

    const handleConnect = () => setIsLiveConnected(true);
    const handleDisconnect = () => setIsLiveConnected(false);

    // Join specific room for this listing
    socket.emit('join_listing', `listing_${listing._id}`);

    const handleAvailabilityUpdate = (payload) => {
      if (payload?.listingId === listing._id) {
        setLiveAvailableUnits(payload.availableUnits);
        if (payload.totalUnits) setLiveTotalUnits(payload.totalUnits);

        showToast.info(
          `⚡ Live Update: Availability changed to ${payload.availableUnits} units left (${payload.badge})`
        );

        // Invalidate React Query cache in background
        queryClient.invalidateQueries({ queryKey: ['listing', id] });
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('availability_updated', handleAvailabilityUpdate);
    socket.on('room_availability', handleAvailabilityUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('availability_updated', handleAvailabilityUpdate);
      socket.off('room_availability', handleAvailabilityUpdate);
    };
  }, [listing?._id, id, queryClient]);

  // SEO: Update Meta Tags and Page Title dynamically
  useEffect(() => {
    if (!listing) return;

    const pageTitle = `${listing.title} | RentEasy - Verified Student Housing near MITAOE, Alandi`;
    document.title = pageTitle;

    // Set Meta Description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = listing.description?.slice(0, 160) || 
      `Find verified student accommodation at ${listing.title} in Alandi, Pune near MITAOE. ₹${listing.price}/mo with zero brokerage.`;

    // OpenGraph Tags
    const setOgTag = (property, content) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    setOgTag('og:title', pageTitle);
    setOgTag('og:description', metaDesc.content);
    setOgTag('og:image', listing.images?.[0] || '');
    setOgTag('og:url', window.location.href);
    setOgTag('og:type', 'website');
  }, [listing]);

  // JSON-LD Structured Data Schema.org
  const jsonLdData = useMemo(() => {
    if (!listing) return null;

    const coords = listing.location?.coordinates || [73.8912, 18.6756];

    return {
      '@context': 'https://schema.org',
      '@type': 'LodgingBusiness',
      name: listing.title,
      description: listing.description,
      image: listing.images || [],
      address: {
        '@type': 'PostalAddress',
        streetAddress: listing.address,
        addressLocality: listing.area || 'Alandi',
        addressRegion: 'Maharashtra',
        postalCode: '412105',
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: coords[1],
        longitude: coords[0],
      },
      priceRange: `₹${listing.price?.toLocaleString('en-IN')} / month`,
      telephone: listing.provider?.phone || '+91-9876543210',
      amenityFeature: (listing.facilities || []).map((fac) => ({
        '@type': 'LocationFeatureSpecification',
        name: fac,
        value: true,
      })),
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: listing.avgRating || 4.8,
        reviewCount: listing.reviewCount || reviews.length || 1,
        bestRating: 5,
        worstRating: 1,
      },
      offers: {
        '@type': 'Offer',
        price: listing.price,
        priceCurrency: 'INR',
        availability: availableUnits > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
        validFrom: new Date().toISOString().split('T')[0],
      },
    };
  }, [listing, availableUnits, reviews.length]);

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
      `Hi ${providerName}, I found your property "${listing.title}" on RentEasy (https://renteasy.in/listings/${listing._id}). I would like to inquire about availability and book a room visit.`
    );
    window.open(`https://wa.me/91${providerPhone}?text=${text}`, '_blank');
  };

  // Pricing calculations for sticky card
  const monthlyRent = Number(listing?.price) || 5500;
  const deposit = Number(listing?.deposit) || Math.round(monthlyRent * 1.5);
  const platformFee = 35;
  const tokenAdvance = 1000;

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

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 pb-24 lg:pb-16">
      {/* JSON-LD Structured Data for Search Engine Crawlers (escaped against script breakout XSS) */}
      {jsonLdData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdData).replace(/</g, '\\u003c'),
          }}
        />
      )}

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
            {/* Live Socket Connection Indicator */}
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              <span className={`w-2 h-2 rounded-full ${isLiveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{isLiveConnected ? 'Live Socket Sync' : 'Real-time Ready'}</span>
            </span>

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
              <div className="group relative">
                <VerifiedBadge size="md" />
                <div className="absolute left-0 top-full mt-1.5 w-64 p-2.5 bg-slate-900 text-white text-xs rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
                  <p className="font-bold text-blue-400">RentEasy Verified Badge</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Property ownership deeds, utility bills, and physical campus inspection verified by RentEasy staff.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              <RatingScore rating={listing.avgRating || 4.8} size="sm" />
              <a href="#reviews" className="text-xs font-medium text-slate-500 hover:text-brand-blue underline">
                ({listing.reviewCount || reviews.length || 0} reviews)
              </a>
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

        {/* ================= PHOTO GALLERY WITH LIGHTBOX ================= */}
        <ListingGallery images={listing.images} title={listing.title} />

        {/* ================= 2-COLUMN MAIN CONTENT & SIDEBAR ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: 7 OF 12 COLS */}
          <div className="lg:col-span-8 space-y-10">
            {/* Live Scarcity & Availability Banner (Socket.io Connected) */}
            <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
              isSoldOut
                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/40 text-brand-red'
                : isUrgent
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300'
            }`}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className={`p-2.5 rounded-xl ${
                    isSoldOut
                      ? 'bg-red-100 dark:bg-red-900/40 text-brand-red'
                      : isUrgent
                      ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600'
                      : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600'
                  }`}>
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-black text-sm sm:text-base leading-tight">
                        {isSoldOut
                          ? 'Fully Booked for Current Term'
                          : isUrgent
                          ? `High Demand: Only ${availableUnits} Beds Left!`
                          : 'Vacancies Available for Immediate Move-In'}
                      </h4>
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                    </div>
                    <p className="text-xs opacity-85 mt-0.5">
                      {isSoldOut
                        ? 'Join the waitlist to receive instant notifications if vacancies open.'
                        : `Live Socket.io Synced • ${availableUnits} of ${totalUnits} units available`}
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
                    Reserve Bed
                  </Button>
                )}
              </div>
            </div>

            {/* Quick Property Highlights Key-Value Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="p-2 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deposit</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  ₹{deposit.toLocaleString('en-IN')}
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

            {/* Neighborhood & Embedded Leaflet Mini-Map with Distance Calculation */}
            <NeighborhoodMap listing={listing} nearbyServices={nearbyServices} />

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Reviews Section with Stay-Verified Gate */}
            <ReviewsSection
              reviews={reviews}
              avgRating={listing.avgRating || 4.8}
              reviewCount={listing.reviewCount || reviews.length}
              listingId={listing._id}
              isProviderOwner={isProviderOwner}
            />
          </div>

          {/* RIGHT COLUMN: 5 OF 12 COLS (STICKY SIDEBAR BOOKING CARD) */}
          <div className="lg:col-span-4 sticky top-24 space-y-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-6">
              {/* Rent Header */}
              <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Monthly Rent</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">
                      ₹{monthlyRent.toLocaleString('en-IN')}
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

              {/* Direct Booking Customizers */}
              <div className="space-y-4">
                {/* Date Picker */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Expected Move-in Date
                  </label>
                  <input
                    type="date"
                    min={minDateStr}
                    value={sidebarCheckInDate}
                    onChange={(e) => setSidebarCheckInDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold focus:ring-2 focus:ring-brand-blue focus:outline-hidden"
                  />
                </div>

                {/* Duration Pills */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Stay Duration
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 3, 6, 11].map((mo) => (
                      <button
                        key={mo}
                        type="button"
                        onClick={() => setSidebarDuration(mo)}
                        className={`py-1.5 text-center rounded-lg text-xs font-bold border transition-all ${
                          sidebarDuration === mo
                            ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {mo === 11 ? 'Acad Yr' : `${mo} mo`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transparent Price Breakdown */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Base Rent ({sidebarDuration} mo):</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      ₹{(monthlyRent * sidebarDuration).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Refundable Deposit:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      ₹{deposit.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>RentEasy Escrow Fee:</span>
                    <span className="font-bold text-emerald-600">
                      ₹{platformFee} (100% Protected)
                    </span>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between font-bold text-slate-900 dark:text-white">
                    <span>Token Advance to Lock:</span>
                    <span className="text-brand-blue font-black text-sm">
                      ₹{tokenAdvance.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isSoldOut}
                  onClick={() => setIsBookingDrawerOpen(true)}
                  className="shadow-md shadow-blue-600/20"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  <span>{isSoldOut ? 'Sold Out' : `Book Now (Token ₹${tokenAdvance})`}</span>
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => setIsInquiryModalOpen(true)}
                    className="text-xs"
                  >
                    <MessageSquare className="w-4 h-4 mr-1 text-brand-blue" />
                    <span>Contact Owner</span>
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

              {/* Provider Info Mini Card */}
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

              {/* Student Security Checklist */}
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
                  <span><strong>Zero Brokerage:</strong> Transparent pricing with no hidden charges.</span>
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

      {/* ================= MOBILE STICKY BOTTOM RESERVATION BAR ================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3.5 px-5 flex items-center justify-between shadow-2xl">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly Rent</span>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              ₹{monthlyRent.toLocaleString('en-IN')}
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

      {/* ================= MODALS & DRAWERS ================= */}
      <BookingDrawer
        isOpen={isBookingDrawerOpen}
        onClose={() => setIsBookingDrawerOpen(false)}
        listing={listing}
      />

      <ChatModal
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
        listing={listing}
      />
    </div>
  );
};

export default ListingDetailPage;
