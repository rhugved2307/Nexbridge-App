import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { UserRole } from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';

export function SettingsPage() {
  const { profile, firebaseUser, updateOwnProfile, resetPassword } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [requestedRole, setRequestedRole] = useState<UserRole>(
    profile?.requestedRole || 'student'
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      await updateOwnProfile({ requestedRole });
      setNotice(
        `Role preference updated to "${requestedRole}". Privileged roles (teacher, faculty, investor) require admin or faculty verification before activation.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role request.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!firebaseUser?.email) return;
    setNotice(null);
    setError(null);
    try {
      await resetPassword(firebaseUser.email);
      setNotice(`Password reset email sent to ${firebaseUser.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Preferences &amp; Security
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Configure appearance, account security, and role verification requests.
        </p>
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

      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Appearance Theme</h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
            Switch between Obsidian Dark Studio and Warm Daylight Light Mode.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#1C1C1C]"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" />
              <span>Switch to Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              <span>Switch to Dark</span>
            </>
          )}
        </button>
      </div>

      <form
        onSubmit={handleRequestRole}
        className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Account Role &amp; Governance</h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Active role: <strong className="capitalize">{profile?.role}</strong>
            </p>
          </div>
          {profile && <StatusIndicator status={profile.approvalStatus} />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1.5">Request Role Upgrade</label>
            <select
              value={requestedRole}
              onChange={(e) => setRequestedRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              <option value="student">Student / Independent Builder</option>
              <option value="teacher">Teacher / Mentor</option>
              <option value="faculty">Faculty Coordinator</option>
              <option value="investor">Investor</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-60"
          >
            {saving ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Authentication &amp; Security</h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
            Signed in as {firebaseUser?.email} · Email Verified:{' '}
            {firebaseUser?.emailVerified ? 'Yes' : 'No'}
          </p>
        </div>
        <button
          type="button"
          onClick={handlePasswordReset}
          className="px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#1C1C1C]"
        >
          Send Password Reset Email
        </button>
      </div>
    </div>
  );
}
