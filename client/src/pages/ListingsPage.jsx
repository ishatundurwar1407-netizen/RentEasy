import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Search, Filter, SlidersHorizontal, MapPin, 
  ArrowUpDown, ShieldCheck, Sparkles 
} from 'lucide-react';
import api from '../services/api';
import ListingCard from '../components/listings/ListingCard';
import { SkeletonCard } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';

const ListingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || '';
  const qParam = searchParams.get('q') || '';
  const sortParam = searchParams.get('sort') || 'popularity';

  const { data, isLoading } = useQuery({
    queryKey: ['listings', searchParams.toString()],
    queryFn: async () => {
      const res = await api.get(`/listings?${searchParams.toString()}`);
      return res?.data || { listings: [], total: 0 };
    },
    staleTime: 1000 * 60 * 2,
  });

  const listings = data?.listings || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-brand-blue uppercase tracking-wider mb-1">
            <MapPin className="w-4 h-4 text-brand-orange" />
            <span>Alandi, Pune (Near MITAOE)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {categoryParam ? `Explore ${categoryParam.toUpperCase()}s & Stays` : 'Explore Student Stays & Services'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Showing {listings.length} verified listings around campus
          </p>
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Sort by:</span>
          <select
            value={sortParam}
            onChange={(e) => {
              const newParams = new URLSearchParams(searchParams);
              newParams.set('sort', e.target.value);
              setSearchParams(newParams);
            }}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <option value="popularity">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
            <option value="nearest">Nearest to Campus</option>
          </select>
        </div>
      </div>

      {/* Grid of Listings */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : listings.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {listings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No listings match your search"
          description="Try broadening your category or budget filters to find student housing near MITAOE."
          actionLabel="Clear Filters"
          onAction={() => setSearchParams({})}
        />
      )}
    </div>
  );
};

export default ListingsPage;
