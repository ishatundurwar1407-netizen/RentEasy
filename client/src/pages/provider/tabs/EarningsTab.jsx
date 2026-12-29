import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { IndianRupee, TrendingUp, CalendarCheck, Receipt } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const STATUS_COLORS = {
  requested: '#F59E0B',
  approved: '#3B82F6',
  paid: '#10B981',
  completed: '#1D4ED8',
  rejected: '#EF4444',
  cancelled: '#94A3B8',
};

const EarningsTab = ({ earnings, isLoading }) => {
  const summary = earnings?.summary || {};
  const monthlyData = earnings?.monthlyEarnings || [];
  const statusData = earnings?.bookingsByStatus || [];
  const transactions = earnings?.transactions || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Earnings Report
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Track monthly token payouts, commission deductions, and booking status distribution.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Net Earnings</span>
            <IndianRupee className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {formatCurrency(summary.totalNet)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Gross Tokens</span>
            <TrendingUp className="w-4 h-4 text-brand-blue" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatCurrency(summary.totalGross)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Platform Fees</span>
            <Receipt className="w-4 h-4 text-brand-orange" />
          </div>
          <p className="text-2xl font-black text-brand-orange mt-1">
            {formatCurrency(summary.totalCommission)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Paid Bookings</span>
            <CalendarCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {summary.paidBookingsCount || 0}
          </p>
          <p className="text-[11px] text-slate-400">
            Avg {formatCurrency(summary.avgPayout)} payout
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Earnings Bar Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Monthly Earnings (Last 6 Months)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Net payout vs. platform commission in INR
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(value),
                    name === 'net' ? 'Net Payout' : 'Commission',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px' }}
                  formatter={(value) => (value === 'net' ? 'Net Payout' : 'Commission')}
                />
                <Bar dataKey="net" fill="#1D4ED8" radius={[8, 8, 0, 0]} maxBarSize={42} />
                <Bar dataKey="commission" fill="#F26A2A" radius={[8, 8, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookings by Status Pie Chart */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Bookings by Status
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total: {summary.totalBookings || 0} reservations
            </p>
          </div>
          {statusData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-xs text-slate-400">
              No booking data yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {statusData.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] || '#64748b'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} bookings`, name]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions Ledger */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Recent Transactions
        </h2>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            Paid booking transactions will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="py-2.5 pr-4">Booking</th>
                  <th className="py-2.5 pr-4">Listing</th>
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4 text-right">Token</th>
                  <th className="py-2.5 pr-4 text-right">Fee</th>
                  <th className="py-2.5 text-right">Net Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="text-slate-700 dark:text-slate-300">
                    <td className="py-3 pr-4 font-mono font-bold text-slate-900 dark:text-white">
                      #{tx.bookingCode}
                    </td>
                    <td className="py-3 pr-4 max-w-[180px] truncate">{tx.listingTitle}</td>
                    <td className="py-3 pr-4">{tx.studentName}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          tx.status === 'cancelled'
                            ? 'neutral'
                            : 'success'
                        }
                        size="sm"
                      >
                        {tx.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(tx.tokenAmount)}</td>
                    <td className="py-3 pr-4 text-right text-brand-orange">
                      -{formatCurrency(tx.commissionAmount)}
                    </td>
                    <td className="py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(tx.netAmount)}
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

export default EarningsTab;
