import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calendar, ClipboardCheck, GraduationCap, Inbox } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  listAllProjectsForGovernance,
  listEvaluations,
  listMentoredProjects,
  listMyMeetings,
  listSubmissions,
  respondToMeeting,
  reviewProjectApproval,
} from '../../services/firestoreService';
import { Meeting, Project, Submission } from '../../types/models';
import { StatusIndicator } from '../../components/ui/StatusIndicator';
import { SkeletonTable } from '../../components/ui/Skeleton';

export function TeacherDashboard() {
  const { profile } = useAuth();
  const { theme } = useTheme();

  const [projects, setProjects] = useState<Project[]>([]);
  const [pendingSubmissions, setPendingSubmissions] = useState<{ project: Project; sub: Submission }[]>([]);
  const [evaluationsCount, setEvaluationsCount] = useState(0);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [mentored, governance, myMeetings] = await Promise.all([
        listMentoredProjects(profile.uid),
        listAllProjectsForGovernance(30),
        listMyMeetings(profile.uid),
      ]);
      const combinedMap = new Map<string, Project>();
      for (const p of mentored) combinedMap.set(p.id, p);
      for (const p of governance) combinedMap.set(p.id, p);
      const list = Array.from(combinedMap.values());
      setProjects(list);
      setMeetings(myMeetings);

      let evalTotal = 0;
      const pendingList: { project: Project; sub: Submission }[] = [];
      for (const p of list.slice(0, 12)) {
        const [subs, evals] = await Promise.all([listSubmissions(p.id), listEvaluations(p.id)]);
        evalTotal += evals.length;
        for (const s of subs) {
          if (s.status !== 'evaluated') pendingList.push({ project: p, sub: s });
        }
      }
      setEvaluationsCount(evalTotal);
      setPendingSubmissions(pendingList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profile?.uid]);

  const stageMap = projects.reduce<Record<string, number>>((acc, p) => {
    acc[p.stage] = (acc[p.stage] || 0) + 1;
    return acc;
  }, {});
  const chartData = Object.entries(stageMap).map(([stage, count]) => ({ stage, count }));

  const handleApproval = async (projectId: string, approvalStatus: 'approved' | 'rejected') => {
    await reviewProjectApproval({
      projectId,
      approvalStatus,
      mentorId: profile?.uid,
      mentorName: profile?.displayName,
    });
    await load();
  };

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#121212', border: '1px solid #262626', borderRadius: '8px', color: '#F5F5F5', fontSize: '12px' }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E5E5E0', borderRadius: '8px', color: '#171717', fontSize: '12px' };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Mentorship &amp; Academic Review
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Teacher &amp; Mentor Workspace
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Approve student proposals, evaluate deliverables, and manage mentoring sessions.
          </p>
        </div>
        <Link
          to="/teacher"
          className="btn-interactive px-4 py-2 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap"
        >
          Open Evaluation Queue
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Mentored / Tracked', value: projects.length, icon: GraduationCap },
          { label: 'Pending Submissions', value: pendingSubmissions.length, icon: Inbox },
          { label: 'Evaluations Recorded', value: evaluationsCount, icon: ClipboardCheck },
          { label: 'Mentoring Requests', value: meetings.filter((m) => m.status === 'pending').length, icon: Calendar },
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            <h2 className="text-base font-semibold mb-4">Project Proposals &amp; Approvals</h2>
            <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
              {projects.slice(0, 8).map((p) => (
                <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/projects/${p.id}`} className="text-sm font-semibold hover:text-[#FF8C1A]">
                      {p.title}
                    </Link>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                      Owner: {p.ownerName} · {p.category} · {p.stage}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusIndicator status={p.approvalStatus} />
                    {p.approvalStatus === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproval(p.id, 'approved')}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FF8C1A] text-neutral-950"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproval(p.id, 'rejected')}
                          className="px-2.5 py-1 rounded-md text-xs font-medium border border-rose-500/40 text-rose-500"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
              <h2 className="text-base font-semibold mb-4">Cohort Stage Breakdown</h2>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262626' : '#E5E5E0'} />
                    <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#A3A3A3' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A3A3A3' }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
              <h2 className="text-base font-semibold mb-3">Mentoring Sessions</h2>
              {meetings.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">No session requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {meetings.slice(0, 4).map((m) => (
                    <div key={m.id} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs space-y-2">
                      <p className="font-semibold">{m.projectTitle}</p>
                      <p className="text-neutral-500 dark:text-[#A3A3A3]">
                        {m.requesterName} · {m.proposedDate}
                      </p>
                      <div className="flex items-center justify-between">
                        <StatusIndicator status={m.status} />
                        {m.status === 'pending' && m.recipientUid === profile?.uid && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await respondToMeeting({ meeting: m, decision: 'accepted' });
                                await load();
                              }}
                              className="px-2 py-1 rounded bg-[#FF8C1A] text-neutral-950 font-semibold"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await respondToMeeting({ meeting: m, decision: 'declined' });
                                await load();
                              }}
                              className="px-2 py-1 rounded border border-neutral-200 dark:border-[#262626]"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
