import React, { useEffect, useState } from 'react';
import { Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createTeam,
  listApprovedUsers,
  listMyCollaborationRequests,
  listMyMemberProjects,
  listMyTeams,
  respondToCollaborationRequest,
  sendCollaborationRequest,
} from '../services/firestoreService';
import { recommendTeammates } from '../services/aiService';
import {
  AITeamRecommendation,
  CollaborationRequest,
  Project,
  Team,
  UserProfile,
} from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { SkeletonCard } from '../components/ui/Skeleton';

export function TeamsPage() {
  const { profile } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [incoming, setIncoming] = useState<CollaborationRequest[]>([]);
  const [outgoing, setOutgoing] = useState<CollaborationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [skillFilter, setSkillFilter] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [aiMatches, setAiMatches] = useState<AITeamRecommendation[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');

  const load = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [t, p, u, reqs] = await Promise.all([
        listMyTeams(profile.uid),
        listMyMemberProjects(profile.uid),
        listApprovedUsers(40),
        listMyCollaborationRequests(profile.uid),
      ]);
      setTeams(t);
      setProjects(p);
      if (p[0] && !selectedProjectId) setSelectedProjectId(p[0].id);
      setUsers(u.filter((x) => x.uid !== profile.uid));
      setIncoming(reqs.incoming);
      setOutgoing(reqs.outgoing);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profile?.uid]);

  const filteredUsers = users.filter((u) => {
    const q = skillFilter.toLowerCase().trim();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.skills.some((s) => s.toLowerCase().includes(q)) ||
      (u.departmentName || '').toLowerCase().includes(q)
    );
  });

  const handleAIMatch = async () => {
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!proj || users.length === 0) return;
    setAiBusy(true);
    try {
      const res = await recommendTeammates({
        projectTitle: proj.title,
        projectDescription: proj.shortDescription,
        requiredSkills: proj.requiredSkills.length ? proj.requiredSkills : proj.techStack,
        candidates: users,
      });
      setAiMatches(res.recommendations);
    } finally {
      setAiBusy(false);
    }
  };

  const handleInvite = async (target: { uid: string; displayName: string }) => {
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!proj || !profile) return;
    await sendCollaborationRequest({
      projectId: proj.id,
      projectTitle: proj.title,
      fromUid: profile.uid,
      fromName: profile.displayName,
      toUid: target.uid,
      toName: target.displayName,
      type: 'invite',
      message: `Invited by ${profile.displayName} to join ${proj.title}.`,
    });
    setNotice(`Invitation sent to ${target.displayName} for ${proj.title}.`);
    await load();
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!proj || !profile || teamName.trim().length < 2) return;
    await createTeam({
      name: teamName.trim(),
      projectId: proj.id,
      projectTitle: proj.title,
      ownerId: profile.uid,
      memberIds: proj.memberIds,
      description: `Core execution team for ${proj.title}`,
    });
    setTeamName('');
    setNotice(`Team "${teamName}" created.`);
    await load();
  };

  if (loading) return <SkeletonCard />;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Global Collaboration
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Teams &amp; Skill-Based Matching</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Build cross-institution project teams, discover collaborators by technical skill, and manage invitations.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}

      <div className="rounded-xl border border-[#FF8C1A]/30 bg-[#FF8C1A]/5 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C25E00] dark:text-[#FFA940]">
            <Sparkles className="w-4 h-4" />
            <span>Gemini AI Teammate Recommender</span>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#070707]"
            >
              {projects.length === 0 && <option value="">No project created yet</option>}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedProjectId || aiBusy || users.length === 0}
              onClick={handleAIMatch}
              className="px-4 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              {aiBusy ? 'Matching...' : 'Find Best Matches'}
            </button>
          </div>
        </div>

        {aiMatches.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiMatches.map((m) => (
              <div
                key={m.uid}
                className="p-4 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{m.displayName}</p>
                  <button
                    type="button"
                    onClick={() => handleInvite(m)}
                    className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B] hover:underline"
                  >
                    Invite
                  </button>
                </div>
                <p className="text-xs text-[#C25E00] dark:text-[#FFA940]">{m.suggestedRole}</p>
                <p className="text-xs text-neutral-600 dark:text-[#A3A3A3]">{m.rationale}</p>
                <p className="text-[11px] font-mono text-neutral-500">
                  {m.matchedSkills.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Collaborator Directory</h2>
            <input
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter by skill (e.g., React, Python, ML)..."
              className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] sm:w-64"
            />
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
            {filteredUsers.map((u) => (
              <div key={u.uid} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {u.displayName}{' '}
                    <span className="text-xs font-normal text-neutral-500 capitalize">· {u.role}</span>
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-0.5 truncate">
                    {u.skills.join(' · ') || 'No skills listed'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!selectedProjectId}
                  onClick={() => handleInvite(u)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#1C1C1C] disabled:opacity-50 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Invite</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <form
            onSubmit={handleCreateTeam}
            className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-3"
          >
            <h2 className="text-base font-semibold">Create Project Team</h2>
            <input
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Team name (e.g., Core Robotics Squad)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            <button
              type="submit"
              disabled={!selectedProjectId || teamName.trim().length < 2}
              className="w-full py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-50"
            >
              Create Team
            </button>
            {teams.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 dark:border-[#262626] space-y-2">
                {teams.map((t) => (
                  <div key={t.id} className="text-xs">
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-neutral-500">{t.projectTitle} · {t.memberIds.length} members</p>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-3">
            <h2 className="text-base font-semibold">Incoming Requests</h2>
            {incoming.length === 0 ? (
              <p className="text-xs text-neutral-500">No incoming invitations or join requests.</p>
            ) : (
              incoming.map((r) => (
                <div key={r.id} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs space-y-2">
                  <p className="font-semibold">{r.projectTitle}</p>
                  <p className="text-neutral-500">{r.fromName} ({r.type.replace('_', ' ')})</p>
                  <div className="flex items-center justify-between">
                    <StatusIndicator status={r.status} />
                    {r.status === 'pending' && profile && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await respondToCollaborationRequest({
                              request: r,
                              decision: 'accepted',
                              responderProfile: profile,
                            });
                            await load();
                          }}
                          className="px-2.5 py-1 rounded bg-[#F59E0B] text-neutral-950 font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await respondToCollaborationRequest({
                              request: r,
                              decision: 'declined',
                              responderProfile: profile,
                            });
                            await load();
                          }}
                          className="px-2.5 py-1 rounded border border-neutral-200 dark:border-[#262626]"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {outgoing.length > 0 && (
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-2">
              <h2 className="text-base font-semibold">Sent Requests</h2>
              {outgoing.map((r) => (
                <div key={r.id} className="text-xs flex items-center justify-between py-1">
                  <span className="truncate">{r.toName} · {r.projectTitle}</span>
                  <StatusIndicator status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
