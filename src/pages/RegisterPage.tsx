import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Globe, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { registerSchema } from '../validations/schemas';
import { UserRole } from '../types/models';

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { firebaseUser, signInWithGoogle, registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [googleRole, setGoogleRole] = useState<UserRole>('student');
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      requestedRole: 'student',
    },
  });

  if (firebaseUser && firebaseUser.emailVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogleSignUp = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle(googleRole);
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google registration failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const onSubmit = async (values: RegisterValues) => {
    setAuthError(null);
    try {
      const skills = (values.skillsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      const result = await registerWithEmail({
        displayName: values.displayName,
        email: values.email,
        password: values.password,
        requestedRole: values.requestedRole,
        institutionName: values.institutionName,
        departmentName: values.departmentName,
        skills,
      });
      if (result.needsVerification) {
        setVerificationSent(true);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-up is not yet enabled in Firebase Console. Use Google Registration above or enable Email/Password in Firebase Console.'
        );
      } else {
        setAuthError(msg);
      }
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-[#262626] bg-neutral-950 text-[#F5F5F5] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#FF8C1A]/20 blur-3xl"
          />
          <div className="relative space-y-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#FF8C1A]">
                Hybrid Ecosystem Onboarding
              </p>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
                Build with campuses or independently
              </h2>
              <p className="mt-3 text-sm text-[#A3A3A3] leading-relaxed">
                Start immediately as a student or independent developer, or request verified
                teacher, faculty, or investor credentials from the same identity.
              </p>
            </div>

            <div className="space-y-4 text-sm text-neutral-200">
              <div className="flex items-start gap-3">
                <Globe className="w-4 h-4 text-[#FF8C1A] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold">Global Collaboration</p>
                  <p className="text-xs text-[#A3A3A3]">
                    Leave institution blank to join as an independent developer and connect with teams globally.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="w-4 h-4 text-[#FF8C1A] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold">Multi-Institution Ready</p>
                  <p className="text-xs text-[#A3A3A3]">
                    Join multiple universities or innovation hubs from your profile without duplicate accounts.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#FF8C1A] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold">Verified Role Governance</p>
                  <p className="text-xs text-[#A3A3A3]">
                    Elevated teacher, faculty, and investor roles require administrator or faculty approval.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-8 sm:p-10">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            Create your NEXBRIDGE account
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Student and builder accounts activate immediately. Elevated roles undergo verification.
          </p>

          {verificationSent ? (
            <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-neutral-700 dark:text-neutral-200">
              <p className="font-semibold text-emerald-700 dark:text-[#F59E0B]">
                Verification email sent
              </p>
              <p className="mt-2 text-xs leading-relaxed">
                Check your inbox and open the verification link to activate your account, then sign in.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-block px-4 py-2 rounded-lg text-xs font-semibold bg-[#FF8C1A] text-neutral-950"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              {authError && (
                <div className="mt-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300 leading-relaxed">
                  {authError}
                </div>
              )}

              <div className="mt-6 p-4 rounded-xl border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] space-y-3">
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Select Intended Ecosystem Role
                </label>
                <select
                  value={googleRole}
                  onChange={(e) => setGoogleRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
                >
                  <option value="student">Student / Independent Builder (Instant Access)</option>
                  <option value="teacher">Teacher / Mentor (Requires Approval)</option>
                  <option value="faculty">Department Faculty (Requires Admin Approval)</option>
                  <option value="investor">Venture Investor (Requires Verification)</option>
                </select>
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={googleLoading}
                  className="btn-interactive w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] hover:shadow-[0_0_24px_rgba(255,140,26,0.38)] disabled:opacity-60"
                >
                  {googleLoading ? 'Creating Account...' : 'Continue with Google'}
                </button>
              </div>

              <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
                <span className="flex-1 h-px bg-neutral-200 dark:bg-[#262626]" />
                <span>or register with email</span>
                <span className="flex-1 h-px bg-neutral-200 dark:bg-[#262626]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    {...register('displayName')}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                    placeholder="Alex Rivera"
                  />
                  {errors.displayName && (
                    <p className="mt-1 text-xs text-rose-500">{errors.displayName.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      {...register('email')}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                      placeholder="alex@university.edu"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      {...register('password')}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                      placeholder="Min 8 characters"
                    />
                    {errors.password && (
                      <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Requested Role
                    </label>
                    <select
                      {...register('requestedRole')}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    >
                      <option value="student">Student / Independent Builder</option>
                      <option value="teacher">Teacher (Approval Required)</option>
                      <option value="faculty">Faculty (Approval Required)</option>
                      <option value="investor">Investor (Verification Required)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Institution / Organization (optional)
                    </label>
                    <input
                      {...register('institutionName')}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                      placeholder="Leave blank if independent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Key Skills (comma-separated)
                  </label>
                  <input
                    {...register('skillsText')}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    placeholder="TypeScript, Machine Learning, CAD, Product Strategy"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-interactive w-full py-2.5 px-4 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626] hover:border-[#FF8C1A]/60 hover:bg-neutral-100 dark:hover:bg-[#191919] disabled:opacity-60"
                >
                  {isSubmitting ? 'Registering...' : 'Register with Email'}
                </button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-xs text-neutral-600 dark:text-[#A3A3A3]">
            Already registered?{' '}
            <Link to="/login" className="text-[#C25E00] dark:text-[#FF8C1A] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
