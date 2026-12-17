import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  listAllProjectsForGovernance,
  listSubmissions,
  reviewProjectApproval,
  submitEvaluation,
} from '../services/firestoreService';
import { Project, Submission } from '../types/models';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { Modal } from '../components/ui/Modal';
import { SkeletonTable } from '../components/ui/Skeleton';

export function TeacherWorkspacePage() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [submissions, setSubmissions] = useState<{ project: Project; sub: Submission }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{ project: Project; sub: Submission } | null>(null);
  const [grade, setGrade] = useState('A');
  const [score, setScore] = useState(92);
  const [feedback, setFeedback] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await listAllProjectsForGovernance(40);
      setProjects(list);
      const pending: { project: Project; sub: Submission }[] = [];
      for (const p of list.slice(0, 15)) {
        const subs = await listSubmissions(p.id);
        for (const s of subs) {
          pending.push({ project: p, sub: s });
        }
      }
      setSubmissions(pending);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !profile) return;
    await submitEvaluation({
      projectId: selected.project.id,
      projectOwnerId: selected.project.ownerId,
      projectTitle: selected.project.title,
      submissionId: selected.sub.id,
      evaluatorId: profile.uid,
      evaluatorName: profile.displayName,
      grade,
      score,
      feedback,
    });
    setSelected(null);
    setFeedback('');
    setNotice(`Evaluation published for ${selected.project.title}.`);
    await load();
  };

  if (loading) return <SkeletonTable rows={5} />;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Mentorship &amp; Grading
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Mentor &amp; Evaluation Studio</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Review student project proposals, grade submitted deliverables, and assign mentorship.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}

      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
        <h2 className="text-base font-semibold">Submission Evaluation Queue ({submissions.length})</h2>
        {submissions.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
            No student submissions awaiting review right now.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
            {submissions.map(({ project, sub }) => (
              <div key={sub.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 max-w-2xl">
                  <Link to={`/projects/${project.id}`} className="text-sm font-semibold hover:text-[#FF8C1A]">
                    {project.title}
                  </Link>
                  <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-1">
                    Submitted by {sub.submittedByName} · {sub.summary}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusIndicator status={sub.status} />
                  {sub.status !== 'evaluated' && (
                    <button
                      type="button"
                      onClick={() => setSelected({ project, sub })}
                      className="px-3.5 py-1.5 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold"
                    >
                      Grade Submission
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
        <h2 className="text-base font-semibold">All Tracked Projects ({projects.length})</h2>
        <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
          {projects.map((p) => (
            <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <Link to={`/projects/${p.id}`} className="text-sm font-semibold hover:text-[#FF8C1A]">
                  {p.title}
                </Link>
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  {p.ownerName} · {p.category} · {p.stage}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusIndicator status={p.approvalStatus} />
                {p.approvalStatus === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await reviewProjectApproval({
                          projectId: p.id,
                          approvalStatus: 'approved',
                          mentorId: profile?.uid,
                          mentorName: profile?.displayName,
                        });
                        await load();
                      }}
                      className="px-3 py-1 rounded-md text-xs font-semibold bg-[#F59E0B] text-neutral-950"
                    >
                      Approve &amp; Mentor
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await reviewProjectApproval({ projectId: p.id, approvalStatus: 'rejected' });
                        await load();
                      }}
                      className="px-3 py-1 rounded-md text-xs font-medium border border-rose-500/40 text-rose-500"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Evaluate: ${selected?.project.title || ''}`}
      >
        <form onSubmit={handleEvaluate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Grade</label>
              <input
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Score (0–100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Evaluation Feedback</label>
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              placeholder="Assess technical execution, milestones, and documentation quality..."
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Publish Evaluation
          </button>
        </form>
      </Modal>
    </div>
  );
}
