import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, GraduationCap, Building, ShieldCheck, 
  Lock, Heart, Sliders, Copy, Check, Save, ArrowRight 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import authService from '../services/auth.service';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const availableFacilities = [
  { id: 'wifi', label: 'High-speed Wi-Fi' },
  { id: 'attached_bathroom', label: 'Attached Bathroom' },
  { id: 'meals', label: 'Meals / Food Included' },
  { id: 'ac', label: 'Air Conditioning (AC)' },
  { id: 'hot_water', label: '24/7 Hot Water' },
  { id: 'parking', label: 'Two-Wheeler Parking' },
  { id: 'cctv', label: 'CCTV & Security Guard' },
  { id: 'washing_machine', label: 'Washing Machine' },
  { id: 'power_backup', label: 'Generator Backup' },
];

const ProfilePage = () => {
  const { user, isStudent, isProvider, isAdmin, updateProfile } = useAuth();

  const [activeTab, setActiveTab] = useState('info'); // 'info', 'preferences', 'security', 'saved'
  const [copiedCode, setCopiedCode] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    college: user?.college || 'MIT Academy of Engineering (MITAOE), Alandi',
    businessName: user?.providerDetails?.businessName || '',
    gstNumber: user?.providerDetails?.gstNumber || '',
    budgetMax: user?.preferences?.budgetMax || 8000,
    diet: user?.preferences?.diet || 'any',
    genderPref: user?.preferences?.genderPref || 'any',
    facilities: user?.preferences?.facilities || ['wifi', 'attached_bathroom'],
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savedListings, setSavedListings] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (activeTab === 'saved') {
      fetchSaved();
    }
  }, [activeTab]);

  const fetchSaved = async () => {
    setLoadingSaved(true);
    try {
      const data = await authService.getSavedListings();
      setSavedListings(data.savedListings || []);
    } catch (err) {
      toast.error('Failed to load saved listings.');
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleCopyReferral = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    setCopiedCode(true);
    toast.success('Referral code copied to clipboard!');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    const updatePayload = {
      name: formData.name,
      phone: formData.phone,
    };

    if (isStudent) {
      updatePayload.college = formData.college;
      updatePayload.preferences = {
        budgetMax: Number(formData.budgetMax),
        diet: formData.diet,
        genderPref: formData.genderPref,
        facilities: formData.facilities,
      };
    }

    if (isProvider) {
      updatePayload.providerDetails = {
        businessName: formData.businessName,
        gstNumber: formData.gstNumber,
      };
    }

    await updateProfile(updatePayload);
    setIsSaving(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    try {
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message || 'Password update failed.');
    }
  };

  const toggleFacility = (facilityId) => {
    setFormData((prev) => {
      const exists = prev.facilities.includes(facilityId);
      const updated = exists
        ? prev.facilities.filter((f) => f !== facilityId)
        : [...prev.facilities, facilityId];
      return { ...prev, facilities: updated };
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Profile Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <div className="w-20 h-20 rounded-2xl bg-brand-blue/10 dark:bg-brand-blue/20 text-brand-blue flex items-center justify-center text-2xl font-black border border-brand-blue/30 overflow-hidden shadow-sm">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.name?.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {user?.name}
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                isAdmin 
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : isProvider
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              }`}>
                {user?.role}
              </span>
              {user?.isVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user?.email} • {isStudent ? user?.college : user?.providerDetails?.businessName || 'RentEasy Partner'}
            </p>
          </div>
        </div>

        {/* Referral Card */}
        {user?.referralCode && (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Your Referral Code</p>
              <p className="text-base font-black text-brand-blue tracking-wider">{user.referralCode}</p>
            </div>
            <button
              onClick={handleCopyReferral}
              className="p-2 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 shadow-xs transition-colors"
              title="Copy Referral Code"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Profile Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('info')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'info'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <User className="w-4 h-4" />
          <span>General Info</span>
        </button>

        {isStudent && (
          <button
            onClick={() => setActiveTab('preferences')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'preferences'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Housing Preferences</span>
          </button>
        )}

        {isStudent && (
          <button
            onClick={() => setActiveTab('saved')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'saved'
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Wishlist ({user?.savedListings?.length || 0})</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('security')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'security'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security & Password</span>
        </button>
      </div>

      {/* Tab 1: General Info */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveProfile} className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Profile Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98230 00000"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
            </div>

            {isStudent && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">College / Institute</label>
                <input
                  type="text"
                  value={formData.college}
                  onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>
            )}

            {isProvider && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Business / Property Name</label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">GST Registration Number</label>
                  <input
                    type="text"
                    value={formData.gstNumber}
                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Housing Preferences (Student only) */}
      {activeTab === 'preferences' && isStudent && (
        <form onSubmit={handleSaveProfile} className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recommendation Preferences</h2>
            <p className="text-xs text-slate-500">RentEasy customizes your search feeds and campus notifications based on these filters.</p>
          </div>

          {/* Budget Range */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm font-semibold text-slate-900 dark:text-white">
              <span>Maximum Monthly Budget</span>
              <span className="text-brand-blue font-bold text-base">₹{Number(formData.budgetMax).toLocaleString('en-IN')}/month</span>
            </div>
            <input
              type="range"
              min="2000"
              max="20000"
              step="500"
              value={formData.budgetMax}
              onChange={(e) => setFormData({ ...formData, budgetMax: e.target.value })}
              className="w-full accent-brand-blue cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>₹2,000 (Budget Shared)</span>
              <span>₹20,000 (Luxury Studio)</span>
            </div>
          </div>

          {/* Dietary Preference */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mess / Dietary Preference</label>
            <div className="grid grid-cols-4 gap-2">
              {['veg', 'non-veg', 'jain', 'any'].map((dietOption) => (
                <button
                  type="button"
                  key={dietOption}
                  onClick={() => setFormData({ ...formData, diet: dietOption })}
                  className={`py-2 px-3 rounded-xl text-xs font-bold uppercase transition-all ${
                    formData.diet === dietOption
                      ? 'bg-brand-blue text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {dietOption}
                </button>
              ))}
            </div>
          </div>

          {/* Facilities Must-Haves */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Essential Facilities</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {availableFacilities.map((fac) => {
                const isSelected = formData.facilities.includes(fac.id);
                return (
                  <button
                    type="button"
                    key={fac.id}
                    onClick={() => toggleFacility(fac.id)}
                    className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                      isSelected
                        ? 'border-brand-blue bg-blue-50/60 dark:bg-blue-950/40 text-brand-blue'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {fac.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>Save Housing Preferences</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Saved Wishlist */}
      {activeTab === 'saved' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Saved Wishlist</h2>
            <Link to="/listings" className="text-xs font-bold text-brand-blue hover:underline">
              Browse More Listings →
            </Link>
          </div>

          {loadingSaved ? (
            <p className="text-xs text-slate-400">Loading your saved properties...</p>
          ) : savedListings.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <Heart className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">You haven't saved any listings yet.</p>
              <Link
                to="/listings"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold"
              >
                Explore Accommodations
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedListings.map((item) => (
                <div
                  key={item._id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-soft flex flex-col justify-between"
                >
                  <img
                    src={item.images?.[0]?.url || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80'}
                    alt={item.title}
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500">{item.area}, Pune</p>
                    <div className="pt-2 flex justify-between items-center">
                      <span className="font-black text-slate-900 dark:text-white text-base">
                        ₹{item.price?.toLocaleString('en-IN')}<span className="text-xs text-slate-400 font-normal">/{item.priceUnit}</span>
                      </span>
                      <Link
                        to={`/listings/${item._id}`}
                        className="px-3 py-1.5 rounded-lg bg-brand-blue text-white text-xs font-bold"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Security */}
      {activeTab === 'security' && (
        <form onSubmit={handleChangePassword} className="max-w-md p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Change Password</h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Current Password</label>
            <input
              type="password"
              required
              value={passwordData.currentPassword}
              onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">New Password (min. 6 chars)</label>
            <input
              type="password"
              required
              value={passwordData.newPassword}
              onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Confirm New Password</label>
            <input
              type="password"
              required
              value={passwordData.confirmPassword}
              onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blueHover text-white text-xs font-bold transition-colors mt-2"
          >
            Update Password
          </button>
        </form>
      )}

    </div>
  );
};

export default ProfilePage;
