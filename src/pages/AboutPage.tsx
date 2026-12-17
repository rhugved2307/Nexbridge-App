import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  Eye,
  Globe2,
  GraduationCap,
  Layers,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { ScrollReveal } from '../components/ui/ScrollEffects';
import { HeroNetworkVisual } from '../components/about/HeroNetworkVisual';
import { PlatformDifferentiationVisual } from '../components/about/PlatformDifferentiationVisual';

const ECOSYSTEM_CARDS = [
  {
    eyebrow: 'STUDENTS',
    title: 'Student & Independent Builders',
    description:
      'Form multidisciplinary teams, build inside structured Kanban workspaces, access AI roadmaps, and turn academic prototypes into public venture portfolios.',
    icon: Rocket,
    to: '/register',
    actionLabel: 'Launch a project',
  },
  {
    eyebrow: 'EDUCATORS',
    title: 'Teachers & Mentors',
    description:
      'Assign guided innovation tracks, review milestone submissions, share structured rubric feedback, and mentor high-potential student teams.',
    icon: GraduationCap,
    to: '/features',
    actionLabel: 'Explore mentorship tools',
  },
  {
    eyebrow: 'INSTITUTIONS',
    title: 'Universities & Departments',
    description:
      'Manage isolated multi-tenant campus spaces, oversee department approvals, verify faculty roles, and measure institutional innovation outcomes.',
    icon: Building2,
    to: '/contact',
    actionLabel: 'Partner with us',
  },
  {
    eyebrow: 'INVESTORS',
    title: 'Venture & Angel Investors',
    description:
      'Discover vetted student and independent startups, review pitch artifacts shared under selective permissions, and request founder meetings.',
    icon: TrendingUp,
    to: '/discover',
    actionLabel: 'Browse vetted ventures',
  },
];

const CORE_PRINCIPLES = [
  {
    eyebrow: 'TRUST AND PRIVACY',
    title: 'Owner-Controlled Visibility',
    description:
      'Every project defaults to member-scoped privacy. Teams explicitly choose when research moves from private drafts to campus review, selected investors, or public showcase.',
    icon: ShieldCheck,
  },
  {
    eyebrow: 'GLOBAL COLLABORATION',
    title: 'Cross-Campus Team Formation',
    description:
      'Unite engineering, design, and business talent across departments, partner institutions, and independent builder communities in one shared workspace.',
    icon: Globe2,
  },
  {
    eyebrow: 'AI-POWERED INNOVATION',
    title: 'Advisory Intelligence',
    description:
      'Server-secured Gemini workflows generate architecture blueprints, tech stacks, pitch outlines, and teammate matches while keeping human mentors in control.',
    icon: Cpu,
  },
  {
    eyebrow: 'REAL-WORLD IMPACT',
    title: 'From Lab Prototype To Launch',
    description:
      'Built to prevent promising student builds from stalling after finals—bridging academic evaluation directly into investor diligence and startup execution.',
    icon: Sparkles,
  },
];

const WORKFLOW_STAGES = [
  {
    step: '01 — DISCOVER',
    title: 'Find Ideas, Skills & Tracks',
    description:
      'Explore open innovation challenges, institutional assignments, and complementary teammates matched to your engineering or domain strengths.',
    icon: Compass,
  },
  {
    step: '02 — CREATE',
    title: 'Architect With AI & Clarity',
    description:
      'Spin up a dedicated workspace with AI-assisted technical blueprints, milestone definitions, and role-verified team permissions from day one.',
    icon: Layers,
  },
  {
    step: '03 — COLLABORATE',
    title: 'Execute & Refine Together',
    description:
      'Run Kanban sprints, exchange project files, message teammates in real time, and incorporate structured mentor and faculty evaluations.',
    icon: Users,
  },
  {
    step: '04 — LAUNCH',
    title: 'Showcase & Connect Capital',
    description:
      'Publish verified outcomes to your portfolio, unlock selected-investor pitch rooms, and transition mature prototypes into funded ventures.',
    icon: Rocket,
  },
];

const DIFFERENTIATORS = [
  {
    title: 'Multi-tenant institutional architecture',
    detail:
      'Strict tenant isolation separates campus cohorts, departments, and administrative analytics while allowing unified cross-ecosystem participation.',
  },
  {
    title: 'Controlled project visibility',
    detail:
      'Granular four-tier access lets creators restrict drafts to team members, campus reviewers, shortlisted investors, or public discovery.',
  },
  {
    title: 'AI project assistance',
    detail:
      'Six advisory Gemini modes assist with ideation, architecture roadmaps, stack selection, pitch preparation, team matching, and pre-review checks.',
  },
  {
    title: 'Cross-institution collaboration',
    detail:
      'Verified students, faculty, and independent builders can collaborate across institutional boundaries without creating duplicate accounts.',
  },
  {
    title: 'Investor discovery',
    detail:
      'Accredited investors filter owner-approved projects by sector, maturity stage, and technology stack, bookmarking deals and scheduling pitches.',
  },
  {
    title: 'Unified project management',
    detail:
      'Kanban sprint boards, milestone deliverables, evaluation rubrics, and project chat live together inside one synchronized workspace.',
  },
];

export function AboutPage() {
  const { firebaseUser } = useAuth();
  const buildTarget = firebaseUser ? '/dashboard' : '/register';

  return (
    <PublicLayout>
      {/* SECTION 4: HERO SECTION */}
      <section className="relative overflow-hidden border-b border-neutral-200 dark:border-[#272727] bg-[#F7F7F5] dark:bg-[#080808]">
        {/* Subtle ambient radial gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/4 w-[640px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(245,166,35,0.12),transparent_68%)] dark:bg-[radial-gradient(circle,rgba(255,140,50,0.14),transparent_68%)] blur-2xl"
        />

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
              ABOUT NEXBRIDGE
            </p>

            <h1
              className="mt-4 font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF] leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.65rem)', textWrap: 'balance' }}
            >
              Turning Ideas Into Impact. Building The Future Together.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-neutral-600 dark:text-[#A1A1AA] leading-relaxed max-w-xl">
              NEXBRIDGE connects students, educators, innovators and investors through one
              intelligent ecosystem designed to transform ideas into real-world impact.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/discover"
                className="btn-interactive inline-flex items-center gap-2 px-6 py-3.5 rounded-md text-sm font-semibold bg-gradient-to-r from-[#F5A623] to-[#FF8C32] text-neutral-950 shadow-[0_0_24px_rgba(245,166,35,0.28)] hover:shadow-[0_0_32px_rgba(255,140,50,0.45)] whitespace-nowrap shrink-0"
              >
                <span>Explore Our Ecosystem</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                to={buildTarget}
                className="btn-interactive inline-flex items-center gap-2 px-6 py-3.5 rounded-md text-sm font-semibold border border-neutral-300 dark:border-[#272727] bg-white dark:bg-[#151515] text-neutral-900 dark:text-[#FFFFFF] hover:border-[#F5A623]/70 dark:hover:border-[#F5A623]/70 whitespace-nowrap shrink-0"
              >
                <span>Start Building</span>
              </Link>
            </div>

            {/* 3 Compact Unboxed Feature Indicators */}
            <div className="mt-12 pt-6 border-t border-neutral-200 dark:border-[#272727] grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="flex items-start gap-2.5">
                <Building2
                  className="w-4 h-4 mt-0.5 text-[#C25E00] dark:text-[#F5A623] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-neutral-700 dark:text-[#A1A1AA] leading-snug">
                  Multi-Institution Collaboration
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles
                  className="w-4 h-4 mt-0.5 text-[#C25E00] dark:text-[#F5A623] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-neutral-700 dark:text-[#A1A1AA] leading-snug">
                  AI-Powered Development
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Globe2
                  className="w-4 h-4 mt-0.5 text-[#C25E00] dark:text-[#F5A623] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-neutral-700 dark:text-[#A1A1AA] leading-snug">
                  Global Innovation Network
                </span>
              </div>
            </div>
          </div>

          {/* Right Hero Visual */}
          <div className="lg:col-span-6">
            <HeroNetworkVisual />
          </div>
        </div>
      </section>

      {/* SECTION 5: ECOSYSTEM OVERVIEW */}
      <ScrollReveal className="border-b border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#111111]">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
              ECOSYSTEM ARCHITECTURE
            </p>
            <h2
              className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF]"
              style={{ textWrap: 'balance' }}
            >
              One Platform. Endless Possibilities.
            </h2>
            <p className="mt-4 text-base text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
              Bringing every part of the innovation journey into one connected ecosystem.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {ECOSYSTEM_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.eyebrow}
                  to={card.to}
                  className="group relative rounded-xl border border-neutral-200 dark:border-[#272727] bg-[#F7F7F5]/60 dark:bg-[#151515] p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#F5A623]/70 hover:shadow-[0_12px_40px_rgba(245,166,35,0.12)]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-[#F5A623]/[0.07] via-transparent to-[#FF8C32]/[0.04]"
                  />
                  <div className="relative z-10">
                    <div className="w-11 h-11 rounded-lg border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#111111] flex items-center justify-center text-[#C25E00] dark:text-[#F5A623] group-hover:border-[#F5A623]/60 transition-colors">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="mt-5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#C25E00] dark:text-[#FF8C32]">
                      {card.eyebrow}
                    </p>
                    <h3 className="mt-1.5 text-lg font-semibold text-neutral-950 dark:text-[#FFFFFF]">
                      {card.title}
                    </h3>
                    <p className="mt-3 text-sm text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  <div className="relative z-10 mt-6 pt-4 border-t border-neutral-200 dark:border-[#272727] flex items-center justify-between text-xs font-semibold text-neutral-800 dark:text-[#FFFFFF] group-hover:text-[#C25E00] dark:group-hover:text-[#F5A623] transition-colors">
                    <span>{card.actionLabel}</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* SECTION 6: CORE VALUES / PRINCIPLES */}
      <ScrollReveal className="border-b border-neutral-200 dark:border-[#272727] bg-[#F7F7F5] dark:bg-[#080808]">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
                CORE PRINCIPLES
              </p>
              <h2
                className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF]"
                style={{ textWrap: 'balance' }}
              >
                Built Around What Matters.
              </h2>
            </div>
            <p className="text-sm text-neutral-600 dark:text-[#A1A1AA] max-w-md leading-relaxed">
              Designed from first principles to balance open cross-campus collaboration with
              enterprise-grade institutional security.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {CORE_PRINCIPLES.map((principle) => {
              const Icon = principle.icon;
              return (
                <article
                  key={principle.eyebrow}
                  className="h-full rounded-xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] p-6 flex flex-col hover:border-[#F5A623]/55 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F5A623]/12 border border-[#F5A623]/30 flex items-center justify-center text-[#C25E00] dark:text-[#F5A623]">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="mt-5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#C25E00] dark:text-[#F5A623]">
                    {principle.eyebrow}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-neutral-950 dark:text-[#FFFFFF]">
                    {principle.title}
                  </h3>
                  <p className="mt-3 text-sm text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                    {principle.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* SECTION 7: HOW NEXBRIDGE WORKS (TIMELINE) */}
      <ScrollReveal className="border-b border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#111111]">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
              EXECUTION WORKFLOW
            </p>
            <h2
              className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF]"
              style={{ textWrap: 'balance' }}
            >
              From Raw Hypothesis To Market-Ready Venture
            </h2>
            <p className="mt-4 text-base text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
              Four structured stages guide every team from initial discovery through verified launch.
            </p>
          </div>

          <div className="relative mt-14">
            {/* Desktop connecting gradient rail */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-6 left-6 right-6 h-px bg-gradient-to-r from-[#F5A623]/70 via-[#FF8C32]/60 to-[#F5A623]/20"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {WORKFLOW_STAGES.map((stage) => {
                const Icon = stage.icon;
                return (
                  <div
                    key={stage.step}
                    className="group relative rounded-xl border border-neutral-200 dark:border-[#272727] bg-[#F7F7F5]/60 dark:bg-[#151515] p-6 hover:border-[#F5A623]/65 transition-colors"
                  >
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="w-12 h-12 rounded-xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#080808] flex items-center justify-center text-[#C25E00] dark:text-[#F5A623] group-hover:border-[#F5A623] group-hover:shadow-[0_0_20px_rgba(245,166,35,0.25)] transition-all">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-mono font-semibold tracking-wider text-[#C25E00] dark:text-[#FF8C32] tabular-nums">
                        {stage.step}
                      </span>
                    </div>

                    <h3 className="mt-6 text-lg font-semibold text-neutral-950 dark:text-[#FFFFFF]">
                      {stage.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                      {stage.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* SECTION 8: PLATFORM DIFFERENTIATION */}
      <ScrollReveal className="border-b border-neutral-200 dark:border-[#272727] bg-[#F7F7F5] dark:bg-[#080808]">
        <section id="differentiation" className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
                WHY NEXBRIDGE
              </p>
              <h2
                className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF]"
                style={{ textWrap: 'balance' }}
              >
                Engineered Beyond Generic Task Trackers
              </h2>
              <p className="mt-4 text-base text-neutral-600 dark:text-[#A1A1AA] leading-relaxed max-w-2xl">
                Traditional campus portals trap work inside silos, while generic developer tools lack
                academic oversight and investor visibility controls. NEXBRIDGE bridges both
                worlds natively.
              </p>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {DIFFERENTIATORS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] p-5 hover:border-[#F5A623]/55 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="w-4 h-4 mt-1 text-[#C25E00] dark:text-[#F5A623] shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950 dark:text-[#FFFFFF]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <PlatformDifferentiationVisual />
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* SECTION 9: FINAL CALL TO ACTION */}
      <ScrollReveal className="bg-[#F7F7F5] dark:bg-[#080808]">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#111111] px-8 py-14 sm:px-14 sm:py-16">
            {/* Ambient orange corner illumination */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[radial-gradient(circle,rgba(245,166,35,0.22),transparent_68%)] dark:bg-[radial-gradient(circle,rgba(255,140,50,0.24),transparent_68%)] blur-xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(255,140,50,0.12),transparent_70%)] blur-xl"
            />

            <div className="relative z-10 max-w-2xl">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#C25E00] dark:text-[#F5A623]">
                START TODAY
              </p>
              <h2
                className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Don&apos;t Just Imagine It. Build It.
              </h2>
              <p className="mt-5 text-base text-neutral-600 dark:text-[#A1A1AA] leading-relaxed">
                Launch your next academic or independent venture with multi-tenant privacy, AI
                architecture support, and direct pathways to mentors and investors.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={buildTarget}
                  className="btn-interactive inline-flex items-center gap-2 px-6 py-3.5 rounded-md text-sm font-semibold bg-gradient-to-r from-[#F5A623] to-[#FF8C32] text-neutral-950 shadow-[0_0_24px_rgba(245,166,35,0.3)] hover:shadow-[0_0_34px_rgba(255,140,50,0.5)] whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/discover"
                  className="btn-interactive inline-flex items-center gap-2 px-6 py-3.5 rounded-md text-sm font-semibold border border-neutral-300 dark:border-[#272727] bg-neutral-50 dark:bg-[#151515] text-neutral-900 dark:text-[#FFFFFF] hover:border-[#F5A623]/70 whitespace-nowrap shrink-0"
                >
                  <Eye className="w-4 h-4 text-[#C25E00] dark:text-[#F5A623]" aria-hidden="true" />
                  <span>Explore Projects</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </PublicLayout>
  );
}
