import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface StatusIndicatorProps {
  status: string;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const normalized = status.toLowerCase();
  if (
    normalized === 'approved' ||
    normalized === 'completed' ||
    normalized === 'done' ||
    normalized === 'accepted' ||
    normalized === 'evaluated' ||
    normalized === 'resolved' ||
    normalized === 'active'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (
    normalized === 'rejected' ||
    normalized === 'declined' ||
    normalized === 'suspended' ||
    normalized === 'archived' ||
    normalized === 'revoked'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (
    normalized === 'pending' ||
    normalized === 'under review' ||
    normalized === 'under_review' ||
    normalized === 'review' ||
    normalized === 'open'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C25E00] dark:text-[#F59E0B] whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-[#FFA940] whitespace-nowrap shrink-0">
      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
      <span className="capitalize">{status.replace(/_/g, ' ')}</span>
    </span>
  );
}
