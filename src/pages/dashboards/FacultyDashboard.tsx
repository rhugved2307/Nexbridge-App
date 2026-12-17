import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Building2, CheckCircle2, FolderGit2, Users } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  listAllProjectsForGovernance,
  listApprovedUsers,
  listDepartments,
  listInstitutions,
} from '../../services/firestoreService';
import { Department, Institution, Project, UserProfile } from '../../types/models';
import { SkeletonTable } from '../../components/ui/Skeleton';

const COLORS = ['#FF8C1A', '#F59E0B', '#0EA5E9', '#10B981', '#E11D48'];

export function FacultyDashboard() {
  const { theme } = useTheme();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [p, u, d, i] = await Promise.all([
          listAllProjectsForGovernance(50),
          listApprovedUsers(50),
          listDepartments(),
          listInstitutions(),
        ]);
        setProjects(p);
        setUsers(u);
        setDepartments(d);
        setInstitutions(i);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const completedRate = projects.length
    ? Math.round((projects.filter((p) => p.stage === 'Completed').length / projects.length) * 100)
    : 0;

  const categoryCounts = projects.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#121212', border: '1px solid #262626', borderRadius: '8px', color: '#F5F5F5', fontSize: '12px' }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E5E5E0', borderRadius: '8px', color: '#171717', fontSize: '12px' };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Institutional Governance
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Faculty &amp; Department Overview
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Manage institutional departments, approve teacher accounts, and track cohort outcomes.
          </p>
        </div>
        <Link
          to="/faculty"
          className="btn-interactive px-4 py-2 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap"
        >
          Manage Departments &amp; Memberships
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Department Projects', value: projects.length, icon: FolderGit2 },
          { label: 'Active Students', value: users.filter((u) => u.role === 'student').length, icon: Users },
          { label: 'Departments', value: departments.length, icon: Building2 },
          { label: 'Completion Rate', value: `${completedRate}%`, icon: CheckCircle2 },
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

      {loading ? (
        <SkeletonTable rows={4} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            <h2 className="text-base font-semibold mb-4">Projects by Industry Category</h2>
            {pieData.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">No projects recorded yet.</p>
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82}>
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-xs text-neutral-600 dark:text-[#A3A3A3]">
                  {pieData.map((entry, idx) => (
                    <span key={entry.name} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-xs"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      />
                      <span>
                        {entry.name} ({entry.value})
                      </span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            <h2 className="text-base font-semibold mb-4">
              Registered Departments ({institutions.length} Institutions)
            </h2>
            {departments.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                No departments configured yet. Open Faculty Hub to create departments.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {departments.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold">{d.name}</p>
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        {d.code || 'DEPT'} · Head: {d.headName || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
