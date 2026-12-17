import React, { useEffect, useState } from 'react';
import { ShieldCheck, Building2, Flag, Megaphone, ScrollText, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createAnnouncement,
  createInstitution,
  listAllUsersForAdmin,
  listAuditLogs,
  listInstitutions,
  listReports,
  resolveReport,
  seedInitialEcosystem,
  updateUserRoleAndStatus,
  verifyInstitution,
} from '../services/firestoreService';
import {
  ApprovalStatus,
  AuditLog,
  Institution,
  ModerationReport,
  UserProfile,
  UserRole,
} from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { SkeletonTable } from '../components/ui/Skeleton';

type AdminTab = 'users' | 'institutions' | 'reports' | 'announcements' | 'audit';

export function AdminControlPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [roleDrafts, setRoleDrafts] = useState<Record<string, UserRole>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, ApprovalStatus>>({});

  const [instName, setInstName] = useState('');
  const [instDomain, setInstDomain] = useState('');
  const [instCity, setInstCity] = useState('');
  const [instCountry, setInstCountry] = useState('');

  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, i, r, a] = await Promise.all([
        listAllUsersForAdmin(80),
        listInstitutions(),
        listReports(),
        listAuditLogs(),
      ]);
      setUsers(u);
      setInstitutions(i);
      setReports(r);
      setAuditLogs(a);
      const rDrafts: Record<string, UserRole> = {};
      const sDrafts: Record<string, ApprovalStatus> = {};
      for (const user of u) {
        rDrafts[user.uid] = user.role;
        sDrafts[user.uid] = user.approvalStatus;
      }
      setRoleDrafts(rDrafts);
      setStatusDrafts(sDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load governance records.');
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
    setNotice(null);
    setError(null);
    try {
      await seedInitialEcosystem(profile);
      setNotice('Ecosystem showcase catalog initialized (institution, departments, 4 projects, announcement).');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize showcase catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveUser = async (user: UserProfile, overrideRole?: UserRole, overrideStatus?: ApprovalStatus) => {
    if (!profile) return;
    const nextRole = overrideRole ?? roleDrafts[user.uid] ?? user.role;
    const nextStatus = overrideStatus ?? statusDrafts[user.uid] ?? user.approvalStatus;
    try {
      await updateUserRoleAndStatus({
        targetUid: user.uid,
        role: nextRole,
        approvalStatus: nextStatus,
        actorUid: profile.uid,
      });
      setNotice(`Updated ${user.displayName} to ${nextRole} (${nextStatus}).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user role.');
    }
  };

  const handleCreateInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || instName.trim().length < 2) return;
    try {
      await createInstitution({
        name: instName.trim(),
        domain: instDomain.trim(),
        city: instCity.trim(),
        country: instCountry.trim(),
        verified: true,
        createdBy: profile.uid,
      });
      setInstName('');
      setInstDomain('');
      setInstCity('');
      setInstCountry('');
      setNotice('Verified institution created.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create institution.');
    }
  };

  const handleCreateGlobalAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || annTitle.trim().length < 3 || annBody.trim().length < 5) return;
    try {
      await createAnnouncement({
        title: annTitle.trim(),
        body: annBody.trim(),
        scope: 'global',
        authorUid: profile.uid,
        authorName: profile.displayName,
        authorRole: profile.role,
      });
      setAnnTitle('');
      setAnnBody('');
      setNotice('Global platform announcement published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish announcement.');
    }
  };

  const pendingRequests = users.filter((u) => u.approvalStatus === 'pending');

  if (loading) return <SkeletonTable rows={6} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
            Platform Governance
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Admin Control Center</h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Manage user roles, verify institutions, resolve moderation reports, and inspect system audit logs.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeed}
          className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60 whitespace-nowrap"
        >
          {seeding ? 'Initializing Catalog...' : 'Initialize Showcase Catalog'}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      {pendingRequests.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
            <ShieldCheck className="w-4 h-4" />
            <span>Pending Privileged Role Approvals ({pendingRequests.length})</span>
          </div>
          <div className="divide-y divide-amber-500/20">
            {pendingRequests.map((u) => (
              <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{u.displayName}</p>
                  <p className="text-xs text-neutral-600 dark:text-[#A3A3A3]">
                    Requested: <span className="capitalize font-medium">{u.requestedRole}</span>
                    {u.institutionName ? ` · ${u.institutionName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveUser(u, u.requestedRole, 'approved')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950"
                  >
                    Approve {u.requestedRole}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveUser(u, 'student', 'approved')}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-300 dark:border-[#262626]"
                  >
                    Keep as Student
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1 p-1 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-x-auto">
        {[
          { id: 'users' as const, label: `Users (${users.length})`, icon: Users },
          { id: 'institutions' as const, label: `Institutions (${institutions.length})`, icon: Building2 },
          { id: 'reports' as const, label: `Reports (${reports.length})`, icon: Flag },
          { id: 'announcements' as const, label: 'Announcements', icon: Megaphone },
          { id: 'audit' as const, label: `Audit Logs (${auditLogs.length})`, icon: ScrollText },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                  : 'font-medium text-neutral-600 dark:text-[#A3A3A3] hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'users' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-[#262626] text-xs text-neutral-500 dark:text-[#A3A3A3]">
                <th className="py-3.5 px-4 font-medium">User</th>
                <th className="py-3.5 px-4 font-medium">Requested</th>
                <th className="py-3.5 px-4 font-medium">Assigned Role</th>
                <th className="py-3.5 px-4 font-medium">Account Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-[#262626] text-sm">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3.5 px-4">
                    <p className="font-medium">{u.displayName}</p>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                      {u.institutionName || 'Independent'}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs capitalize text-neutral-500 dark:text-[#A3A3A3]">
                    {u.requestedRole}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={roleDrafts[u.uid] || u.role}
                      onChange={(e) =>
                        setRoleDrafts((prev) => ({ ...prev, [u.uid]: e.target.value as UserRole }))
                      }
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="faculty">Faculty</option>
                      <option value="investor">Investor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={statusDrafts[u.uid] || u.approvalStatus}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [u.uid]: e.target.value as ApprovalStatus,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    >
                      <option value="approved">Approved</option>
                      <option value="pending">Pending</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSaveUser(u)}
                      className="px-3 py-1.5 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'institutions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateInstitution}
            className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold">Register &amp; Verify Institution</h2>
            <input
              value={instName}
              onChange={(e) => setInstName(e.target.value)}
              placeholder="Institution Name"
              required
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            <input
              value={instDomain}
              onChange={(e) => setInstDomain(e.target.value)}
              placeholder="Academic Domain (e.g., mit.edu)"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={instCity}
                onChange={(e) => setInstCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
              <input
                value={instCountry}
                onChange={(e) => setInstCountry(e.target.value)}
                placeholder="Country"
                className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
            >
              Add Verified Institution
            </button>
          </form>

          <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
            <h2 className="text-base font-semibold">Registered Institutions</h2>
            {institutions.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                No institutions registered yet.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {institutions.map((inst) => (
                  <div key={inst.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold">{inst.name}</p>
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        {[inst.domain, inst.city, inst.country].filter(Boolean).join(' · ') || 'No domain listed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusIndicator status={inst.verified ? 'approved' : 'pending'} />
                      <button
                        type="button"
                        onClick={async () => {
                          await verifyInstitution(inst.id, !inst.verified);
                          await load();
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626]"
                      >
                        {inst.verified ? 'Revoke' : 'Verify'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
          <h2 className="text-base font-semibold">Moderation Queue</h2>
          {reports.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              No reported projects or accounts.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
              {reports.map((r) => (
                <div key={r.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{r.targetTitle}</p>
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        Target: {r.targetType} · Reason: {r.reason}
                      </p>
                    </div>
                    <StatusIndicator status={r.status} />
                  </div>
                  {r.status !== 'resolved' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={reportNotes[r.id] || ''}
                        onChange={(e) =>
                          setReportNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                        }
                        placeholder="Resolution notes..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await resolveReport(
                            r.id,
                            'resolved',
                            reportNotes[r.id] || 'Reviewed and resolved by admin.'
                          );
                          await load();
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  ) : (
                    r.resolutionNotes && (
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        Resolution: {r.resolutionNotes}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <form
          onSubmit={handleCreateGlobalAnnouncement}
          className="max-w-2xl rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold">Broadcast Platform-Wide Announcement</h2>
          <input
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement headline"
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <textarea
            rows={4}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Platform notice, grant deadline, or showcase schedule..."
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Publish Global Announcement
          </button>
        </form>
      )}

      {tab === 'audit' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
          <h2 className="text-base font-semibold">Administrative Audit Trail</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              No administrative actions logged yet.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#262626] text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{log.action}</p>
                    <p className="text-neutral-500 dark:text-[#A3A3A3] mt-0.5">
                      Actor: <span className="font-mono">{log.actorUid}</span> · Target:{' '}
                      <span className="font-mono">{log.targetType}/{log.targetId}</span>
                    </p>
                  </div>
                  <span className="text-neutral-500 dark:text-[#A3A3A3]">{log.details}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
