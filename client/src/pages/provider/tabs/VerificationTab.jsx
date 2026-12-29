import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  UploadCloud,
  FileText,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import providerService from '../../../services/providerService';
import showToast from '../../../components/common/Toast';

const STATUS_CONFIG = {
  verified: {
    label: 'Verified',
    variant: 'success',
    icon: CheckCircle2,
    banner:
      'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300',
    message: 'Your identity and property proof are verified. Your listings display the Verified badge.',
  },
  pending: {
    label: 'Pending Review',
    variant: 'warning',
    icon: Clock,
    banner:
      'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300',
    message: 'Documents submitted! Our team is reviewing your ID and property proof.',
  },
  rejected: {
    label: 'Rejected',
    variant: 'danger',
    icon: XCircle,
    banner:
      'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300',
    message: 'Your verification was declined. Please check the reason below and re-upload clear documents.',
  },
  unverified: {
    label: 'Not Submitted',
    variant: 'neutral',
    icon: ShieldCheck,
    banner:
      'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300',
    message: 'Upload your government ID proof and property proof to start verification.',
  },
};

const VerificationTab = ({ verificationData, isLoading, onRefresh }) => {
  const verification = verificationData?.verification || {};
  const listings = verificationData?.listings || [];
  const status = verification.status || 'unverified';
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.unverified;
  const StatusIcon = cfg.icon;

  const [businessName, setBusinessName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [selectedListingId, setSelectedListingId] = useState('');
  const [idFile, setIdFile] = useState(null);
  const [propertyFile, setPropertyFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBusinessName(verification.businessName || '');
    setGstNumber(verification.gstNumber || '');
  }, [verification.businessName, verification.gstNumber]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!idFile && !propertyFile && !verification.idDocumentUrl && !verification.propertyProofUrl) {
      showToast.error('Please select your ID proof or property proof document to upload.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (idFile) fd.append('idDocument', idFile);
      if (propertyFile) fd.append('propertyProof', propertyFile);
      if (businessName.trim()) fd.append('businessName', businessName.trim());
      if (gstNumber.trim()) fd.append('gstNumber', gstNumber.trim());
      if (selectedListingId) fd.append('listingId', selectedListingId);

      await providerService.submitVerification(fd);
      showToast.success('Verification documents uploaded! Status is now Pending.');
      setIdFile(null);
      setPropertyFile(null);
      onRefresh?.();
    } catch (err) {
      showToast.error(err.message || 'Could not upload verification documents.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="h-72 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Verification Status
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Upload ID and property ownership proof to earn the trusted RentEasy Verified badge.
        </p>
      </div>

      {/* Status Tracker Banner */}
      <div className={`rounded-3xl border p-5 space-y-3 ${cfg.banner}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StatusIcon className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-sm font-black">Host Verification: {cfg.label}</h2>
              <p className="text-xs opacity-90">{cfg.message}</p>
            </div>
          </div>
          <Badge variant={cfg.variant} size="sm" icon={StatusIcon}>
            {cfg.label}
          </Badge>
        </div>

        {/* Rejection Reason */}
        {status === 'rejected' && verification.rejectionReason && (
          <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-900/50 text-xs font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-black">Rejection Reason: </span>
              {verification.rejectionReason}
            </div>
          </div>
        )}

        {/* Stepper */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[
            { id: 'submitted', label: '1. Docs Uploaded', done: status !== 'unverified' },
            {
              id: 'pending',
              label: '2. Pending Review',
              done: ['pending', 'verified', 'rejected'].includes(status),
            },
            {
              id: 'final',
              label: status === 'rejected' ? '3. Rejected' : '3. Verified',
              done: status === 'verified',
              rejected: status === 'rejected',
            },
          ].map((step) => (
            <div
              key={step.id}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold text-center border ${
                step.rejected
                  ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  : step.done
                  ? 'bg-white/80 dark:bg-slate-900/60 border-current/20'
                  : 'bg-white/30 dark:bg-slate-900/20 border-transparent opacity-60'
              }`}
            >
              {step.label}
            </div>
          ))}
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-soft space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Business / Property Group Name
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Patil Student Living Services"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              GST Number (optional)
            </label>
            <input
              type="text"
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
              placeholder="27AABCS1429B1Z8"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>

        {listings.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Attach Documents to a Listing (optional)
            </label>
            <select
              value={selectedListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <option value="">Account-level verification only</option>
              {listings.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.title} ({l.verificationStatus})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* ID Proof Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Government ID Proof (Aadhaar / PAN)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-brand-blue cursor-pointer transition-colors text-center">
              <UploadCloud className="w-6 h-6 text-brand-blue" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-full">
                {idFile ? idFile.name : 'Click to upload ID Proof'}
              </span>
              <span className="text-[11px] text-slate-400">JPG, PNG, WEBP or PDF (max 10MB)</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            {verification.idDocumentUrl && (
              <a
                href={verification.idDocumentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"
              >
                <FileText className="w-3.5 h-3.5" /> View Uploaded ID Proof
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Property Proof Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Property Proof (Deed / Electricity Bill)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-brand-blue cursor-pointer transition-colors text-center">
              <UploadCloud className="w-6 h-6 text-brand-orange" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-full">
                {propertyFile ? propertyFile.name : 'Click to upload Property Proof'}
              </span>
              <span className="text-[11px] text-slate-400">JPG, PNG, WEBP or PDF (max 10MB)</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setPropertyFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            {verification.propertyProofUrl && (
              <a
                href={verification.propertyProofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"
              >
                <FileText className="w-3.5 h-3.5" /> View Uploaded Property Proof
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-[11px] text-slate-400">
            Storage mode:{' '}
            <strong className="uppercase">{verification.storageMode || 'local'}</strong>{' '}
            {verification.storageMode !== 'firebase' && '(/uploads)'}
          </span>
          <Button type="submit" variant="primary" size="sm" isLoading={submitting} icon={UploadCloud}>
            Submit for Verification
          </Button>
        </div>
      </form>

      {/* Per-Listing Verification List */}
      {listings.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Listing Verification Status
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {listings.map((l) => {
              const lCfg = STATUS_CONFIG[l.verificationStatus] || STATUS_CONFIG.pending;
              return (
                <div key={l._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {l.title}
                    </p>
                    {l.verificationStatus === 'rejected' && l.rejectionReason && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">
                        Reason: {l.rejectionReason}
                      </p>
                    )}
                  </div>
                  <Badge variant={lCfg.variant} size="sm" icon={lCfg.icon}>
                    {lCfg.label}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default VerificationTab;
