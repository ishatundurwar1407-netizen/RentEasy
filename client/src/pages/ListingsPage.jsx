import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Search, SlidersHorizontal, Map, Grid, 
  MapPin, X, ArrowUpDown, ShieldCheck, 
  ChevronLeft, ChevronRight, Layers, RefreshCw,
  Utensils, Shirt, Bus, HeartPulse, ShoppingBag, Sparkles
} from 'lucide-react';
import api from '../services/api';
import ListingCard from '../components/listings/ListingCard';
import FilterSidebar from '../components/listings/FilterSidebar';
import MapView from '../components/listings/MapView';
import CompareDrawer from '../components/listings/CompareDrawer';
import { SkeletonCard } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import showToast from '../components/common/Toast';

const MITAOE_COORDS = { lat: 18.6756, lng: 73.8912 };

const DEFAULT_LOCATIONS = new Set([
  '',
  'all',
  'all areas',
  'all alandi areas',
  'near mitaoe campus, alandi',
  'near mitaoe campus',
  'near mitaoe (alandi)',
]);

const isDefaultCampusLocation = (loc) =>
  DEFAULT_LOCATIONS.has((loc || '').trim().toLowerCase());

const isNearMitaoeLocation = (loc) => {
  const normalized = (loc || '').trim().toLowerCase();
  return [
    'near mitaoe campus, alandi',
    'near mitaoe campus',
    'near mitaoe (alandi)',
  ].includes(normalized);
};

const SERVICE_CATEGORIES = ['mess', 'laundry', 'transport', 'healthcare', 'other'];

const SERVICE_TABS = [
  { id: 'all', label: 'All Services', icon: Sparkles },
  { id: 'mess', label: 'Mess & Tiffins', icon: Utensils },
  { id: 'laundry', label: 'Laundry', icon: Shirt },
  { id: 'transport', label: 'Transport', icon: Bus },
  { id: 'healthcare', label: 'Healthcare', icon: HeartPulse },
  { id: 'other', label: 'Daily Needs', icon: ShoppingBag },
];

const ListingsPage = ({ mode = 'listings' }) => {
  const isServicesMode = mode === 'services';
  const [searchParams, setSearchParams] = useSearchParams();

  // URL-Synced Filter States
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const typesParam = useMemo(() => {
    const raw = searchParams.get('types')
      ? searchParams.get('types').split(',').map((t) => t.trim()).filter(Boolean)
      : categoryParam
      ? categoryParam.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
    if (isServicesMode) {
      return raw.filter((t) => SERVICE_CATEGORIES.includes(t));
    }
    return raw;
  }, [searchParams, categoryParam, isServicesMode]);
  const locationParam = searchParams.get('location') || 'All Alandi Areas';
  const minPriceParam = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : (isServicesMode ? 0 : 2000);
  const maxPriceParam = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : 50000;
  const facilitiesParam = searchParams.get('facilities') ? searchParams.get('facilities').split(',') : [];
  const genderTypeParam = searchParams.get('genderType') || '';
  const maxDistanceRaw = searchParams.get('maxDistance');
  const maxDistanceParam = maxDistanceRaw ? Number(maxDistanceRaw) : 15;
  const verifiedOnlyParam = searchParams.get('verifiedOnly') === 'true';
  const availableOnlyParam = searchParams.get('availableOnly') === 'true';
  const minRatingParam = searchParams.get('minRating') || '';
  const explicitSortParam = searchParams.get('sort');
  const sortParam = explicitSortParam || (isNearMitaoeLocation(locationParam) ? 'nearest' : 'popularity');
  const pageParam = searchParams.get('page') ? Number(searchParams.get('page')) : 1;

  // Local UI States
  const [searchInput, setSearchInput] = useState(queryParam);
  const [viewMode, setViewMode] = useState('split'); // 'list' | 'split' | 'map'
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [hoveredListingId, setHoveredListingId] = useState(null);

  // Compare Feature State (up to 3 listings)
  const [comparedListings, setComparedListings] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  // Debounced Search Input Sync
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== queryParam) {
        updateQueryParam('q', searchInput.trim());
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync back if URL changes externally
  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  // Central URL Params Updater
  const updateQueryParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
      newParams.delete(key);
    } else if (Array.isArray(value)) {
      newParams.set(key, value.join(','));
    } else {
      newParams.set(key, String(value));
    }
    // Reset to page 1 on filter changes
    if (key !== 'page') {
      newParams.set('page', '1');
    }
    setSearchParams(newParams);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
    showToast.info('All filters have been reset.');
  };

  const handleSearchArea = (lat, lng) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('lat', lat.toFixed(5));
    newParams.set('lng', lng.toFixed(5));
    newParams.set('page', '1');
    setSearchParams(newParams);
    showToast.info('Updated listings around map area.');
  };

  // Build API Query Parameters
  const apiParams = useMemo(() => {
    const params = new URLSearchParams();
    if (queryParam) params.append('q', queryParam);
    if (locationParam && !isDefaultCampusLocation(locationParam)) {
      params.append('location', locationParam);
    } else if (isNearMitaoeLocation(locationParam)) {
      params.append('location', locationParam);
    }
    if (typesParam.length === 1) {
      params.append('category', typesParam[0]);
    } else if (typesParam.length > 1) {
      params.append('types', typesParam.join(','));
    } else if (isServicesMode) {
      params.append('types', SERVICE_CATEGORIES.join(','));
    }
    if (minPriceParam > (isServicesMode ? 0 : 2000)) params.append('minPrice', String(minPriceParam));
    if (maxPriceParam < 50000) params.append('maxPrice', String(maxPriceParam));
    if (facilitiesParam.length > 0) params.append('facilities', facilitiesParam.join(','));
    if (genderTypeParam) params.append('genderType', genderTypeParam);
    if (verifiedOnlyParam) params.append('verifiedOnly', 'true');
    if (availableOnlyParam) params.append('availableOnly', 'true');
    if (minRatingParam) params.append('minRating', minRatingParam);
    
    // Proximity Spatial Search around MITAOE
    params.append('lat', String(MITAOE_COORDS.lat));
    params.append('lng', String(MITAOE_COORDS.lng));
    // Only constrain radius when user explicitly set maxDistance or no specific area is selected
    if (maxDistanceRaw) {
      params.append('maxDistance', String(maxDistanceParam));
    } else if (isDefaultCampusLocation(locationParam)) {
      params.append('maxDistance', String(maxDistanceParam));
    }

    params.append('sort', sortParam);
    params.append('page', String(pageParam));
    params.append('limit', '12');

    return params.toString();
  }, [
    queryParam, locationParam, typesParam, minPriceParam, maxPriceParam, 
    facilitiesParam, genderTypeParam, verifiedOnlyParam, 
    availableOnlyParam, minRatingParam, maxDistanceRaw, maxDistanceParam, 
    sortParam, pageParam, isServicesMode
  ]);

  // Query Backend Listings API
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['listings', apiParams],
    queryFn: async () => {
      const res = await api.get(`/listings?${apiParams}`);
      return res?.data || { listings: [], pagination: { total: 0, pages: 1 } };
    },
    staleTime: 1000 * 60 * 2,
  });

  const listings = data?.listings || [];
  const total = data?.pagination?.total ?? data?.total ?? listings.length;
  const totalPages = data?.pagination?.pages ?? data?.totalPages ?? (Math.ceil(total / 12) || 1);

  // Toggle Compare Handler (max 3)
  const handleCompareToggle = (listing) => {
    const exists = comparedListings.some((l) => l._id === listing._id);
    if (exists) {
      setComparedListings((prev) => prev.filter((l) => l._id !== listing._id));
    } else {
      if (comparedListings.length >= 3) {
        showToast.error('You can compare a maximum of 3 properties at once.');
        return;
      }
      setComparedListings((prev) => [...prev, listing]);
      showToast.success(`Added "${listing.title}" to compare.`);
    }
  };

  // Active Filter Badges Generator
  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (queryParam) {
      chips.push({ key: 'q', label: `Search: "${queryParam}"`, remove: () => updateQueryParam('q', '') });
    }
    if (locationParam && !isDefaultCampusLocation(locationParam)) {
      chips.push({ key: 'location', label: `Location: ${locationParam}`, remove: () => updateQueryParam('location', '') });
    }
    if (typesParam.length > 0) {
      typesParam.forEach((t) => {
        chips.push({
          key: `type-${t}`,
          label: `Type: ${t.toUpperCase()}`,
          remove: () => updateQueryParam('types', typesParam.filter((item) => item !== t)),
        });
      });
    }
    if (minPriceParam > (isServicesMode ? 0 : 2000) || maxPriceParam < 50000) {
      chips.push({
        key: 'price',
        label: `₹${minPriceParam.toLocaleString()} – ₹${maxPriceParam.toLocaleString()}`,
        remove: () => {
          updateQueryParam('minPrice', '');
          updateQueryParam('maxPrice', '');
        },
      });
    }
    if (genderTypeParam) {
      chips.push({ key: 'gender', label: `Gender: ${genderTypeParam}`, remove: () => updateQueryParam('genderType', '') });
    }
    if (facilitiesParam.length > 0) {
      facilitiesParam.forEach((f) => {
        chips.push({
          key: `fac-${f}`,
          label: f.replace('-', ' '),
          remove: () => updateQueryParam('facilities', facilitiesParam.filter((item) => item !== f)),
        });
      });
    }
    if (verifiedOnlyParam) {
      chips.push({ key: 'verified', label: 'Verified Only', remove: () => updateQueryParam('verifiedOnly', '') });
    }
    if (availableOnlyParam) {
      chips.push({ key: 'available', label: 'Vacancies Only', remove: () => updateQueryParam('availableOnly', '') });
    }
    if (minRatingParam) {
      chips.push({ key: 'rating', label: `Rating ≥ ${minRatingParam}★`, remove: () => updateQueryParam('minRating', '') });
    }
    return chips;
  }, [queryParam, locationParam, typesParam, minPriceParam, maxPriceParam, genderTypeParam, facilitiesParam, verifiedOnlyParam, availableOnlyParam, minRatingParam]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      
      {/* ======================================================== */}
      {/* 1. TOP HEADER & QUICK CONTROLS BAR                       */}
      {/* ======================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Breadcrumb & Title */}
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-brand-blue uppercase tracking-wider mb-1">
              <MapPin className="w-3.5 h-3.5 text-brand-orange" />
              <span>Alandi & Pune Campus Area (Near MITAOE)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {isServicesMode
                ? 'Essential Campus Services'
                : 'Student Housing & Essential Services'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Showing <span className="font-bold text-slate-900 dark:text-white">{total}</span>{' '}
              {isServicesMode
                ? 'verified messes, laundry, transport, healthcare & daily needs partners'
                : 'verified stays & local partners'}
            </p>
          </div>

          {/* Right Action Switchers */}
          <div className="flex items-center gap-2.5 flex-wrap">
            
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold shadow-xs"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterChips.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-brand-orange text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFilterChips.length}
                </span>
              )}
            </button>

            {/* View Mode Toggle (List / Split / Map) */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-white dark:bg-slate-900 text-brand-blue shadow-xs' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
                title="List View Only"
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grid</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`hidden md:flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'split' 
                    ? 'bg-white dark:bg-slate-900 text-brand-blue shadow-xs' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
                title="Split Map & Grid View"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Split Map</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'map' 
                    ? 'bg-white dark:bg-slate-900 text-brand-blue shadow-xs' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
                title="Full Map View"
              >
                <Map className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>

            {/* Sort Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortParam}
                onChange={(e) => updateQueryParam('sort', e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="popularity">Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating_desc">Highest Rated</option>
                <option value="nearest">Nearest to MITAOE</option>
                <option value="newest">Newest First</option>
              </select>
            </div>

          </div>

        </div>

        {/* Service Category Quick Tabs (Services Page only) */}
        {isServicesMode && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {SERVICE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected =
                tab.id === 'all'
                  ? typesParam.length === 0
                  : typesParam.length === 1 && typesParam[0] === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('category');
                    if (tab.id === 'all') {
                      next.delete('types');
                    } else {
                      next.set('types', tab.id);
                    }
                    next.set('page', '1');
                    setSearchParams(next);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all shrink-0 ${
                    isSelected
                      ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-blue/50 hover:text-brand-blue'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search Bar & Active Filter Chips */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title, location or amenity (e.g. Boys PG, AC, Veg Mess)..."
              className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {activeFilterChips.length > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-bold text-brand-orange hover:underline shrink-0"
            >
              Clear All ({activeFilterChips.length})
            </button>
          )}
        </div>

        {/* Active Filter Tags */}
        {activeFilterChips.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-brand-blue dark:text-blue-300 text-xs font-semibold"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.remove}
                  aria-label={`Remove filter ${chip.label}`}
                  className="hover:text-red-600 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 2. MAIN LAYOUT: SIDEBAR + RESULTS / MAP                   */}
      {/* ======================================================== */}
      <div className="flex gap-6 lg:gap-8 items-start relative">
        
        {/* Desktop Sticky Sidebar Filter */}
        <aside className="hidden lg:block w-72 shrink-0 sticky top-24 max-h-[calc(100vh-120px)]">
          <FilterSidebar
            filters={{
              types: typesParam,
              location: locationParam,
              minPrice: minPriceParam,
              maxPrice: maxPriceParam,
              facilities: facilitiesParam,
              genderType: genderTypeParam,
              maxDistance: maxDistanceParam,
              verifiedOnly: verifiedOnlyParam,
              availableOnly: availableOnlyParam,
              minRating: minRatingParam,
            }}
            onFilterChange={updateQueryParam}
            onResetFilters={resetAllFilters}
            totalResults={total}
            allowedTypes={isServicesMode ? SERVICE_CATEGORIES : null}
            showGenderFilter={!isServicesMode}
          />
        </aside>

        {/* Results Area */}
        <div className="flex-1 min-w-0 space-y-6">
          
          {/* VIEW MODE: FULL MAP */}
          {viewMode === 'map' ? (
            <div className="h-[700px] w-full relative">
              <MapView
                listings={listings}
                hoveredListingId={hoveredListingId}
                onListingHover={setHoveredListingId}
                onSearchArea={handleSearchArea}
                className="h-full"
              />
            </div>
          ) : viewMode === 'split' ? (
            /* VIEW MODE: SPLIT GRID + MAP */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              
              {/* Listings Grid (7 cols) */}
              <div className="xl:col-span-7 space-y-6">
                {isLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </div>
                ) : listings.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {listings.map((listing) => (
                      <ListingCard
                        key={listing._id}
                        listing={listing}
                        isCompared={comparedListings.some((l) => l._id === listing._id)}
                        onCompareToggle={handleCompareToggle}
                        onMouseEnter={() => setHoveredListingId(listing._id)}
                        onMouseLeave={() => setHoveredListingId(null)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No matching student housing found"
                    description="Try adjusting your budget or facilities filters to see more results around MITAOE campus."
                    actionLabel="Reset Filters"
                    onAction={resetAllFilters}
                  />
                )}
              </div>

              {/* Sticky Map Beside Grid (5 cols) */}
              <div className="hidden xl:block xl:col-span-5 sticky top-24 h-[calc(100vh-120px)]">
                <MapView
                  listings={listings}
                  hoveredListingId={hoveredListingId}
                  onListingHover={setHoveredListingId}
                  onSearchArea={handleSearchArea}
                  className="h-full"
                />
              </div>

            </div>
          ) : (
            /* VIEW MODE: PURE GRID (3 or 4 cols) */
            <div className="space-y-6">
              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : listings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {listings.map((listing) => (
                    <ListingCard
                      key={listing._id}
                      listing={listing}
                      isCompared={comparedListings.some((l) => l._id === listing._id)}
                      onCompareToggle={handleCompareToggle}
                      onMouseEnter={() => setHoveredListingId(listing._id)}
                      onMouseLeave={() => setHoveredListingId(null)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No matching student housing found"
                  description="Try adjusting your budget or facilities filters to see more results around MITAOE campus."
                  actionLabel="Reset Filters"
                  onAction={resetAllFilters}
                />
              )}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Page <span className="font-bold text-slate-900 dark:text-white">{pageParam}</span> of {totalPages}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pageParam <= 1}
                  onClick={() => updateQueryParam('page', pageParam - 1)}
                  icon={ChevronLeft}
                >
                  Previous
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={pageParam >= totalPages}
                  onClick={() => updateQueryParam('page', pageParam + 1)}
                  icon={ChevronRight}
                  iconPosition="right"
                >
                  Next
                </Button>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ======================================================== */}
      {/* 3. MOBILE FILTER SLIDE-OVER DRAWER                       */}
      {/* ======================================================== */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileFilterOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          {/* Slide-over Drawer */}
          <div className="relative w-full max-w-xs bg-white dark:bg-slate-900 ml-auto h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            <FilterSidebar
              filters={{
                types: typesParam,
                location: locationParam,
                minPrice: minPriceParam,
                maxPrice: maxPriceParam,
                facilities: facilitiesParam,
                genderType: genderTypeParam,
                maxDistance: maxDistanceParam,
                verifiedOnly: verifiedOnlyParam,
                availableOnly: availableOnlyParam,
                minRating: minRatingParam,
              }}
              onFilterChange={updateQueryParam}
              onResetFilters={resetAllFilters}
              onClose={() => setIsMobileFilterOpen(false)}
              isMobile={true}
              totalResults={total}
              allowedTypes={isServicesMode ? SERVICE_CATEGORIES : null}
              showGenderFilter={!isServicesMode}
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. SIDE-BY-SIDE PROPERTY COMPARISON DRAWER & MODAL       */}
      {/* ======================================================== */}
      <CompareDrawer
        comparedListings={comparedListings}
        onRemoveListing={(id) => setComparedListings((prev) => prev.filter((l) => l._id !== id))}
        onClearAll={() => setComparedListings([])}
        isOpen={isCompareModalOpen}
        onOpen={() => setIsCompareModalOpen(true)}
        onClose={() => setIsCompareModalOpen(false)}
      />

    </div>
  );
};

export default ListingsPage;
