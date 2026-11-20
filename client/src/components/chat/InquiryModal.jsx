import React, { useState } from 'react';
import { 
  X, MessageSquare, Send, PhoneCall, 
  ExternalLink, Sparkles, CheckCircle2 
} from 'lucide-react';
import { Button } from '../common/Button';
import showToast from '../common/Toast';
import { useAuth } from '../../context/AuthContext';

const QUICK_QUESTIONS = [
  'Is this room available for immediate move-in?',
  'Can I schedule a physical visit this Saturday?',
  'Are electricity and mess food included in rent?',
  'What are the curfew and visitor rules?',
];

const InquiryModal = ({ isOpen, onClose, listing = {} }) => {
  const { user, isAuthenticated } = useAuth();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const providerPhone = listing.provider?.phone || '9876543210';
  const providerName = listing.provider?.name || 'Property Host';

  const handleSendInApp = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      showToast.error('Please enter a message or choose a quick question.');
      return;
    }

    if (!isAuthenticated) {
      showToast.error('Please sign in to send in-app messages to property hosts.');
      return;
    }

    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      showToast.success(`Message sent to ${providerName}! Check your In-App Inbox.`);
      setMessage('');
      onClose();
    }, 600);
  };

  const handleOpenWhatsApp = () => {
    const defaultText = encodeURIComponent(
      `Hi ${providerName}, I found your property "${listing.title}" on RentEasy (https://renteasy.in/listings/${listing._id}). ${message || 'I would like to inquire about current room availability and rent details.'}`
    );
    window.open(`https://wa.me/91${providerPhone}?text=${defaultText}`, '_blank');
    showToast.success('Opening WhatsApp inquiry chat...');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-brand-blue flex items-center justify-center font-bold text-sm">
              {providerName.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Contact {providerName}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Host of {listing.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Quick Questions (Click to insert)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessage(q)}
                  className="text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-brand-blue hover:text-white transition-all text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Your Message
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about move-in date, food timings, distance to MITAOE, room visit scheduling..."
              className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-brand-blue focus:outline-hidden"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={handleSendInApp}
              isLoading={isSending}
            >
              <Send className="w-4 h-4 mr-2" />
              <span>Send In-App Chat</span>
            </Button>

            <Button
              variant="outline"
              fullWidth
              onClick={handleOpenWhatsApp}
              className="text-emerald-600 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              <span>WhatsApp Host</span>
            </Button>
          </div>
        </div>

        {/* Security Note */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">
            🔒 RentEasy Protection: Never transfer advance tokens outside RentEasy platform.
          </p>
        </div>
      </div>
    </div>
  );
};

export default InquiryModal;
