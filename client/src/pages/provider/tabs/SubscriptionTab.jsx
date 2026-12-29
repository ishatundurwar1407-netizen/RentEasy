import React, { useState } from 'react';
import {
  Crown,
  Check,
  X,
  Sparkles,
  ShieldAlert,
  CreditCard,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';
import providerService from '../../../services/providerService';
import showToast from '../../../components/common/Toast';

const COMPARISON_ROWS = [
  { label: 'Monthly Price', free: '₹0', basic: '₹499/mo', premium: '₹999/mo' },
  { label: 'Active Listings', free: '1', basic: '5', premium: 'Unlimited' },
  { label: 'Featured Boost', free: false, basic: '1 Boost', premium: 'All Listings' },
  { label: 'Search Ranking Boost', free: false, basic: true, premium: true },
  { label: '"Featured" Tag', free: false, basic: true, premium: true },
  { label: 'Earnings Analytics', free: 'Basic', basic: 'Standard', premium: 'Full Suite' },
  { label: 'Booking Commission', free: '₹35 / booking', basic: '₹25 / booking', premium: '₹0 (Zero Fee)' },
  { label: 'Priority Verification', free: false, basic: false, premium: true },
];

const renderCell = (value) => {
  if (value === true) return <Check className="w-4 h-4 text-emerald-500 mx-auto" />;
  if (value === false) return <X className="w-4 h-4 text-slate-300 dark:text-slate-600 mx-auto" />;
  return <span>{value}</span>;
};

const SubscriptionTab = ({ plans = [], subData, isLoading, onRefresh }) => {
  const currentTier = subData?.tier || 'free';
  const [processingTier, setProcessingTier] = useState(null);
  const [mockModalOrder, setMockModalOrder] = useState(null);
  const [confirmingMock, setConfirmingMock] = useState(false);

  const handleSelectPlan = async (plan) => {
    if (plan.tier === currentTier) return;

    setProcessingTier(plan.tier);
    try {
      if (plan.tier === 'free') {
        await providerService.switchToFree();
        showToast.success('Switched to Free plan.');
        onRefresh?.();
        return;
      }

      const order = await providerService.createSubscriptionOrder(plan.tier);

      if (order.isMock) {
        setMockModalOrder(order);
        return;
      }

      // Live Razorpay checkout fallback if configured with real keys
      if (typeof window.Razorpay === 'function') {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'RentEasy',
          description: `${plan.name} Subscription Plan`,
          order_id: order.orderId,
          handler: async (response) => {
            await providerService.verifySubscriptionPayment({
              tier: plan.tier,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              isMock: false,
            });
            showToast.success(`Upgraded to ${plan.name} plan!`);
            onRefresh?.();
          },
        });
        rzp.open();
      } else {
        showToast.error('Razorpay checkout script is not loaded. Use test/mock mode.');
      }
    } catch (err) {
      showToast.error(err.message || 'Could not initiate subscription change.');
    } finally {
      setProcessingTier(null);
    }
  };

  const handleConfirmMockPayment = async () => {
    if (!mockModalOrder) return;
    setConfirmingMock(true);
    try {
      await providerService.verifySubscriptionPayment({
        tier: mockModalOrder.plan.tier,
        razorpayOrderId: mockModalOrder.orderId,
        razorpayPaymentId: `sub_pay_mock_${Date.now()}`,
        razorpaySignature: 'sig_mock_verified',
        isMock: true,
      });
      showToast.success(`Upgraded to ${mockModalOrder.plan.name} plan (MOCK payment)!`);
      setMockModalOrder(null);
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Mock payment failed.');
    } finally {
      setConfirmingMock(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Subscription & Plans
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Scale your active listings, unlock featured search placement, and reduce booking commission.
          </p>
        </div>

        {subData?.isMockPayment && (
          <Badge variant="warning" size="sm" icon={ShieldAlert}>
            MOCK Payment Mode Active
          </Badge>
        )}
      </div>

      {/* Expired / Over-Quota Notice */}
      {subData?.isExpired && subData?.previousTier && (
        <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold capitalize">
              Your previous {subData.previousTier} subscription expired
              {subData.expiredAt
                ? ` on ${new Date(subData.expiredAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}`
                : ''}.
            </span>{' '}
            Your account is currently on the Free fallback limit (1 active listing). Renew or upgrade below to restore higher limits.
          </div>
        </div>
      )}

      {!subData?.isUnlimited &&
        (subData?.activeListingsCount || 0) > (subData?.maxListings || 1) && (
          <div className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">
                Over plan quota: {subData.activeListingsCount} active listings on{' '}
                {subData?.plan?.name || currentTier} ({subData.maxListings} allowed).
              </span>{' '}
              To publish new listings, either pause existing listings below {subData.maxListings} or upgrade to Premium for unlimited listings.
            </div>
          </div>
        )}

      {/* Active Plan Summary */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-base font-black text-slate-900 dark:text-white capitalize">
                Current Plan: {subData?.plan?.name || currentTier}
              </p>
              <Badge variant={currentTier === 'free' ? 'neutral' : 'featured'} size="sm">
                Active
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subData?.isUnlimited
                ? `${subData.activeListingsCount} active listings (Unlimited)`
                : `${subData?.activeListingsCount || 0} / ${subData?.maxListings || 1} active listings used`}
              {subData?.subscription?.endDate &&
                ` · Renews ${new Date(subData.subscription.endDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}`}
            </p>
          </div>
        </div>

        {!subData?.isUnlimited && (
          <div className="w-full sm:w-48 space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-slate-500">
              <span>Quota Used</span>
              <span>
                {subData?.activeListingsCount || 0}/{subData?.maxListings || 1}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-brand-blue rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((subData?.activeListingsCount || 0) / Math.max(1, subData?.maxListings || 1)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isCurrent = plan.tier === currentTier;
          const isPopular = plan.tier === 'basic';
          const isPremium = plan.tier === 'premium';

          return (
            <div
              key={plan.tier}
              className={`rounded-3xl p-6 bg-white dark:bg-slate-900 border shadow-soft flex flex-col justify-between gap-5 relative ${
                isCurrent
                  ? 'border-brand-blue ring-2 ring-brand-blue/20'
                  : isPremium
                  ? 'border-brand-orange/60'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {(isCurrent || isPopular || isPremium) && (
                <div className="flex items-center gap-1.5">
                  {isCurrent ? (
                    <Badge variant="verified" size="sm">Current Plan</Badge>
                  ) : isPremium ? (
                    <Badge variant="featured" size="sm" icon={Sparkles}>Best Value</Badge>
                  ) : (
                    <Badge variant="warning" size="sm">Popular</Badge>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">
                      ₹{Number(plan.price || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500">/month</span>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {(plan.features || []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={isCurrent ? 'outline' : isPremium ? 'accent' : 'primary'}
                size="sm"
                fullWidth
                disabled={isCurrent || Boolean(processingTier)}
                isLoading={processingTier === plan.tier}
                onClick={() => handleSelectPlan(plan)}
              >
                {isCurrent
                  ? 'Active Plan'
                  : plan.tier === 'free'
                  ? 'Downgrade to Free'
                  : `Upgrade to ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      {/* Plan Comparison Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-soft space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Plan Comparison
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[10px]">
                <th className="py-3 pr-4 text-left">Feature</th>
                <th className="py-3 px-4 text-center">Free</th>
                <th className="py-3 px-4 text-center text-brand-blue">Basic</th>
                <th className="py-3 pl-4 text-center text-brand-orange">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label} className="text-slate-700 dark:text-slate-300">
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                    {row.label}
                  </td>
                  <td className="py-3 px-4 text-center">{renderCell(row.free)}</td>
                  <td className="py-3 px-4 text-center font-semibold">{renderCell(row.basic)}</td>
                  <td className="py-3 pl-4 text-center font-bold">{renderCell(row.premium)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mock Payment Confirmation Modal */}
      <Modal
        isOpen={Boolean(mockModalOrder)}
        onClose={() => (confirmingMock ? null : setMockModalOrder(null))}
        title="Complete Upgrade (MOCK Payment)"
        subtitle="Simulated Razorpay checkout because test placeholder keys are configured."
        size="sm"
      >
        {mockModalOrder && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Plan</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {mockModalOrder.plan.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Order ID</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                  {mockModalOrder.orderId}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-amber-200 dark:border-amber-800">
                <span className="font-bold text-slate-900 dark:text-white">Amount</span>
                <span className="font-black text-brand-blue text-sm">
                  ₹{Number(mockModalOrder.plan.price).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={confirmingMock}
                onClick={() => setMockModalOrder(null)}
              >
                Cancel
              </Button>
              <Button
                variant="accent"
                size="sm"
                icon={CreditCard}
                isLoading={confirmingMock}
                onClick={handleConfirmMockPayment}
              >
                Confirm Mock Payment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SubscriptionTab;
