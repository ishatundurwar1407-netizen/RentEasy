import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  LifeBuoy,
  Star,
  Download,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import adminService from '../../../services/adminService';
import Modal from '../../../components/common/Modal';
import showToast from '../../../components/common/Toast';

const PRIORITY_STYLE = {
  low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-blue-100 text-brand-blue dark:bg-blue-950/60',
  high: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  urgent: 'bg-rose-100 text-brand-red dark:bg-rose-950/60',
};

const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  in_progress: 'bg-blue-100 text-brand-blue dark:bg-blue-950/60',
  resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  closed: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const SupportFeedbackTab = ({ onSupportChanged, onExportCsv }) => {
  const [subTab, setSubTab] = useState('tickets');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tickets, setTickets] = useState([]);
  const [ticketCounts, setTicketCounts] = useState({});
  const [feedbackData, setFeedbackData] = useState({ feedback: [], summary: {} });
  const [loading, setLoading] = useState(true);

  const [editingTicket, setEditingTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({ status: 'open', priority: 'medium', resolutionNotes: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [supportRes, fbRes] = await Promise.all([
        adminService.getSupportTickets({ status: statusFilter }),
        adminService.getFeedbackOverview(),
      ]);
      setTickets(supportRes?.tickets || []);
      setTicketCounts(supportRes?.counts || {});
      setFeedbackData(fbRes || { feedback: [], summary: {} });
    } catch (err) {
      showToast.error(err.message || 'Could not load support & feedback data.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openTicketEditor = (ticket) => {
    setEditingTicket(ticket);
    setTicketForm({
      status: ticket.status,
      priority: ticket.priority,
      resolutionNotes: ticket.resolutionNotes || '',
    });
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!editingTicket) return;
    setSaving(true);
    try {
      await adminService.updateSupportTicket(editingTicket._id, ticketForm);
      showToast.success(`Updated ticket ${editingTicket.ticketId}.`);
      setEditingTicket(null);
      loadData();
      onSupportChanged?.();
    } catch (err) {
      showToast.error(err.message || 'Failed to update ticket.');
    } finally {
      setSaving(false);
    }
  };

  const summary = feedbackData?.summary || {};
  const distribution = summary.distribution || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Support & Feedback (CSAT)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Resolve user support tickets and monitor post-move-in customer satisfaction scores.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onExportCsv(subTab === 'tickets' ? 'support' : 'feedback')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-brand-blue"
        >
          <Download className="w-3.5 h-3.5" />
          Export {subTab === 'tickets' ? 'Tickets' : 'CSAT'} CSV
        </button>
      </div>

      {/* Sub-Tab Switcher */}
      <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setSubTab('tickets')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            subTab === 'tickets'
              ? 'bg-brand-blue text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-brand-blue'
          }`}
        >
          <LifeBuoy className="w-4 h-4" />
          Support Tickets ({ticketCounts.all || 0})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('feedback')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            subTab === 'feedback'
              ? 'bg-brand-blue text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-brand-blue'
          }`}
        >
          <Star className="w-4 h-4" />
          Feedback & CSAT ({summary.totalFeedback || 0})
        </button>
      </div>

      {subTab === 'tickets' ? (
        <div className="space-y-4">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {['all', 'open', 'in_progress', 'resolved', 'closed'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
                  statusFilter === s
                    ? 'bg-brand-blue text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s.replace('_', ' ')} ({ticketCounts[s] ?? 0})
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-40 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ) : tickets.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-900 dark:text-white">No support tickets found</p>
              <p className="text-xs text-slate-500 mt-1">
                New tickets submitted by students or providers will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div
                  key={t._id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-soft flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-black text-brand-blue">{t.ticketId}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          STATUS_STYLE[t.status] || STATUS_STYLE.open
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          PRIORITY_STYLE[t.priority] || PRIORITY_STYLE.medium
                        }`}
                      >
                        {t.priority}
                      </span>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">
                        {t.category?.replace('_', ' ')}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                    <p className="text-[11px] text-slate-400">
                      By {t.user?.name || 'User'} ({t.user?.email || '—'}) &bull;{' '}
                      {new Date(t.createdAt).toLocaleString()}
                    </p>
                    {t.resolutionNotes && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-xl">
                        <span className="font-bold">Resolution:</span> {t.resolutionNotes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openTicketEditor(t)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-blue text-white hover:bg-blue-800 shrink-0"
                  >
                    Manage
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* CSAT Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
              <p className="text-[11px] font-bold uppercase text-slate-400">Average CSAT Score</p>
              <p className="text-3xl font-black text-amber-500 mt-1">
                {summary.avgScore ? `${summary.avgScore} / 5` : '—'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
              <p className="text-[11px] font-bold uppercase text-slate-400">Photos Matched Reality</p>
              <p className="text-3xl font-black text-emerald-600 mt-1">
                {summary.totalFeedback ? `${summary.matchedRealityPct}%` : '—'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
              <p className="text-[11px] font-bold uppercase text-slate-400">Total Responses</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                {summary.totalFeedback || 0}
              </p>
            </div>
          </div>

          {/* Score Distribution Chart */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              CSAT Score Distribution
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="score" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Responses" fill="#1D4ED8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Feedback Entries */}
          {(feedbackData.feedback || []).length === 0 ? (
            <div className="p-10 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              No CSAT feedback surveys submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackData.feedback.map((f) => (
                <div
                  key={f._id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {f.score}/5
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {f.photosMatchedReality ? (
                          <>
                            <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" /> Matched photos
                          </>
                        ) : (
                          <>
                            <ThumbsDown className="w-3.5 h-3.5 text-brand-red" /> Did not match
                          </>
                        )}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(f.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {f.comments && (
                    <p className="text-xs text-slate-700 dark:text-slate-200">{f.comments}</p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    {f.user?.name || 'User'} &bull; Booking {f.booking?.bookingCode || '—'}{' '}
                    {f.booking?.listing?.title ? `(${f.booking.listing.title})` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Manage Ticket Modal */}
      <Modal
        isOpen={Boolean(editingTicket)}
        onClose={() => setEditingTicket(null)}
        title={`Manage ${editingTicket?.ticketId || 'Ticket'}`}
        size="md"
      >
        <form onSubmit={handleSaveTicket} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={ticketForm.status}
                onChange={(e) => setTicketForm((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={ticketForm.priority}
                onChange={(e) => setTicketForm((prev) => ({ ...prev, priority: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Resolution Notes
            </label>
            <textarea
              rows={3}
              value={ticketForm.resolutionNotes}
              onChange={(e) =>
                setTicketForm((prev) => ({ ...prev, resolutionNotes: e.target.value }))
              }
              placeholder="Summary of actions taken or message to the user..."
              className="w-full p-3 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTicket(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-blue text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Update Ticket'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SupportFeedbackTab;
