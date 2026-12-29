import React, { useState } from 'react';
import { Gift, Copy, Check, Share2, Users, IndianRupee, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import showToast from '../../../components/common/Toast';

const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const ReferralsTab = ({ referralData, isLoading }) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const code = referralData?.referralCode || '';
  const shareLink = referralData?.shareLink || '';
  const stats = referralData?.stats || {
    totalReferrals: 0,
    completedReferrals: 0,
    pendingReferrals: 0,
    totalRewards: 0,
    pendingRewards: 0,
  };
  const referrals = referralData?.referrals || [];

  const copyText = (text, kind) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    if (kind === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      showToast.success('Referral code copied!');
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      showToast.success('Share link copied!');
    }
  };

  const whatsappText = encodeURIComponent(
    `Hey! Use my RentEasy referral code ${code} to find verified PGs, hostels & messes near MITAOE Alandi and earn ₹100 cashback on your booking: ${shareLink}`
  );

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join RentEasy',
          text: `Use my referral code ${code} for ₹100 cashback on your first verified stay near MITAOE!`,
          url: shareLink,
        });
      } catch {
        // User cancelled share
      }
    } else {
      copyText(shareLink, 'link');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Referrals & Rewards</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Invite classmates to RentEasy. Both of you earn ₹{referralData?.rewardPerReferral || 100} when they complete a booking.
        </p>
      </div>

      {/* Hero Referral Card */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-blue to-indigo-800 text-white p-6 sm:p-8 shadow-soft space-y-6">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h3 className="text-lg font-black">Share & Earn ₹100 Per Friend</h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Zero limits on invites. Share your unique code or link with fellow MITAOE students.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Unique Code */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 p-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              Your Unique Referral Code
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xl font-black tracking-widest font-mono">
                {isLoading ? '••••••' : code || 'N/A'}
              </span>
              <button
                type="button"
                onClick={() => copyText(code, 'code')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-brand-blue text-xs font-bold hover:bg-blue-50 transition-colors"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Share Link */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 p-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              Shareable Invite Link
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={isLoading ? 'Loading...' : shareLink}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-black/20 text-xs text-white font-mono border border-white/10 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyText(shareLink, 'link')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shrink-0 transition-colors"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
          >
            Share on WhatsApp
          </a>
          <Button
            variant="ghost"
            size="sm"
            icon={Share2}
            onClick={handleNativeShare}
            className="bg-white/15 hover:bg-white/25 text-white"
          >
            Share Link
          </Button>
        </div>
      </div>

      {/* Rewards Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Friends Invited
            </span>
            <Users className="w-5 h-5 text-brand-blue" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">
            {isLoading ? '–' : stats.totalReferrals}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.pendingReferrals} pending booking
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Completed
            </span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">
            {isLoading ? '–' : stats.completedReferrals}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified stay referrals</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Rewards Earned
            </span>
            <IndianRupee className="w-5 h-5 text-brand-orange" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">
            ₹{isLoading ? '–' : Number(stats.totalRewards || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            ₹{Number(stats.pendingRewards || 0).toLocaleString('en-IN')} pending
          </p>
        </div>
      </div>

      {/* Referral History Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Referral Activity</h3>
        </div>
        {referrals.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No referrals yet. Share your link to start earning rewards!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3 font-bold">Friend</th>
                  <th className="px-5 py-3 font-bold">Joined</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {referrals.map((ref) => (
                  <tr key={ref._id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {ref.referee?.name || 'Invited Student'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {formatDate(ref.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={ref.status === 'pending' ? 'warning' : 'success'}
                        size="sm"
                        icon={ref.status === 'pending' ? Clock : CheckCircle2}
                      >
                        {ref.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                      ₹{Number(ref.rewardAmount || 100).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferralsTab;
