import React, { useState, useEffect, useCallback } from 'react';
import { Save, IndianRupee, Crown, Calculator, AlertCircle } from 'lucide-react';
import adminService from '../../../services/adminService';
import showToast from '../../../components/common/Toast';

const SettingsTab = () => {
  const [commissionAmount, setCommissionAmount] = useState(35);
  const [cacAmount, setCacAmount] = useState(0);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getSettings();
      setCommissionAmount(data?.settings?.commissionAmount ?? 35);
      setCacAmount(data?.settings?.cacAmount ?? 0);
      setPlans(data?.plans || []);
    } catch (err) {
      showToast.error(err.message || 'Could not load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handlePlanPriceChange = (tier, value) => {
    setPlans((prev) =>
      prev.map((p) => (p.tier === tier ? { ...p, price: value } : p))
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const comm = Number(commissionAmount);
    if (!Number.isFinite(comm) || comm < 20 || comm > 50) {
      showToast.error('Commission amount must be between ₹20 and ₹50.');
      return;
    }

    const cac = Number(cacAmount);
    if (!Number.isFinite(cac) || cac < 0) {
      showToast.error('Default marketing spend / CAC must be 0 or greater.');
      return;
    }

    for (const plan of plans) {
      const price = Number(plan.price);
      if (!Number.isFinite(price) || price < 0) {
        showToast.error(`Invalid price for ${plan.name} plan.`);
        return;
      }
    }

    setSaving(true);
    try {
      const data = await adminService.updateSettings({
        commissionAmount: comm,
        cacAmount: cac,
        plans: plans.map((p) => ({ tier: p.tier, price: Number(p.price) })),
      });
      setCommissionAmount(data?.settings?.commissionAmount ?? comm);
      setCacAmount(data?.settings?.cacAmount ?? cac);
      setPlans(data?.plans || plans);
      showToast.success('Platform settings saved and recorded in Audit Log.');
    } catch (err) {
      showToast.error(err.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="h-60 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Platform Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Configure booking commission fee (₹20–₹50), default marketing spend for CAC, and provider subscription prices.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-brand-blue text-white hover:bg-blue-800 disabled:opacity-50 shadow-sm transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Commission Setting */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-brand-blue" />
              Booking Commission Amount
            </h2>
            <p className="text-xs text-slate-500">
              Flat fee deducted per successful token booking. Strictly constrained between ₹20 and ₹50.
            </p>
          </div>
          <span className="text-2xl font-black text-brand-blue shrink-0">
            ₹{commissionAmount}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <input
            type="range"
            min="20"
            max="50"
            step="1"
            value={commissionAmount}
            onChange={(e) => setCommissionAmount(Number(e.target.value))}
            aria-label="Booking commission slider"
            className="flex-1 accent-brand-blue"
          />
          <div className="relative w-32 shrink-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              ₹
            </span>
            <input
              type="number"
              min="20"
              max="50"
              value={commissionAmount}
              onChange={(e) => setCommissionAmount(e.target.value)}
              aria-label="Booking commission input"
              className="w-full pl-7 pr-3 py-2 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {(Number(commissionAmount) < 20 || Number(commissionAmount) > 50) && (
          <p className="text-xs font-semibold text-brand-red flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            Commission must be between ₹20 and ₹50.
          </p>
        )}
      </div>

      {/* Default CAC Marketing Spend */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calculator className="w-4 h-4 text-brand-orange" />
          Default Marketing Spend (CAC Baseline)
        </h2>
        <p className="text-xs text-slate-500">
          Used as the default total spend in the Overview CAC calculator before ad-hoc overrides.
        </p>
        <div className="relative max-w-xs">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
            ₹
          </span>
          <input
            type="number"
            min="0"
            step="100"
            value={cacAmount}
            onChange={(e) => setCacAmount(e.target.value)}
            aria-label="Default marketing spend"
            className="w-full pl-7 pr-3 py-2.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Subscription Plan Prices */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-500" />
            Provider Subscription Plan Prices (Monthly)
          </h2>
          <p className="text-xs text-slate-500">
            Updates apply to new subscriptions and renewals immediately across the Provider Dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.tier}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {plan.name}
                </span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700">
                  {plan.maxListings === -1 ? 'Unlimited' : `${plan.maxListings} listings`}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Price (INR / {plan.durationDays} days)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={plan.price}
                    onChange={(e) => handlePlanPriceChange(plan.tier, e.target.value)}
                    aria-label={`${plan.name} plan price`}
                    className="w-full pl-7 pr-3 py-2 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
};

export default SettingsTab;
