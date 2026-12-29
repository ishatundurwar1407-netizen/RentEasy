import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  Heart,
  Star,
  MessageSquare,
  Sparkles,
  UserCog,
  Gift,
  LifeBuoy,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/auth.service';
import bookingService from '../../services/bookingService';
import reviewService from '../../services/reviewService';
import recommendationService from '../../services/recommendationService';
import supportService from '../../services/supportService';
import { getSocket } from '../../services/socket';
import showToast from '../../components/common/Toast';

import OverviewTab from './tabs/OverviewTab';
import BookingsTab from './tabs/BookingsTab';
import SavedTab from './tabs/SavedTab';
import ReviewsTab from './tabs/ReviewsTab';
import MessagesTab from './tabs/MessagesTab';
import RecommendationsTab from './tabs/RecommendationsTab';
import PreferencesTab from './tabs/PreferencesTab';
import ReferralsTab from './tabs/ReferralsTab';
import SupportTicketsPanel from '../../components/support/SupportTicketsPanel';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'My Bookings', icon: CalendarCheck },
  { id: 'saved', label: 'Saved Listings', icon: Heart },
  { id: 'reviews', label: 'My Reviews', icon: Star },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'recommendations', label: 'Recommendations', icon: Sparkles },
  { id: 'preferences', label: 'Profile and Preferences', icon: UserCog },
  { id: 'referrals', label: 'Referrals', icon: Gift },
  { id: 'support', label: 'Support Tickets', icon: LifeBuoy },
];

const VALID_TABS = new Set(SIDEBAR_ITEMS.map((item) => item.id));

const StudentDashboardPage = () => {
  const { user, updateProfile, toggleSaved } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && VALID_TABS.has(initialTab) ? initialTab : 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dashboard data state
  const [bookings, setBookings] = useState([]);
  const [savedListings, setSavedListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [recData, setRecData] = useState({
    recommendations: [],
    becauseYouViewed: null,
    isColdStart: true,
    meta: null,
  });
  const [referralData, setReferralData] = useState(null);
  const [csatState, setCsatState] = useState({ pendingBookings: [], ratedBookingIds: [] });

  const [loadingCore, setLoadingCore] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [loadingReferrals, setLoadingReferrals] = useState(false);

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

  const fetchBookings = useCallback(async () => {
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data?.bookings || []);
    } catch (err) {
      console.warn('Failed to load bookings:', err.message);
    }
  }, []);

  const fetchSaved = useCallback(async () => {
    try {
      const data = await authService.getSavedListings();
      setSavedListings(data?.savedListings || []);
    } catch (err) {
      console.warn('Failed to load saved listings:', err.message);
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      const data = await reviewService.getMyReviews();
      setReviews(data?.reviews || []);
    } catch (err) {
      console.warn('Failed to load reviews:', err.message);
    }
  }, []);

  const fetchRecentlyViewed = useCallback(async () => {
    try {
      const data = await recommendationService.getRecentlyViewed(8);
      setRecentlyViewed(data?.listings || []);
    } catch (err) {
      console.warn('Failed to load recently viewed:', err.message);
    }
  }, []);

  const fetchRecommendations = useCallback(async () => {
    setLoadingRecs(true);
    try {
      const data = await recommendationService.getRecommendations({ limit: 9 });
      setRecData({
        recommendations: data?.recommendations || [],
        becauseYouViewed: data?.becauseYouViewed || null,
        isColdStart: Boolean(data?.isColdStart),
        meta: data?.meta || null,
      });
    } catch (err) {
      console.warn('Failed to load recommendations:', err.message);
    } finally {
      setLoadingRecs(false);
    }
  }, []);

  const fetchReferrals = useCallback(async () => {
    setLoadingReferrals(true);
    try {
      const data = await authService.getReferrals();
      setReferralData(data || null);
    } catch (err) {
      showToast.error(err.message || 'Could not load referral details.');
    } finally {
      setLoadingReferrals(false);
    }
  }, []);

  const fetchCsatEligibility = useCallback(async () => {
    try {
      const data = await supportService.getEligibleCsatBookings();
      setCsatState({
        pendingBookings: data?.pendingBookings || [],
        ratedBookingIds: data?.ratedBookingIds || [],
      });
    } catch {
      // silent fallback
    }
  }, []);

  // Initial parallel fetch
  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoadingCore(true);
      await Promise.all([
        fetchBookings(),
        fetchSaved(),
        fetchReviews(),
        fetchRecentlyViewed(),
        fetchRecommendations(),
        fetchCsatEligibility(),
      ]);
      if (active) setLoadingCore(false);
    };
    loadAll();
    return () => {
      active = false;
    };
  }, [fetchBookings, fetchSaved, fetchReviews, fetchRecentlyViewed, fetchRecommendations, fetchCsatEligibility]);

  // Lazy load referrals when tab opened
  useEffect(() => {
    if (activeTab === 'referrals' && !referralData) {
      fetchReferrals();
    }
  }, [activeTab, referralData, fetchReferrals]);

  // Socket.io listener for live booking updates
  useEffect(() => {
    const socket = getSocket();
    const userId = user?.id || user?._id;
    if (userId) {
      socket.emit('join_user', userId);
    }
    const onNotification = (notif) => {
      if (notif?.type && notif.type.startsWith('booking_')) {
        fetchBookings();
      }
    };
    socket.on('new_notification', onNotification);
    return () => {
      socket.off('new_notification', onNotification);
    };
  }, [user?.id, user?._id, fetchBookings]);

  const handleToggleSave = async (listingId) => {
    await toggleSaved(listingId);
    fetchSaved();
    fetchRecommendations();
  };

  const stats = {
    savedCount: savedListings.length,
    bookingsCount: bookings.length,
    activeBookingsCount: bookings.filter((b) =>
      ['requested', 'approved', 'paid'].includes(b.status)
    ).length,
    reviewsCount: reviews.length,
  };

  const activeItem = SIDEBAR_ITEMS.find((i) => i.id === activeTab) || SIDEBAR_ITEMS[0];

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
          aria-label="Toggle dashboard menu"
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
            {/* Student Mini Profile */}
            <div className="flex items-center gap-3 px-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-11 h-11 rounded-2xl bg-brand-blue text-white flex items-center justify-center font-black text-base overflow-hidden shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  (user?.name || 'S').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] font-semibold text-brand-blue uppercase tracking-wide">
                  Student
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                let badgeCount = null;
                if (item.id === 'saved' && stats.savedCount > 0) badgeCount = stats.savedCount;
                if (item.id === 'bookings' && stats.activeBookingsCount > 0)
                  badgeCount = stats.activeBookingsCount;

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

        {/* Main Content Panel */}
        <main className="flex-1 min-w-0 w-full">
          {activeTab === 'overview' && (
            <OverviewTab
              user={user}
              stats={stats}
              recentlyViewed={recentlyViewed}
              recommendations={recData.recommendations}
              isColdStart={recData.isColdStart}
              pendingCsatBookings={csatState.pendingBookings}
              isLoading={loadingCore}
              onNavigateTab={navigateTab}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsTab
              bookings={bookings}
              ratedBookingIds={csatState.ratedBookingIds}
              onCsatSubmitted={fetchCsatEligibility}
              isLoading={loadingCore}
              onRefresh={fetchBookings}
            />
          )}

          {activeTab === 'saved' && (
            <SavedTab
              savedListings={savedListings}
              isLoading={loadingCore}
              onToggleSave={handleToggleSave}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsTab
              reviews={reviews}
              isLoading={loadingCore}
              onRefresh={fetchReviews}
            />
          )}

          {activeTab === 'messages' && <MessagesTab user={user} />}

          {activeTab === 'recommendations' && (
            <RecommendationsTab
              recommendations={recData.recommendations}
              becauseYouViewed={recData.becauseYouViewed}
              isColdStart={recData.isColdStart}
              meta={recData.meta}
              isLoading={loadingRecs}
              onRefresh={fetchRecommendations}
              onNavigateTab={navigateTab}
            />
          )}

          {activeTab === 'preferences' && (
            <PreferencesTab
              user={user}
              updateProfile={updateProfile}
              onPreferencesSaved={fetchRecommendations}
            />
          )}

          {activeTab === 'referrals' && (
            <ReferralsTab referralData={referralData} isLoading={loadingReferrals} />
          )}

          {activeTab === 'support' && (
            <SupportTicketsPanel
              title="My Support Tickets"
              subtitle="Track open disputes, refund requests, and responses from our Alandi helpdesk."
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default StudentDashboardPage;
