import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, FolderGit2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { listEvaluations, listMyMemberProjects } from '../services/firestoreService';
import { Evaluation, Project } from '../types/models';
import { ProjectImage } from '../components/ui/ProjectImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { sanitizeHttpUrl } from '../utils/url';

export function PortfolioPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [evalMap, setEvalMap] = useState<Record<string, Evaluation[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.uid) return;
    setLoading(true);
    listMyMemberProjects(profile.uid)
      .then(async (list) => {
        setProjects(list);
        const entries = await Promise.all(
          list.slice(0, 10).map(async (p) => [p.id, await listEvaluations(p.id)] as const)
        );
        const nextMap: Record<string, Evaluation[]> = {};
        for (const [id, evs] of entries) nextMap[id] = evs;
        setEvalMap(nextMap);
      })
      .finally(() => setLoading(false));
  }, [profile?.uid]);

  const completedOrPublic = projects.filter(
    (p) => p.stage === 'Completed' || p.visibility === 'public'
  );
  const displayProjects = completedOrPublic.length > 0 ? completedOrPublic : projects;

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#F59E0B]">
            Verified Innovation Portfolio
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{profile?.displayName}</h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            {[profile?.institutionName, profile?.departmentName, profile?.year]
              .filter(Boolean)
              .join(' · ') || 'NEXBRIDGE Builder'}
          </p>
          {profile?.skills && profile.skills.length > 0 && (
            <p className="mt-3 text-xs font-mono text-neutral-500 dark:text-[#A3A3A3]">
              {profile.skills.join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#1C1C1C]"
          >
            Edit Profile &amp; Links
          </Link>
          <Link
            to="/projects/new"
            className="px-4 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Add New Project
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : displayProjects.length === 0 ? (
        <EmptyState
          title="Your portfolio is ready for your first build"
          description="Create or join a project to showcase prototypes, milestone history, and verified faculty evaluations."
          actionLabel="Create Project"
          onAction={() => navigate('/projects/new')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayProjects.map((p) => {
            const evals = evalMap[p.id] || [];
            const latestEval = evals[0];
            const safeRepo = sanitizeHttpUrl(p.repoUrl);
            const safeLive = sanitizeHttpUrl(p.liveUrl);

            return (
              <article
                key={p.id}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-hidden flex flex-col"
              >
                <ProjectImage src={p.imageUrl} alt={p.title} category={p.category} />
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                        {p.category} · {p.stage} · {p.progressPercent}%
                      </p>
                      <StatusIndicator status={p.approvalStatus} />
                    </div>
                    <Link
                      to={`/projects/${p.id}`}
                      className="mt-2 block text-lg font-semibold hover:text-[#FF8C1A]"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-2 text-sm text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                      {p.shortDescription}
                    </p>
                    <p className="mt-3 text-xs font-mono text-neutral-500 dark:text-[#A3A3A3]">
                      {p.techStack.join(' · ')}
                    </p>
                    {latestEval && (
                      <div className="mt-4 p-3 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] text-xs">
                        <p className="font-semibold text-[#F59E0B]">
                          Evaluated: {latestEval.grade} ({latestEval.score}/100) by {latestEval.evaluatorName}
                        </p>
                        <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3] line-clamp-2">
                          {latestEval.feedback}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-neutral-200 dark:border-[#262626] flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline"
                    >
                      Open Workspace
                    </Link>
                    <div className="flex items-center gap-3">
                      {safeRepo && (
                        <a
                          href={safeRepo}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-[#A3A3A3] hover:text-neutral-900 dark:hover:text-white"
                        >
                          <FolderGit2 className="w-3.5 h-3.5" />
                          <span>Repo</span>
                        </a>
                      )}
                      {safeLive && (
                        <a
                          href={safeLive}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-[#A3A3A3] hover:text-neutral-900 dark:hover:text-white"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Demo</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
