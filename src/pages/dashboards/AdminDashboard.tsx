import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, CheckCircle2, FolderGit2, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  listAllProjectsForGovernance,
  listAllUsersForAdmin,
  listInstitutions,
  listReports,
  seedInitialEcosystem,
} from '../../services/firestoreService';
import { Institution, ModerationReport, Project, UserProfile } from '../../types/models';
import { SkeletonCard } from '../../components/ui/Skeleton';

export function AdminDashboard() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [u, p, i, r] = await Promise.all([
        listAllUsersForAdmin(60),
        listAllProjectsForGovernance(60),
        listInstitutions(),
        listReports(),
      ]);
      setUsers(u);
      setProjects(p);
      setInstitutions(i);
      setReports(r);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSeed = async () => {
    if (!profile) return;
    setSeeding(true);
    setSeedSuccess(null);
    try {
      await seedInitialEcosystem(profile);
      setSeedSuccess(
        'Ecosystem showcase catalog (institution, departments, 4 featured ventures + public index, announcement) initialized.'
      );
      await load();
    } finally {
      setSeeding(false);
    }
  };

  const approvedProjects = projects.filter((p) => p.approvalStatus === 'approved').length;
  const approvalRate = projects.length ? Math.round((approvedProjects / projects.length) * 100) : 0;

  const roleCounts = users.reduce<Record<string, number>>((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});
  const chartData = Object.entries(roleCounts).map(([role, count]) => ({ role, count }));

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#121212', border: '1px solid #262626', borderRadius: '8px', color: '#F5F5F5', fontSize: '12px' }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E5E5E0', borderRadius: '8px', color: '#171717', fontSize: '12px' };

  if (loading) return <SkeletonCard />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Global Control Plane
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Platform Administration
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Monitor registered users, approve privileged accounts, verify institutions, and audit activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] hover:border-[#FF8C1A]/60 whitespace-nowrap disabled:opacity-60"
          >
            {seeding ? 'Initializing Catalog...' : 'Initialize Showcase Catalog'}
          </button>
          <Link
            to="/admin"
            className="btn-interactive px-4 py-2 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap"
          >
            Open Admin Control Panel
          </Link>
        </div>
      </div>

      {seedSuccess && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          {seedSuccess}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Users', value: users.length, icon: Users },
          { label: 'Active Projects', value: projects.length, icon: FolderGit2 },
          { label: 'Institutions', value: institutions.length, icon: Building2 },
          { label: 'Project Approval Rate', value: `${approvalRate}%`, icon: CheckCircle2 },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-5"
            >
              <div className="flex items-center justify-between text-neutral-500 dark:text-[#A3A3A3]">
                <p className="text-xs font-medium">{k.label}</p>
                <Icon className="w-4 h-4 text-[#FF8C1A]" />
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums">{k.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
          <h2 className="text-base font-semibold mb-4">Users by Verified Role</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262626' : '#E5E5E0'} />
                <XAxis dataKey="role" tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#FF8C1A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-3">
          <h2 className="text-base font-semibold">Pending Governance Actions</h2>
          <div className="text-sm space-y-2.5 pt-2">
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-[#A3A3A3]">Pending Role Requests</span>
              <span className="font-mono font-semibold tabular-nums">
                {users.filter((u) => u.approvalStatus === 'pending').length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-[#A3A3A3]">Unverified Institutions</span>
              <span className="font-mono font-semibold tabular-nums">
                {institutions.filter((i) => !i.verified).length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-[#A3A3A3]">Open Moderation Reports</span>
              <span className="font-mono font-semibold tabular-nums">
                {reports.filter((r) => r.status === 'open').length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
