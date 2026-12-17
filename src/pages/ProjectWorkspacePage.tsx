import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  ExternalLink,
  FileText,
  Flag,
  FolderGit2,
  Lock,
  MessageSquare,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createMilestone,
  createProjectTask,
  createReport,
  deleteProject,
  deleteProjectTask,
  getProjectById,
  listApprovedUsers,
  listDiscussions,
  listEvaluations,
  listMilestones,
  listProjectFiles,
  listProjectMembers,
  listProjectTasks,
  listSubmissions,
  postDiscussion,
  registerExternalProjectFile,
  requestMeeting,
  sendCollaborationRequest,
  submitEvaluation,
  submitProjectForEvaluation,
  updateMilestoneStatus,
  updateProject,
  updateProjectMemberPermissions,
  updateProjectTask,
  uploadProjectFile,
  upsertInvestorInterest,
} from '../services/firestoreService';
import { evaluateProjectWithAI } from '../services/aiService';
import {
  canPerformProjectAction,
  getDefaultPermissionsForMemberRole,
  getEffectiveProjectPermissions,
} from '../services/authorizationService';
import {
  AIEvaluationFeedback,
  Evaluation,
  Milestone,
  Project,
  ProjectDiscussion,
  ProjectFile,
  ProjectMember,
  ProjectPermissions,
  ProjectStage,
  ProjectTask,
  ProjectVisibility,
  Submission,
  TaskPriority,
  TaskStatus,
  UserProfile,
} from '../types/models';
import { ProjectImage } from '../components/ui/ProjectImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SkeletonCard } from '../components/ui/Skeleton';
import { sanitizeHttpUrl } from '../utils/url';

type WorkspaceTab = 'overview' | 'tasks' | 'milestones' | 'files' | 'team' | 'evaluation';

const PERMISSION_LABELS: { key: keyof ProjectPermissions; label: string }[] = [
  { key: 'viewDetails', label: 'View Project Details' },
  { key: 'viewProgress', label: 'View Milestones & Progress' },
  { key: 'viewFiles', label: 'View File Vault' },
  { key: 'manageTasks', label: 'Create & Move Kanban Tasks' },
  { key: 'uploadFiles', label: 'Upload & Link Artifacts' },
  { key: 'editDetails', label: 'Edit Stage & Brief' },
  { key: 'manageMembers', label: 'Manage Team & Permissions' },
  { key: 'manageSharing', label: 'Control Visibility & Investor Sharing' },
  { key: 'submitEvaluations', label: 'Submit Official Evaluations' },
];

export function ProjectWorkspacePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { profile, memberships, activeRole } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [discussions, setDiscussions] = useState<ProjectDiscussion[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [candidateUsers, setCandidateUsers] = useState<UserProfile[]>([]);
  const [investorUsers, setInvestorUsers] = useState<UserProfile[]>([]);

  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modals & form states
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');

  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msDueDate, setMsDueDate] = useState('');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editStage, setEditStage] = useState<ProjectStage>('In Progress');
  const [editVisibility, setEditVisibility] = useState<ProjectVisibility>('public');
  const [editProgress, setEditProgress] = useState(50);
  const [editSharedInvestors, setEditSharedInvestors] = useState<string[]>([]);

  const [permMember, setPermMember] = useState<ProjectMember | null>(null);
  const [permDraft, setPermDraft] = useState<ProjectPermissions | null>(null);
  const [savingPerms, setSavingPerms] = useState(false);

  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingAgenda, setMeetingAgenda] = useState('');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [commentBody, setCommentBody] = useState('');
  const [subSummary, setSubSummary] = useState('');
  const [subUrl, setSubUrl] = useState('');

  const [evalGrade, setEvalGrade] = useState('A');
  const [evalScore, setEvalScore] = useState(90);
  const [evalFeedback, setEvalFeedback] = useState('');

  const [aiEval, setAiEval] = useState<{
    evaluation: AIEvaluationFeedback;
    disclaimer: string;
  } | null>(null);
  const [aiEvalLoading, setAiEvalLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [externalFileName, setExternalFileName] = useState('');
  const [externalFileUrl, setExternalFileUrl] = useState('');
  const [inviteUid, setInviteUid] = useState('');

  const loadWorkspace = async () => {
    if (!projectId || !profile) return;
    setLoading(true);
    setError(null);
    try {
      const p = await getProjectById(projectId);
      if (!p) {
        setProject(null);
        return;
      }
      setProject(p);
      setEditStage(p.stage);
      setEditVisibility(p.visibility);
      setEditProgress(p.progressPercent);
      setEditSharedInvestors(p.sharedInvestorIds || []);

      const memberFlag =
        p.ownerId === profile.uid ||
        p.memberIds.includes(profile.uid) ||
        p.mentorId === profile.uid;
      const teacherOrAdmin = ['teacher', 'faculty', 'admin'].includes(profile.role);

      const [mems, mss] = await Promise.all([
        listProjectMembers(projectId),
        listMilestones(projectId),
      ]);
      setMembers(mems);
      setMilestones(mss);

      if (memberFlag || teacherOrAdmin) {
        const [tks, fls, usersList] = await Promise.all([
          listProjectTasks(projectId),
          listProjectFiles(projectId),
          listApprovedUsers(40),
        ]);
        setTasks(tks);
        setFiles(fls);
        setCandidateUsers(usersList.filter((u) => !p.memberIds.includes(u.uid)));
        setInvestorUsers(
          usersList.filter(
            (u) => u.role === 'investor' || u.scopedRoles?.includes('investor')
          )
        );
      }

      if (memberFlag || teacherOrAdmin) {
        const [discs, subs, evals] = await Promise.all([
          listDiscussions(projectId),
          listSubmissions(projectId),
          listEvaluations(projectId),
        ]);
        setDiscussions(discs);
        setSubmissions(subs);
        setEvaluations(evals);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [projectId, profile?.uid]);

  if (loading) return <SkeletonCard />;

  if (!project) {
    return (
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-8 text-center">
        <h1 className="text-xl font-semibold">Project not found or private</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          This project may be private, institution-restricted, or removed.
        </p>
        <Link
          to="/discover"
          className="mt-5 inline-block px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
        >
          Browse Projects
        </Link>
      </div>
    );
  }

  const myMemberRecord = members.find((m) => m.uid === profile?.uid) || null;
  const perms = getEffectiveProjectPermissions({
    user: profile,
    project,
    memberRecord: myMemberRecord,
    memberships,
  });

  const isOwner = project.ownerId === profile?.uid;
  const isMember =
    isOwner ||
    project.memberIds.includes(profile?.uid || '') ||
    project.mentorId === profile?.uid;
  const isEvaluator = canPerformProjectAction(perms, 'submitEvaluations') ||
    ['teacher', 'faculty', 'admin'].includes(activeRole);
  const canManageTasks = canPerformProjectAction(perms, 'manageTasks');
  const canViewFiles = canPerformProjectAction(perms, 'viewFiles');
  const canUploadFiles = canPerformProjectAction(perms, 'uploadFiles');
  const canManageMembers = canPerformProjectAction(perms, 'manageMembers');
  const canEditOrShare =
    canPerformProjectAction(perms, 'editDetails') ||
    canPerformProjectAction(perms, 'manageSharing');
  const canSeeWorkspaceTabs = isMember || isEvaluator;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !canManageTasks || taskTitle.trim().length < 2) return;
    await createProjectTask(project.id, {
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      status: 'todo',
      priority: taskPriority,
      dueDate: taskDueDate,
      createdBy: profile.uid,
    });
    setTaskTitle('');
    setTaskDesc('');
    setTaskDueDate('');
    setTaskModalOpen(false);
    await loadWorkspace();
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !canManageTasks || msTitle.trim().length < 2 || !msDueDate) return;
    await createMilestone(project.id, {
      title: msTitle.trim(),
      description: msDesc.trim(),
      dueDate: msDueDate,
      status: 'upcoming',
      createdBy: profile.uid,
    });
    setMsTitle('');
    setMsDesc('');
    setMsDueDate('');
    setMilestoneModalOpen(false);
    await loadWorkspace();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile || !canUploadFiles) return;
    setUploading(true);
    setError(null);
    try {
      await uploadProjectFile({
        projectId: project.id,
        file,
        uploadedBy: profile.uid,
        uploadedByName: profile.displayName,
      });
      setNotice(`Uploaded ${file.name} to Firebase Storage.`);
      await loadWorkspace();
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (You can also link a repository or deliverable URL below.)`
          : 'File upload failed.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRegisterExternalFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !canUploadFiles || !externalFileName.trim() || !externalFileUrl.trim()) return;
    const cleanUrl = sanitizeHttpUrl(externalFileUrl);
    if (!cleanUrl) {
      setError('External links must start with https:// or http://.');
      return;
    }
    await registerExternalProjectFile({
      projectId: project.id,
      name: externalFileName.trim(),
      downloadUrl: cleanUrl,
      fileType: 'external/link',
      uploadedBy: profile.uid,
      uploadedByName: profile.displayName,
    });
    setExternalFileName('');
    setExternalFileUrl('');
    await loadWorkspace();
  };

  const handlePostDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !commentBody.trim()) return;
    await postDiscussion({
      projectId: project.id,
      authorId: profile.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
      body: commentBody.trim(),
    });
    setCommentBody('');
    await loadWorkspace();
  };

  const handleSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || subSummary.trim().length < 10) return;
    setError(null);
    try {
      await submitProjectForEvaluation({
        projectId: project.id,
        submittedBy: profile.uid,
        submittedByName: profile.displayName,
        summary: subSummary.trim(),
        deliverableUrl: subUrl.trim(),
      });
      setSubSummary('');
      setSubUrl('');
      setNotice('Project submitted for evaluation. Status updated to Under Review.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit for evaluation.');
    }
  };

  const handleEvaluationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !isEvaluator || evalFeedback.trim().length < 5) return;
    await submitEvaluation({
      projectId: project.id,
      projectOwnerId: project.ownerId,
      projectTitle: project.title,
      submissionId: submissions[0]?.id,
      evaluatorId: profile.uid,
      evaluatorName: profile.displayName,
      grade: evalGrade,
      score: evalScore,
      feedback: evalFeedback.trim(),
    });
    setEvalFeedback('');
    setNotice('Official evaluation recorded and student notified.');
    await loadWorkspace();
  };

  const handleRunAIEval = async () => {
    setAiEvalLoading(true);
    setError(null);
    try {
      const res = await evaluateProjectWithAI({
        title: project.title,
        shortDescription: project.shortDescription,
        detailedDescription: project.detailedDescription,
        techStack: project.techStack,
        objectives: project.objectives,
        deliverableSummary: submissions[0]?.summary,
      });
      setAiEval(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI evaluation failed.');
    } finally {
      setAiEvalLoading(false);
    }
  };

  const handleInvestorBookmark = async () => {
    if (!profile) return;
    await upsertInvestorInterest({
      project,
      investor: profile,
      bookmarked: true,
      interestStatus: 'interested',
    });
    setNotice('Saved to your investor watchlist and founder notified.');
  };

  const handleMeetingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !meetingDate || meetingAgenda.trim().length < 5) return;
    await requestMeeting({
      projectId: project.id,
      projectTitle: project.title,
      requesterUid: profile.uid,
      requesterName: profile.displayName,
      requesterRole: activeRole,
      recipientUid: project.ownerId,
      recipientName: project.ownerName,
      proposedDate: meetingDate,
      agenda: meetingAgenda.trim(),
    });
    setMeetingModalOpen(false);
    setMeetingDate('');
    setMeetingAgenda('');
    setNotice(`Meeting request sent to ${project.ownerName}.`);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || reportReason.trim().length < 5) return;
    await createReport({
      targetType: 'project',
      targetId: project.id,
      targetTitle: project.title,
      reporterUid: profile.uid,
      reason: reportReason.trim(),
    });
    setReportModalOpen(false);
    setReportReason('');
    setNotice('Moderation report submitted for admin review.');
  };

  const openMemberPermModal = (m: ProjectMember) => {
    setPermMember(m);
    setPermDraft({
      ...getDefaultPermissionsForMemberRole(m.memberRole),
      ...(m.permissions || {}),
    });
  };

  const handleSaveMemberPerms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permMember || !permDraft) return;
    setSavingPerms(true);
    try {
      await updateProjectMemberPermissions(project.id, permMember.uid, permDraft);
      setNotice(`Updated permissions for ${permMember.displayName}.`);
      setPermMember(null);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update member permissions.');
    } finally {
      setSavingPerms(false);
    }
  };

  const toggleSharedInvestor = (uid: string) => {
    setEditSharedInvestors((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const tabs: { id: WorkspaceTab; label: string; visible: boolean }[] = [
    { id: 'overview', label: 'Overview & Pitch', visible: true },
    { id: 'tasks', label: `Tasks (${tasks.length})`, visible: isMember || isEvaluator },
    { id: 'milestones', label: `Milestones (${milestones.length})`, visible: true },
    { id: 'files', label: `Files (${files.length})`, visible: canViewFiles },
    { id: 'team', label: 'Team & Permissions', visible: canSeeWorkspaceTabs },
    { id: 'evaluation', label: 'Submit & Evaluate', visible: canSeeWorkspaceTabs },
  ];

  return (
    <div className="space-y-6">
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

      {/* Project Header */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 min-h-[200px]">
            <ProjectImage
              src={project.imageUrl}
              alt={project.title}
              category={project.category}
              className="w-full h-full object-cover min-h-[220px]"
            />
          </div>
          <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  {project.category} · {project.stage} · {project.visibility.replace('_', ' ')}
                  {project.institutionName ? ` · ${project.institutionName}` : ' · Independent'}
                </p>
                <StatusIndicator status={project.approvalStatus} />
              </div>

              <h1 className="mt-2 text-2xl font-bold tracking-tight">{project.title}</h1>
              <p className="mt-2 text-sm text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                {project.shortDescription}
              </p>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  <span>
                    Owner:{' '}
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {project.ownerName}
                    </span>
                    {project.mentorName ? ` · Mentor: ${project.mentorName}` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                    {project.progressPercent}% Complete
                  </span>
                </div>
                <div className="h-1.5 w-full rounded bg-neutral-200 dark:bg-[#1E1E1E] overflow-hidden">
                  <div
                    className="h-full bg-[#FF8C1A] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-[#262626] flex flex-wrap items-center gap-3">
              {canEditOrShare && (
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A]"
                >
                  Stage, Visibility &amp; Sharing
                </button>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-rose-500/40 text-rose-500 hover:bg-rose-500/10"
                >
                  Delete Project
                </button>
              )}

              {(activeRole === 'investor' || !isMember) && (
                <>
                  {activeRole === 'investor' && (
                    <button
                      type="button"
                      onClick={handleInvestorBookmark}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950 hover:opacity-90"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Bookmark &amp; Express Interest</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMeetingModalOpen(true)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626] hover:bg-neutral-100 dark:hover:bg-[#1C1C1C]"
                  >
                    Request Founder Meeting
                  </button>
                </>
              )}

              {sanitizeHttpUrl(project.repoUrl) && (
                <a
                  href={sanitizeHttpUrl(project.repoUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626]"
                >
                  <FolderGit2 className="w-3.5 h-3.5" />
                  <span>Repository</span>
                </a>
              )}
              {sanitizeHttpUrl(project.liveUrl) && (
                <a
                  href={sanitizeHttpUrl(project.liveUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#262626]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Live Demo</span>
                </a>
              )}

              {!isOwner && (
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="ml-auto inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-rose-500"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-x-auto">
        {tabs
          .filter((t) => t.visible)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                  : 'font-medium text-neutral-600 dark:text-[#A3A3A3] hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
              <h2 className="text-base font-semibold">Detailed Engineering Brief</h2>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
                {project.detailedDescription}
              </p>
              {project.objectives && (
                <div className="pt-4 border-t border-neutral-200 dark:border-[#262626]">
                  <h3 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-1.5">
                    Objectives
                  </h3>
                  <p className="text-sm whitespace-pre-line">{project.objectives}</p>
                </div>
              )}
            </div>

            {(project.pitchProblem || project.pitchSolution || project.pitchMarket) && (
              <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
                <h2 className="text-base font-semibold">Venture Pitch &amp; Market Thesis</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                  {project.pitchProblem && (
                    <div>
                      <p className="text-xs font-semibold text-[#F59E0B]">Problem</p>
                      <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{project.pitchProblem}</p>
                    </div>
                  )}
                  {project.pitchSolution && (
                    <div>
                      <p className="text-xs font-semibold text-[#F59E0B]">Solution</p>
                      <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{project.pitchSolution}</p>
                    </div>
                  )}
                  {project.pitchMarket && (
                    <div>
                      <p className="text-xs font-semibold text-[#C25E00] dark:text-[#FFA940]">
                        Market Opportunity
                      </p>
                      <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{project.pitchMarket}</p>
                    </div>
                  )}
                  {project.pitchBusinessModel && (
                    <div>
                      <p className="text-xs font-semibold text-[#C25E00] dark:text-[#FFA940]">
                        Business Model
                      </p>
                      <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">
                        {project.pitchBusinessModel}
                      </p>
                    </div>
                  )}
                </div>
                {project.pitchRoadmap && (
                  <div className="pt-4 border-t border-neutral-200 dark:border-[#262626]">
                    <p className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                      Future Roadmap
                    </p>
                    <p className="mt-1 text-sm whitespace-pre-line">{project.pitchRoadmap}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
              <h2 className="text-base font-semibold">Technology &amp; Skills</h2>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">Technology Stack</p>
                <p className="mt-1.5 text-sm font-mono">{project.techStack.join(' · ') || 'None'}</p>
              </div>
              <div className="pt-3 border-t border-neutral-200 dark:border-[#262626]">
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">Required Skills</p>
                <p className="mt-1.5 text-sm">{project.requiredSkills.join(' · ') || 'None'}</p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
              <h2 className="text-base font-semibold mb-3">Team Members ({members.length})</h2>
              <div className="space-y-2.5">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium">{m.displayName}</span>
                    <span className="capitalize text-neutral-500 dark:text-[#A3A3A3]">{m.memberRole}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (isMember || isEvaluator) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Project Kanban Board</h2>
            {canManageTasks && (
              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['todo', 'in_progress', 'review', 'done'] as TaskStatus[]).map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <div
                  key={col}
                  className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#262626]">
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      {col.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-mono text-neutral-500 tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium">{t.title}</p>
                        {canManageTasks && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteProjectTask(project.id, t.id);
                              await loadWorkspace();
                            }}
                            aria-label="Delete task"
                            className="text-neutral-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {t.description && (
                        <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">{t.description}</p>
                      )}
                      <select
                        disabled={!canManageTasks}
                        value={t.status}
                        onChange={async (e) => {
                          await updateProjectTask(project.id, t.id, {
                            status: e.target.value as TaskStatus,
                          });
                          await loadWorkspace();
                        }}
                        className="w-full px-2 py-1 text-xs rounded border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] disabled:opacity-60"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">In Review</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'milestones' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Project Milestones</h2>
            {canManageTasks && (
              <button
                type="button"
                onClick={() => setMilestoneModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
            )}
          </div>
          {milestones.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
              No milestones defined yet.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
              {milestones.map((m) => (
                <div key={m.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{m.title}</p>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-1">
                      Target: {m.dueDate} {m.description ? `· ${m.description}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusIndicator status={m.status} />
                    {canManageTasks && (
                      <select
                        value={m.status}
                        onChange={async (e) => {
                          await updateMilestoneStatus(
                            project.id,
                            m.id,
                            e.target.value as Milestone['status']
                          );
                          await loadWorkspace();
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'files' && canViewFiles && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
            <h2 className="text-base font-semibold">Project File Vault</h2>
            {files.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
                No files uploaded yet. Upload pitch decks, PDFs, or diagrams on the right.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {files.map((f) => {
                  const safeDownload = sanitizeHttpUrl(f.downloadUrl);
                  return (
                    <div key={f.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-[#FF8C1A] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{f.name}</p>
                          <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                            Uploaded by {f.uploadedByName} · {f.fileType}
                          </p>
                        </div>
                      </div>
                      {safeDownload && (
                        <a
                          href={safeDownload}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A] hover:underline shrink-0"
                        >
                          Open
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {canUploadFiles ? (
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
              <div>
                <h3 className="text-sm font-semibold">Upload to Firebase Storage</h3>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  Supports PDF, images, ZIP, and PPTX up to 15 MB.
                </p>
                <label className="mt-3 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-neutral-300 dark:border-[#262626] hover:border-[#FF8C1A] cursor-pointer text-xs font-medium">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'Uploading...' : 'Select File'}</span>
                  <input type="file" onChange={handleFileUpload} className="hidden" disabled={uploading} />
                </label>
              </div>

              <form
                onSubmit={handleRegisterExternalFile}
                className="pt-4 border-t border-neutral-200 dark:border-[#262626] space-y-3"
              >
                <h3 className="text-sm font-semibold">Or Link External Artifact</h3>
                <input
                  value={externalFileName}
                  onChange={(e) => setExternalFileName(e.target.value)}
                  placeholder="Document title (e.g., Architecture Spec)"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
                <input
                  value={externalFileUrl}
                  onChange={(e) => setExternalFileUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold"
                >
                  Save Document Link
                </button>
              </form>
            </div>
          ) : (
            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 flex items-center gap-3 text-xs text-neutral-500">
              <Lock className="w-4 h-4 shrink-0" />
              <span>File uploads require `uploadFiles` permission from the project owner.</span>
            </div>
          )}
        </div>
      )}

      {tab === 'team' && canSeeWorkspaceTabs && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#FF8C1A]" />
              <h2 className="text-base font-semibold">Project Discussion Channel</h2>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {discussions.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  No project notes yet. Start a thread with your teammates or mentor.
                </p>
              ) : (
                discussions.map((d) => (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                  >
                    <p className="text-xs font-semibold">
                      {d.authorName} ·{' '}
                      <span className="capitalize font-normal text-neutral-500">{d.authorRole}</span>
                    </p>
                    <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{d.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostDiscussion} className="flex gap-2 pt-2">
              <input
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a technical update or question..."
                className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
              >
                Post
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
            <h2 className="text-base font-semibold">Roster &amp; Granular Permissions</h2>
            <div className="space-y-2">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="p-2.5 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium">{m.displayName}</p>
                    <p className="capitalize text-neutral-500 dark:text-[#A3A3A3]">{m.memberRole}</p>
                  </div>
                  {canManageMembers && m.uid !== project.ownerId && (
                    <button
                      type="button"
                      onClick={() => openMemberPermModal(m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-[#262626] hover:border-[#FF8C1A] text-[#C25E00] dark:text-[#FF8C1A]"
                    >
                      <Shield className="w-3 h-3" />
                      <span>Permissions</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canManageMembers && candidateUsers.length > 0 && (
              <div className="pt-4 border-t border-neutral-200 dark:border-[#262626] space-y-2">
                <label className="block text-xs font-medium">Invite Collaborator</label>
                <select
                  value={inviteUid}
                  onChange={(e) => setInviteUid(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                >
                  <option value="">Select user...</option>
                  {candidateUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.role})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!inviteUid}
                  onClick={async () => {
                    const target = candidateUsers.find((u) => u.uid === inviteUid);
                    if (!target || !profile) return;
                    await sendCollaborationRequest({
                      projectId: project.id,
                      projectTitle: project.title,
                      fromUid: profile.uid,
                      fromName: profile.displayName,
                      toUid: target.uid,
                      toName: target.displayName,
                      type: 'invite',
                      message: `Invited to collaborate on ${project.title}.`,
                    });
                    setInviteUid('');
                    setNotice(`Invitation sent to ${target.displayName}.`);
                  }}
                  className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950 disabled:opacity-50"
                >
                  Send Collaboration Invite
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'evaluation' && canSeeWorkspaceTabs && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            {isMember && (
              <form
                onSubmit={handleSubmission}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
              >
                <h2 className="text-base font-semibold">Submit Deliverable for Review</h2>
                <textarea
                  rows={4}
                  value={subSummary}
                  onChange={(e) => setSubSummary(e.target.value)}
                  placeholder="Summarize completed features, test coverage, and prototype links..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
                <input
                  value={subUrl}
                  onChange={(e) => setSubUrl(e.target.value)}
                  placeholder="Deliverable / Demo URL (optional)"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
                >
                  Submit for Teacher Evaluation
                </button>
              </form>
            )}

            {/* AI Preliminary Project Evaluator */}
            <div className="rounded-xl border border-[#FF8C1A]/30 bg-[#FF8C1A]/5 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#C25E00] dark:text-[#FFA940]">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Preliminary Reviewer</span>
                </div>
                <button
                  type="button"
                  disabled={aiEvalLoading}
                  onClick={handleRunAIEval}
                  className="px-3.5 py-1.5 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-60"
                >
                  {aiEvalLoading ? 'Analyzing...' : 'Run AI Review'}
                </button>
              </div>
              {aiEval ? (
                <div className="space-y-3 text-xs leading-relaxed">
                  <p className="font-medium text-amber-600 dark:text-amber-300">{aiEval.disclaimer}</p>
                  <p>
                    <strong>Innovation:</strong> {aiEval.evaluation.innovationFeedback}
                  </p>
                  <p>
                    <strong>Feasibility:</strong> {aiEval.evaluation.technicalFeasibility}
                  </p>
                  <p>
                    <strong>Approach:</strong> {aiEval.evaluation.problemSolvingApproach}
                  </p>
                  <p>
                    <strong>Completeness:</strong> {aiEval.evaluation.completenessReview}
                  </p>
                  <div>
                    <strong>Suggested Improvements:</strong>
                    <ul className="list-disc pl-5 mt-1 space-y-1">
                      {aiEval.evaluation.improvements.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-neutral-600 dark:text-[#A3A3A3]">
                  Run an AI feasibility and completeness check prior to official academic grading.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {isEvaluator && (
              <form
                onSubmit={handleEvaluationSubmit}
                className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4"
              >
                <h2 className="text-base font-semibold">Record Official Faculty / Teacher Evaluation</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Grade</label>
                    <input
                      value={evalGrade}
                      onChange={(e) => setEvalGrade(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Score (0–100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={evalScore}
                      onChange={(e) => setEvalScore(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                    />
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={evalFeedback}
                  onChange={(e) => setEvalFeedback(e.target.value)}
                  placeholder="Provide official academic or technical rubric feedback..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#F59E0B] text-neutral-950"
                >
                  Publish Official Evaluation
                </button>
              </form>
            )}

            <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4">
              <h2 className="text-base font-semibold">Official Evaluations ({evaluations.length})</h2>
              {evaluations.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                  No official evaluations recorded yet.
                </p>
              ) : (
                evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-lg border border-neutral-200 dark:border-[#262626] space-y-1.5 text-sm"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{ev.evaluatorName}</span>
                      <span className="font-mono text-[#F59E0B] tabular-nums">
                        {ev.grade} · {ev.score}/100
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-[#A3A3A3]">{ev.feedback}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Create Project Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task title"
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <textarea
            rows={3}
            value={taskDesc}
            onChange={(e) => setTaskDesc(e.target.value)}
            placeholder="Acceptance criteria..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
            <input
              type="date"
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Add Task
          </button>
        </form>
      </Modal>

      <Modal
        open={milestoneModalOpen}
        onClose={() => setMilestoneModalOpen(false)}
        title="Add Milestone"
      >
        <form onSubmit={handleCreateMilestone} className="space-y-4">
          <input
            value={msTitle}
            onChange={(e) => setMsTitle(e.target.value)}
            placeholder="Milestone title"
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <input
            type="date"
            value={msDueDate}
            onChange={(e) => setMsDueDate(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <textarea
            rows={3}
            value={msDesc}
            onChange={(e) => setMsDesc(e.target.value)}
            placeholder="Deliverables expected..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Save Milestone
          </button>
        </form>
      </Modal>

      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Update Stage, Visibility & Investor Sharing"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Stage</label>
            <select
              value={editStage}
              onChange={(e) => setEditStage(e.target.value as ProjectStage)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              <option value="Idea">Idea</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="Under Review">Under Review</option>
              <option value="Completed">Completed</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Visibility</label>
            <select
              value={editVisibility}
              onChange={(e) => setEditVisibility(e.target.value as ProjectVisibility)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              <option value="private">Private (Members Only)</option>
              <option value="institution">Institution Only</option>
              <option value="selected_investors">Selected Investors / Invitees</option>
              <option value="public">Public Showcase</option>
            </select>
          </div>
          {editVisibility === 'selected_investors' && (
            <div className="space-y-2 p-3 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]">
              <p className="text-xs font-semibold">Authorized Investors / Recipients</p>
              {investorUsers.length === 0 ? (
                <p className="text-[11px] text-neutral-500">
                  No approved investor accounts found in directory yet.
                </p>
              ) : (
                <div className="max-h-32 overflow-y-auto space-y-1.5">
                  {investorUsers.map((inv) => (
                    <label key={inv.uid} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editSharedInvestors.includes(inv.uid)}
                        onChange={() => toggleSharedInvestor(inv.uid)}
                        className="accent-[#FF8C1A]"
                      />
                      <span>
                        {inv.displayName} {inv.firmName ? `(${inv.firmName})` : ''}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium mb-1">
              Completion Progress ({editProgress}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={editProgress}
              onChange={(e) => setEditProgress(Number(e.target.value))}
              className="w-full accent-[#FF8C1A]"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              await updateProject(project.id, {
                stage: editStage,
                visibility: editVisibility,
                progressPercent: editProgress,
                sharedInvestorIds:
                  editVisibility === 'selected_investors' ? editSharedInvestors : [],
              });
              setEditModalOpen(false);
              setNotice('Project governance settings updated.');
              await loadWorkspace();
            }}
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Save Changes
          </button>
        </div>
      </Modal>

      <Modal
        open={Boolean(permMember && permDraft)}
        onClose={() => setPermMember(null)}
        title={`Permissions: ${permMember?.displayName || ''}`}
      >
        {permMember && permDraft && (
          <form onSubmit={handleSaveMemberPerms} className="space-y-4">
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Configure fine-grained ABAC capabilities for this collaborator inside{' '}
              <strong>{project.title}</strong>.
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {PERMISSION_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] text-xs cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={permDraft[item.key]}
                    onChange={(e) =>
                      setPermDraft((prev) =>
                        prev ? { ...prev, [item.key]: e.target.checked } : prev
                      )
                    }
                    className="accent-[#FF8C1A]"
                  />
                </label>
              ))}
            </div>
            <button
              type="submit"
              disabled={savingPerms}
              className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-60"
            >
              {savingPerms ? 'Saving Permissions...' : 'Save Member Permissions'}
            </button>
          </form>
        )}
      </Modal>

      <Modal
        open={meetingModalOpen}
        onClose={() => setMeetingModalOpen(false)}
        title={`Request Meeting with ${project.ownerName}`}
      >
        <form onSubmit={handleMeetingRequest} className="space-y-4">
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
            placeholder="Share meeting goals, questions, or pitch presentation focus..."
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold"
          >
            Send Meeting Request
          </button>
        </form>
      </Modal>

      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report Project Content"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <textarea
            rows={4}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the policy or academic integrity concern..."
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-sm font-medium bg-rose-600 text-white"
          >
            Submit Report
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          setDeleting(true);
          try {
            await deleteProject(project.id);
            navigate('/dashboard');
          } finally {
            setDeleting(false);
          }
        }}
        title="Delete Project Workspace"
        description="This permanently removes the project record. Continue?"
        confirmLabel="Delete Project"
        destructive
        loading={deleting}
      />
    </div>
  );
}
