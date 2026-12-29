import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Users,
  ShieldCheck,
  CalendarCheck,
  TrendingUp,
  IndianRupee,
  Crown,
  Repeat,
  Download,
  Calculator,
  AlertTriangle,
  MessageSquareWarning,
  LifeBuoy,
} from 'lucide-react';
import adminService from '../../../services/adminService';
import showToast from '../../../components/common/Toast';

const RANGE_OPTIONS = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: '12m', label: '12M' },
  { id: 'all', label: 'All' },
];

const CATEGORY_COLORS = [
  '#1D4ED8',
  '#F26A2A',
  '#16A34A',
  '#7C3AED',
  '#0891B2',
  '#EAB308',
  '#C00000',
  '#64748B',
];

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const OverviewTab = ({ onNavigate, onExportCsv, onBadgesUpdated }) => {
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cacSpendInput, setCacSpendInput] = useState('');
  const [cacApplied, setCacApplied] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const params = { range };
      if (startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      if (cacApplied !== '') {
        params.cac = cacApplied;
      }
      const res = await adminService.getOverview(params);
      setData(res);
      if (cacSpendInput === '' && res?.cac?.defaultMarketingSpend !== undefined) {
        setCacSpendInput(String(res.cac.defaultMarketingSpend));
      }
      if (onBadgesUpdated && res?.kpis) {
        onBadgesUpdated({
          pendingListings: res.kpis.pendingListings || 0,
          reportedReviews: res.kpis.reportedReviewsCount || 0,
          openTickets: res.kpis.openTicketsCount || 0,
        });
      }
    } catch (err) {
      showToast.error(err.message || 'Could not load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, cacApplied, onBadgesUpdated]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleApplyCac = (e) => {
    e.preventDefault();
    const num = Number(cacSpendInput);
    if (cacSpendInput !== '' && (!Number.isFinite(num) || num < 0)) {
      showToast.error('Enter a valid non-negative marketing spend.');
      return;
    }
    setCacApplied(cacSpendInput === '' ? '' : String(num));
  };

  const kpis = data?.kpis || {};
  const cac = data?.cac || {};
  const monthlySeries = data?.charts?.monthlySeries || [];
  const categoryBreakdown = data?.charts?.categoryBreakdown || [];

  // Live CAC preview from typed input
  const parsedSpend =
    cacSpendInput !== '' && Number.isFinite(Number(cacSpendInput)) && Number(cacSpendInput) >= 0
      ? Number(cacSpendInput)
      : Number(cac.marketingSpend) || 0;
  const denomUsers = kpis.newUsers > 0 ? kpis.newUsers : kpis.activeUsers || 0;
  const liveCacPerUser = denomUsers > 0 ? parsedSpend / denomUsers : 0;
  const liveCacPerBooking =
    kpis.successfulBookings > 0 ? parsedSpend / kpis.successfulBookings : 0;
  const liveLtvCac =
    liveCacPerUser > 0 && cac.arpu > 0 ? (cac.arpu / liveCacPerUser).toFixed(2) : null;

  const exportParams = startDate && endDate ? { startDate, endDate } : { range };

  return (
    <div className="space-y-6">
      {/* Header + Filters + CSV Export */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Live RentEasy KPIs, unit economics, conversion funnel, and revenue trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onExportCsv('bookings', exportParams)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-brand-blue text-white hover:bg-blue-800 transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export Bookings CSV
          </button>
          <button
            type="button"
            onClick={() => onExportCsv('listings')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-brand-blue transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Listings CSV
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id && !(startDate && endDate);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setRange(opt.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-brand-blue text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-blue'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-xs font-semibold text-brand-orange hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Action Alert Strip */}
      {(kpis.pendingListings > 0 || kpis.reportedReviewsCount > 0 || kpis.openTicketsCount > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('verification')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-left hover:border-amber-400 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Pending Verifications
              </span>
            </div>
            <span className="text-sm font-black text-amber-700 dark:text-amber-300">
              {kpis.pendingListings || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reviews')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-left hover:border-rose-400 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquareWarning className="w-4 h-4 text-brand-red" />
              <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
                Reported Reviews
              </span>
            </div>
            <span className="text-sm font-black text-brand-red">
              {kpis.reportedReviewsCount || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('support')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-left hover:border-brand-blue transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <LifeBuoy className="w-4 h-4 text-brand-blue" />
              <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                Open Support Tickets
              </span>
            </div>
            <span className="text-sm font-black text-brand-blue">
              {kpis.openTicketsCount || 0}
            </span>
          </button>
        </div>
      )}

      {/* KPI Grid */}
      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard
            title="Active Users"
            value={kpis.activeUsers || 0}
            subtitle={`${kpis.studentCount || 0} students • ${kpis.providerCount || 0} hosts`}
            icon={Users}
            accent="text-brand-blue"
          />
          <KpiCard
            title="Verified Listings"
            value={kpis.verifiedListings || 0}
            subtitle={`of ${kpis.totalListings || 0} total (${kpis.pendingListings || 0} pending)`}
            icon={ShieldCheck}
            accent="text-emerald-600"
          />
          <KpiCard
            title="Total / Successful Bookings"
            value={`${kpis.totalBookings || 0} / ${kpis.successfulBookings || 0}`}
            subtitle={`GMV ${formatCurrency(kpis.gmv)}`}
            icon={CalendarCheck}
            accent="text-indigo-600"
          />
          <KpiCard
            title="Conversion Rate"
            value={`${kpis.conversionRate || 0}%`}
            subtitle="Successful / Total bookings"
            icon={TrendingUp}
            accent="text-brand-orange"
          />
          <KpiCard
            title="Retention Rate"
            value={`${kpis.retentionRate || 0}%`}
            subtitle={`${kpis.repeatBookers || 0} repeat / ${kpis.totalBookers || 0} bookers`}
            icon={Repeat}
            accent="text-cyan-600"
          />
          <KpiCard
            title="Monthly Commission Rev."
            value={formatCurrency(kpis.monthlyCommissionRevenue)}
            subtitle={`Rate: ₹${kpis.commissionRate || 35}/booking`}
            icon={IndianRupee}
            accent="text-emerald-600"
          />
          <KpiCard
            title="Subscription Revenue"
            value={formatCurrency(kpis.subscriptionRevenue)}
            subtitle={`${kpis.activeSubscriptions || 0} active paid plans`}
            icon={Crown}
            accent="text-amber-600"
          />
          <KpiCard
            title="Avg CSAT Score"
            value={kpis.avgCsat ? `${kpis.avgCsat} / 5` : '—'}
            subtitle={`Range revenue: ${formatCurrency(kpis.totalRevenue)}`}
            icon={ShieldCheck}
            accent="text-brand-blue"
          />
        </div>
      )}

      {/* CAC Calculator Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-4 h-4 text-brand-orange" />
              Customer Acquisition Cost (CAC) Calculator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter marketing spend for the selected period to compute CAC per user, cost per successful booking, and ARPU/CAC ratio.
            </p>
          </div>

          <form onSubmit={handleApplyCac} className="flex items-center gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={cacSpendInput}
                onChange={(e) => setCacSpendInput(e.target.value)}
                placeholder="Marketing spend"
                className="w-40 sm:w-48 pl-7 pr-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-orange text-white hover:opacity-90 transition-opacity"
            >
              Calculate
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Marketing Spend</p>
            <p className="text-lg font-black text-slate-900 dark:text-white">
              {formatCurrency(parsedSpend)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">CAC / Acquired User</p>
            <p className="text-lg font-black text-brand-blue">
              {formatCurrency(liveCacPerUser.toFixed(2))}
            </p>
            <p className="text-[11px] text-slate-400">
              {denomUsers} {kpis.newUsers > 0 ? 'new users' : 'active users'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">CAC / Successful Booking</p>
            <p className="text-lg font-black text-brand-orange">
              {formatCurrency(liveCacPerBooking.toFixed(2))}
            </p>
            <p className="text-[11px] text-slate-400">
              {kpis.successfulBookings || 0} successful bookings
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">ARPU / CAC Ratio</p>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {liveLtvCac ? `${liveLtvCac}x` : '—'}
            </p>
            <p className="text-[11px] text-slate-400">ARPU {formatCurrency(cac.arpu)}</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Bar Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Revenue Breakdown (Commission vs Subscription)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Monthly platform revenue in INR
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="commissionRevenue"
                  name="Commission Revenue"
                  fill="#1D4ED8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="subscriptionRevenue"
                  name="Subscription Revenue"
                  fill="#F26A2A"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Listings by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active inventory distribution across RentEasy
            </p>
          </div>
          <div className="h-72 w-full">
            {categoryBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No listings data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bookings Trend Line Chart */}
        <div className="lg:col-span-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Bookings Trend (Total vs Successful)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracks monthly reservation volume and paid/completed conversions
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="totalBookings"
                  name="Total Bookings"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="successfulBookings"
                  name="Successful Bookings"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const KpiCard = ({ title, value, subtitle, icon: Icon, accent }) => (
  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft space-y-1">
    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
      <span className="truncate">{title}</span>
      <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
    </div>
    <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{value}</p>
    {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
  </div>
);

export default OverviewTab;
