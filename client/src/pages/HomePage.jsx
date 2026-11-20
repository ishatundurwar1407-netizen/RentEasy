import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Building2, Home, Utensils, Shirt, Bus, HeartPulse, 
  Sparkles, ShieldCheck, CheckCircle2, Search, ArrowRight, 
  MapPin, IndianRupee, Star, ChevronLeft, ChevronRight,
  Shield, Check, Users, Clock, Award, PhoneCall, MessageSquare, 
  Zap, Heart, ArrowUpRight, Bed
} from 'lucide-react';
import api from '../services/api';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge, VerifiedBadge } from '../components/common/Badge';
import Rating from '../components/common/Rating';
import Skeleton, { SkeletonCard } from '../components/common/Skeleton';
import ListingCard from '../components/listings/ListingCard';

// 8 Core Category Tiles
const categories = [
  { 
    id: 'pg', 
    name: 'PGs & Coliving', 
    count: '120+ Verified Beds', 
    icon: Home, 
    color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
    description: 'Single, double & triple sharing with meals & WiFi'
  },
  { 
    id: 'hostel', 
    name: 'Student Hostels', 
    count: '45+ Hostels', 
    icon: Building2, 
    color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    description: 'Boys & girls hostels with warden & security'
  },
  { 
    id: 'flat', 
    name: 'Rooms & Flats', 
    count: '30+ 1RK / 1BHK', 
    icon: Sparkles, 
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
    description: 'Independent student rooms with zero broker fees'
  },
  { 
    id: 'mess', 
    name: 'Messes & Tiffins', 
    count: '25+ Daily Messes', 
    icon: Utensils, 
    color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/60 dark:text-orange-400',
    description: 'Monthly unlimited veg & non-veg thali plans'
  },
  { 
    id: 'laundry', 
    name: 'Laundry Services', 
    count: 'Doorstep Pickup', 
    icon: Shirt, 
    color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-400',
    description: 'Kilo wash, steam iron & same-day express return'
  },
  { 
    id: 'transport', 
    name: 'Campus Shuttles', 
    count: 'Direct MITAOE Auto', 
    icon: Bus, 
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    description: 'Fixed-fare college commutes & shared auto routes'
  },
  { 
    id: 'healthcare', 
    name: 'Clinics & Meds', 
    count: '24/7 Support', 
    icon: HeartPulse, 
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    description: 'Nearby general physicians & medical pharmacies'
  },
  { 
    id: 'other', 
    name: 'Daily Essentials', 
    count: 'Campus Needs', 
    icon: ShieldCheck, 
    color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-400',
    description: 'Printing, project Xerox, drinking water & supplies'
  }
];

// Fallback popular listings if API is waiting for seed
const fallbackPopularListings = [
  {
    _id: 'seed-pg-1',
    title: 'Sai Krupa Boys Deluxe PG',
    category: 'pg',
    price: 6500,
    priceUnit: 'per_month',
    deposit: 5000,
    address: 'Survey 14, Kelgaon Road, Alandi, Pune',
    area: 'Kelgaon Road',
    distanceFromCollege: 0.3,
    avgRating: 4.9,
    reviewCount: 22,
    availableUnits: 2,
    genderType: 'boys',
    facilities: ['wifi', 'meals', 'ac', 'parking', 'cctv'],
    verificationStatus: 'verified',
    images: ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80']
  },
  {
    _id: 'seed-pg-2',
    title: 'Radha Krishna Girls Executive PG',
    category: 'pg',
    price: 5800,
    priceUnit: 'per_month',
    deposit: 5000,
    address: 'Near Indrayani River Ghat, Alandi, Pune',
    area: 'Indrayani Ghat',
    distanceFromCollege: 0.5,
    avgRating: 4.8,
    reviewCount: 16,
    availableUnits: 3,
    genderType: 'girls',
    facilities: ['wifi', 'meals', 'cctv', 'laundry', 'security'],
    verificationStatus: 'verified',
    images: ['https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80']
  },
  {
    _id: 'seed-mess-1',
    title: 'Annapurna Student Mess & Tiffin Center',
    category: 'mess',
    price: 2800,
    priceUnit: 'per_month',
    deposit: 0,
    address: 'Markal Road, Near MITAOE Main Gate, Alandi',
    area: 'Markal Road',
    distanceFromCollege: 0.2,
    avgRating: 4.9,
    reviewCount: 38,
    availableUnits: 15,
    genderType: 'all',
    facilities: ['meals', 'cctv'],
    verificationStatus: 'verified',
    images: ['https://images.unsplash.com/photo-1613292443284-8d10ef9383fe?auto=format&fit=crop&w=800&q=80']
  },
  {
    _id: 'seed-flat-1',
    title: 'Shree Venkatesh 1BHK Student Flat',
    category: 'flat',
    price: 11000,
    priceUnit: 'per_month',
    deposit: 15000,
    address: 'Wadmukhwadi, Alandi Road, Pune',
    area: 'Wadmukhwadi',
    distanceFromCollege: 2.1,
    avgRating: 4.7,
    reviewCount: 9,
    availableUnits: 1,
    genderType: 'all',
    facilities: ['wifi', 'parking', 'water-purifier'],
    verificationStatus: 'verified',
    images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80']
  }
];

const studentTestimonials = [
  {
    name: 'Aditya Kulkarni',
    role: 'B.Tech CS, 2nd Year (MITAOE)',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    quote: 'Found a clean, verified PG just 300 meters from MITAOE Gate #2 within 2 hours of landing in Pune. Zero brokerage saved me at least ₹4,000!',
    rating: 5,
    badge: 'Verified Stay'
  },
  {
    name: 'Sneha Patil',
    role: 'B.Tech E&TC, 3rd Year (MITAOE)',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    quote: 'The mess ratings and stay-verified reviews are 100% genuine. Subscribed to Annapurna Mess and the food is hygienic and feels like home.',
    rating: 5,
    badge: 'Verified Resident'
  },
  {
    name: 'Rohan Deshpande',
    role: 'Mechanical Engg, 1st Year',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    quote: 'As a newcomer to Alandi from Nagpur, RentEasy gave my parents complete peace of mind with live room availability and token advance escrow.',
    rating: 5,
    badge: 'Verified Stay'
  }
];

const HomePage = () => {
  const navigate = useNavigate();

  // Search State
  const [selectedLocation, setSelectedLocation] = useState('Near MITAOE Campus, Alandi');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBudget, setSelectedBudget] = useState('');
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Fetch live verified & popular listings from API
  const { data: listingsData, isLoading: isListingsLoading } = useQuery({
    queryKey: ['popular-listings'],
    queryFn: async () => {
      try {
        const res = await api.get('/listings?sort=popularity&limit=8');
        return res?.data?.listings || [];
      } catch (err) {
        return fallbackPopularListings;
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  const popularListings = (listingsData && listingsData.length > 0) ? listingsData : fallbackPopularListings;

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedLocation) params.append('location', selectedLocation);
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedBudget) {
      if (selectedBudget === '4000') {
        params.append('maxPrice', '4000');
      } else if (selectedBudget === '7000') {
        params.append('minPrice', '4000');
        params.append('maxPrice', '7000');
      } else if (selectedBudget === '12000') {
        params.append('minPrice', '7000');
        params.append('maxPrice', '12000');
      } else if (selectedBudget === '12000+') {
        params.append('minPrice', '12000');
      }
    }
    navigate(`/listings?${params.toString()}`);
  };

  const handleNextSlide = () => {
    setCarouselIndex((prev) => (prev + 1 >= popularListings.length ? 0 : prev + 1));
  };

  const handlePrevSlide = () => {
    setCarouselIndex((prev) => (prev - 1 < 0 ? popularListings.length - 1 : prev - 1));
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      
      {/* ======================================================== */}
      {/* SECTION 2: HERO SECTION WITH CAMPUS OVERLAY & SEARCH CARD */}
      {/* ======================================================== */}
      <section className="relative min-h-[580px] sm:min-h-[640px] flex flex-col items-center justify-center overflow-hidden bg-slate-900 text-white py-14 sm:py-24 w-full">
        {/* Background Campus Photo with Gradient Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-30 transform scale-105 transition-transform duration-1000"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1920&q=80')`
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-blue-950/80 via-slate-900/85 to-slate-950" />

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          
          {/* Trust Pill */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 backdrop-blur-md text-blue-200 text-[11px] sm:text-xs font-bold border border-blue-400/30 shadow-xs max-w-[95%]">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-orange shrink-0" />
            <span className="truncate">Near MITAOE Campus, Alandi (Pune)</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-black tracking-tight max-w-4xl mx-auto leading-tight break-words">
            Find Your Perfect Stay & Essential Services <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-orange-400">in One Place.</span>
          </h1>

          {/* Subheading */}
          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Zero brokerage. Verified student hostels, PGs, hygienic messes, and laundry around Alandi with real-time vacancies and genuine student reviews.
          </p>

          {/* Floating Search Card */}
          <div className="w-full max-w-4xl mx-auto mt-6 sm:mt-8 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-3 sm:p-4 rounded-3xl shadow-soft-xl border border-slate-200 dark:border-slate-800">
            <form onSubmit={handleHeroSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              
              {/* Location Select */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 text-left">
                <MapPin className="w-4 h-4 text-brand-blue shrink-0" />
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Location
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-semibold focus:outline-none truncate dark:text-white"
                  >
                    <option value="Near MITAOE Campus, Alandi">Near MITAOE (Alandi)</option>
                    <option value="Kelgaon Road">Kelgaon Road</option>
                    <option value="Markal Road">Markal Road</option>
                    <option value="Alandi Bus Stand">Alandi Bus Stand</option>
                    <option value="Indrayani Ghat">Indrayani Ghat</option>
                    <option value="Dighi / Charholi">Charholi / Dighi</option>
                  </select>
                </div>
              </div>

              {/* Category Select */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 text-left">
                <Home className="w-4 h-4 text-brand-orange shrink-0" />
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Service Type
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-semibold focus:outline-none dark:text-white truncate"
                  >
                    <option value="">All Services</option>
                    <option value="pg">PGs & Coliving</option>
                    <option value="hostel">Student Hostels</option>
                    <option value="flat">1RK / 1BHK Flats</option>
                    <option value="mess">Messes & Tiffins</option>
                    <option value="laundry">Laundry Services</option>
                    <option value="transport">Daily Commute / Auto</option>
                    <option value="healthcare">Healthcare & Meds</option>
                  </select>
                </div>
              </div>

              {/* Budget Select */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 text-left">
                <IndianRupee className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Monthly Budget
                  </label>
                  <select
                    value={selectedBudget}
                    onChange={(e) => setSelectedBudget(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-semibold focus:outline-none dark:text-white truncate"
                  >
                    <option value="">Any Budget</option>
                    <option value="4000">Under ₹4,000 / mo</option>
                    <option value="7000">₹4,000 – ₹7,000 / mo</option>
                    <option value="12000">₹7,000 – ₹12,000 / mo</option>
                    <option value="12000+">Above ₹12,000 / mo</option>
                  </select>
                </div>
              </div>

              {/* Search Submit Button */}
              <button
                type="submit"
                className="w-full bg-brand-orange hover:bg-brand-orangeHover text-white font-bold py-3.5 px-6 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <Search className="w-4 h-4" />
                <span>Search Now</span>
              </button>

            </form>
          </div>

          {/* Quick Filter Shortcuts */}
          <div className="flex items-center justify-center gap-2 flex-wrap pt-2 text-xs">
            <span className="text-slate-400 font-medium hidden sm:inline">Popular shortcuts:</span>
            {[
              { label: '🔥 < 500m to MITAOE', link: '/listings?maxDistance=0.5&lat=18.6756&lng=73.8912' },
              { label: '👩 Girls PGs Only', link: '/listings?category=pg&genderType=girls' },
              { label: '👨 Boys Hostels', link: '/listings?category=hostel&genderType=boys' },
              { label: '🍱 Messes Under ₹3k', link: '/listings?category=mess&maxPrice=3000' },
              { label: '⚡ Verified Stays', link: '/listings?verifiedOnly=true' },
            ].map((chip) => (
              <Link
                key={chip.label}
                to={chip.link}
                className="px-3 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white border border-slate-700/80 transition-colors"
              >
                {chip.label}
              </Link>
            ))}
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 3: INTERACTIVE 8-CATEGORY TILE GRID               */}
      {/* ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-brand-blue font-bold text-xs uppercase tracking-wider mb-1">
              <Zap className="w-4 h-4" />
              <span>Campus Ecosystem</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Explore by Category
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Everything an engineering student needs within walking distance of campus
            </p>
          </div>

          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-blue hover:text-brand-blueHover transition-colors"
          >
            <span>View All Listings</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.id}
                to={`/listings?category=${cat.id}`}
                className="group p-5 sm:p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue/50 dark:hover:border-blue-500/50 shadow-xs hover:shadow-soft-lg transition-all duration-300 flex flex-col justify-between hover:-translate-y-1.5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${cat.color} group-hover:scale-110 transition-transform duration-300 shadow-2xs`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 group-hover:text-brand-blue transition-colors">
                    {cat.count}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors text-base flex items-center justify-between">
                    <span>{cat.name}</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-brand-blue group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 4: POPULAR LISTINGS CAROUSEL                      */}
      {/* ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-brand-orange font-bold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Campus Verified Stays</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Popular Listings Near MITAOE
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Handpicked PGs, hostels, and student messes with high ratings and ready vacancies
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Previous listings"
              className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Next listings"
              className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isListingsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularListings.slice(0, 4).map((listing) => (
              <ListingCard key={listing._id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* ======================================================== */}
      {/* SECTION 5: "WHY RENTEASY" TRUST SECTION                   */}
      {/* ======================================================== */}
      <section className="bg-slate-50 dark:bg-slate-900/60 py-16 sm:py-20 border-y border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge variant="verified" size="lg" className="mx-auto">
              Student Trust First
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Why Students & Parents Choose RentEasy
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300">
              Moving to a new college campus shouldn't mean dealing with predatory brokers, hidden fees, or misleading room photos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            
            {/* Trust Pillar 1 */}
            <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-brand-blue flex items-center justify-center font-bold text-lg">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Physically Verified Stays
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every listed PG and hostel is personally visited by our campus team. We audit room sizes, hygiene, water supply, and security.
              </p>
            </Card>

            {/* Trust Pillar 2 */}
            <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 flex items-center justify-center font-bold text-lg">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                100% Genuine Reviews
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Only students with a verified booking or stay can submit ratings and upload unfiltered photos. Zero fake owner reviews.
              </p>
            </Card>

            {/* Trust Pillar 3 */}
            <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 flex items-center justify-center font-bold text-lg">
                <IndianRupee className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Transparent Pricing
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Zero brokerage fees. Transparent security deposit policies and fixed token advance payments with clear refund guarantees.
              </p>
            </Card>

            {/* Trust Pillar 4 */}
            <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/80 text-brand-orange flex items-center justify-center font-bold text-lg">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                All-in-One Ecosystem
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                One app for student life: find your room, subscribe to daily mess meals, schedule doorstep laundry, and find college shuttles.
              </p>
            </Card>

          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 6: HOW IT WORKS (3 STEPS)                         */}
      {/* ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            Effortless Onboarding
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            How RentEasy Works in 3 Steps
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            From search to move-in day in under 24 hours
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          
          {/* Step 1 */}
          <div className="relative p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-brand-blue text-white font-black text-lg flex items-center justify-center shadow-md">
              1
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Search & Filter
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Filter by walking distance to MITAOE, gender preference, budget slider, WiFi, AC, meals, and verified badges.
            </p>
          </div>

          {/* Step 2 */}
          <div className="relative p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-brand-orange text-white font-black text-lg flex items-center justify-center shadow-md">
              2
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Chat or Schedule Tour
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Message the property host directly via in-app chat or 1-click WhatsApp to schedule a physical room inspection.
            </p>
          </div>

          {/* Step 3 */}
          <div className="relative p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shadow-md">
              3
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Book with Token Advance
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Lock your room or meal plan securely with an advance token payment. Receive instant digital confirmation and move in.
            </p>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 7: TESTIMONIALS & STATS COUNTER                   */}
      {/* ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Live Campus Stats Bar */}
        <div className="bg-gradient-to-r from-brand-blue to-blue-900 text-white rounded-3xl p-8 sm:p-12 shadow-soft-xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center divide-y lg:divide-y-0 lg:divide-x divide-blue-400/20">
            <div className="space-y-1 pt-3 lg:pt-0">
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black">30+</span>
              <p className="text-xs sm:text-sm text-blue-200 font-medium">Verified Alandi Listings</p>
            </div>
            <div className="space-y-1 pt-3 lg:pt-0">
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black">500+</span>
              <p className="text-xs sm:text-sm text-blue-200 font-medium">Happy University Students</p>
            </div>
            <div className="space-y-1 pt-3 lg:pt-0">
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black">₹0</span>
              <p className="text-xs sm:text-sm text-blue-200 font-medium">Brokerage Paid By Students</p>
            </div>
            <div className="space-y-1 pt-3 lg:pt-0">
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black">4.8 ★</span>
              <p className="text-xs sm:text-sm text-blue-200 font-medium">Average Student Rating</p>
            </div>
          </div>
        </div>

        {/* Student Testimonials Grid */}
        <div className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Loved by MITAOE Students
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Real reviews from real students living in Alandi
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {studentTestimonials.map((t, index) => (
              <Card key={index} className="p-6 flex flex-col justify-between space-y-4 border border-slate-200 dark:border-slate-800">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Rating value={t.rating} showBadge={false} size="sm" />
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                      {t.badge}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">
                    "{t.quote}"
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {t.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.role}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

      </section>

      {/* ======================================================== */}
      {/* SECTION 8: CTA FOR PROPERTY & SERVICE PROVIDERS           */}
      {/* ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-8 sm:p-12 lg:p-16 border border-slate-800 shadow-soft-xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-xs font-bold border border-brand-orange/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>For Property Owners & Service Providers</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black leading-tight">
              Own a PG, Hostel, Mess or Service in Alandi?
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Reach over 5,000+ students from MITAOE and nearby colleges with zero upfront listing fees. Manage vacancies, bookings, and verified inquiries in one dashboard.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
              <Link
                to="/provider/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all active:scale-95"
              >
                <span>List Your Property Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/provider/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors"
              >
                <span>Learn How Verification Works</span>
              </Link>
            </div>

          </div>

          {/* Decorative Icon Background */}
          <Building2 className="absolute -bottom-10 -right-10 w-72 h-72 text-slate-800/40 pointer-events-none transform -rotate-12" />
        </div>
      </section>

    </div>
  );
};

export default HomePage;
