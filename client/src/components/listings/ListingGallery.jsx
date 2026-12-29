import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Images, X, ChevronLeft, ChevronRight, 
  Maximize2, Eye, Sparkles 
} from 'lucide-react';

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80';

const ListingGallery = ({ images = [], title = 'Property Image' }) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const displayImages = images.length > 0 ? images : [DEFAULT_IMAGE];

  const openLightbox = (index) => {
    setActivePhotoIndex(index);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
  };

  const handleNext = useCallback(() => {
    setActivePhotoIndex((prev) => (prev + 1) % displayImages.length);
  }, [displayImages.length]);

  const handlePrev = useCallback(() => {
    setActivePhotoIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  }, [displayImages.length]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, handleNext, handlePrev]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    if (isLightboxOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isLightboxOpen]);

  return (
    <div className="relative">
      {/* ================= DESKTOP & TABLET GALLERY ================= */}
      <div className="hidden sm:grid grid-cols-4 grid-rows-2 gap-3 h-[420px] rounded-2xl overflow-hidden shadow-soft border border-slate-200/80 dark:border-slate-800">
        {/* Main Featured Photo (Spans 2 cols, 2 rows) */}
        <div 
          onClick={() => openLightbox(0)}
          className="col-span-2 row-span-2 relative group cursor-pointer overflow-hidden bg-slate-900"
        >
          <img
            src={displayImages[0]}
            alt={`${title} - Main photo`}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
          <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Featured View</span>
          </div>
        </div>

        {/* Supporting Photos (Grid of 4) */}
        {[1, 2, 3, 4].map((idx) => {
          const imgUrl = displayImages[idx] || displayImages[0];
          const isLastSlot = idx === 4;
          const hasMore = displayImages.length > 5;

          return (
            <div
              key={idx}
              onClick={() => openLightbox(idx < displayImages.length ? idx : 0)}
              className="relative group cursor-pointer overflow-hidden bg-slate-900"
            >
              <img
                src={imgUrl}
                alt={`${title} - Photo ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />

              {/* +N More Photos Overlay */}
              {isLastSlot && hasMore && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center text-white p-2 text-center group-hover:bg-slate-950/85 transition-colors">
                  <span className="text-2xl font-black">+{displayImages.length - 4}</span>
                  <span className="text-xs font-medium text-slate-300">View All Photos</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ================= MOBILE GALLERY CAROUSEL ================= */}
      <div className="sm:hidden relative h-72 rounded-2xl overflow-hidden shadow-soft border border-slate-200 dark:border-slate-800">
        <img
          src={displayImages[activePhotoIndex]}
          alt={`${title} - Photo ${activePhotoIndex + 1}`}
          onClick={() => openLightbox(activePhotoIndex)}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

        {/* Mobile Navigation Arrows */}
        {displayImages.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-black/70 transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-black/70 transition-colors"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Mobile Counter Pill */}
        <div className="absolute bottom-3 right-3 bg-black/65 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full">
          {activePhotoIndex + 1} / {displayImages.length}
        </div>
      </div>

      {/* Floating "View All Photos" Button (Desktop) */}
      <button
        onClick={() => openLightbox(0)}
        className="hidden sm:flex absolute bottom-4 right-4 items-center gap-2 px-4 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-800 dark:text-slate-100 font-bold text-xs shadow-lg hover:bg-white dark:hover:bg-slate-900 transition-all border border-slate-200 dark:border-slate-700"
      >
        <Images className="w-4 h-4 text-brand-blue" />
        <span>View all {displayImages.length} photos</span>
      </button>

      {/* ================= FULL-SCREEN LIGHTBOX MODAL ================= */}
      <AnimatePresence>
        {isLightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between"
          >
            {/* Lightbox Top Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 text-white">
              <div className="flex items-center gap-3">
                <span className="font-bold text-sm tracking-wide text-slate-300">
                  {title}
                </span>
                <span className="text-xs bg-white/15 px-2.5 py-1 rounded-full text-slate-300 font-medium">
                  {activePhotoIndex + 1} of {displayImages.length}
                </span>
              </div>
              <button
                onClick={closeLightbox}
                className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                aria-label="Close photo viewer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Lightbox Main Stage */}
            <div className="relative flex-1 flex items-center justify-center p-4 select-none">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activePhotoIndex}
                  src={displayImages[activePhotoIndex]}
                  alt={`${title} - Photo ${activePhotoIndex + 1}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="max-h-[75vh] max-w-[92vw] object-contain rounded-lg shadow-2xl"
                />
              </AnimatePresence>

              {/* Prev / Next Buttons */}
              {displayImages.length > 1 && (
                <>
                  <button
                    onClick={handlePrev}
                    className="absolute left-6 top-1/2 -translate-y-1/2 p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all shadow-xl"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  <button
                    onClick={handleNext}
                    className="absolute right-6 top-1/2 -translate-y-1/2 p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all shadow-xl"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-7 h-7" />
                  </button>
                </>
              )}
            </div>

            {/* Lightbox Bottom Thumbnail Filmstrip */}
            <div className="px-6 py-4 border-t border-white/10 overflow-x-auto flex items-center justify-center gap-3">
              {displayImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`relative shrink-0 w-16 h-12 rounded-lg overflow-hidden transition-all ${
                    idx === activePhotoIndex
                      ? 'ring-2 ring-brand-blue scale-105 shadow-md'
                      : 'opacity-50 hover:opacity-80'
                  }`}
                >
                  <img src={img} alt={`${title} thumbnail ${idx + 1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ListingGallery;
