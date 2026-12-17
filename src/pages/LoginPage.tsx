import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { loginSchema } from '../validations/schemas';

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { firebaseUser, signInWithGoogle, loginWithEmail } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  if (firebaseUser && firebaseUser.emailVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogle = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle('student');
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const onSubmit = async (values: LoginValues) => {
    setAuthError(null);
    try {
      await loginWithEmail(values.email, values.password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In below or enable Email/Password in Firebase Authentication.'
        );
      } else {
        setAuthError(msg);
      }
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left SaaS Trust & Ecosystem Panel */}
        <div className="lg:col-span-6 rounded-2xl border border-neutral-200 dark:border-[#262626] bg-neutral-950 text-[#F5F5F5] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FF8C1A]/20 blur-3xl"
          />
          <div className="relative">
            <p className="text-xs font-mono uppercase tracking-wider text-[#FF8C1A]">
              NEXBRIDGE Identity
            </p>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              One verified account across campus labs, global teams, and venture showcases
            </h2>
            <p className="mt-4 text-sm text-[#A3A3A3] leading-relaxed">
              Every project workspace respects 4-tier privacy controls, tenant isolation, and
              granular member permissions enforced directly by Firestore security rules.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-neutral-200">
              {[
                {
                  icon: ShieldCheck,
                  text: 'Multi-tenant institutional memberships and independent builder tracks',
                },
                {
                  icon: Lock,
                  text: 'Owner-controlled Private, Institution, Selected Investors, and Public modes',
                },
                {
                  icon: Sparkles,
                  text: 'Server-verified Gemini AI Architect, Pitch Assistant, and Mentor Studio',
                },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3">
                  <span className="mt-0.5 w-6 h-6 rounded-md bg-[#FF8C1A]/15 text-[#FF8C1A] flex items-center justify-center shrink-0">
                    <item.icon className="w-3.5 h-3.5" />
                  </span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-10 pt-6 border-t border-neutral-800 flex items-center gap-3 text-xs text-[#A3A3A3]">
            <Check className="w-4 h-4 text-[#FF8C1A]" />
            <span>Email verification enforced before workspace read/write access</span>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-6 rounded-2xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-8 sm:p-10 flex flex-col justify-center">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            Sign in to NEXBRIDGE
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Access your projects, mentorship evaluations, and real-time discussions.
          </p>

          {authError && (
            <div className="mt-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300 leading-relaxed">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading}
            className="btn-interactive mt-6 w-full py-2.5 px-4 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] hover:border-[#FF8C1A]/60 text-sm font-medium text-neutral-900 dark:text-neutral-100 disabled:opacity-60"
          >
            {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
            <span className="flex-1 h-px bg-neutral-200 dark:bg-[#262626]" />
            <span>or sign in with email</span>
            <span className="flex-1 h-px bg-neutral-200 dark:bg-[#262626]" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                placeholder="you@university.edu"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                {...register('password')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-interactive w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] hover:shadow-[0_0_24px_rgba(255,140,26,0.38)] disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-neutral-600 dark:text-[#A3A3A3]">
            New to NEXBRIDGE?{' '}
            <Link to="/register" className="text-[#C25E00] dark:text-[#FF8C1A] font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
