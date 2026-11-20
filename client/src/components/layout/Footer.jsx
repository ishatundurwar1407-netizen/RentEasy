import React from 'react';
import { Home, Heart, Shield, HelpCircle, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-blue flex items-center justify-center text-white">
                <Home className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                Rent<span className="text-brand-orange">Easy</span>
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Affordable student housing and local services in one place. Verified PGs, hostels, messes, and laundry around college campuses.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="w-4 h-4 text-brand-orange shrink-0" />
              <span>Pilot Launch: Alandi, Pune (MITAOE Campus)</span>
            </div>
          </div>

          {/* Student Hub */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              For Students
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/listings?category=pg" className="hover:text-brand-blue transition-colors">
                  Boys & Girls PGs
                </Link>
              </li>
              <li>
                <Link to="/listings?category=hostel" className="hover:text-brand-blue transition-colors">
                  Student Hostels
                </Link>
              </li>
              <li>
                <Link to="/listings?category=mess" className="hover:text-brand-blue transition-colors">
                  Daily Messes & Tiffins
                </Link>
              </li>
              <li>
                <Link to="/listings?category=laundry" className="hover:text-brand-blue transition-colors">
                  Campus Laundry Services
                </Link>
              </li>
            </ul>
          </div>

          {/* Providers & Landlords */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Property Owners
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/provider/register" className="hover:text-brand-blue transition-colors">
                  List Your Property
                </Link>
              </li>
              <li>
                <Link to="/provider/plans" className="hover:text-brand-blue transition-colors">
                  Subscription Plans
                </Link>
              </li>
              <li>
                <Link to="/provider/guidelines" className="hover:text-brand-blue transition-colors">
                  Verification Guidelines
                </Link>
              </li>
              <li>
                <Link to="/provider/dashboard" className="hover:text-brand-blue transition-colors">
                  Provider Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Support */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Trust & Support
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span>Verified Badge Standards</span>
              </li>
              <li className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-brand-blue" />
                <span>Help Center & FAQs</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-orange" />
                <span>support@renteasy.in</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-200 dark:border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} RentEasy Technologies. All rights reserved.</p>
          <div className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for engineering students & newcomers</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
