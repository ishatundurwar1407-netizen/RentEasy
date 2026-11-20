import React from 'react';
import { Link } from 'react-router-dom';
import { 
  X, Check, Minus, ArrowRight, ShieldCheck, 
  MapPin, Star, Bed, IndianRupee, Layers 
} from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';

const compareAttributes = [
  { key: 'category', label: 'Property Type' },
  { key: 'price', label: 'Monthly Rent' },
  { key: 'deposit', label: 'Security Deposit' },
  { key: 'distanceFromCollege', label: 'Distance to MITAOE' },
  { key: 'availableUnits', label: 'Vacancies Left' },
  { key: 'genderType', label: 'Gender Allowed' },
  { key: 'avgRating', label: 'Rating & Reviews' },
];

const facilitiesList = [
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'meals', label: 'Meals / Food' },
  { id: 'ac', label: 'Air Conditioning' },
  { id: 'attached-bathroom', label: 'Attached Bath' },
  { id: 'laundry', label: 'Laundry Service' },
  { id: 'parking', label: 'Parking' },
  { id: 'security', label: 'Security Guard' },
  { id: 'cctv', label: 'CCTV Cameras' },
];

export const CompareDrawer = ({
  comparedListings = [],
  onRemoveListing,
  onClearAll,
  isOpen,
  onOpen,
  onClose,
}) => {
  if (comparedListings.length === 0) return null;

  return (
    <>
      {/* Floating Bottom Bar Dock when 1 or more are selected */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-md px-4 sm:px-6 py-3 rounded-2xl shadow-soft-xl border border-slate-700 flex items-center gap-3 sm:gap-6 animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand-orange" />
          <div className="text-xs sm:text-sm font-bold">
            <span>Compare ({comparedListings.length}/3)</span>
          </div>
        </div>

        {/* Selected Thumbnail avatars */}
        <div className="hidden sm:flex items-center gap-1.5">
          {comparedListings.map((item) => (
            <div key={item._id} className="relative group">
              <img
                src={item.images?.[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=100&q=80'}
                alt={item.title}
                className="w-8 h-8 rounded-lg object-cover border border-white/20"
              />
              <button
                type="button"
                onClick={() => onRemoveListing(item._id)}
                className="absolute -top-1 -right-1 bg-red-600 rounded-full w-4 h-4 flex items-center justify-center text-[10px] text-white hover:bg-red-700"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="accent"
            size="sm"
            onClick={onOpen}
            disabled={comparedListings.length < 2}
            title={comparedListings.length < 2 ? 'Select at least 2 listings to compare' : 'Open comparison matrix'}
          >
            <span>Compare Now</span>
          </Button>

          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-slate-400 hover:text-white transition-colors underline px-1"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Side-by-side Comparison Modal */}
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Side-by-Side Property Comparison"
        subtitle={`Comparing ${comparedListings.length} student listings around MITAOE campus`}
        size="xl"
      >
        <div className="overflow-x-auto pb-4">
          <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[550px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="p-3 font-bold text-slate-400 w-1/4">Criteria</th>
                {comparedListings.map((item) => (
                  <th key={item._id} className="p-3 w-1/4 align-top">
                    <div className="relative group space-y-2">
                      <div className="aspect-video h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <img
                          src={item.images?.[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80'}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-1">
                          {item.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => onRemoveListing(item._id)}
                          className="text-slate-400 hover:text-red-500 p-0.5"
                          title="Remove from comparison"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-black text-sm text-brand-blue dark:text-blue-400">
                          ₹{item.price?.toLocaleString('en-IN')}/mo
                        </span>
                        {item.verificationStatus === 'verified' && (
                          <ShieldCheck className="w-3.5 h-3.5 text-brand-blue" />
                        )}
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {/* Row: Category */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Property Type</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-medium uppercase text-xs">
                    {item.category}
                  </td>
                ))}
              </tr>

              {/* Row: Distance */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Distance to MITAOE</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-medium">
                    {item.distanceFromCollege !== undefined ? `${item.distanceFromCollege} km` : 'Near Campus'}
                  </td>
                ))}
              </tr>

              {/* Row: Deposit */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Security Deposit</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-medium">
                    {item.deposit > 0 ? `₹${item.deposit.toLocaleString('en-IN')}` : '₹0 Deposit'}
                  </td>
                ))}
              </tr>

              {/* Row: Vacancy */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Available Vacancies</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-bold text-emerald-600">
                    {item.availableUnits > 0 ? `${item.availableUnits} units left` : 'Sold Out'}
                  </td>
                ))}
              </tr>

              {/* Row: Gender */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Gender Allowed</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-medium capitalize">
                    {item.genderType === 'all' ? 'Co-ed / All' : item.genderType}
                  </td>
                ))}
              </tr>

              {/* Row: Rating */}
              <tr>
                <td className="p-3 font-semibold text-slate-500">Student Rating</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3 font-medium flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{item.avgRating || 4.8} ({item.reviewCount || 10})</span>
                  </td>
                ))}
              </tr>

              {/* Facilities Section Header */}
              <tr className="bg-slate-50 dark:bg-slate-800/50">
                <td colSpan={comparedListings.length + 1} className="p-2.5 font-bold text-xs uppercase tracking-wider text-slate-500">
                  Facilities Matrix
                </td>
              </tr>

              {/* Facility Matrix Rows */}
              {facilitiesList.map((fac) => (
                <tr key={fac.id}>
                  <td className="p-3 font-semibold text-slate-500">{fac.label}</td>
                  {comparedListings.map((item) => {
                    const hasFacility = (item.facilities || []).includes(fac.id);
                    return (
                      <td key={item._id} className="p-3">
                        {hasFacility ? (
                          <div className="flex items-center gap-1 text-emerald-600 font-bold">
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span className="text-xs">Yes</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-slate-400">
                            <Minus className="w-4 h-4" />
                            <span className="text-xs">No</span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Action Buttons Row */}
              <tr className="bg-slate-50 dark:bg-slate-800/40">
                <td className="p-3 font-semibold text-slate-500">Action</td>
                {comparedListings.map((item) => (
                  <td key={item._id} className="p-3">
                    <Link
                      to={`/listings/${item._id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blueHover shadow-xs"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
};

export default CompareDrawer;
