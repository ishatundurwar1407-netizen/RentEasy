import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  BedDouble,
  CalendarCheck,
  MessageSquare,
  Star,
  BarChart3,
  ShieldCheck,
  Crown,
  LifeBuoy,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import providerService from '../../services/providerService';
import { getSocket } from '../../services/socket';
import showToast from '../../components/common/Toast';

import OverviewTab from './tabs/OverviewTab';
import MyListingsTab from './tabs/MyListingsTab';
import AvailabilityTab from './tabs/AvailabilityTab';
import ReviewsTab from './tabs/ReviewsTab';
import EarningsTab from './tabs/EarningsTab';
import VerificationTab from './tabs/VerificationTab';
import SubscriptionTab from './tabs/SubscriptionTab';
import ListingFormModal from './tabs/ListingFormModal';
import ProviderBookingsPage from './ProviderBookingsPage';
import MessagesTab from '../student/tabs/MessagesTab';
import SupportTicketsPanel from '../../components/support/SupportTicketsPanel';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'listings', label: 'My Listings', icon: Building2 },
  { id: 'availability', label: 'Availability', icon: BedDouble },
  { id: 'bookings', label: 'Booking Requests', icon: CalendarCheck },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'earnings', label: 'Earnings', icon: BarChart3 },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'subscription', label: 'Subscription', icon: Crown },
  { id: 'support', label: 'Support Tickets', icon: LifeBuoy },
];

const VALID_TABS = new Set(SIDEBAR_ITEMS.map((item) => item.id));

const ProviderDashboardPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && VALID_TABS.has(initialTab) ? initialTab : 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dashboard data state
  const [overview, setOverview] = useState(null);
  const [listings, setListings] = useState([]);
  const [quota, setQuota] = useState(null);
  const [reviewsData, setReviewsData] = useState({ reviews: [], summary: null, listings: [] });
  const [earnings, setEarnings] = useState(null);
  const [verificationData, setVerificationData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [subData, setSubData] = useState(null);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [loadingEarnings, setLoadingEarnings] = useState(false);
  const [loadingVerification, setLoadingVerification] = useState(false);
  const [loadingSubscription, setLoadingSubscription] = useState(false);

  // Create / Edit Listing Multi-Step Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);

  // Sync URL query param -> tab
  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && VALID_TABS.has(paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  const navigateTab = useCallback(
    (tabId) => {
      const next = VALID_TABS.has(tabId) ? tabId : 'overview';
      setActiveTab(next);
      setMobileMenuOpen(false);
      setSearchParams(next === 'overview' ? {} : { tab: next });
    },
    [setSearchParams]
  );

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await providerService.getOverview();
      setOverview(data || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load overview metrics.');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const fetchListings = useCallback(async () => {
    setLoadingListings(true);
    try {
      const data = await providerService.getListings();
      setListings(data?.listings || []);
      setQuota(data?.quota || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load listings.');
    } finally {
      setLoadingListings(false);
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const data = await providerService.getReviews();
      setReviewsData({
        reviews: data?.reviews || [],
        summary: data?.summary || null,
        listings: data?.listings || [],
      });
    } catch (err) {
      showToast.error(err.message || 'Could not load reviews.');
    } finally {
      setLoadingReviews(false);
    }
  }, []);

  const fetchEarnings = useCallback(async () => {
    setLoadingEarnings(true);
    try {
      const data = await providerService.getEarnings();
      setEarnings(data || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load earnings report.');
    } finally {
      setLoadingEarnings(false);
    }
  }, []);

  const fetchVerification = useCallback(async () => {
    setLoadingVerification(true);
    try {
      const data = await providerService.getVerification();
      setVerificationData(data || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load verification status.');
    } finally {
      setLoadingVerification(false);
    }
  }, []);

  const fetchSubscription = useCallback(async () => {
    setLoadingSubscription(true);
    try {
      const [plansRes, meRes] = await Promise.all([
        providerService.getPlans(),
        providerService.getMySubscription(),
      ]);
      setPlans(plansRes?.plans || []);
      setSubData(meRes || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load subscription plans.');
    } finally {
      setLoadingSubscription(false);
    }
  }, []);

  // Load overview & listings on mount
  useEffect(() => {
    fetchOverview();
    fetchListings();
  }, [fetchOverview, fetchListings]);

  // Lazy load tab-specific endpoints
  useEffect(() => {
    if (activeTab === 'reviews' && !reviewsData.summary) fetchReviews();
    if (activeTab === 'earnings' && !earnings) fetchEarnings();
    if (activeTab === 'verification' && !verificationData) fetchVerification();
    if (activeTab === 'subscription' && plans.length === 0) fetchSubscription();
  }, [
    activeTab,
    reviewsData.summary,
    earnings,
    verificationData,
    plans.length,
    fetchReviews,
    fetchEarnings,
    fetchVerification,
    fetchSubscription,
  ]);

  // Join Socket.io user room for real-time updates
  useEffect(() => {
    const socket = getSocket();
    const userId = user?.id || user?._id;
    if (userId) {
      socket.emit('join_user', userId);
    }

    const onNotification = (notif) => {
      if (notif?.type && notif.type.startsWith('booking_')) {
        fetchOverview();
        if (earnings) fetchEarnings();
      }
    };

    socket.on('new_notification', onNotification);
    return () => {
      socket.off('new_notification', onNotification);
    };
  }, [user?.id, user?._id, fetchOverview, fetchEarnings, earnings]);

  const handleOpenCreate = () => {
    setEditingListing(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (listing) => {
    setEditingListing(listing);
    setIsFormOpen(true);
  };

  const handleListingSaved = () => {
    fetchListings();
    fetchOverview();
    if (verificationData) fetchVerification();
    if (subData) fetchSubscription();
  };

  const handleSubscriptionChanged = () => {
    fetchSubscription();
    fetchListings();
    fetchOverview();
  };

  const activeItem = SIDEBAR_ITEMS.find((i) => i.id === activeTab) || SIDEBAR_ITEMS[0];
  const pendingBookingsCount = overview?.stats?.pendingBookings || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Mobile Tab Header */}
      <div className="lg:hidden flex items-center justify-between mb-4 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          {(() => {
            const Icon = activeItem.icon;
            return (
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
            );
          })()}
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {activeItem.label}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          aria-label="Toggle provider menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <nav className="lg:hidden mb-5 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft grid grid-cols-2 gap-1.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left ${
                  active
                    ? 'bg-brand-blue text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-24">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-soft space-y-4">
            {/* Provider Mini Profile */}
            <div className="flex items-center gap-3 px-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-11 h-11 rounded-2xl bg-brand-orange text-white flex items-center justify-center font-black text-base overflow-hidden shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  (user?.name || 'P').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] font-semibold text-brand-orange uppercase tracking-wide">
                  Provider · {overview?.subscription?.planName || 'Free'}
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                let badgeCount = null;
                if (item.id === 'listings' && listings.length > 0) badgeCount = listings.length;
                if (item.id === 'bookings' && pendingBookingsCount > 0)
                  badgeCount = pendingBookingsCount;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? 'bg-brand-blue text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-blue'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.id === 'bookings'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 min-w-0 w-full">
          {activeTab === 'overview' && (
            <OverviewTab
              user={user}
              overview={overview}
              isLoading={loadingOverview}
              onNavigateTab={navigateTab}
              onOpenCreateListing={handleOpenCreate}
            />
          )}

          {activeTab === 'listings' && (
            <MyListingsTab
              listings={listings}
              quota={quota}
              isLoading={loadingListings}
              onRefresh={() => {
                fetchListings();
                fetchOverview();
              }}
              onCreateListing={handleOpenCreate}
              onEditListing={handleOpenEdit}
              onNavigateSubscription={() => navigateTab('subscription')}
            />
          )}

          {activeTab === 'availability' && (
            <AvailabilityTab
              listings={listings}
              isLoading={loadingListings}
              onRefresh={fetchListings}
              onCreateListing={handleOpenCreate}
            />
          )}

          {activeTab === 'bookings' && <ProviderBookingsPage embedded />}

          {activeTab === 'messages' && (
            <MessagesTab
              user={user}
              subtitle="Respond to student inquiries in real time."
              emptyDescription="When students message you from any of your listings, their conversations will appear here."
              searchPlaceholder="Search students or listings..."
              peerLabel="Student"
              showBrowseButton={false}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsTab
              reviews={reviewsData.reviews}
              summary={reviewsData.summary}
              listings={reviewsData.listings}
              isLoading={loadingReviews}
              onRefresh={fetchReviews}
            />
          )}

          {activeTab === 'earnings' && (
            <EarningsTab earnings={earnings} isLoading={loadingEarnings} />
          )}

          {activeTab === 'verification' && (
            <VerificationTab
              verificationData={verificationData}
              isLoading={loadingVerification}
              onRefresh={() => {
                fetchVerification();
                fetchOverview();
              }}
            />
          )}

          {activeTab === 'subscription' && (
            <SubscriptionTab
              plans={plans}
              subData={subData}
              isLoading={loadingSubscription}
              onRefresh={handleSubscriptionChanged}
            />
          )}

          {activeTab === 'support' && (
            <SupportTicketsPanel
              title="Provider Support Tickets"
              subtitle="Raise verification, payout, or tenant questions and track status here."
            />
          )}
        </main>
      </div>

      {/* Multi-step Listing Create / Edit Modal */}
      <ListingFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editingListing={editingListing}
        onSaved={handleListingSaved}
      />
    </div>
  );
};

export default ProviderDashboardPage;
