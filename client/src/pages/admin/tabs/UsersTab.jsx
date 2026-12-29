import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Ban,
  CheckCircle2,
  Download,
  Shield,
} from 'lucide-react';
import adminService from '../../../services/adminService';
import showToast from '../../../components/common/Toast';

const UsersTab = ({ currentAdminId, onExportCsv }) => {
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getUsers({
        role: roleFilter,
        status: statusFilter,
        search: search.trim(),
        limit: 100,
      });
      setUsers(data?.users || []);
      setSummary(data?.summary || {});
    } catch (err) {
      showToast.error(err.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleToggleBlock = async (targetUser) => {
    const nextBlocked = !targetUser.isBlocked;
    setActingId(targetUser._id);
    try {
      await adminService.toggleBlockUser(targetUser._id, {
        isBlocked: nextBlocked,
      });
      showToast.success(
        nextBlocked
          ? `Blocked ${targetUser.name}.`
          : `Unblocked ${targetUser.name}.`
      );
      loadUsers();
    } catch (err) {
      showToast.error(err.message || 'Could not update user status.');
    } finally {
      setActingId(null);
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    if (newRole === targetUser.role) return;
    setActingId(targetUser._id);
    try {
      await adminService.updateUserRole(targetUser._id, newRole);
      showToast.success(`Updated ${targetUser.name}'s role to ${newRole}.`);
      loadUsers();
    } catch (err) {
      showToast.error(err.message || 'Could not change user role.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            User Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Block or unblock accounts and manage student, provider, and admin roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onExportCsv('users')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-brand-blue"
        >
          <Download className="w-3.5 h-3.5" />
          Export Users CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total', val: summary.total || 0, color: 'text-slate-900 dark:text-white' },
          { label: 'Students', val: summary.students || 0, color: 'text-brand-blue' },
          { label: 'Providers', val: summary.providers || 0, color: 'text-brand-orange' },
          { label: 'Admins', val: summary.admins || 0, color: 'text-indigo-600' },
          { label: 'Blocked', val: summary.blocked || 0, color: 'text-brand-red' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft"
          >
            <p className="text-[11px] font-bold uppercase text-slate-400">{stat.label}</p>
            <p className={`text-xl font-black mt-0.5 ${stat.color}`}>{stat.val}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="provider">Providers</option>
            <option value="admin">Admins</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked Only</option>
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No users found matching your filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = String(u._id) === String(currentAdminId);
                  return (
                    <tr
                      key={u._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-brand-blue/10 text-brand-blue font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {u.avatar ? (
                              <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              u.name?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              {u.name}
                              {isSelf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-brand-blue">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-slate-500 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          disabled={isSelf || actingId === u._id}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          aria-label={`Change role for ${u.name}`}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold capitalize border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 disabled:opacity-60"
                        >
                          <option value="student">Student</option>
                          <option value="provider">Provider</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {u.role === 'provider'
                          ? `${u.listingsCount || 0} listings`
                          : u.role === 'student'
                          ? `${u.bookingsCount || 0} bookings`
                          : 'Operations'}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            u.isBlocked
                              ? 'bg-rose-100 text-brand-red dark:bg-rose-950/60'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        {isSelf ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-semibold">
                            <Shield className="w-3.5 h-3.5" /> Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={actingId === u._id}
                            onClick={() => handleToggleBlock(u)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                              u.isBlocked
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-rose-50 dark:bg-rose-950/50 text-brand-red border border-rose-200 dark:border-rose-800 hover:bg-rose-100'
                            }`}
                          >
                            {u.isBlocked ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Unblock
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" /> Block
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsersTab;
