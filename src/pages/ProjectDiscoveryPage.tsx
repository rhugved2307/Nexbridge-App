import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { ArrowRight, Compass, Globe, Lock, Plus, Search, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { AppLayout } from '../layouts/AppLayout';
import {
  listMyMemberProjects,
  listPublicProjectIndex,
  sendCollaborationRequest,
} from '../services/firestoreService';
import { Project, PublicProjectIndexEntry } from '../types/models';
import { ProjectImage } from '../components/ui/ProjectImage';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

type DiscoverCardItem = {
  id: string;
  title: string;
  shortDescription: string;
  category: string;
  stage: string;
  visibility: string;
  ownerId: string;
  ownerName: string;
  institutionName?: string;
  techStack: string[];
  requiredSkills: string[];
  imageUrl?: string;
  progressPercent: number;
  memberIds?: string[];
};

const STAGES = ['All', 'Idea', 'Planning', 'In Progress', 'Under Review', 'Completed'];

export function ProjectDiscoveryPage() {
  const { authReady, firebaseUser, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [publicEntries, setPublicEntries] = useState<PublicProjectIndexEntry[]>([]);
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [joinNotice, setJoinNotice] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [indexRes, mine] = await Promise.all([
        listPublicProjectIndex(18, categoryFilter, null),
        firebaseUser && firebaseUser.emailVerified
          ? listMyMemberProjects(firebaseUser.uid)
          : Promise.resolve([]),
      ]);
      setPublicEntries(indexRes.items);
      setCursor(indexRes.lastDoc);
      setHasMore(indexRes.items.length === 18);
      setMyProjects(mine);
    } catch (err) {
      console.error('Error loading project discovery catalog:', err);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, firebaseUser]);

  useEffect(() => {
    if (!authReady) return;
    loadCatalog();
  }, [authReady, loadCatalog]);

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await listPublicProjectIndex(18, categoryFilter, cursor);
      setPublicEntries((prev) => [...prev, ...next.items]);
      setCursor(next.lastDoc);
      setHasMore(next.items.length === 18);
    } finally {
      setLoadingMore(false);
    }
  };

  const mergedItems = useMemo<DiscoverCardItem[]>(() => {
    const map = new Map<string, DiscoverCardItem>();
    for (const p of myProjects) {
      map.set(p.id, {
        id: p.id,
        title: p.title,
        shortDescription: p.shortDescription,
        category: p.category,
        stage: p.stage,
        visibility: p.visibility,
        ownerId: p.ownerId,
        ownerName: p.ownerName,
        institutionName: p.institutionName,
        techStack: p.techStack || [],
        requiredSkills: p.requiredSkills || [],
        imageUrl: p.imageUrl,
        progressPercent: p.progressPercent || 0,
        memberIds: p.memberIds || [],
      });
    }
    for (const idx of publicEntries) {
      if (!map.has(idx.projectId)) {
        map.set(idx.projectId, {
          id: idx.projectId,
          title: idx.title,
          shortDescription: idx.shortDescription,
          category: idx.category,
          stage: idx.stage,
          visibility: idx.visibility,
          ownerId: idx.ownerId,
          ownerName: idx.ownerName,
          institutionName: idx.institutionName,
          techStack: idx.techStack || [],
          requiredSkills: idx.requiredSkills || [],
          imageUrl: idx.imageUrl,
          progressPercent: idx.progressPercent || 0,
        });
      }
    }
    return Array.from(map.values());
  }, [myProjects, publicEntries]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(mergedItems.map((p) => p.category)))],
    [mergedItems]
  );

  const filtered = useMemo(() => {
    const q = queryText.toLowerCase().trim();
    return mergedItems.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stageFilter !== 'All' && p.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q)) ||
        p.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        (p.institutionName || '').toLowerCase().includes(q)
      );
    });
  }, [mergedItems, queryText, categoryFilter, stageFilter]);

  const handleRequestJoin = async (p: DiscoverCardItem) => {
    if (!profile) {
      navigate('/login');
      return;
    }
    await sendCollaborationRequest({
      projectId: p.id,
      projectTitle: p.title,
      fromUid: profile.uid,
      fromName: profile.displayName,
      toUid: p.ownerId,
      toName: p.ownerName,
      type: 'join_request',
      message: `${profile.displayName} would like to join ${p.title}.`,
    });
    setJoinNotice(`Join request sent to ${p.ownerName} for ${p.title}.`);
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] uppercase tracking-wider">
            Global &amp; Institutional Discovery
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Explore Innovation Ventures
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Browse sanitized public index ventures, discover cross-campus teams, or launch your own initiative.
          </p>
        </div>
        {firebaseUser && firebaseUser.emailVerified ? (
          <Link
            to="/projects/new"
            className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Launch Project</span>
          </Link>
        ) : (
          <Link
            to="/register"
            className="btn-interactive inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#FF8C1A] text-neutral-950 hover:bg-[#FFA23A] whitespace-nowrap shrink-0"
          >
            <span>Join Ecosystem</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {joinNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          {joinNotice}
        </div>
      )}

      {/* Search & Stage Filter Bar */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search ventures, tech stack (Rust, PyTorch, React), or institution..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#090909] focus:outline-none focus:border-[#FF8C1A]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#090909]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {STAGES.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                stageFilter === stage
                  ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                  : 'text-neutral-600 dark:text-[#A3A3A3] hover:bg-neutral-100 dark:hover:bg-[#1E1E1E]'
              }`}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching ventures found"
          description={
            firebaseUser
              ? 'Try clearing your search filters or launch a new public project in your workspace.'
              : 'Public showcase projects appear here once faculty or admins approve them. Sign in to create or view institutional projects.'
          }
          actionLabel={firebaseUser ? 'Create New Project' : 'Sign In'}
          onAction={() => navigate(firebaseUser ? '/projects/new' : '/login')}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => {
              const isMember = profile ? p.memberIds?.includes(profile.uid) : false;
              const isPublic = p.visibility === 'public';
              return (
                <article
                  key={p.id}
                  className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-hidden flex flex-col hover:border-[#FF8C1A]/50 transition-colors"
                >
                  <ProjectImage src={p.imageUrl} alt={p.title} category={p.category} />
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        <span className="truncate">
                          {p.category} · {p.stage}
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 text-[11px]">
                          {isPublic ? (
                            <Globe className="w-3 h-3 text-[#FF8C1A]" />
                          ) : (
                            <Lock className="w-3 h-3 text-neutral-400" />
                          )}
                          <span className="capitalize">{p.visibility.replace('_', ' ')}</span>
                        </span>
                      </div>

                      <Link
                        to={firebaseUser ? `/projects/${p.id}` : '/login'}
                        className="mt-2 block text-base font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#FF8C1A]"
                      >
                        {p.title}
                      </Link>
                      <p className="mt-2 text-xs text-neutral-600 dark:text-[#A3A3A3] line-clamp-3 leading-relaxed">
                        {p.shortDescription}
                      </p>

                      {p.institutionName && (
                        <p className="mt-3 text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {p.institutionName}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs font-mono text-neutral-500 dark:text-neutral-400 truncate">
                        {p.techStack.slice(0, 4).join(' · ')}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-[#262626] flex items-center justify-between gap-2">
                      <Link
                        to={firebaseUser ? `/projects/${p.id}` : '/login'}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#C25E00] dark:text-[#FFA940] hover:underline"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>{firebaseUser ? 'Open Workspace' : 'Sign in for Pitch'}</span>
                      </Link>
                      {firebaseUser && !isMember && p.ownerId !== profile?.uid && (
                        <button
                          type="button"
                          onClick={() => handleRequestJoin(p)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:border-[#FF8C1A]/60 hover:bg-neutral-100 dark:hover:bg-[#191919]"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Request Join</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] hover:border-[#FF8C1A]/60 disabled:opacity-60"
              >
                {loadingMore ? 'Loading ventures...' : 'Load More Ventures'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );

  if (firebaseUser && firebaseUser.emailVerified) {
    return <AppLayout>{content}</AppLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-12">{content}</div>
    </PublicLayout>
  );
}
