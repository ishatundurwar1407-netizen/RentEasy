import React from 'react';

/**
 * Reusable Skeleton loader primitives with smooth pulse shimmer animations.
 */
export const Skeleton = ({ className = '', ...props }) => (
  <div
    className={`bg-slate-200 dark:bg-slate-800 animate-pulse rounded-xl ${className}`}
    aria-hidden="true"
    {...props}
  />
);

export const SkeletonText = ({ lines = 3, className = '' }) => (
  <div className={`space-y-2.5 ${className}`} aria-hidden="true">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
      />
    ))}
  </div>
);

export const SkeletonThumbnail = ({ className = '' }) => (
  <Skeleton className={`w-full aspect-4/3 rounded-2xl ${className}`} />
);

export const SkeletonCard = ({ className = '' }) => (
  <div
    className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4 shadow-xs ${className}`}
    aria-hidden="true"
  >
    <Skeleton className="w-full h-48 rounded-xl" />
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-5 w-14" />
      </div>
      <Skeleton className="h-4 w-1/2" />
    </div>
    <div className="flex gap-2 pt-2">
      <Skeleton className="h-6 w-16 rounded-md" />
      <Skeleton className="h-6 w-16 rounded-md" />
      <Skeleton className="h-6 w-16 rounded-md" />
    </div>
    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-8 w-24 rounded-lg" />
    </div>
  </div>
);

export default Skeleton;
