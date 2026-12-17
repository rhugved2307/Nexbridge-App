import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PublicLayout } from '../layouts/PublicLayout';
import { contactSchema } from '../validations/schemas';

type ContactValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      role: 'University / Faculty',
    },
  });

  const onSubmit = async (values: ContactValues) => {
    setServerError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSubmittedRef(data.referenceId || 'CONFIRMED');
      reset();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to submit message');
    }
  };

  return (
    <PublicLayout>
      <section className="max-w-3xl mx-auto px-6 py-16 lg:py-24">
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B]">
          Institutional &amp; Investor Inquiries
        </p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
          Contact NEXBRIDGE
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-[#A3A3A3]">
          Reach out to onboard a university department, verify an incubator, or partner as an
          institutional investor.
        </p>

        {submittedRef ? (
          <div className="mt-8 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6">
            <h2 className="text-lg font-semibold text-emerald-700 dark:text-[#F59E0B]">
              Inquiry received
            </h2>
            <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
              Reference ID: <span className="font-mono font-medium">{submittedRef}</span>. Our
              partnerships team will follow up via email.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="mt-4 px-4 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A]"
            >
              Send Another Inquiry
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-8 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 sm:p-8 space-y-5"
          >
            {serverError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300">
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Full Name
                </label>
                <input
                  {...register('name')}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                  placeholder="Dr. Maya Lin"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  {...register('email')}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                  placeholder="maya.lin@university.edu"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Organization / Institution
                </label>
                <input
                  {...register('organization')}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                  placeholder="Pacific Institute of Technology"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Inquiry Type
                </label>
                <select
                  {...register('role')}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                >
                  <option value="University / Faculty">University / Faculty</option>
                  <option value="Investor / Venture Fund">Investor / Venture Fund</option>
                  <option value="Student Organization">Student Organization</option>
                  <option value="General Support">General Support</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                {...register('message')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
                placeholder="Tell us about your department, cohort size, or investment thesis..."
              />
              {errors.message && (
                <p className="mt-1 text-xs text-rose-500">{errors.message.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </section>
    </PublicLayout>
  );
}
