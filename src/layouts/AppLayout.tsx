import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusSquare,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { markNotificationRead, subscribeNotifications } from '../services/firestoreService';
import { AppNotification, UserRole } from '../types/models';
import { ScrollProgressBar } from '../components/ui/ScrollEffects';

interface NavItem {
  to: string;
  label: string;
  group: 'core' | 'studios' | 'account';
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    authReady,
    firebaseUser,
    profile,
    memberships,
    activeRole,
    previewRole,
    setPreviewRole,
    logout,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    const unsub = subscribeNotifications(firebaseUser.uid, setNotifications);
    return () => unsub();
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifContainerRef.current && !notifContainerRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileContainerRef.current && !profileContainerRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const allNavItems: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', group: 'core', icon: LayoutDashboard },
    { to: '/discover', label: 'Discover', group: 'core', icon: Compass },
    {
      to: '/projects/new',
      label: 'New Project',
      group: 'core',
      icon: PlusSquare,
      roles: ['student', 'teacher', 'faculty', 'admin'],
    },
    {
      to: '/tasks',
      label: 'Task Board',
      group: 'core',
      icon: FolderKanban,
      roles: ['student', 'teacher', 'faculty', 'admin'],
    },
    {
      to: '/teams',
      label: 'Teams',
      group: 'core',
      icon: Users,
      roles: ['student', 'teacher', 'faculty', 'admin'],
    },
    { to: '/ai', label: 'AI Studio', group: 'studios', icon: Sparkles },
    { to: '/messages', label: 'Messages', group: 'studios', icon: MessageSquare },
    {
      to: '/teacher',
      label: 'Mentor Studio',
      group: 'studios',
      icon: GraduationCap,
      roles: ['teacher', 'faculty', 'admin'],
    },
    {
      to: '/faculty',
      label: 'Faculty Hub',
      group: 'studios',
      icon: Building2,
      roles: ['faculty', 'admin'],
    },
    {
      to: '/investor',
      label: 'Investor Portal',
      group: 'studios',
      icon: Briefcase,
      roles: ['investor', 'admin'],
    },
    {
      to: '/admin',
      label: 'Admin Control',
      group: 'studios',
      icon: ShieldCheck,
      roles: ['admin'],
    },
    { to: '/portfolio', label: 'Portfolio', group: 'account', icon: User },
    { to: '/settings', label: 'Settings', group: 'account', icon: Settings },
  ];

  const navItems: NavItem[] = allNavItems.filter(
    (item) => !item.roles || item.roles.includes(activeRole)
  );

  const grouped: { key: NavItem['group']; label: string; items: NavItem[] }[] = [
    { key: 'core', label: 'Workspace', items: navItems.filter((i) => i.group === 'core') },
    {
      key: 'studios',
      label: 'Ecosystems & AI',
      items: navItems.filter((i) => i.group === 'studios'),
    },
    { key: 'account', label: 'Identity', items: navItems.filter((i) => i.group === 'account') },
  ];

  const currentTitle =
    navItems.find((item) => location.pathname.startsWith(item.to))?.label || 'Workspace';

  const activeInstitutionsCount = memberships.filter((m) => m.status === 'active').length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = activeRole === 'investor' ? '/investor' : '/discover';
    navigate(`${target}?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SidebarContent = (
    <div className="h-full flex flex-col bg-white dark:bg-[#0E0E0E] border-r border-neutral-200 dark:border-[#222222]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-[#222222]">
        {!collapsed && (
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5] whitespace-nowrap"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="5" stroke="#FF8C1A" strokeWidth="1.8" />
              <path
                d="M12 2v3M12 19v3M2 12h3M19 12h3"
                stroke="#F59E0B"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>NEXBRIDGE</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {grouped.map((section) =>
          section.items.length === 0 ? null : (
            <div key={section.key} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 no-hover-scale">
                  {section.label}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#FF8C1A]/12 text-[#C25E00] dark:text-[#FFA940] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-[#FF8C1A]'
                          : 'text-neutral-600 dark:text-[#A3A3A3] hover:bg-neutral-100 dark:hover:bg-[#191919] hover:text-neutral-950 dark:hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          )
        )}
      </nav>

      {!collapsed && profile && (
        <div className="p-4 border-t border-neutral-200 dark:border-[#222222] text-xs text-neutral-600 dark:text-[#A3A3A3]">
          <p className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {profile.displayName}
          </p>
          <p className="mt-0.5 capitalize">
            {activeRole} Workspace
            {profile.approvalStatus === 'pending' ? ' · Pending Upgrade' : ''}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-500 truncate">
            {profile.institutionName || 'Independent Builder'}
            {activeInstitutionsCount > 1 ? ` (+${activeInstitutionsCount - 1})` : ''}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7F5] text-neutral-900 dark:bg-[#070707] dark:text-[#F5F5F5]">
      <ScrollProgressBar />

      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className={`fixed top-0 bottom-0 left-0 z-30 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
          {SidebarContent}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 h-full">{SidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 px-4 lg:px-8 border-b border-neutral-200 dark:border-[#222222] bg-white/90 dark:bg-[#070707]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-neutral-400 dark:text-neutral-500 no-hover-scale">
                Workspace
              </span>
              <span className="hidden sm:inline text-neutral-400 dark:text-neutral-500 no-hover-scale">
                /
              </span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                {currentTitle}
              </span>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ventures, skills, or categories... (⌘K)"
                className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-[#FF8C1A]"
              />
            </div>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="p-2 rounded-lg border border-neutral-200 dark:border-[#262626] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#191919] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF8C1A]" />
              ) : (
                <Moon className="w-4 h-4 text-[#C25E00]" />
              )}
            </button>

            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-neutral-200 dark:border-[#262626] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#191919] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF8C1A] text-neutral-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] shadow-xl z-40">
                  <div className="px-4 py-3 border-b border-neutral-200 dark:border-[#262626] flex items-center justify-between">
                    <span className="text-sm font-semibold">Notifications</span>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-[#C25E00] dark:text-[#FFA940] hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-200 dark:divide-[#262626]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.read) await markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.linkPath) navigate(n.linkPath);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-neutral-50 dark:hover:bg-[#191919] transition-colors ${
                            !n.read ? 'bg-[#FF8C1A]/6' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-600 dark:text-[#A3A3A3] line-clamp-2">
                            {n.body}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={profileContainerRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#191919] transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-[#FF8C1A]/20 text-[#C25E00] dark:text-[#FFA940] text-xs font-semibold flex items-center justify-center">
                  {(profile?.displayName || 'U').charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline text-xs font-medium max-w-[120px] truncate">
                  {profile?.displayName || 'Account'}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] shadow-xl z-40 p-2">
                  <div className="px-3 py-2 border-b border-neutral-200 dark:border-[#262626]">
                    <p className="text-xs font-semibold truncate">{profile?.displayName}</p>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] capitalize">
                      Role: {profile?.role}
                    </p>
                  </div>

                  {profile?.role === 'admin' && (
                    <div className="py-2 px-3 border-b border-neutral-200 dark:border-[#262626]">
                      <label className="block text-[11px] font-medium text-neutral-500 dark:text-[#A3A3A3] mb-1">
                        Preview Workspace Role
                      </label>
                      <select
                        value={previewRole || 'admin'}
                        onChange={(e) => {
                          const val = e.target.value as UserRole;
                          setPreviewRole(val === 'admin' ? null : val);
                        }}
                        className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                      >
                        <option value="admin">Admin View</option>
                        <option value="student">Student View</option>
                        <option value="teacher">Teacher View</option>
                        <option value="faculty">Faculty View</option>
                        <option value="investor">Investor View</option>
                      </select>
                    </div>
                  )}

                  <div className="py-1">
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs hover:bg-neutral-100 dark:hover:bg-[#191919]"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Profile & Institutions</span>
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs hover:bg-neutral-100 dark:hover:bg-[#191919]"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {profile?.approvalStatus === 'pending' && (
            <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4">
              <span>
                Your request for <strong>{profile.requestedRole}</strong> privileges is awaiting administrator or faculty approval. You currently have active student workspace access.
              </span>
            </div>
          )}
          {profile?.approvalStatus === 'suspended' && (
            <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              Your account is currently suspended. Contact platform administration for review.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
