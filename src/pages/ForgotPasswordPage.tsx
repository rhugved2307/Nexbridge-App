import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { forgotPasswordSchema } from '../validations/schemas';

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotValues) => {
    setError(null);
    try {
      await resetPassword(values.email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-6 py-16">
        <div className="rounded-2xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-7 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Enter the email address associated with your account and we will send a reset link.
          </p>

          {sent ? (
            <div className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
              Password reset instructions have been sent if an account exists for that email.
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
                  {error}
                </div>
              )}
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
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-neutral-600 dark:text-[#A3A3A3]">
            Remember your password?{' '}
            <Link to="/login" className="text-[#C25E00] dark:text-[#FF8C1A] font-medium hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
