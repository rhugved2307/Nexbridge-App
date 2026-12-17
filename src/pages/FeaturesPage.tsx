import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';

const FEATURE_MODULES = [
  {
    index: '01.',
    title: 'Project Studio & Kanban Engine',
    summary:
      'Create multi-stage innovation projects with structured tech stacks, granular 9-key member permissions, Kanban task boards, milestone timelines, file vaults, and discussion threads.',
  },
  {
    index: '02.',
    title: 'Multi-Tenant & Independent Ecosystems',
    summary:
      'Participate across multiple verified colleges and departments or collaborate globally as an independent builder—all from one verified account.',
  },
  {
    index: '03.',
    title: '6-Mode Gemini AI Project Suite',
    summary:
      'Server-side Gemini integration powering Blueprint Generation, System Architect, Pitch Assistant, Skill-Based Team Matcher, AI Project Mentor, and Preliminary Evaluator.',
  },
  {
    index: '04.',
    title: '4-Tier Controlled Visibility & Deal Flow',
    summary:
      'Scope workspaces to Private, Institution-Only, Selected Investors, or sanitized Public Showcase with direct pitch scheduling and watchlists.',
  },
  {
    index: '05.',
    title: 'Real-Time Messaging & Alerts',
    summary:
      'Direct one-to-one and project-scoped conversations with real-time Firestore message delivery, meeting confirmations, and live workspace notifications.',
  },
  {
    index: '06.',
    title: 'Institutional Verification & Audit Trails',
    summary:
      'Faculty and admin consoles to verify institutions, approve tenant memberships and role upgrades, moderate reports, and track audit logs.',
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B]">Platform Capabilities</p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            Everything required to take an academic concept to launch
          </h1>
          <p className="mt-4 text-base text-neutral-600 dark:text-[#A3A3A3]">
            Designed for depth without clutter—every workflow connects directly to live database
            records, Firestore security policies, and real-time collaboration channels.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURE_MODULES.map((m) => (
            <div
              key={m.index}
              className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6"
            >
              <span className="text-xs font-mono text-[#C25E00] dark:text-[#FFA940] tabular-nums">
                {m.index}
              </span>
              <h2 className="mt-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {m.title}
              </h2>
              <p className="mt-2 text-sm text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                {m.summary}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex items-center gap-4">
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] transition-colors"
          >
            Create Free Account
          </Link>
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#121212] transition-colors"
          >
            Sign In
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
