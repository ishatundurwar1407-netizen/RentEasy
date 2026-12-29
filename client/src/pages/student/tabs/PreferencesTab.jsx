import React, { useState, useEffect } from 'react';
import { Save, User, Sliders, MapPin, ShieldCheck, Lock } from 'lucide-react';
import authService from '../../../services/auth.service';
import { Button } from '../../../components/common/Button';
import showToast from '../../../components/common/Toast';

const LISTING_TYPES = [
  { id: 'pg', label: 'PGs' },
  { id: 'hostel', label: 'Hostels' },
  { id: 'room', label: 'Rooms' },
  { id: 'flat', label: 'Flats' },
  { id: 'mess', label: 'Mess / Tiffin' },
  { id: 'laundry', label: 'Laundry' },
  { id: 'transport', label: 'Transport' },
  { id: 'healthcare', label: 'Healthcare' },
];

const FACILITY_OPTIONS = [
  { id: 'wifi', label: 'High-speed Wi-Fi' },
  { id: 'attached_bathroom', label: 'Attached Bathroom' },
  { id: 'meals', label: 'Meals / Food Included' },
  { id: 'ac', label: 'Air Conditioning (AC)' },
  { id: 'hot_water', label: '24/7 Hot Water' },
  { id: 'parking', label: 'Two-Wheeler Parking' },
  { id: 'cctv', label: 'CCTV & Security' },
  { id: 'washing_machine', label: 'Washing Machine' },
  { id: 'power_backup', label: 'Power Backup' },
  { id: 'study_table', label: 'Study Table' },
];

const LOCATION_SUGGESTIONS = [
  'Alandi',
  'MITAOE Gate',
  'Kelgaon Road',
  'Markal Road',
  'Dehu Phata',
  'Dighi',
  'Charholi',
  'Moshi',
];

const PreferencesTab = ({ user, updateProfile, onPreferencesSaved }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    college: '',
    budgetMin: 2000,
    budgetMax: 10000,
    preferredTypes: ['pg', 'hostel', 'mess'],
    preferredLocation: 'Alandi',
    genderPref: 'any',
    facilities: ['wifi', 'attached_bathroom'],
  });

  const [isSaving, setIsSaving] = useState(false);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFormData({
      name: user.name || '',
      phone: user.phone || '',
      college: user.college || 'MIT Academy of Engineering (MITAOE), Alandi',
      budgetMin: user.preferences?.budgetMin ?? 2000,
      budgetMax: user.preferences?.budgetMax ?? 10000,
      preferredTypes: Array.isArray(user.preferences?.preferredTypes)
        ? user.preferences.preferredTypes
        : ['pg', 'hostel', 'mess'],
      preferredLocation: user.preferences?.preferredLocation || 'Alandi',
      genderPref: user.preferences?.genderPref || 'any',
      facilities: Array.isArray(user.preferences?.facilities)
        ? user.preferences.facilities
        : ['wifi', 'attached_bathroom'],
    });
  }, [user]);

  const toggleType = (id) => {
    setFormData((prev) => ({
      ...prev,
      preferredTypes: prev.preferredTypes.includes(id)
        ? prev.preferredTypes.filter((t) => t !== id)
        : [...prev.preferredTypes, id],
    }));
  };

  const toggleFacility = (id) => {
    setFormData((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(id)
        ? prev.facilities.filter((f) => f !== id)
        : [...prev.facilities, id],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const min = Number(formData.budgetMin);
    const max = Number(formData.budgetMax);
    if (min > max) {
      showToast.error('Minimum budget cannot be greater than maximum budget.');
      return;
    }

    setIsSaving(true);
    const result = await updateProfile({
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      college: formData.college.trim(),
      preferences: {
        budgetMin: min,
        budgetMax: max,
        preferredTypes: formData.preferredTypes,
        preferredLocation: formData.preferredLocation.trim() || 'Alandi',
        genderPref: formData.genderPref,
        facilities: formData.facilities,
      },
    });
    setIsSaving(false);

    if (result?.success && onPreferencesSaved) {
      onPreferencesSaved();
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword.length < 6) {
      showToast.error('New password must be at least 6 characters long.');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showToast.error('New passwords do not match.');
      return;
    }
    setIsChangingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      showToast.success('Password updated successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast.error(err.message || 'Could not change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Profile & Preferences
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Update your personal details and housing preferences to personalize recommendations.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-5">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-brand-blue" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Personal Profile
            </h3>
            {user?.isVerified && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" /> Verified
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98230 00000"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                College / Institute
              </label>
              <input
                type="text"
                value={formData.college}
                onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>
          </div>
        </div>

        {/* Preferences Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-6">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-orange" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Housing & Recommendation Preferences
            </h3>
          </div>

          {/* Budget Range */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Monthly Budget Range (₹)
              </label>
              <span className="text-sm font-black text-brand-blue">
                ₹{Number(formData.budgetMin).toLocaleString('en-IN')} – ₹
                {Number(formData.budgetMax).toLocaleString('en-IN')}/mo
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500">Minimum (₹)</span>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  step={500}
                  value={formData.budgetMin}
                  onChange={(e) => setFormData({ ...formData, budgetMin: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
                <input
                  type="range"
                  min={0}
                  max={20000}
                  step={500}
                  value={Math.min(20000, Number(formData.budgetMin) || 0)}
                  onChange={(e) => setFormData({ ...formData, budgetMin: Number(e.target.value) })}
                  className="w-full accent-brand-blue"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500">Maximum (₹)</span>
                <input
                  type="number"
                  min={500}
                  max={50000}
                  step={500}
                  value={formData.budgetMax}
                  onChange={(e) => setFormData({ ...formData, budgetMax: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
                <input
                  type="range"
                  min={1000}
                  max={30000}
                  step={500}
                  value={Math.min(30000, Number(formData.budgetMax) || 1000)}
                  onChange={(e) => setFormData({ ...formData, budgetMax: Number(e.target.value) })}
                  className="w-full accent-brand-blue"
                />
              </div>
            </div>
          </div>

          {/* Preferred Types */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred Listing Types
            </label>
            <div className="flex flex-wrap gap-2">
              {LISTING_TYPES.map((type) => {
                const active = formData.preferredTypes.includes(type.id);
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => toggleType(type.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      active
                        ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-blue/40'
                    }`}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & Gender Preference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                Preferred Location / Area
              </label>
              <input
                type="text"
                list="area-suggestions"
                value={formData.preferredLocation}
                onChange={(e) => setFormData({ ...formData, preferredLocation: e.target.value })}
                placeholder="e.g. Alandi, Kelgaon Road, Dighi"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
              <datalist id="area-suggestions">
                {LOCATION_SUGGESTIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gender Preference
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'male', label: 'Boys / Male' },
                  { id: 'female', label: 'Girls / Female' },
                  { id: 'any', label: 'Any / Co-ed' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, genderPref: opt.id })}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                      formData.genderPref === opt.id
                        ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-blue/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Facilities */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Must-Have Facilities
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {FACILITY_OPTIONS.map((fac) => {
                const selected = formData.facilities.includes(fac.id);
                return (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => toggleFacility(fac.id)}
                    className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                      selected
                        ? 'border-brand-blue bg-blue-50/70 dark:bg-blue-950/40 text-brand-blue dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {fac.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" size="md" type="submit" icon={Save} isLoading={isSaving}>
              Save Profile & Preferences
            </Button>
          </div>
        </div>
      </form>

      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4 max-w-xl"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Change Password</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={passwordData.currentPassword}
            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <input
            type="password"
            required
            placeholder="New password"
            value={passwordData.newPassword}
            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <input
            type="password"
            required
            placeholder="Confirm new"
            value={passwordData.confirmPassword}
            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
        <Button variant="outline" size="sm" type="submit" isLoading={isChangingPassword}>
          Update Password
        </Button>
      </form>
    </div>
  );
};

export default PreferencesTab;
