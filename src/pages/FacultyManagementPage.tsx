import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  createAnnouncement,
  createDepartment,
  listAllProjectsForGovernance,
  listAllUsersForAdmin,
  listDepartments,
  listInstitutionMemberships,
  listInstitutions,
  reviewProjectApproval,
  updateInstitutionMembershipStatus,
  updateUserRoleAndStatus,
} from '../services/firestoreService';
import {
  Department,
  Institution,
  InstitutionMembership,
  Project,
  UserProfile,
} from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { SkeletonTable } from '../components/ui/Skeleton';

export function FacultyManagementPage() {
  const { profile } = useAuth();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [pendingTeachers, setPendingTeachers] = useState<UserProfile[]>([]);
  const [instMemberships, setInstMemberships] = useState<InstitutionMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptInstId, setDeptInstId] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [insts, depts, projs, users] = await Promise.all([
        listInstitutions(),
        listDepartments(),
        listAllProjectsForGovernance(40),
        listAllUsersForAdmin(60),
      ]);
      setInstitutions(insts);
      const targetInstId = profile?.institutionId || insts[0]?.id || '';
      if (insts[0] && !deptInstId) setDeptInstId(insts[0].id);
      setDepartments(depts);
      setProjects(projs);
      setPendingTeachers(
        users.filter((u) => u.requestedRole === 'teacher' && u.approvalStatus === 'pending')
      );
      if (targetInstId) {
        const mems = await listInstitutionMemberships(targetInstId);
        setInstMemberships(mems);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profile?.institutionId]);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptInstId || deptName.trim().length < 2) return;
    await createDepartment({
      institutionId: deptInstId,
      name: deptName.trim(),
      code: deptCode.trim(),
      headName: profile?.displayName,
    });
    setDeptName('');
    setDeptCode('');
    setNotice('Department created.');
    await load();
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || annTitle.trim().length < 3 || annBody.trim().length < 5) return;
    await createAnnouncement({
      title: annTitle.trim(),
      body: annBody.trim(),
      scope: 'institution',
      institutionId: profile.institutionId || institutions[0]?.id,
      authorUid: profile.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
    });
    setAnnTitle('');
    setAnnBody('');
    setNotice('Institutional announcement published.');
  };

  if (loading) return <SkeletonTable rows={5} />;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Institutional Governance
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Faculty &amp; Department Governance</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Manage academic departments, verify institutional memberships, approve teachers and projects, and broadcast events.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreateDept}
          className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold">Create Academic Department</h2>
          <select
            value={deptInstId}
            onChange={(e) => setDeptInstId(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          >
            {institutions.length === 0 && <option value="">No verified institution yet</option>}
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-3">
            <input
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="Department Name"
              className="col-span-2 px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            <input
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value)}
              placeholder="Code (CS)"
              className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <button
            type="submit"
            disabled={!deptInstId}
            className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-50"
          >
            Add Department
          </button>

          {departments.length > 0 && (
            <div className="pt-4 border-t border-neutral-200 dark:border-[#262626] space-y-2 text-xs">
              {departments.map((d) => (
                <div key={d.id} className="flex justify-between">
                  <span className="font-medium">{d.name}</span>
                  <span className="font-mono text-neutral-500">{d.code || 'DEPT'}</span>
                </div>
              ))}
            </div>
          )}
        </form>

        <form
          onSubmit={handlePostAnnouncement}
          className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold">Publish Institutional Event / Announcement</h2>
          <input
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Event or announcement title"
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <textarea
            rows={4}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Details, deadlines, and participation guidelines..."
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#F59E0B] text-neutral-950"
          >
            Broadcast Announcement
          </button>
        </form>
      </div>

      {/* Multi-Tenant Institution Membership Requests */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            Institution Tenant Memberships ({instMemberships.length})
          </h2>
        </div>
        {instMemberships.length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
            No tenant memberships recorded for your primary institution yet.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
            {instMemberships.map((m) => (
              <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{m.displayName}</p>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] capitalize">
                    {m.institutionName} · {m.scopedRole.replace('_', ' ')}
                    {m.departmentName ? ` · ${m.departmentName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusIndicator
                    status={m.status === 'active' ? 'approved' : m.status === 'pending' ? 'pending' : 'suspended'}
                  />
                  {profile && m.status !== 'active' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateInstitutionMembershipStatus({
                          membershipId: m.id,
                          status: 'active',
                          verifierUid: profile.uid,
                        });
                        setNotice(`Activated institutional membership for ${m.displayName}.`);
                        await load();
                      }}
                      className="px-3 py-1 rounded-md text-xs font-semibold bg-[#FF8C1A] text-neutral-950"
                    >
                      Approve
                    </button>
                  )}
                  {profile && m.status === 'active' && m.uid !== profile.uid && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateInstitutionMembershipStatus({
                          membershipId: m.id,
                          status: 'revoked',
                          verifierUid: profile.uid,
                        });
                        setNotice(`Revoked membership for ${m.displayName}.`);
                        await load();
                      }}
                      className="px-3 py-1 rounded-md text-xs font-medium border border-rose-500/40 text-rose-500"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Teacher Account Approvals */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
        <h2 className="text-base font-semibold">
          Pending Teacher Account Approvals ({pendingTeachers.length})
        </h2>
        {pendingTeachers.length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
            No pending teacher verification requests.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
            {pendingTeachers.map((u) => (
              <div key={u.uid} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{u.displayName}</p>
                  <p className="text-xs text-neutral-500">{u.institutionName || 'Unlisted Institution'}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!profile) return;
                    await updateUserRoleAndStatus({
                      targetUid: u.uid,
                      role: 'teacher',
                      approvalStatus: 'approved',
                      actorUid: profile.uid,
                    });
                    setNotice(`Approved teacher account for ${u.displayName}.`);
                    await load();
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950"
                >
                  Approve Teacher
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Institutional Project Approvals */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
        <h2 className="text-base font-semibold">Institutional Project Approvals</h2>
        <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
          {projects.map((p) => (
            <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">{p.title}</p>
                <p className="text-xs text-neutral-500">
                  {p.ownerName} · {p.category} · {p.visibility}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusIndicator status={p.approvalStatus} />
                {p.approvalStatus !== 'approved' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await reviewProjectApproval({ projectId: p.id, approvalStatus: 'approved' });
                      await load();
                    }}
                    className="px-3 py-1 rounded-md text-xs bg-[#FF8C1A] text-neutral-950 font-semibold"
                  >
                    Approve Project
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
