import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Calendar, Lock, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  listMyInvestorInterests,
  listPublicApprovedProjects,
  listSharedInvestorProjects,
  requestMeeting,
  upsertInvestorInterest,
} from '../services/firestoreService';
import { InvestorInterest, Project } from '../types/models';
import { ProjectImage } from '../components/ui/ProjectImage';
import { Modal } from '../components/ui/Modal';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

export function InvestorPortalPage() {
  const { profile, activeRole } = useAuth();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [interests, setInterests] = useState<InvestorInterest[]>([]);
  const [loading, setLoading] = useState(true);

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyInvited, setOnlyInvited] = useState(false);

  const [pitchProject, setPitchProject] = useState<Project | null>(null);
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingAgenda, setMeetingAgenda] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [pub, shared, ints] = await Promise.all([
        listPublicApprovedProjects(40),
        listSharedInvestorProjects(profile.uid).catch(() => [] as Project[]),
        listMyInvestorInterests(profile.uid),
      ]);
      const mergedMap = new Map<string, Project>();
      for (const p of shared) mergedMap.set(p.id, p);
      for (const p of pub) {
        if (!mergedMap.has(p.id)) mergedMap.set(p.id, p);
      }
      setProjects(Array.from(mergedMap.values()));
      setInterests(ints);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profile?.uid]);

  const interestMap = useMemo(() => {
    const map = new Map<string, InvestorInterest>();
    for (const i of interests) map.set(i.projectId, i);
    return map;
  }, [interests]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.category)))],
    [projects]
  );

  const filtered = useMemo(() => {
    const q = queryText.toLowerCase().trim();
    return projects.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stageFilter !== 'All' && p.stage !== stageFilter) return false;
      if (onlyBookmarked && !interestMap.get(p.id)?.bookmarked) return false;
      if (onlyInvited && p.visibility !== 'selected_investors') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, queryText, categoryFilter, stageFilter, onlyBookmarked, onlyInvited, interestMap]);

  const handleToggleBookmark = async (p: Project) => {
    if (!profile) return;
    const current = interestMap.get(p.id);
    await upsertInvestorInterest({
      project: p,
      investor: profile,
      bookmarked: !(current?.bookmarked || false),
      interestStatus: current?.interestStatus || 'watching',
    });
    await load();
  };

  const handlePitchRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pitchProject || !profile || !meetingDate || meetingAgenda.trim().length < 5) return;
    await Promise.all([
      upsertInvestorInterest({
        project: pitchProject,
        investor: profile,
        bookmarked: true,
        interestStatus: 'pitch_requested',
      }),
      requestMeeting({
        projectId: pitchProject.id,
        projectTitle: pitchProject.title,
        requesterUid: profile.uid,
        requesterName: profile.displayName,
        requesterRole: activeRole,
        recipientUid: pitchProject.ownerId,
        recipientName: pitchProject.ownerName,
        proposedDate: meetingDate,
        agenda: meetingAgenda.trim(),
      }),
    ]);
    setNotice(`Pitch presentation request sent to ${pitchProject.ownerName}.`);
    setPitchProject(null);
    setMeetingDate('');
    setMeetingAgenda('');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
            Deal Flow &amp; Diligence
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Investor Discovery Portal</h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Owner-authorized, publicly vetted university ventures and private investor-invite briefs. Non-custodial deal discovery.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyInvited((v) => !v)}
            className={`px-3.5 py-2 rounded-lg text-xs border transition-colors whitespace-nowrap ${
              onlyInvited
                ? 'bg-[#FF8C1A] text-neutral-950 font-semibold border-[#FF8C1A]'
                : 'font-medium border-neutral-200 dark:border-[#262626]'
            }`}
          >
            {onlyInvited ? 'Invited Deals Only' : 'Invited Deals'}
          </button>
          <button
            type="button"
            onClick={() => setOnlyBookmarked((b) => !b)}
            className={`px-3.5 py-2 rounded-lg text-xs border transition-colors whitespace-nowrap ${
              onlyBookmarked
                ? 'bg-[#FF8C1A] text-neutral-950 font-semibold border-[#FF8C1A]'
                : 'font-medium border-neutral-200 dark:border-[#262626]'
            }`}
          >
            {onlyBookmarked ? 'Bookmarked Deals' : 'Filter Bookmarked'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by sector, technology, or problem space..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Industries' : c}
            </option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212]"
        >
          <option value="All">All Stages</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="Under Review">Under Review</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching ventures"
          description="Adjust your filters or check back as founders invite you or faculty approve newly submitted startups."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => {
            const saved = interestMap.get(p.id);
            const isPrivateInvite = p.visibility === 'selected_investors';
            return (
              <article
                key={p.id}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-hidden flex flex-col hover:border-[#FF8C1A]/50 transition-colors"
              >
                <ProjectImage src={p.imageUrl} alt={p.title} category={p.category} />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] inline-flex items-center gap-1.5">
                        {isPrivateInvite && <Lock className="w-3 h-3 text-[#FF8C1A]" />}
                        <span>
                          {p.category} · {p.stage}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(p)}
                        aria-label="Bookmark venture"
                        className={`p-1.5 rounded-lg border ${
                          saved?.bookmarked
                            ? 'border-[#FF8C1A] text-[#FF8C1A] bg-[#FF8C1A]/10'
                            : 'border-neutral-200 dark:border-[#262626] text-neutral-400'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Link
                      to={`/projects/${p.id}`}
                      className="mt-2 block text-base font-semibold hover:text-[#FF8C1A]"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-2 text-xs text-neutral-600 dark:text-[#A3A3A3] line-clamp-3 leading-relaxed">
                      {p.shortDescription}
                    </p>
                    {p.pitchMarket && (
                      <p className="mt-3 text-xs text-[#C25E00] dark:text-[#F59E0B] line-clamp-2">
                        Market: {p.pitchMarket}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-[#262626] flex items-center justify-between gap-2">
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
                    >
                      Open Pitch Brief
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPitchProject(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Request Pitch</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(pitchProject)}
        onClose={() => setPitchProject(null)}
        title={`Request Pitch: ${pitchProject?.title || ''}`}
      >
        <form onSubmit={handlePitchRequest} className="space-y-4">
          <input
            type="datetime-local"
            value={meetingDate}
            onChange={(e) => setMeetingDate(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <textarea
            rows={4}
            value={meetingAgenda}
            onChange={(e) => setMeetingAgenda(e.target.value)}
            required
            placeholder="Share your fund focus and what you would like the founders to cover..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Send Pitch Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
