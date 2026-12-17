import React from 'react';

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 animate-pulse">
      <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-4 h-6 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-3 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-2 h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

export function SkeletonTable({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#262626] bg-white dark:bg-[#121212] divide-y divide-slate-200 dark:divide-[#262626]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
          <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-1/5 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}
