import React, { useState } from 'react';
import {
  Wifi, Utensils, Wind, Bath, Flame, 
  Shirt, Droplets, Car, ShieldCheck, Video, 
  Zap, Sparkles, Dumbbell, BookOpen, Refrigerator, 
  Fingerprint, Tv, ArrowUpDown, Sun, Check, X,
  ChevronDown, ChevronUp
} from 'lucide-react';

const AMENITY_METADATA = {
  wifi: { label: 'High-Speed Wi-Fi', icon: Wifi, desc: '100+ Mbps fiber connection for study & lectures' },
  meals: { label: 'Homestyle Meals', icon: Utensils, desc: 'Breakfast, lunch & dinner included' },
  ac: { label: 'Air Conditioning', icon: Wind, desc: 'Climate controlled comfortable room' },
  attached_bathroom: { label: 'Attached Bathroom', icon: Bath, desc: 'Private western commode & shower' },
  geyser: { label: 'Hot Water Geyser', icon: Flame, desc: '24/7 instant hot water for baths' },
  laundry: { label: 'Laundry / Washing Machine', icon: Shirt, desc: 'Free access to washing machine' },
  washing_machine: { label: 'Washing Machine', icon: Shirt, desc: 'Free in-house washing machine' },
  ro_water: { label: 'RO Purified Water', icon: Droplets, desc: 'Multi-stage cold & normal drinking water' },
  parking: { label: 'Vehicle Parking', icon: Car, desc: 'Safe covered 2-wheeler & bike parking' },
  security: { label: '24/7 Security Guard', icon: ShieldCheck, desc: 'Manned security gate & register' },
  security_guard: { label: 'Security Guard', icon: ShieldCheck, desc: 'Manned security gate & register' },
  cctv: { label: 'CCTV Surveillance', icon: Video, desc: 'Continuous common area monitoring' },
  power_backup: { label: 'Power Backup', icon: Zap, desc: 'Inverter backup for lights, fans & Wi-Fi' },
  housekeeping: { label: 'Daily Housekeeping', icon: Sparkles, desc: 'Regular room & washroom sanitization' },
  gym: { label: 'Fitness Gym Corner', icon: Dumbbell, desc: 'Basic dumbbells & workout gear' },
  study_room: { label: 'Quiet Study Room', icon: BookOpen, desc: 'Dedicated distraction-free study tables' },
  refrigerator: { label: 'Shared Refrigerator', icon: Refrigerator, desc: 'Keep drinks and medications cool' },
  biometric: { label: 'Biometric Access', icon: Fingerprint, desc: 'Digital fingerprint entry gate' },
  tv: { label: 'Common Smart TV', icon: Tv, desc: 'Living lounge with OTT streaming' },
  lift: { label: 'Elevator / Lift', icon: ArrowUpDown, desc: 'Multi-floor elevator access' },
  balcony: { label: 'Private Balcony', icon: Sun, desc: 'Natural sunlight and fresh air' },
};

const CATEGORIES = [
  {
    title: 'Living Essentials',
    keys: ['wifi', 'power_backup', 'ro_water', 'housekeeping', 'laundry', 'washing_machine'],
  },
  {
    title: 'Room Comforts',
    keys: ['ac', 'attached_bathroom', 'geyser', 'balcony', 'refrigerator'],
  },
  {
    title: 'Food & Dining',
    keys: ['meals'],
  },
  {
    title: 'Safety & Campus Amenities',
    keys: ['security', 'security_guard', 'cctv', 'biometric', 'parking', 'study_room', 'gym', 'lift', 'tv'],
  },
];

const AmenitiesGrid = ({ facilities = [] }) => {
  const [showAll, setShowAll] = useState(false);

  // Normalize facilities array to lowercase slugs
  const activeKeys = new Set(
    facilities.map((f) =>
      typeof f === 'string'
        ? f.toLowerCase().replace(/[\s-]+/g, '_')
        : ''
    )
  );

  // Collect active amenities details
  const activeAmenities = [];
  Object.keys(AMENITY_METADATA).forEach((key) => {
    if (activeKeys.has(key) || activeKeys.has(key.replace('_', ''))) {
      activeAmenities.push({ key, ...AMENITY_METADATA[key], isAvailable: true });
    }
  });

  // If few amenities detected from exact matching, fallback to raw facility strings
  facilities.forEach((rawFac) => {
    const slug = rawFac.toLowerCase().replace(/[\s-]+/g, '_');
    const alreadyAdded = activeAmenities.some((a) => a.key === slug);
    if (!alreadyAdded) {
      activeAmenities.push({
        key: slug,
        label: rawFac.charAt(0).toUpperCase() + rawFac.slice(1).replace(/_/g, ' '),
        icon: Sparkles,
        desc: 'Provided by property host',
        isAvailable: true,
      });
    }
  });

  const displayedList = showAll ? activeAmenities : activeAmenities.slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Amenities & Facilities
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Verified student perks included in monthly rent
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 bg-brand-blue/10 text-brand-blue rounded-full">
          {activeAmenities.length} Verified Perks
        </span>
      </div>

      {/* Grid of Available Amenities */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3.5">
        {displayedList.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-400 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-tight">
                  {item.label}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toggle View All Button */}
      {activeAmenities.length > 8 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="flex items-center gap-1.5 text-sm font-bold text-brand-blue hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
        >
          {showAll ? (
            <>
              <span>Show fewer amenities</span>
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>Show all {activeAmenities.length} amenities</span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default AmenitiesGrid;
