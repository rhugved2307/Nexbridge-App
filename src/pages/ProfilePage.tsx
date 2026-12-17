import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { doc, getDoc } from 'firebase/firestore';
import { Building2, ExternalLink, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase/config';
import { profileSchema } from '../validations/schemas';
import { z } from 'zod';
import { sanitizeHttpUrl } from '../utils/url';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import {
  listDepartments,
  listInstitutions,
  upsertInstitutionMembership,
} from '../services/firestoreService';
import { Department, Institution, ScopedRole } from '../types/models';

type ProfileFormData = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { profile, firebaseUser, memberships, updateOwnProfile, refreshMemberships } = useAuth();
  const [privateEmail, setPrivateEmail] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Multi-institution membership state
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [joinInstId, setJoinInstId] = useState('');
  const [joinDeptId, setJoinDeptId] = useState('');
  const [joinRole, setJoinRole] = useState<ScopedRole>('student');
  const [joiningInst, setJoiningInst] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: profile?.displayName || '',
      institutionName: profile?.institutionName || '',
      departmentName: profile?.departmentName || '',
      year: profile?.year || '',
      bio: profile?.bio || '',
      skillsInput: (profile?.skills || []).join(', '),
      portfolioUrl: profile?.portfolioUrl || '',
      githubUrl: profile?.githubUrl || '',
      linkedinUrl: profile?.linkedinUrl || '',
      firmName: profile?.firmName || '',
      expertise: profile?.expertise || '',
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      displayName: profile.displayName || '',
      institutionName: profile.institutionName || '',
      departmentName: profile.departmentName || '',
      year: profile.year || '',
      bio: profile.bio || '',
      skillsInput: (profile.skills || []).join(', '),
      portfolioUrl: profile.portfolioUrl || '',
      githubUrl: profile.githubUrl || '',
      linkedinUrl: profile.linkedinUrl || '',
      firmName: profile.firmName || '',
      expertise: profile.expertise || '',
    });
  }, [profile, reset]);

  useEffect(() => {
    Promise.all([listInstitutions(), listDepartments()])
      .then(([insts, depts]) => {
        const verifiedInsts = insts.filter((i) => i.verified);
        setInstitutions(verifiedInsts);
        setDepartments(depts);
        if (verifiedInsts[0]) setJoinInstId(verifiedInsts[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!firebaseUser?.uid) return;
    getDoc(doc(db, 'users', firebaseUser.uid, 'private', 'info'))
      .then((snap) => {
        if (snap.exists()) {
          setPrivateEmail((snap.data() as { email?: string }).email || firebaseUser.email || '');
        } else {
          setPrivateEmail(firebaseUser.email || '');
        }
      })
      .catch(() => setPrivateEmail(firebaseUser.email || ''));
  }, [firebaseUser?.uid, firebaseUser?.email]);

  const onSubmit = async (data: ProfileFormData) => {
    setSavedNotice(null);
    setError(null);
    const parseUrl = (val?: string) => {
      if (!val || !val.trim()) return '';
      const clean = sanitizeHttpUrl(val);
      if (!clean) {
        throw new Error(`Invalid URL "${val}". URLs must start with https:// or http://`);
      }
      return clean;
    };

    try {
      const skills = data.skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);

      await updateOwnProfile({
        displayName: data.displayName.trim(),
        institutionName: data.institutionName?.trim() || '',
        departmentName: data.departmentName?.trim() || '',
        year: data.year?.trim() || '',
        bio: data.bio?.trim() || '',
        skills,
        portfolioUrl: parseUrl(data.portfolioUrl),
        githubUrl: parseUrl(data.githubUrl),
        linkedinUrl: parseUrl(data.linkedinUrl),
        firmName: data.firmName?.trim() || '',
        expertise: data.expertise?.trim() || '',
      });
      setSavedNotice('Profile saved and synchronized across your teams and project workspaces.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const handleJoinInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !joinInstId) return;
    const inst = institutions.find((i) => i.id === joinInstId);
    if (!inst) return;
    const dept = departments.find((d) => d.id === joinDeptId && d.institutionId === inst.id);
    setJoiningInst(true);
    setError(null);
    setSavedNotice(null);
    try {
      await upsertInstitutionMembership({
        uid: profile.uid,
        displayName: profile.displayName,
        institutionId: inst.id,
        institutionName: inst.name,
        departmentId: dept?.id,
        departmentName: dept?.name,
        scopedRole: joinRole,
      });
      await refreshMemberships();
      setSavedNotice(
        joinRole === 'student' || joinRole === 'developer'
          ? `Active institutional membership linked for ${inst.name}.`
          : `Membership request submitted for ${inst.name} (${joinRole}) — awaiting faculty verification.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register institutional membership.');
    } finally {
      setJoiningInst(false);
    }
  };

  const filteredDepts = departments.filter((d) => d.institutionId === joinInstId);
  const safePortfolio = sanitizeHttpUrl(profile?.portfolioUrl);
  const safeGithub = sanitizeHttpUrl(profile?.githubUrl);
  const safeLinkedin = sanitizeHttpUrl(profile?.linkedinUrl);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#FF8C1A]/15 text-[#C25E00] dark:text-[#FFA940] flex items-center justify-center text-xl font-bold">
            {(profile?.displayName || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{profile?.displayName}</h1>
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-0.5 capitalize">
              Role: {profile?.role} · {privateEmail || firebaseUser?.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {profile && <StatusIndicator status={profile.approvalStatus} />}
          {safeGithub && (
            <a
              href={safeGithub}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {safeLinkedin && (
            <a
              href={safeLinkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
            >
              <span>LinkedIn</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {safePortfolio && (
            <a
              href={safePortfolio}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F59E0B] hover:underline"
            >
              <span>Portfolio</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {savedNotice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      {/* Multi-Tenant Institutions & Scoped Roles */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#FF8C1A]" />
              <h2 className="text-base font-semibold">Institutional Affiliations &amp; Multi-Tenant Access</h2>
            </div>
            <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Participate across multiple verified universities or operate independently without institutional lock-in.
            </p>
          </div>
          <span className="text-xs font-mono text-neutral-500 tabular-nums">
            {memberships.length} linked
          </span>
        </div>

        {memberships.length === 0 ? (
          <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] text-xs text-neutral-600 dark:text-[#A3A3A3]">
            Currently operating as an <strong>Independent Ecosystem Builder</strong>. Join a verified institution below to access campus-scoped workspaces.
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
            {memberships.map((m) => (
              <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{m.institutionName}</p>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] capitalize">
                    Role: {m.scopedRole.replace('_', ' ')}
                    {m.departmentName ? ` · ${m.departmentName}` : ''}
                  </p>
                </div>
                <StatusIndicator status={m.status === 'active' ? 'approved' : m.status === 'pending' ? 'pending' : 'suspended'} />
              </div>
            ))}
          </div>
        )}

        {institutions.length > 0 && (
          <form
            onSubmit={handleJoinInstitution}
            className="pt-4 border-t border-neutral-200 dark:border-[#262626] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-medium mb-1">Verified Institution</label>
              <select
                value={joinInstId}
                onChange={(e) => {
                  setJoinInstId(e.target.value);
                  setJoinDeptId('');
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium mb-1">Department (Optional)</label>
              <select
                value={joinDeptId}
                onChange={(e) => setJoinDeptId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                <option value="">General / All</option>
                {filteredDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium mb-1">Scoped Role</label>
              <select
                value={joinRole}
                onChange={(e) => setJoinRole(e.target.value as ScopedRole)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                <option value="student">Student</option>
                <option value="developer">Independent Developer</option>
                <option value="teacher">Teacher (Needs Approval)</option>
                <option value="mentor">Mentor (Needs Approval)</option>
                <option value="faculty">Faculty (Needs Approval)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={joiningInst || !joinInstId}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{joiningInst ? 'Linking...' : 'Join'}</span>
            </button>
          </form>
        )}
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 sm:p-8 space-y-5"
      >
        <h2 className="text-base font-semibold">Edit Public Collaboration Profile</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Display Name</label>
            <input
              {...register('displayName')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            {errors.displayName && (
              <p className="mt-1 text-xs text-rose-500">{errors.displayName.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Academic Year / Title</label>
            <input
              {...register('year')}
              placeholder="e.g., Junior, Senior, Associate Professor"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Primary Institution</label>
            <input
              {...register('institutionName')}
              placeholder="University or Independent"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Department</label>
            <input
              {...register('departmentName')}
              placeholder="Computer Science, BioMed, etc."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5">Skills (comma-separated, up to 15)</label>
          <input
            {...register('skillsInput')}
            placeholder="React, TypeScript, Python, Embedded C++, UI/UX"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5">Bio</label>
          <textarea
            rows={4}
            {...register('bio')}
            placeholder="Describe your research interests, technical focus, or investment thesis..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Firm / Lab Name (Optional)</label>
            <input
              {...register('firmName')}
              placeholder="Venture firm or research laboratory"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Domain Expertise</label>
            <input
              {...register('expertise')}
              placeholder="e.g., CleanTech, Distributed Systems, HealthTech"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5">Portfolio URL</label>
            <input
              {...register('portfolioUrl')}
              placeholder="https://..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">GitHub URL</label>
            <input
              {...register('githubUrl')}
              placeholder="https://github.com/..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">LinkedIn URL</label>
            <input
              {...register('linkedinUrl')}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
