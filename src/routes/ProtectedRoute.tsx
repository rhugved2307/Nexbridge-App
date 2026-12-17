import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types/models';
import { AppLayout } from '../layouts/AppLayout';
import { SkeletonCard } from '../components/ui/Skeleton';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { authReady, firebaseUser, profile, activeRole, resendVerification, logout } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#070707] p-8 max-w-5xl mx-auto space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (!firebaseUser.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070707] px-6">
        <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-7">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Verify your email to continue
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-[#A3A3A3]">
            Please click the verification link sent to <strong>{firebaseUser.email}</strong> before accessing your workspace.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => resendVerification()}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A]"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-[#262626]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && profile && !allowedRoles.includes(activeRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}
