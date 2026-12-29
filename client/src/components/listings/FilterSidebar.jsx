import React, { useState } from 'react';
import { 
  Filter, X, RotateCcw, ShieldCheck, Check, 
  MapPin, IndianRupee, Home, Wifi, Utensils, 
  Wind, Shield, Car, CheckSquare, Square, Star, Sliders, ChevronDown, ChevronUp
} from 'lucide-react';
import { Button } from '../common/Button';

// Accommodation & Service Types
const serviceTypes = [
  { id: 'pg', label: 'PGs & Coliving' },
  { id: 'hostel', label: 'Student Hostels' },
  { id: 'flat', label: 'Rooms & 1BHK Flats' },
  { id: 'mess', label: 'Messes & Tiffins' },
  { id: 'laundry', label: 'Laundry Services' },
  { id: 'transport', label: 'Campus Shuttles' },
  { id: 'healthcare', label: 'Clinics & Meds' },
  { id: 'other', label: 'Daily Essentials' },
];

// Key Facilities Checklist
const facilitiesList = [
  { id: 'wifi', label: 'Wi-Fi Included', icon: Wifi },
  { id: 'meals', label: 'Meals / Food Included', icon: Utensils },
  { id: 'ac', label: 'Air Conditioning (AC)', icon: Wind },
  { id: 'attached-bathroom', label: 'Attached Bathroom', icon: Home },
  { id: 'laundry', label: 'Laundry & Washing', icon: Home },
  { id: 'parking', label: 'Bike / Car Parking', icon: Car },
  { id: 'security', label: '24/7 Security Guard', icon: Shield },
  { id: 'cctv', label: 'CCTV Surveillance', icon: ShieldCheck },
];

// Popular Campus Locations in Alandi
const campusLocations = [
  'All Alandi Areas',
  'Near MITAOE Campus, Alandi',
  'Kelgaon Road',
  'Markal Road',
  'Alandi Bus Stand',
  'Indrayani Ghat',
  'Dighi / Charholi',
  'Moshi',
];

export const FilterSidebar = ({
  filters,
  onFilterChange,
  onResetFilters,
  onClose,
  isMobile = false,
  totalResults = 0,
  allowedTypes = null,
  showGenderFilter = true,
}) => {
  const visibleServiceTypes = allowedTypes
    ? serviceTypes.filter((t) => allowedTypes.includes(t.id))
    : serviceTypes;
  // Local collapsible section toggles
  const [openSections, setOpenSections] = useState({
    location: true,
    types: true,
    budget: true,
    gender: true,
    facilities: true,
    distance: true,
    rating: true,
    trust: true,
  });

  const toggleSection = (sec) => {
    setOpenSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const handleTypeToggle = (typeId) => {
    const currentTypes = filters.types || [];
    const updated = currentTypes.includes(typeId)
      ? currentTypes.filter((t) => t !== typeId)
      : [...currentTypes, typeId];
    onFilterChange('types', updated);
  };

  const handleFacilityToggle = (facId) => {
    const currentFacilities = filters.facilities || [];
    const updated = currentFacilities.includes(facId)
      ? currentFacilities.filter((f) => f !== facId)
      : [...currentFacilities, facId];
    onFilterChange('facilities', updated);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      
      {/* Sidebar Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-brand-blue" />
          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
            Filters
          </h3>
          {totalResults > 0 && (
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              {totalResults}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFilters}
            aria-label="Reset all filters"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-orange dark:text-slate-400 dark:hover:text-brand-orange transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {isMobile && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Body Options Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
        
        {/* 1. Location Selector */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('location')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-blue" />
              <span>Campus Location</span>
            </span>
            {openSections.location ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.location && (
            <div className="space-y-1.5 pt-1">
              <select
                value={filters.location || 'All Alandi Areas'}
                onChange={(e) => onFilterChange('location', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue"
              >
                {campusLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 2. Accommodation & Service Types Checkboxes */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('types')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span className="flex items-center gap-1.5">
              <Home className="w-4 h-4 text-brand-orange" />
              <span>Property & Service Type</span>
            </span>
            {openSections.types ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.types && (
            <div className="space-y-2 pt-1">
              {visibleServiceTypes.map((type) => {
                const checked = (filters.types || []).includes(type.id);
                return (
                  <label
                    key={type.id}
                    onClick={() => handleTypeToggle(type.id)}
                    className="flex items-center gap-2.5 cursor-pointer hover:text-brand-blue transition-colors group select-none"
                  >
                    <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                      checked 
                        ? 'bg-brand-blue border-brand-blue text-white' 
                        : 'border-slate-300 dark:border-slate-700 group-hover:border-brand-blue'
                    }`}>
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <span className="text-xs font-medium">{type.label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Budget Range Slider (₹2,000 to ₹50,000) */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('budget')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span className="flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              <span>Monthly Budget</span>
            </span>
            {openSections.budget ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.budget && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>₹{(filters.minPrice || 2000).toLocaleString('en-IN')}</span>
                <span>₹{(filters.maxPrice || 50000).toLocaleString('en-IN')}</span>
              </div>

              {/* Slider Input */}
              <input
                type="range"
                min="2000"
                max="50000"
                step="500"
                value={filters.maxPrice || 50000}
                onChange={(e) => onFilterChange('maxPrice', Number(e.target.value))}
                className="w-full accent-brand-orange h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />

              {/* Dual Min/Max inputs */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block font-semibold">Min (₹)</label>
                  <input
                    type="number"
                    min="2000"
                    max="50000"
                    value={filters.minPrice || 2000}
                    onChange={(e) => onFilterChange('minPrice', Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block font-semibold">Max (₹)</label>
                  <input
                    type="number"
                    min="2000"
                    max="50000"
                    value={filters.maxPrice || 50000}
                    onChange={(e) => onFilterChange('maxPrice', Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: '< ₹4k', min: 2000, max: 4000 },
                  { label: '₹4k - ₹7k', min: 4000, max: 7000 },
                  { label: '₹7k - ₹12k', min: 7000, max: 12000 },
                  { label: 'All', min: 2000, max: 50000 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      onFilterChange('minPrice', preset.min);
                      onFilterChange('maxPrice', preset.max);
                    }}
                    className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 4. Gender Suitability (Radio Pills) */}
        {showGenderFilter && (
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('gender')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span>Gender Preference</span>
            {openSections.gender ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.gender && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {[
                { id: '', label: 'All Stays' },
                { id: 'boys', label: 'Boys Only' },
                { id: 'girls', label: 'Girls Only' },
              ].map((g) => {
                const active = (filters.genderType || '') === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onFilterChange('genderType', g.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold text-center border transition-all ${
                      active
                        ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* 5. Facilities Multi-Checklist */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('facilities')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span className="flex items-center gap-1.5">
              <Wifi className="w-4 h-4 text-sky-500" />
              <span>Facilities Included</span>
            </span>
            {openSections.facilities ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.facilities && (
            <div className="space-y-2 pt-1">
              {facilitiesList.map((fac) => {
                const checked = (filters.facilities || []).includes(fac.id);
                return (
                  <label
                    key={fac.id}
                    onClick={() => handleFacilityToggle(fac.id)}
                    className="flex items-center gap-2.5 cursor-pointer hover:text-brand-blue transition-colors group select-none"
                  >
                    <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                      checked 
                        ? 'bg-brand-blue border-brand-blue text-white' 
                        : 'border-slate-300 dark:border-slate-700 group-hover:border-brand-blue'
                    }`}>
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <span className="text-xs font-medium">{fac.label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* 6. Distance From Campus Slider */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('distance')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span>Distance from MITAOE</span>
            {openSections.distance ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.distance && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-500">Radius</span>
                <span className="text-brand-blue font-black">Within {filters.maxDistance || 5} km</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="15"
                step="0.5"
                value={filters.maxDistance || 5}
                onChange={(e) => onFilterChange('maxDistance', Number(e.target.value))}
                className="w-full accent-brand-blue h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0.5 km (Walking)</span>
                <span>15 km (Pune City)</span>
              </div>
            </div>
          )}
        </div>

        {/* 7. Minimum Rating Filter */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('rating')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span>Minimum Student Rating</span>
            {openSections.rating ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.rating && (
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[
                { val: '', label: 'Any' },
                { val: '4.0', label: '4.0★' },
                { val: '4.5', label: '4.5★' },
                { val: '4.8', label: '4.8★' },
              ].map((r) => {
                const active = (filters.minRating || '') === r.val;
                return (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() => onFilterChange('minRating', r.val)}
                    className={`py-1.5 px-1 rounded-xl text-xs font-bold text-center border transition-all ${
                      active
                        ? 'bg-amber-400 text-slate-900 border-amber-400 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 8. Trust Toggles (Verified Only & Available Only) */}
        <div className="pt-5 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('trust')}
            className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white select-none"
          >
            <span>Trust & Vacancy</span>
            {openSections.trust ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {openSections.trust && (
            <div className="space-y-3 pt-1">
              {/* Verified Only Toggle */}
              <label className="flex items-center justify-between cursor-pointer select-none">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-brand-blue" />
                  <span>Verified Listings Only</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(filters.verifiedOnly)}
                  onChange={(e) => onFilterChange('verifiedOnly', e.target.checked)}
                  className="w-4 h-4 rounded text-brand-blue accent-brand-blue"
                />
              </label>

              {/* Available Only Toggle */}
              <label className="flex items-center justify-between cursor-pointer select-none">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Home className="w-4 h-4 text-emerald-600" />
                  <span>Vacancies Available Only</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(filters.availableOnly)}
                  onChange={(e) => onFilterChange('availableOnly', e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                />
              </label>
            </div>
          )}
        </div>

      </div>

      {/* Mobile Drawer Bottom Apply CTA */}
      {isMobile && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
          <Button variant="ghost" size="sm" onClick={onResetFilters} className="flex-1">
            Reset
          </Button>
          <Button variant="accent" size="sm" onClick={onClose} className="flex-1">
            Apply Filters
          </Button>
        </div>
      )}

    </div>
  );
};

export default FilterSidebar;
