import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Building2, Calendar, CheckSquare, FolderGit2, Mail, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  listAnnouncements,
  listMyCollaborationRequests,
  listMyMeetings,
  listMyMemberProjects,
  listProjectTasks,
  respondToCollaborationRequest,
} from '../../services/firestoreService';
import { Announcement, CollaborationRequest, Meeting, Project, ProjectTask } from '../../types/models';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusIndicator } from '../../components/ui/StatusIndicator';

export function StudentDashboard() {
  const { profile, memberships } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [requests, setRequests] = useState<CollaborationRequest[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const loadData = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [myProjects, collab, myMeetings, anns] = await Promise.all([
        listMyMemberProjects(profile.uid),
        listMyCollaborationRequests(profile.uid),
        listMyMeetings(profile.uid),
        listAnnouncements(),
      ]);
      setProjects(myProjects);
      setRequests(collab.incoming.filter((r) => r.status === 'pending'));
      setMeetings(myMeetings);
      setAnnouncements(anns);

      const taskArrays = await Promise.all(
        myProjects.slice(0, 6).map((p) => listProjectTasks(p.id))
      );
      setTasks(taskArrays.flat());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [profile?.uid]);

  const handleInviteDecision = async (req: CollaborationRequest, decision: 'accepted' | 'declined') => {
    if (!profile) return;
    setActionBusy(req.id);
    try {
      await respondToCollaborationRequest({ request: req, decision, responderProfile: profile });
      await loadData();
    } finally {
      setActionBusy(null);
    }
  };

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (p) => p.stage !== 'Completed' && p.stage !== 'Archived'
  ).length;
  const completedProjects = projects.filter((p) => p.stage === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'done').length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;

  const chartData = projects.slice(0, 6).map((p) => ({
    name: p.title.length > 18 ? `${p.title.slice(0, 16)}…` : p.title,
    progress: p.progressPercent || 0,
  }));

  const upcomingDeadlines = projects
    .filter((p) => p.targetDate)
    .sort((a, b) => (a.targetDate || '').localeCompare(b.targetDate || ''))
    .slice(0, 4);

  const activeMemberships = memberships.filter((m) => m.status === 'active');

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#121212', border: '1px solid #262626', borderRadius: '8px', color: '#F5F5F5', fontSize: '12px' }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E5E5E0', borderRadius: '8px', color: '#171717', fontSize: '12px' };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Builder Command Center
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-[#F5F5F5]">
            Welcome back, {profile?.displayName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3] flex flex-wrap items-center gap-2">
            <span>{profile?.institutionName || 'Independent Builder Track'}</span>
            {activeMemberships.length > 0 && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-xs">
                  <Building2 className="w-3.5 h-3.5 text-[#FF8C1A]" />
                  <span>{activeMemberships.length} verified campus membership(s)</span>
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/ai"
            className="btn-interactive px-4 py-2 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] hover:border-[#FF8C1A]/60 whitespace-nowrap"
          >
            AI Studio
          </Link>
          <Link
            to="/projects/new"
            className="btn-interactive inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] hover:shadow-[0_0_24px_rgba(255,140,26,0.35)] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </Link>
        </div>
      </div>

      {/* Uniform KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Projects', value: totalProjects, icon: FolderGit2 },
          { label: 'Active Projects', value: activeProjects, icon: FolderGit2 },
          { label: 'Completed', value: completedProjects, icon: CheckSquare },
          { label: 'Pending Tasks', value: pendingTasks, icon: CheckSquare },
          { label: 'Team Invitations', value: requests.length, icon: Mail },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-5 hover:border-[#FF8C1A]/40 transition-colors"
            >
              <div className="flex items-center justify-between text-neutral-500 dark:text-[#A3A3A3]">
                <span className="text-xs font-medium">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[#FF8C1A]" aria-hidden="true" />
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-neutral-900 dark:text-neutral-50">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Main Analytics + Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold">Project Completion Velocity</h2>
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-0.5 tabular-nums">
                {completedTasks} of {tasks.length} tracked tasks completed
              </p>
            </div>
            <Link to="/tasks" className="text-xs font-medium text-[#C25E00] dark:text-[#FFA940] hover:underline">
              Open Kanban Board
            </Link>
          </div>
          {chartData.length === 0 ? (
            <EmptyState
              title="No projects tracked yet"
              description="Create your first project or accept a team invitation to see completion progress here."
              actionLabel="Create First Project"
              onAction={() => navigate('/projects/new')}
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262626' : '#E5E5E0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="progress" fill="#FF8C1A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-neutral-400" aria-hidden="true" />
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Set target completion dates on your projects to track milestones here.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
              {upcomingDeadlines.map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:text-[#FF8C1A]"
                >
                  <span className="text-sm font-medium truncate">{p.title}</span>
                  <span className="text-xs font-mono text-[#C25E00] dark:text-[#F59E0B] tabular-nums shrink-0">
                    {p.targetDate}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-neutral-200 dark:border-[#262626]">
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-3">
              Scheduled Meetings ({meetings.length})
            </h3>
            {meetings.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                No mentoring or investor meetings scheduled yet.
              </p>
            ) : (
              <div className="space-y-2">
                {meetings.slice(0, 3).map((m) => (
                  <div key={m.id} className="text-xs flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{m.projectTitle}</span>
                    <StatusIndicator status={m.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Projects + Pending Invitations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">My Active Projects</h2>
            <Link to="/discover" className="text-xs font-medium text-[#C25E00] dark:text-[#FFA940] hover:underline">
              Discover Ecosystem
            </Link>
          </div>
          {projects.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
              No projects created yet. Click “New Project” to launch your workspace.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
              {projects.map((p) => (
                <div key={p.id} className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#FF8C1A] truncate block"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                      {p.category} · {p.stage} · {p.visibility} · {p.progressPercent}% complete
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <StatusIndicator status={p.approvalStatus} />
                    <Link
                      to={`/projects/${p.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#C25E00] dark:text-[#FFA940] hover:underline"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            <h2 className="text-base font-semibold mb-3">Team Invitations</h2>
            {requests.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                No pending team invitations. Visit Teams to discover teammates by skill.
              </p>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] space-y-2"
                  >
                    <p className="text-xs font-semibold">{req.projectTitle}</p>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                      From {req.fromName}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={actionBusy === req.id}
                        onClick={() => handleInviteDecision(req, 'accepted')}
                        className="px-3 py-1 rounded-md text-xs font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A]"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === req.id}
                        onClick={() => handleInviteDecision(req, 'declined')}
                        className="px-3 py-1 rounded-md text-xs font-medium border border-neutral-200 dark:border-[#262626]"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            <h2 className="text-base font-semibold mb-3">Announcements</h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                No institutional announcements posted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="pb-3 border-b last:border-b-0 border-neutral-200 dark:border-[#262626]">
                    <p className="text-xs font-semibold">{a.title}</p>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-[#A3A3A3] line-clamp-2">
                      {a.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
