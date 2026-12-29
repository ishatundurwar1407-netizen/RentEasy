import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Plus,
  RefreshCw,
} from 'lucide-react';
import supportService from '../../services/supportService';
import { useAuth } from '../../context/AuthContext';
import Button from '../common/Button';
import showToast from '../common/Toast';

const STATUS_META = {
  open: {
    label: 'Open',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    icon: Clock,
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-blue-100 text-brand-blue dark:bg-blue-950/60 dark:text-blue-300',
    icon: RefreshCw,
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    icon: CheckCircle2,
  },
  closed: {
    label: 'Closed',
    className: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: CheckCircle2,
  },
};

const PRIORITY_BADGE = {
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-blue-50 text-brand-blue dark:bg-blue-950/60 dark:text-blue-300',
  high: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  urgent: 'bg-rose-50 text-brand-red dark:bg-rose-950/60 dark:text-rose-300',
};

const CATEGORIES = [
  { value: 'booking_issue', label: 'Booking Issue' },
  { value: 'deposit_refund', label: 'Deposit / Refund' },
  { value: 'owner_dispute', label: 'Owner / Tenant Dispute' },
  { value: 'verification', label: 'Verification & Safety' },
  { value: 'technical', label: 'Technical / App Issue' },
  { value: 'other', label: 'Other' },
];

/**
 * Reusable Support Tickets submission & status tracking panel.
 * Embedded on /help, Student Dashboard (/dashboard?tab=support), and Provider Dashboard (/provider?tab=support).
 */
const SupportTicketsPanel = ({
  title = 'Support Tickets',
  subtitle = 'Raise an issue and track resolution status from our Alandi campus desk.',
  defaultShowForm = false,
  compact = false,
}) => {
  const { isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, in_progress: 0, resolved: 0 });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(defaultShowForm);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    subject: '',
    category: 'booking_issue',
    priority: 'medium',
    message: '',
  });

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await supportService.getMyTickets();
      setTickets(data?.tickets || []);
      setSummary(data?.summary || { total: 0, open: 0, in_progress: 0, resolved: 0 });
    } catch (err) {
      showToast.error(err.message || 'Could not load your support tickets.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.subject.trim().length < 5) {
      showToast.error('Subject must be at least 5 characters.');
      return;
    }
    if (form.message.trim().length < 15) {
      showToast.error('Please describe the issue in at least 15 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await supportService.createTicket(form);
      showToast.success(`Ticket ${res.ticket.ticketId} submitted!`);
      setForm({ subject: '', category: 'booking_issue', priority: 'medium', message: '' });
      setShowForm(false);
      loadTickets();
    } catch (err) {
      showToast.error(err.message || 'Could not create support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4 shadow-soft">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue mx-auto flex items-center justify-center">
          <LifeBuoy className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Sign in to submit or track support tickets
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Your tickets stay synced across the Help Center and your Student or Provider Dashboard.
          </p>
        </div>
        <div className="flex justify-center gap-2.5">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blueHover transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-brand-blue transition-colors"
          >
            Contact Form
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={loadTickets}>
            Refresh
          </Button>
          {!defaultShowForm && (
            <Button
              variant="accent"
              size="sm"
              icon={Plus}
              onClick={() => setShowForm((v) => !v)}
            >
              {showForm ? 'Hide Form' : 'New Ticket'}
            </Button>
          )}
        </div>
      </div>

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Tickets', value: summary.total, tone: 'text-slate-900 dark:text-white' },
          { label: 'Open', value: summary.open, tone: 'text-amber-600' },
          { label: 'In Progress', value: summary.in_progress, tone: 'text-brand-blue' },
          { label: 'Resolved', value: summary.resolved, tone: 'text-emerald-600' },
        ].map((item) => (
          <div
            key={item.label}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {item.label}
            </p>
            <p className={`text-2xl font-black mt-1 ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Ticket Submission Form */}
      {(showForm || defaultShowForm) && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-soft space-y-4"
        >
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-brand-orange" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Submit a Support Ticket
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={150}
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              placeholder="e.g. Refund status for cancelled PG booking"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Description *
            </label>
            <textarea
              required
              rows={compact ? 3 : 4}
              minLength={15}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Include booking code (if any), listing name, and what happened..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div className="flex justify-end">
            <Button variant="primary" size="sm" type="submit" icon={Send} isLoading={submitting}>
              Submit Ticket
            </Button>
          </div>
        </form>
      )}

      {/* Tickets List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Your Ticket History ({tickets.length})
        </h3>
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
            <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No support tickets yet
            </p>
            <p className="text-xs text-slate-500">
              Need help with a booking, deposit, or listing? Submit a ticket above.
            </p>
          </div>
        ) : (
          tickets.map((t) => {
            const meta = STATUS_META[t.status] || STATUS_META.open;
            const StatusIcon = meta.icon;
            return (
              <div
                key={t._id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-soft space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-black text-brand-blue">
                      {t.ticketId}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${meta.className}`}
                    >
                      <StatusIcon className="w-3 h-3" />
                      {meta.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        PRIORITY_BADGE[t.priority] || PRIORITY_BADGE.medium
                      }`}
                    >
                      {t.priority}
                    </span>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">
                      {(t.category || '').replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(t.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.message}
                </p>

                {t.resolutionNotes && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Support Desk Reply: </span>
                      {t.resolutionNotes}
                    </div>
                  </div>
                )}
                {!t.resolutionNotes && t.status === 'open' && (
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Waiting for our Alandi operations team to pick up this ticket.
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default SupportTicketsPanel;
