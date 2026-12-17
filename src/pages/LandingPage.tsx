import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, Sparkles } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { ProjectImage } from '../components/ui/ProjectImage';
import { ScrollReveal, useScrollOffset } from '../components/ui/ScrollEffects';

const SHOWCASE_VENTURES = [
  {
    title: 'NexusGrid AI Microgrid Controller',
    category: 'CleanTech & Energy',
    stage: 'In Progress',
    summary:
      'Edge-intelligent solar and battery load balancing hardware reducing campus peak grid waste.',
    image: '/src/assets/images/project_neural_grid_1797519720143.jpg',
    stack: 'Rust · TypeScript · TensorFlow Lite',
  },
  {
    title: 'MediSense Optical Biosensor',
    category: 'HealthTech & BioMed',
    stage: 'Under Review',
    summary:
      'Continuous non-invasive wearable pulse and perfusion telemetry for outpatient recovery.',
    image: '/src/assets/images/project_bio_sensor_1797519719460.jpg',
    stack: 'C++ · Python · BLE 5.3',
  },
  {
    title: 'AgriVision Autonomous Drone',
    category: 'Robotics & AgriTech',
    stage: 'Completed',
    summary:
      'Multispectral hexacopter executing onboard crop-stress segmentation across commercial farms.',
    image: '/src/assets/images/project_agri_drone_1797519720384.jpg',
    stack: 'ROS2 · PyTorch · PX4',
  },
  {
    title: 'VeriLedger Academic IP Vault',
    category: 'FinTech & Enterprise',
    stage: 'Planning',
    summary:
      'Cryptographic provenance and milestone attribution system for university tech-transfer labs.',
    image: '/src/assets/images/project_fintech_ledger_1797519718156.jpg',
    stack: 'TypeScript · Node.js · WebCrypto',
  },
];

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const scrollY = useScrollOffset();

  return (
    <PublicLayout>
      {/* Hero Section styled with Obsidian & Solar-Orange Contour Composition */}
      <section className="relative overflow-hidden border-b border-neutral-200 dark:border-[#1E1E1E]">
        {/* Sweeping Solar Contour Lines with Subtle Scroll Parallax */}
        <div
          aria-hidden="true"
          style={{ transform: `translate3d(0, ${scrollY * 0.08}px, 0)` }}
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-25 dark:opacity-35 will-change-transform"
        >
          <svg
            className="w-full h-full"
            viewBox="0 0 1440 800"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M-60 560 C 260 510, 420 260, 740 160 C 1020 70, 1280 80, 1500 20"
              stroke="#FF8C1A"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <path
              d="M-60 630 C 290 560, 470 300, 790 190 C 1060 95, 1310 110, 1520 55"
              stroke="#FF8C1A"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
            <path
              d="M-60 700 C 330 610, 520 350, 840 230 C 1100 130, 1340 145, 1540 95"
              stroke="#F59E0B"
              strokeOpacity="0.2"
              strokeWidth="1"
            />
            <path
              d="M-60 770 C 370 660, 570 400, 890 270 C 1140 165, 1370 180, 1560 135"
              stroke="#F59E0B"
              strokeOpacity="0.14"
              strokeWidth="1"
            />
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1
              className="font-bold tracking-tight text-neutral-950 dark:text-[#F5F5F5] leading-[1.06]"
              style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
            >
              Discover{' '}
              <span className="relative inline-block px-1">
                <span className="relative z-10">more</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 180 68"
                  fill="none"
                  className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 w-[calc(100%+1.5rem)] h-[calc(100%+0.75rem)]"
                >
                  <ellipse
                    cx="90"
                    cy="34"
                    rx="84"
                    ry="24"
                    transform="rotate(-3 90 34)"
                    stroke="#FF8C1A"
                    strokeWidth="2.4"
                  />
                </svg>
              </span>{' '}
              than your imagination
            </h1>

            <p className="mt-6 text-base sm:text-lg text-neutral-600 dark:text-[#A3A3A3] leading-relaxed max-w-lg">
              Partner with NEXBRIDGE&apos;s AI-powered ecosystem to build, mentor, and showcase
              your venture-ready student projects.
            </p>

            {/* Signature Split Orange Square + Outlined CTA Button */}
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                to={firebaseUser ? '/dashboard' : '/register'}
                className="btn-interactive group inline-flex items-stretch rounded-md overflow-hidden shadow-[0_0_24px_rgba(255,140,26,0.2)] hover:shadow-[0_0_34px_rgba(255,140,26,0.45)] whitespace-nowrap shrink-0"
              >
                <span className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-[#FFA23A] to-[#F97316] text-neutral-950 shadow-[0_0_20px_rgba(255,140,26,0.55)]">
                  <ArrowRight
                    className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="h-12 px-8 inline-flex items-center justify-center border border-l-0 border-[#FF8C1A]/65 bg-white/60 dark:bg-[#0E0E0E] text-sm font-semibold text-[#C25E00] dark:text-[#FFA940] group-hover:bg-[#FF8C1A]/15 transition-colors">
                  {firebaseUser ? 'Enter Workspace' : 'Start Building Free'}
                </span>
              </Link>

              <Link
                to="/features"
                className="btn-interactive inline-flex items-center px-5 h-12 rounded-md text-sm font-medium text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-[#262626] hover:border-[#FF8C1A]/60 hover:bg-neutral-100 dark:hover:bg-[#141414] whitespace-nowrap shrink-0"
              >
                Explore Platform
              </Link>
            </div>

            {/* 3-Column Metrics Strip with Vertical Solar Hairlines */}
            <div className="mt-14 pt-2 grid grid-cols-3 max-w-md">
              <div className="pr-5 border-r border-[#FF8C1A]/35">
                <p className="text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-[#F5F5F5]">
                  5 Roles
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  Unified Ecosystem
                </p>
              </div>
              <div className="px-5 border-r border-[#FF8C1A]/35">
                <p className="text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-[#F5F5F5]">
                  4 Studios
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  AI &amp; Project Engines
                </p>
              </div>
              <div className="pl-5">
                <p className="text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-[#F5F5F5]">
                  4 Tiers
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  Privacy Controls
                </p>
              </div>
            </div>
          </div>

          {/* Right Hero Artwork Column with Vignette Blend & Frosted Data Cards */}
          <div className="lg:col-span-6 relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,140,26,0.22),transparent_65%)] blur-2xl"
            />
            <div
              style={{ transform: `translate3d(0, ${-scrollY * 0.05}px, 0)` }}
              className="relative w-full max-w-[560px] aspect-[4/4.1] rounded-2xl overflow-hidden border border-neutral-200 dark:border-[#262626] bg-[#0A0A0A] will-change-transform"
            >
              <ProjectImage
                src="/src/assets/images/hero_projectsphere_studio_1797519719525.jpg"
                alt="Engineers and faculty mentors collaborating inside an innovation studio"
                category="Innovation Studio"
                className="w-full h-full object-cover"
              />
              {/* Edge vignette blending into obsidian canvas */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070707]/90 via-transparent to-[#070707]/40"
              />

              {/* Mid-Left Frosted Sparkline Card */}
              <div className="hidden sm:block absolute left-5 top-1/2 -translate-y-1/2 w-48 rounded-xl bg-white/92 backdrop-blur-md p-3.5 text-neutral-900 shadow-2xl border border-white/60">
                <svg
                  viewBox="0 0 160 44"
                  fill="none"
                  className="w-full h-10"
                  aria-hidden="true"
                >
                  <path
                    d="M2 34 L28 24 L46 31 L68 18 L92 26 L116 11 L136 19 L158 6"
                    stroke="#FF8C1A"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold tabular-nums text-neutral-950">72% Built</p>
                    <p className="text-[10px] font-medium text-emerald-600">+18% sprint velocity</p>
                  </div>
                  <div className="text-right text-[10px] font-mono text-neutral-500">
                    <p>CleanTech</p>
                    <p>NexusGrid</p>
                  </div>
                </div>
              </div>

              {/* Bottom-Right Frosted Rank / Studio Summary Card */}
              <div className="hidden sm:flex absolute right-5 bottom-5 rounded-xl bg-white/92 backdrop-blur-md px-4 py-3 text-neutral-900 shadow-2xl border border-white/60 items-center gap-5">
                <div>
                  <p className="text-[9px] font-semibold tracking-wider uppercase text-neutral-500">
                    AI Studio
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#FF8C1A] text-white flex items-center justify-center">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold tabular-nums">Gemini</span>
                  </div>
                  <p className="mt-0.5 text-[9px] text-emerald-700 font-medium">Blueprint Ready</p>
                </div>
                <div className="h-9 w-px bg-neutral-300" />
                <div>
                  <p className="text-[9px] font-semibold tracking-wider uppercase text-neutral-500">
                    Ecosystem
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#F59E0B] text-white flex items-center justify-center">
                      <Layers className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold tabular-nums">4 Tracks</span>
                  </div>
                  <p className="mt-0.5 text-[9px] text-neutral-600 font-medium">Verified Pitch</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Role Strip below Hero */}
        <ScrollReveal className="relative max-w-7xl mx-auto px-6 pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01.',
                title: 'Student Builders',
                desc: 'Form skill-matched teams, manage Kanban sprints, upload deliverables, and publish verified portfolios.',
              },
              {
                num: '02.',
                title: 'Teacher Mentors',
                desc: 'Review project proposals, schedule mentoring sessions, grade submissions, and track milestone velocity.',
              },
              {
                num: '03.',
                title: 'Department Faculty',
                desc: 'Approve institutional tracks, assign faculty advisors, and monitor cross-department analytics.',
              },
              {
                num: '04.',
                title: 'Venture Investors',
                desc: 'Discover vetted, owner-approved ventures by stage and technology, bookmark deals, and request pitches.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-5 hover:border-[#FF8C1A]/50 transition-colors"
              >
                <p className="text-xs font-mono text-[#C25E00] dark:text-[#FF8C1A] tabular-nums">
                  {item.num}
                </p>
                <h2 className="mt-2 text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-[#A3A3A3]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Capabilities Asymmetric Section */}
      <ScrollReveal className="max-w-7xl mx-auto px-6 py-16 lg:py-24 border-b border-neutral-200 dark:border-[#1E1E1E]">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            One connected lifecycle from thesis idea to investor diligence
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-[#A3A3A3]">
            Every workspace enforces role-based privacy so student drafts stay private until
            ready for faculty evaluation or selective investor access.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-7">
            <p className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B]">
              Project Studio &amp; Governance
            </p>
            <h3 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              Dedicated workspaces with Kanban boards, milestones, and file vaults
            </h3>
            <p className="mt-3 text-sm text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
              Owners control visibility across four granular tiers: Private, Institution-Only,
              Selected Investors, or Approved Public Showcase. Every task, submission, and team
              discussion lives inside its project workspace.
            </p>
            <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-neutral-700 dark:text-neutral-300">
              {[
                'Kanban sprint boards & task assignments',
                'Milestone tracking & submission workflows',
                'Real-time direct and project messaging',
                'Structured academic rubric evaluations',
              ].map((pt) => (
                <li key={pt} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#FF8C1A] shrink-0" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#C25E00] dark:text-[#FFA940]">
                Gemini AI Engineering Suite
              </p>
              <h3 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                Server-secured AI blueprints, mentor chat, and team matching
              </h3>
              <p className="mt-3 text-sm text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                Generate full technical roadmaps from a raw prompt, debug architecture choices with
                the AI Project Mentor, rank teammate compatibility by skills, and run pre-submission
                feasibility reviews clearly labeled as advisory suggestions.
              </p>
            </div>
            <Link
              to="/ai"
              className="btn-interactive mt-6 inline-flex items-center gap-2 self-start px-4 py-2 rounded-md text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A]"
            >
              <span>Open AI Studio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ScrollReveal>

      {/* Featured Ecosystem Prototypes */}
      <ScrollReveal className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
              Built inside the ecosystem
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-[#A3A3A3]">
              Representative engineering prototypes ready for institutional review and venture discovery.
            </p>
          </div>
          <Link
            to="/discover"
            className="btn-interactive inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium border border-[#FF8C1A]/50 text-[#C25E00] dark:text-[#FFA940] hover:bg-[#FF8C1A]/10 whitespace-nowrap"
          >
            <span>Browse live catalog</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {SHOWCASE_VENTURES.map((v) => (
            <article
              key={v.title}
              className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-hidden flex flex-col hover:border-[#FF8C1A]/50 transition-colors"
            >
              <ProjectImage
                src={v.image}
                alt={v.title}
                category={v.category}
                className="w-full h-44 object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                    {v.category} · {v.stage}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                    {v.title}
                  </h3>
                  <p className="mt-2 text-xs text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                    {v.summary}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-neutral-200 dark:border-[#262626] text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  {v.stack}
                </p>
              </div>
            </article>
          ))}
        </div>
      </ScrollReveal>
    </PublicLayout>
  );
}
