import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Trash2,
  Check,
  Plus,
  X,
  Image as ImageIcon,
  Info,
  MapPin,
  Sparkles,
  IndianRupee,
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import LocationPinPicker, { MITAOE_LAT_LNG, calculateDistanceKm } from '../../../components/listings/LocationPinPicker';
import providerService from '../../../services/providerService';
import showToast from '../../../components/common/Toast';

const STEPS = [
  { id: 0, label: 'Basic Info', icon: Info },
  { id: 1, label: 'Location', icon: MapPin },
  { id: 2, label: 'Facilities & Rules', icon: Sparkles },
  { id: 3, label: 'Images', icon: ImageIcon },
  { id: 4, label: 'Price & Units', icon: IndianRupee },
];

const CATEGORIES = [
  { value: 'pg', label: 'PG' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'room', label: 'Room' },
  { value: 'flat', label: 'Flat' },
  { value: 'mess', label: 'Mess / Tiffin' },
  { value: 'laundry', label: 'Laundry' },
  { value: 'transport', label: 'Transport' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'other', label: 'Other' },
];

const FACILITY_PRESETS = [
  'wifi',
  'meals',
  'ac',
  'attached_bathroom',
  'hot_water',
  'parking',
  'laundry',
  'cctv',
  'security_guard',
  'power_backup',
  'study_table',
  'ro_water',
];

const RULE_PRESETS = [
  'no_smoking',
  'no_alcohol',
  'gate_closes_10_30pm',
  'visitors_allowed_common_area',
  'no_pets',
  'id_proof_mandatory',
];

const initialFormState = (listing = null) => {
  const coords = listing?.location?.coordinates; // [lng, lat]
  const lat = Array.isArray(coords) && coords.length === 2 ? Number(coords[1]) : MITAOE_LAT_LNG[0];
  const lng = Array.isArray(coords) && coords.length === 2 ? Number(coords[0]) : MITAOE_LAT_LNG[1];

  return {
    title: listing?.title || '',
    category: listing?.category || 'pg',
    genderType: listing?.genderType || 'boys',
    description: listing?.description || '',
    address: listing?.address || '',
    area: listing?.area || 'Alandi',
    city: listing?.city || 'Pune',
    lat,
    lng,
    distanceFromCollege:
      listing?.distanceFromCollege !== undefined
        ? Number(listing.distanceFromCollege)
        : calculateDistanceKm(lat, lng, MITAOE_LAT_LNG[0], MITAOE_LAT_LNG[1]),
    facilities: Array.isArray(listing?.facilities) ? [...listing.facilities] : ['wifi'],
    rules: Array.isArray(listing?.rules) ? [...listing.rules] : ['no_smoking'],
    price: listing?.price !== undefined ? String(listing.price) : '',
    priceUnit: listing?.priceUnit || 'month',
    deposit: listing?.deposit !== undefined ? String(listing.deposit) : '0',
    totalUnits: listing?.totalUnits !== undefined ? String(listing.totalUnits) : '1',
    availableUnits: listing?.availableUnits !== undefined ? String(listing.availableUnits) : '1',
  };
};

const ListingFormModal = ({ isOpen, onClose, editingListing, onSaved }) => {
  const isEditing = Boolean(editingListing?._id);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => initialFormState(editingListing));
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]); // { file, previewUrl }
  const [customFacility, setCustomFacility] = useState('');
  const [customRule, setCustomRule] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setForm(initialFormState(editingListing));
      setExistingImages(
        Array.isArray(editingListing?.images)
          ? editingListing.images.map((img, i) =>
              typeof img === 'string'
                ? { url: img, caption: `Image ${i + 1}`, isPrimary: i === 0 }
                : img
            )
          : []
      );
      setNewFiles([]);
      setCustomFacility('');
      setCustomRule('');
    }
  }, [isOpen, editingListing]);

  // Clean up object URLs on unmount/removal
  useEffect(() => {
    return () => {
      newFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [newFiles]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleItem = (field, value) => {
    setForm((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const addCustom = (field, rawValue, setter) => {
    const cleaned = rawValue.trim().toLowerCase().replace(/\s+/g, '_');
    if (!cleaned) return;
    if (!form[field].includes(cleaned)) {
      setField(field, [...form[field], cleaned]);
    }
    setter('');
  };

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const totalCurrent = existingImages.length + newFiles.length;
    const remaining = Math.max(0, 8 - totalCurrent);
    if (remaining === 0) {
      showToast.error('Maximum 8 images allowed per listing.');
      return;
    }

    const accepted = selected.slice(0, remaining).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setNewFiles((prev) => [...prev, ...accepted]);
    e.target.value = '';
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const validateStep = (targetStep) => {
    if (targetStep === 0) {
      if (form.title.trim().length < 3) {
        showToast.error('Title must be at least 3 characters.');
        return false;
      }
      if (form.description.trim().length < 20) {
        showToast.error('Description must be at least 20 characters.');
        return false;
      }
    }
    if (targetStep === 1) {
      if (!form.address.trim()) {
        showToast.error('Street address is required.');
        return false;
      }
    }
    if (targetStep === 4) {
      if (form.price === '' || Number(form.price) < 0 || Number.isNaN(Number(form.price))) {
        showToast.error('Please enter a valid non-negative price.');
        return false;
      }
      if (Number(form.totalUnits) < 1) {
        showToast.error('Total units must be at least 1.');
        return false;
      }
      if (Number(form.availableUnits) < 0 || Number(form.availableUnits) > Number(form.totalUnits)) {
        showToast.error('Available units must be between 0 and total units.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(0) || !validateStep(1) || !validateStep(4)) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      fd.append('genderType', form.genderType);
      fd.append('description', form.description.trim());
      fd.append('address', form.address.trim());
      fd.append('area', form.area.trim() || 'Alandi');
      fd.append('city', form.city.trim() || 'Pune');
      fd.append('coordinates', JSON.stringify([Number(form.lng), Number(form.lat)]));
      fd.append('distanceFromCollege', String(form.distanceFromCollege));
      fd.append('facilities', JSON.stringify(form.facilities));
      fd.append('rules', JSON.stringify(form.rules));
      fd.append('price', String(Number(form.price)));
      fd.append('priceUnit', form.priceUnit);
      fd.append('deposit', String(Number(form.deposit) || 0));
      fd.append('totalUnits', String(Number(form.totalUnits) || 1));
      fd.append('availableUnits', String(Number(form.availableUnits) || 0));

      if (isEditing) {
        fd.append('existingImages', JSON.stringify(existingImages));
      }
      newFiles.forEach((item) => {
        fd.append('images', item.file);
      });

      if (isEditing) {
        await providerService.updateListing(editingListing._id, fd, true);
        showToast.success('Listing updated successfully!');
      } else {
        await providerService.createListing(fd);
        showToast.success('Listing created successfully!');
      }

      onSaved?.();
      onClose();
    } catch (err) {
      showToast.error(err.message || 'Could not save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Listing' : 'Create New Listing'}
      subtitle={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step].label}`}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Stepper */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = s.id === step;
            const completed = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id <= step || validateStep(step)) setStep(s.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-brand-blue text-white'
                    : completed
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {completed ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step 0: Basic Info */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Listing Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="e.g. Sai Krupa Boys Deluxe PG near MITAOE Gate 2"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setField('category', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Suitable For
                </label>
                <select
                  value={form.genderType}
                  onChange={(e) => setField('genderType', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <option value="boys">Boys Only</option>
                  <option value="girls">Girls Only</option>
                  <option value="co-ed">Co-ed</option>
                  <option value="all">All / Open Service</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Description * <span className="text-slate-400 font-normal">(min 20 characters)</span>
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Describe room sharing options, meals, Wi-Fi speed, proximity to campus, and key highlights..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
              <p className="text-[11px] text-slate-400 text-right">
                {form.description.trim().length} chars
              </p>
            </div>
          </div>
        )}

        {/* Step 1: Location + Leaflet Map Pin Picker */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Street Address *
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                placeholder="Near Gate No. 2, MITAOE Road, Alandi Devachi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Area</label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setField('area', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setField('city', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Distance to MITAOE (km)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.distanceFromCollege}
                  onChange={(e) => setField('distanceFromCollege', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
            </div>

            <LocationPinPicker
              lat={Number(form.lat)}
              lng={Number(form.lng)}
              onChange={({ lat, lng, distanceFromCollege }) =>
                setForm((prev) => ({ ...prev, lat, lng, distanceFromCollege }))
              }
              heightClass="h-60"
            />
          </div>
        )}

        {/* Step 2: Facilities & Rules */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Facilities & Amenities
              </label>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...FACILITY_PRESETS, ...form.facilities])).map((fac) => {
                  const selected = form.facilities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => toggleItem('facilities', fac)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-all ${
                        selected
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-blue'
                      }`}
                    >
                      {fac.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customFacility}
                  onChange={(e) => setCustomFacility(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustom('facilities', customFacility, setCustomFacility);
                    }
                  }}
                  placeholder="Add custom amenity (e.g. biometric_entry)"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Plus}
                  onClick={() => addCustom('facilities', customFacility, setCustomFacility)}
                >
                  Add
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                House Rules & Policies
              </label>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...RULE_PRESETS, ...form.rules])).map((rule) => {
                  const selected = form.rules.includes(rule);
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => toggleItem('rules', rule)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-all ${
                        selected
                          ? 'bg-brand-orange text-white border-brand-orange'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-orange'
                      }`}
                    >
                      {rule.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customRule}
                  onChange={(e) => setCustomRule(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustom('rules', customRule, setCustomRule);
                    }
                  }}
                  placeholder="Add custom rule (e.g. quiet_hours_11pm)"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Plus}
                  onClick={() => addCustom('rules', customRule, setCustomRule)}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Images */}
        {step === 3 && (
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-brand-blue cursor-pointer transition-colors">
              <UploadCloud className="w-8 h-8 text-brand-blue" />
              <div className="text-center">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Upload listing photos
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  JPG, PNG, WEBP, AVIF · up to 8 photos (5MB each). Stored in local /uploads when Firebase keys are placeholders.
                </p>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>

            {(existingImages.length > 0 || newFiles.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {existingImages.map((img, idx) => (
                  <div
                    key={`existing-${idx}`}
                    className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
                  >
                    <img src={img.url} alt={img.caption || 'Listing'} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-brand-blue text-white text-[10px] font-bold">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExistingImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100"
                      aria-label="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {newFiles.map((item, idx) => (
                  <div
                    key={`new-${idx}`}
                    className="relative group aspect-square rounded-xl overflow-hidden border-2 border-brand-orange/60"
                  >
                    <img src={item.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-brand-orange text-white text-[10px] font-bold">
                      New
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100"
                      aria-label="Remove new image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-slate-400">
              {existingImages.length + newFiles.length} / 8 images selected
            </p>
          </div>
        )}

        {/* Step 4: Price & Units */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  placeholder="6500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Billing Unit
                </label>
                <select
                  value={form.priceUnit}
                  onChange={(e) => setField('priceUnit', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <option value="month">Per Month</option>
                  <option value="day">Per Day</option>
                  <option value="year">Per Year</option>
                  <option value="meal">Per Meal</option>
                  <option value="item">Per Item</option>
                  <option value="trip">Per Trip</option>
                  <option value="service">Per Service</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Security Deposit (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.deposit}
                  onChange={(e) => setField('deposit', e.target.value)}
                  placeholder="6500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Total Units / Beds *
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.totalUnits}
                  onChange={(e) => setField('totalUnits', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Available Units / Beds *
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.availableUnits}
                  onChange={(e) => setField('availableUnits', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={ChevronLeft}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={submitting}
              >
                Back
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>

            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={ChevronRight}
                iconPosition="right"
                onClick={handleNext}
              >
                Next Step
              </Button>
            ) : (
              <Button
                type="submit"
                variant="accent"
                size="sm"
                isLoading={submitting}
                icon={Check}
              >
                {isEditing ? 'Save Changes' : 'Publish Listing'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ListingFormModal;
