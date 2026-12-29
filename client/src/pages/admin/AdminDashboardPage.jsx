import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  MessageSquareWarning,
  Users,
  Settings,
  LifeBuoy,
  ClipboardList,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import adminService from '../../services/adminService';
import showToast from '../../components/common/Toast';

import OverviewTab from './tabs/OverviewTab';
import VerificationQueueTab from './tabs/VerificationQueueTab';
import ReviewModerationTab from './tabs/ReviewModerationTab';
import UsersTab from './tabs/UsersTab';
import SettingsTab from './tabs/SettingsTab';
import SupportFeedbackTab from './tabs/SupportFeedbackTab';
import AuditLogTab from './tabs/AuditLogTab';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'verification', label: 'Verification Queue', icon: ShieldCheck },
  { id: 'reviews', label: 'Review Moderation', icon: MessageSquareWarning },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'support', label: 'Support and Feedback', icon: LifeBuoy },
  { id: 'audit', label: 'Audit Log', icon: ClipboardList },
];

const VALID_TABS = new Set(SIDEBAR_ITEMS.map((item) => item.id));

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && VALID_TABS.has(initialTab) ? initialTab : 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Badge counts surfaced in sidebar
  const [badgeCounts, setBadgeCounts] = useState({
    pendingListings: 0,
    reportedReviews: 0,
    openTickets: 0,
  });

  // Sync URL query param -> tab
  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && VALID_TABS.has(paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  const refreshBadges = useCallback(async () => {
    try {
      const data = await adminService.getOverview({ range: '30d' });
      const kpis = data?.kpis || {};
      setBadgeCounts({
        pendingListings: kpis.pendingListings || 0,
        reportedReviews: kpis.reportedReviewsCount || 0,
        openTickets: kpis.openTicketsCount || 0,
      });
    } catch (err) {
      // Quietly ignore background badge refresh error
    }
  }, []);

  useEffect(() => {
    refreshBadges();
  }, [refreshBadges]);

  const navigateTab = useCallback(
    (tabId) => {
      const next = VALID_TABS.has(tabId) ? tabId : 'overview';
      setActiveTab(next);
      setMobileMenuOpen(false);
      setSearchParams(next === 'overview' ? {} : { tab: next });
    },
    [setSearchParams]
  );

  const handleExportCsv = async (type, params = {}) => {
    try {
      await adminService.exportCsv(type, params);
      showToast.success(`Exported ${type} report to CSV.`);
    } catch (err) {
      showToast.error(err.message || 'CSV export failed.');
    }
  };

  const getBadgeCount = (id) => {
    if (id === 'verification') return badgeCounts.pendingListings;
    if (id === 'reviews') return badgeCounts.reportedReviews;
    if (id === 'support') return badgeCounts.openTickets;
    return 0;
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab
            onNavigate={navigateTab}
            onExportCsv={handleExportCsv}
            onBadgesUpdated={setBadgeCounts}
          />
        );
      case 'verification':
        return <VerificationQueueTab onQueueChanged={refreshBadges} />;
      case 'reviews':
        return <ReviewModerationTab onModerationChanged={refreshBadges} />;
      case 'users':
        return <UsersTab currentAdminId={user?._id || user?.id} onExportCsv={handleExportCsv} />;
      case 'settings':
        return <SettingsTab />;
      case 'support':
        return (
          <SupportFeedbackTab
            onSupportChanged={refreshBadges}
            onExportCsv={handleExportCsv}
          />
        );
      case 'audit':
        return <AuditLogTab onExportCsv={handleExportCsv} />;
      default:
        return (
          <OverviewTab
            onNavigate={navigateTab}
            onExportCsv={handleExportCsv}
            onBadgesUpdated={setBadgeCounts}
          />
        );
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-4 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-blue text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                Admin Console
              </p>
              <p className="text-[11px] font-semibold text-slate-500 capitalize">
                {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle admin sidebar"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar */}
          <aside
            className={`${
              mobileMenuOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-64 shrink-0 lg:sticky lg:top-24`}
          >
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft p-4 space-y-4">
              {/* Admin Badge Header */}
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="w-10 h-10 rounded-xl bg-brand-blue text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <Shield className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {user?.name || 'Admin'}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand-blue bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full">
                    Platform Admin
                  </span>
                </div>
              </div>

              {/* Navigation Items */}
              <nav className="space-y-1" aria-label="Admin Dashboard Navigation">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const count = getBadgeCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all text-left ${
                        isActive
                          ? 'bg-brand-blue text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-blue'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                            isActive
                              ? 'bg-white text-brand-blue'
                              : 'bg-brand-orange/15 text-brand-orange'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0 w-full">{renderTabContent()}</main>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
