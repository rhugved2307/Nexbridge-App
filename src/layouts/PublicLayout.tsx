import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { ScrollProgressBar } from '../components/ui/ScrollEffects';
import { Modal } from '../components/ui/Modal';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About', end: false },
  { to: '/discover', label: 'Explore', end: false },
  { to: '/features', label: 'Features', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

type LegalModalType = 'privacy' | 'terms' | null;

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const navContainerRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  useEffect(() => {
    const updateIndicator = () => {
      const container = navContainerRef.current;
      if (!container) return;

      const activeLink = NAV_LINKS.find((item) =>
        item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
      );
      if (!activeLink) {
        setIndicator((prev) => ({ ...prev, visible: false }));
        return;
      }

      const el = linkRefs.current[activeLink.to];
      if (!el) return;

      setIndicator({
        left: el.offsetLeft,
        width: el.offsetWidth,
        visible: true,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-neutral-900 dark:bg-[#080808] dark:text-[#FFFFFF]">
      <ScrollProgressBar />

      <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-[#272727] bg-[#F7F7F5]/85 dark:bg-[#080808]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF] whitespace-nowrap shrink-0"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle cx="12" cy="12" r="5" stroke="#F5A623" strokeWidth="1.8" />
              <path
                d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
                stroke="#FF8C32"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>NEXBRIDGE</span>
          </Link>

          <nav
            ref={navContainerRef}
            aria-label="Primary navigation"
            className="relative hidden md:flex items-center gap-7 h-full text-sm font-medium text-neutral-600 dark:text-[#A1A1AA]"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                ref={(node) => {
                  linkRefs.current[item.to] = node;
                }}
                className={({ isActive }) =>
                  `relative py-2 hover:text-neutral-950 dark:hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-neutral-950 dark:text-[#FFFFFF]' : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {/* Animated active-page indicator */}
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                width: `${indicator.width}px`,
                opacity: indicator.visible ? 1 : 0,
              }}
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#F5A623] to-[#FF8C32] shadow-[0_0_12px_rgba(245,166,35,0.65)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            />
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="p-2 rounded-md border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] text-neutral-700 dark:text-[#A1A1AA] hover:border-[#F5A623]/60 hover:text-neutral-950 dark:hover:text-[#FFFFFF] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F5A623]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#C25E00]" aria-hidden="true" />
              )}
            </button>

            <Link
              to={firebaseUser ? '/dashboard' : '/login'}
              className="btn-interactive inline-flex items-center justify-center px-4 py-2 rounded-md text-sm font-semibold bg-[#151515] dark:bg-[#151515] border border-neutral-800 dark:border-[#272727] text-white hover:bg-[#F5A623] hover:border-[#F5A623] hover:text-neutral-950 hover:shadow-[0_0_24px_rgba(245,166,35,0.35)] whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Open Workspace' : 'Sign In'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-md border border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#151515] text-neutral-700 dark:text-[#FFFFFF]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-200 dark:border-[#272727] bg-white/95 dark:bg-[#111111]/95 backdrop-blur-md px-6 py-4 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between py-2.5 px-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F5A623]/10 text-[#C25E00] dark:text-[#F5A623]'
                      : 'text-neutral-700 dark:text-[#A1A1AA] hover:text-neutral-950 dark:hover:text-[#FFFFFF]'
                  }`
                }
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-neutral-200 dark:border-[#272727] bg-white dark:bg-[#080808]">
        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            {/* Brand Column */}
            <div className="md:col-span-4 space-y-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-neutral-950 dark:text-[#FFFFFF]"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle cx="12" cy="12" r="5" stroke="#F5A623" strokeWidth="1.8" />
                  <path
                    d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
                    stroke="#FF8C32"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <span>NEXBRIDGE</span>
              </Link>
              <p className="text-sm font-medium text-neutral-800 dark:text-[#FFFFFF]">
                Where Ideas Meet Innovation.
              </p>
              <p className="text-xs text-neutral-600 dark:text-[#A1A1AA] leading-relaxed max-w-sm">
                A multi-tenant collaboration and venture discovery operating system uniting students, educators, institutions, independent builders, and investors.
              </p>
            </div>

            {/* Footer Columns */}
            <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-[#FFFFFF]">
                  Platform
                </p>
                <ul className="space-y-2.5 text-neutral-600 dark:text-[#A1A1AA]">
                  <li>
                    <Link to="/" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      About
                    </Link>
                  </li>
                  <li>
                    <Link to="/features" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Features
                    </Link>
                  </li>
                  <li>
                    <Link to="/ai" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      AI Studio
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-[#FFFFFF]">
                  Explore
                </p>
                <ul className="space-y-2.5 text-neutral-600 dark:text-[#A1A1AA]">
                  <li>
                    <Link to="/discover" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Discover Projects
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Start Building
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Sign In
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-[#FFFFFF]">
                  Institutions
                </p>
                <ul className="space-y-2.5 text-neutral-600 dark:text-[#A1A1AA]">
                  <li>
                    <Link to="/contact" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Campus Onboarding
                    </Link>
                  </li>
                  <li>
                    <Link to="/features" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Role Governance
                    </Link>
                  </li>
                  <li>
                    <Link to="/about#differentiation" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Multi-Tenant Security
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-[#FFFFFF]">
                  Support
                </p>
                <ul className="space-y-2.5 text-neutral-600 dark:text-[#A1A1AA]">
                  <li>
                    <Link to="/contact" className="hover:text-neutral-950 dark:hover:text-[#F5A623]">
                      Contact Team
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setLegalModal('privacy')}
                      className="text-left hover:text-neutral-950 dark:hover:text-[#F5A623]"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setLegalModal('terms')}
                      className="text-left hover:text-neutral-950 dark:hover:text-[#F5A623]"
                    >
                      Terms of Service
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-neutral-200 dark:border-[#272727] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500 dark:text-[#A1A1AA]">
            <p>© 2026 NEXBRIDGE. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-neutral-950 dark:hover:text-[#FFFFFF]"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-neutral-950 dark:hover:text-[#FFFFFF]"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </footer>

      <Modal
        open={legalModal === 'privacy'}
        onClose={() => setLegalModal(null)}
        title="Privacy Policy"
        subtitle="NEXBRIDGE Multi-Tenant Data & Visibility Governance"
      >
        <div className="space-y-4 text-sm text-neutral-700 dark:text-[#A1A1AA] leading-relaxed">
          <p>
            NEXBRIDGE isolates institutional workspaces by verified tenant and membership records.
            Project drafts remain private to explicitly authorized project members until owners change
            visibility to Institution-Only, Selected Investors, or Approved Public Showcase.
          </p>
          <p>
            Authentication, project artifacts, evaluations, and direct messages are protected by
            authenticated Firestore and Storage security rules. AI Studio prompts are routed through
            server-side endpoints without exposing API keys in the browser.
          </p>
          <p>
            You may review, export, or request removal of your profile and portfolio information at
            any time through Settings or by reaching out via the Contact page.
          </p>
        </div>
      </Modal>

      <Modal
        open={legalModal === 'terms'}
        onClose={() => setLegalModal(null)}
        title="Terms of Service"
        subtitle="Platform Usage, Roles, and Intellectual Property"
      >
        <div className="space-y-4 text-sm text-neutral-700 dark:text-[#A1A1AA] leading-relaxed">
          <p>
            Project creators and teams retain ownership of their code, prototypes, pitch materials, and
            uploaded deliverables. Institutional faculty and teachers receive access strictly according
            to verified campus assignments or explicit project visibility settings.
          </p>
          <p>
            Teacher, Faculty, and Investor role privileges require verification by institutional
            administrators or platform administrators. Automated AI outputs generated in the AI Studio
            are advisory only and do not substitute for formal academic grading or legal/financial
            diligence.
          </p>
        </div>
      </Modal>
    </div>
  );
}
