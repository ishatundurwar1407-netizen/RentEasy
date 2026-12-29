import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, MapPin, Moon, Sun, ShieldCheck, User, LogOut, 
  Heart, LayoutDashboard, Settings, ChevronDown, PlusCircle, 
  Search, Menu, X, ArrowRight, Building2, Utensils, Sparkles, CalendarCheck
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import NotificationDropdown from './NotificationDropdown';

const Navbar = () => {
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, isStudent, isProvider, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Keyboard shortcut Ctrl+K / Cmd+K for quick search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    setIsDropdownOpen(false);
    logout();
    navigate('/');
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      navigate(`/listings?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const getDashboardLink = () => {
    if (isAdmin) return '/admin';
    if (isProvider) return '/provider';
    return '/dashboard';
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Listings', path: '/listings' },
    { name: 'Services', path: '/services' },
    { name: 'Community', path: '/community' },
    { name: 'Help', path: '/help' },
    { name: 'About', path: '/about' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 w-full">
          <div className="flex items-center justify-between h-16 sm:h-18 w-full gap-2">
            
            {/* Logo & Campus Tag */}
            <div className="flex items-center gap-3 sm:gap-6 shrink-0">
              <Link to="/" className="flex items-center gap-2 group shrink-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-blue flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform shrink-0">
                  <Home className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center">
                    Rent<span className="text-brand-orange">Easy</span>
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Student Housing
                  </span>
                </div>
              </Link>

              {/* Launch City Badge */}
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-brand-blue text-xs font-semibold border border-blue-100 dark:border-blue-900">
                <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                <span>Alandi, Pune (MITAOE)</span>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-semibold text-slate-600 dark:text-slate-300">
              {navLinks.map((link) => {
                const isActive =
                  link.path === '/'
                    ? location.pathname === '/'
                    : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`transition-colors py-1 ${
                      isActive 
                        ? 'text-brand-blue dark:text-blue-400 font-bold border-b-2 border-brand-blue' 
                        : 'hover:text-brand-blue dark:hover:text-white'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            {/* Right Side Actions */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              
              {/* Quick Search Trigger Icon */}
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search listings"
                className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors text-xs font-medium"
              >
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="hidden sm:inline text-slate-400">Search...</span>
                <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 rounded border border-slate-200 dark:border-slate-700">
                  ⌘K
                </kbd>
              </button>

              {/* Theme Toggle Button */}
              <button
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                {isDark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>

              {/* In-App Notifications Bell Dropdown */}
              {isAuthenticated && <NotificationDropdown />}

              {/* Authentication Buttons / User Profile Menu */}
              {!isAuthenticated ? (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center text-xs font-bold px-3.5 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-brand-blue text-white hover:bg-brand-blueHover shadow-sm transition-all"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Sign Up</span>
                  </Link>
                </div>
              ) : (
                <div className="relative flex items-center gap-2" ref={dropdownRef}>
                  {isProvider && (
                    <Link
                      to="/provider"
                      className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-brand-orange text-white hover:bg-brand-orangeHover shadow-xs transition-all"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Manage</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-2 p-1.5 pr-2.5 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors"
                    aria-expanded={isDropdownOpen}
                  >
                    <div className="w-8 h-8 rounded-xl bg-brand-blue text-white flex items-center justify-center font-bold text-xs overflow-hidden shadow-xs">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        user?.name?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="hidden sm:flex flex-col text-left">
                      <span className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {user?.name?.split(' ')[0]}
                      </span>
                      <span className="text-[10px] font-semibold text-brand-blue capitalize">
                        {user?.role}
                      </span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {/* Dropdown Menu */}
                  {isDropdownOpen && (
                    <div className="absolute right-0 top-12 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft-lg py-2 z-50">
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {user?.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {user?.email}
                        </p>
                        <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider text-brand-blue bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">
                          {user?.role}
                        </span>
                      </div>

                      <div className="py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <Link
                          to={getDashboardLink()}
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-blue transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-slate-400" />
                          <span>{isAdmin ? 'Admin Dashboard' : isProvider ? 'Host Dashboard' : 'Student Dashboard'}</span>
                        </Link>

                        {(isProvider || isAdmin) && (
                          <Link
                            to="/provider/bookings"
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-blue transition-colors"
                          >
                            <CalendarCheck className="w-4 h-4 text-brand-orange" />
                            <span>Booking Requests</span>
                          </Link>
                        )}

                        <Link
                          to={isStudent ? '/dashboard?tab=saved' : '/profile'}
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-blue transition-colors"
                        >
                          <Heart className="w-4 h-4 text-slate-400" />
                          <span>Saved Wishlist ({user?.savedListings?.length || 0})</span>
                        </Link>

                        <Link
                          to={isStudent ? '/dashboard?tab=preferences' : '/profile'}
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-blue transition-colors"
                        >
                          <Settings className="w-4 h-4 text-slate-400" />
                          <span>Profile & Preferences</span>
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Mobile Menu Hamburger Toggle */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-6 space-y-3">
            <div className="space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className="block px-3 py-2.5 rounded-xl font-bold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-blue transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </div>

            {!isAuthenticated && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                <Link
                  to="/login"
                  className="flex-1 text-center py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="flex-1 text-center py-2.5 rounded-xl text-xs font-bold bg-brand-blue text-white shadow-xs"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Global Quick Search Modal */}
      <Modal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        title="Search Stays & Services in Alandi"
        subtitle="Search by property name, campus area, or amenity"
        size="md"
      >
        <form onSubmit={handleQuickSearch} className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. Boys PG near MITAOE, AC room, Veg Mess..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Popular Searches near MITAOE
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Boys PGs', query: 'Boys' },
                { label: 'Girls Hostels', query: 'Girls' },
                { label: 'Student Messes', query: 'Mess' },
                { label: 'WiFi & Meals', query: 'wifi' },
                { label: 'Under ₹5,000', query: '5000' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    navigate(`/listings?q=${chip.query}`);
                  }}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-brand-blue transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsSearchOpen(false)}>
              Cancel
            </Button>
            <Button variant="accent" size="sm" type="submit" icon={ArrowRight} iconPosition="right">
              Search Now
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default Navbar;
