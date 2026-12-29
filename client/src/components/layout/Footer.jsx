import React, { useState } from 'react';
import { 
  Home, Heart, Shield, HelpCircle, Mail, MapPin, 
  Phone, Send, Instagram, Linkedin, Twitter, Youtube, CheckCircle2 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import showToast from '../common/Toast';

const Footer = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      showToast.error('Please enter a valid email address.');
      return;
    }
    setIsSubscribed(true);
    showToast.success('Thank you! You are now subscribed to RentEasy campus alerts.');
    setNewsletterEmail('');
  };

  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors mt-auto">
      {/* Newsletter Signup Banner */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="text-center lg:text-left space-y-1">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Stay updated with new student housing near MITAOE
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Get instant notifications when verified rooms, PGs, or messes open in Alandi.
              </p>
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="w-full max-w-md flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your college email address..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  required
                />
              </div>
              <button
                type="submit"
                className="bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 shrink-0"
              >
                <span>Subscribe</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          
          {/* Brand Info & Mission (Cols 1 & 2 on large screens) */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-blue flex items-center justify-center text-white shadow-md">
                <Home className="w-5 h-5" />
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-white">
                Rent<span className="text-brand-orange">Easy</span>
              </span>
            </Link>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              RentEasy is an all-in-one student housing & local essential services platform helping students find verified PGs, hostels, messes, laundry, and daily transport with zero brokerage.
            </p>

            <div className="space-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>Campus Desk: Survey 12, Kelgaon Road, Alandi, Pune 412105 (Near MITAOE Gate #2)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-blue shrink-0" />
                <span>support@renteasy.in</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>+91 98230 77889 / +91 80870 12345</span>
              </div>
            </div>

            {/* Social Media Icons */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="RentEasy on Instagram"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="RentEasy on LinkedIn"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="RentEasy on Twitter"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-sky-50 hover:text-sky-500 dark:hover:bg-sky-950/40 transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="RentEasy on YouTube"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Column 1: Explore Stays */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Explore Stays
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/listings?category=pg&genderType=boys" className="hover:text-brand-blue transition-colors">
                  Boys PGs in Alandi
                </Link>
              </li>
              <li>
                <Link to="/listings?category=pg&genderType=girls" className="hover:text-brand-blue transition-colors">
                  Girls Hostels & PGs
                </Link>
              </li>
              <li>
                <Link to="/listings?category=flat" className="hover:text-brand-blue transition-colors">
                  1RK & 1BHK Student Flats
                </Link>
              </li>
              <li>
                <Link to="/listings?category=hostel" className="hover:text-brand-blue transition-colors">
                  Full-Service Hostels
                </Link>
              </li>
              <li>
                <Link to="/listings?verifiedOnly=true" className="hover:text-brand-blue transition-colors flex items-center gap-1.5 text-brand-blue font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Verified Listings Only</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Campus Services */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Campus Services
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/services" className="hover:text-brand-blue transition-colors font-semibold text-slate-800 dark:text-slate-200">
                  All Campus Services
                </Link>
              </li>
              <li>
                <Link to="/services?types=mess" className="hover:text-brand-blue transition-colors">
                  Messes &amp; Tiffin Subscriptions
                </Link>
              </li>
              <li>
                <Link to="/services?types=laundry" className="hover:text-brand-blue transition-colors">
                  Doorstep Laundry
                </Link>
              </li>
              <li>
                <Link to="/services?types=transport" className="hover:text-brand-blue transition-colors">
                  Campus Shuttles &amp; Autos
                </Link>
              </li>
              <li>
                <Link to="/services?types=healthcare" className="hover:text-brand-blue transition-colors">
                  24/7 Clinics &amp; Pharmacies
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-brand-blue transition-colors">
                  Student Community Forum
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: For Providers */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Company &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/provider/register" className="hover:text-brand-blue transition-colors font-semibold text-brand-orange">
                  List Your Property Free
                </Link>
              </li>
              <li>
                <Link to="/ambassador" className="hover:text-brand-blue transition-colors font-semibold">
                  Student Ambassador Program
                </Link>
              </li>
              <li>
                <Link to="/provider?tab=subscription" className="hover:text-brand-blue transition-colors">
                  Provider Subscription Plans
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-brand-blue transition-colors">
                  Help Center &amp; FAQs
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-blue transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-blue transition-colors">
                  About RentEasy
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Legal Copyright */}
        <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="text-center sm:text-left">© {new Date().getFullYear()} RentEasy Technologies Inc. Built with ❤️ for Pune Students.</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-6 gap-y-2">
            <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms#refund" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Refund Policy
            </Link>
            <Link to="/about#safety" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Student Safety
            </Link>
            <Link to="/contact" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
