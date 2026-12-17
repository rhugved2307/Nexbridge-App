import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Layers,
  Presentation,
  Send,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  askProjectMentor,
  designProjectArchitecture,
  evaluateProjectWithAI,
  generatePitchOutline,
  generateProjectBlueprint,
  recommendTeammates,
} from '../services/aiService';
import {
  createProject,
  listApprovedUsers,
  listMyMemberProjects,
  sendCollaborationRequest,
  updateProject,
} from '../services/firestoreService';
import {
  AIArchitecturePlan,
  AIEvaluationFeedback,
  AIGeneratedBlueprint,
  AIPitchOutline,
  AITeamRecommendation,
  Project,
  UserProfile,
} from '../types/models';

type AITab = 'generator' | 'architect' | 'pitch' | 'team-match' | 'mentor' | 'evaluator';

const TABS: { id: AITab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'generator', label: 'Blueprint Generator', icon: Sparkles },
  { id: 'architect', label: 'System Architect', icon: Layers },
  { id: 'pitch', label: 'Pitch Assistant', icon: Presentation },
  { id: 'team-match', label: 'Team Matcher', icon: Users },
  { id: 'mentor', label: 'AI Project Mentor', icon: Cpu },
  { id: 'evaluator', label: 'Preliminary Evaluator', icon: ShieldAlert },
];

export function AIStudioPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AITab>('generator');
  const [projects, setProjects] = useState<Project[]>([]);
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 1. Generator state
  const [idea, setIdea] = useState('');
  const [category, setCategory] = useState('AI & Machine Learning');
  const [targetAudience, setTargetAudience] = useState('');
  const [teamSize, setTeamSize] = useState(3);
  const [genBusy, setGenBusy] = useState(false);
  const [blueprint, setBlueprint] = useState<AIGeneratedBlueprint | null>(null);
  const [savingProject, setSavingProject] = useState(false);

  // 2. System Architect state
  const [archTitle, setArchTitle] = useState('');
  const [archDesc, setArchDesc] = useState('');
  const [archConstraints, setArchConstraints] = useState('Multi-tenant isolation, low latency, strict RBAC');
  const [archScale, setArchScale] = useState('10,000+ monthly active users');
  const [archBusy, setArchBusy] = useState(false);
  const [archResult, setArchResult] = useState<{
    architecture: AIArchitecturePlan;
    disclaimer: string;
  } | null>(null);

  // 3. Pitch Assistant state
  const [pitchTitle, setPitchTitle] = useState('');
  const [pitchSummary, setPitchSummary] = useState('');
  const [pitchDetails, setPitchDetails] = useState('');
  const [pitchMarket, setPitchMarket] = useState('');
  const [pitchBusy, setPitchBusy] = useState(false);
  const [pitchSyncing, setPitchSyncing] = useState(false);
  const [pitchResult, setPitchResult] = useState<{
    pitch: AIPitchOutline;
    disclaimer: string;
  } | null>(null);

  // 4. Team Matcher state
  const [matchBusy, setMatchBusy] = useState(false);
  const [matches, setMatches] = useState<AITeamRecommendation[]>([]);
  const [matchDisclaimer, setMatchDisclaimer] = useState<string | null>(null);
  const [invitedUids, setInvitedUids] = useState<Record<string, boolean>>({});

  // 5. Mentor state
  const [mentorInput, setMentorInput] = useState('');
  const [mentorBusy, setMentorBusy] = useState(false);
  const [mentorHistory, setMentorHistory] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);

  // 6. Evaluator state
  const [evalBusy, setEvalBusy] = useState(false);
  const [evalResult, setEvalResult] = useState<{
    evaluation: AIEvaluationFeedback;
    disclaimer: string;
  } | null>(null);

  useEffect(() => {
    if (!profile?.uid) return;
    Promise.all([listMyMemberProjects(profile.uid), listApprovedUsers(40)]).then(
      ([list, users]) => {
        setProjects(list);
        setCandidates(users.filter((u) => u.uid !== profile.uid));
        if (list[0]) {
          setSelectedProjectId(list[0].id);
          setArchTitle(list[0].title);
          setArchDesc(list[0].detailedDescription || list[0].shortDescription);
          setPitchTitle(list[0].title);
          setPitchSummary(list[0].shortDescription);
          setPitchDetails(list[0].detailedDescription);
          setPitchMarket(list[0].pitchMarket || '');
        }
      }
    );
  }, [profile?.uid]);

  const activeProject = projects.find((p) => p.id === selectedProjectId);

  const handleProjectSelect = (id: string) => {
    setSelectedProjectId(id);
    const p = projects.find((item) => item.id === id);
    if (p) {
      setArchTitle(p.title);
      setArchDesc(p.detailedDescription || p.shortDescription);
      setPitchTitle(p.title);
      setPitchSummary(p.shortDescription);
      setPitchDetails(p.detailedDescription);
      setPitchMarket(p.pitchMarket || '');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idea.trim().length < 10) {
      setError('Please describe your idea in at least 10 characters.');
      return;
    }
    setError(null);
    setNotice(null);
    setGenBusy(true);
    try {
      const res = await generateProjectBlueprint({
        idea: idea.trim(),
        category,
        targetAudience: targetAudience.trim(),
        teamSize,
      });
      setBlueprint(res.blueprint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate blueprint.');
    } finally {
      setGenBusy(false);
    }
  };

  const handleSaveAsProject = async () => {
    if (!blueprint || !profile) return;
    setSavingProject(true);
    try {
      const id = await createProject({
        title: blueprint.title,
        shortDescription: blueprint.shortDescription,
        detailedDescription: `${blueprint.problemStatement}\n\n${blueprint.proposedSolution}\n\nFeatures:\n- ${blueprint.mainFeatures.join('\n- ')}`,
        category,
        stage: 'Planning',
        visibility: 'private',
        ownerId: profile.uid,
        ownerName: profile.displayName,
        ownerSkills: profile.skills,
        institutionId: profile.institutionId,
        institutionName: profile.institutionName,
        departmentId: profile.departmentId,
        departmentName: profile.departmentName,
        techStack: blueprint.requiredTechnologies.slice(0, 10),
        requiredSkills: blueprint.requiredTechnologies.slice(0, 6),
        objectives: blueprint.objectives.join('\n'),
        pitchProblem: blueprint.problemStatement,
        pitchSolution: blueprint.proposedSolution,
        pitchRoadmap: blueprint.developmentPhases
          .map((p) => `${p.phase} (${p.duration}): ${p.deliverables.join(', ')}`)
          .join('\n'),
        autoApprove: profile.role === 'admin',
      });
      navigate(`/projects/${id}`);
    } finally {
      setSavingProject(false);
    }
  };

  const handleDesignArchitecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (archTitle.trim().length < 2 || archDesc.trim().length < 10) {
      setError('Provide a project title and technical description (at least 10 characters).');
      return;
    }
    setError(null);
    setNotice(null);
    setArchBusy(true);
    try {
      const res = await designProjectArchitecture({
        title: archTitle.trim(),
        description: archDesc.trim(),
        category: activeProject?.category || category,
        constraints: archConstraints.trim(),
        expectedScale: archScale.trim(),
      });
      setArchResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Architecture synthesis failed.');
    } finally {
      setArchBusy(false);
    }
  };

  const handleGeneratePitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pitchTitle.trim().length < 2 || pitchSummary.trim().length < 5) {
      setError('Enter a venture title and elevator summary.');
      return;
    }
    setError(null);
    setNotice(null);
    setPitchBusy(true);
    try {
      const res = await generatePitchOutline({
        title: pitchTitle.trim(),
        shortDescription: pitchSummary.trim(),
        detailedDescription: pitchDetails.trim() || pitchSummary.trim(),
        targetMarket: pitchMarket.trim(),
        stage: activeProject?.stage || 'Planning',
        techStack: activeProject?.techStack || [],
      });
      setPitchResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pitch synthesis failed.');
    } finally {
      setPitchBusy(false);
    }
  };

  const handleSyncPitchToProject = async () => {
    if (!activeProject || !pitchResult) return;
    setPitchSyncing(true);
    setError(null);
    try {
      await updateProject(activeProject.id, {
        pitchProblem: pitchResult.pitch.problemSlide,
        pitchSolution: pitchResult.pitch.solutionSlide,
        pitchMarket: pitchResult.pitch.marketOpportunity,
        pitchBusinessModel: pitchResult.pitch.businessModel,
        pitchRoadmap: pitchResult.pitch.goToMarketPlan.join('\n'),
      });
      setNotice(`Synced generated pitch outline into "${activeProject.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync pitch to workspace.');
    } finally {
      setPitchSyncing(false);
    }
  };

  const handleTeamMatch = async () => {
    if (!activeProject) return;
    setError(null);
    setNotice(null);
    setMatchBusy(true);
    try {
      const pool = candidates.filter((u) => !activeProject.memberIds.includes(u.uid));
      if (pool.length === 0) {
        setError('All approved ecosystem members are already part of this project.');
        setMatchBusy(false);
        return;
      }
      const res = await recommendTeammates({
        projectTitle: activeProject.title,
        projectDescription: activeProject.shortDescription,
        requiredSkills: activeProject.requiredSkills.length
          ? activeProject.requiredSkills
          : activeProject.techStack,
        candidates: pool,
      });
      setMatches(res.recommendations);
      setMatchDisclaimer(res.disclaimer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teammate matching failed.');
    } finally {
      setMatchBusy(false);
    }
  };

  const handleInviteMatch = async (rec: AITeamRecommendation) => {
    if (!activeProject || !profile) return;
    await sendCollaborationRequest({
      projectId: activeProject.id,
      projectTitle: activeProject.title,
      fromUid: profile.uid,
      fromName: profile.displayName,
      toUid: rec.uid,
      toName: rec.displayName,
      type: 'invite',
      message: `Invited as ${rec.suggestedRole} for ${activeProject.title}.`,
    });
    setInvitedUids((prev) => ({ ...prev, [rec.uid]: true }));
    setNotice(`Collaboration invite sent to ${rec.displayName}.`);
  };

  const handleMentorAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorInput.trim()) return;
    const question = mentorInput.trim();
    setMentorInput('');
    setError(null);
    const nextHistory = [...mentorHistory, { role: 'user' as const, text: question }];
    setMentorHistory(nextHistory);
    setMentorBusy(true);
    try {
      const res = await askProjectMentor({
        message: question,
        projectContext: activeProject
          ? {
              title: activeProject.title,
              category: activeProject.category,
              stage: activeProject.stage,
              techStack: activeProject.techStack,
              description: activeProject.shortDescription,
            }
          : undefined,
        history: mentorHistory.slice(-8),
      });
      setMentorHistory([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mentor request failed.');
    } finally {
      setMentorBusy(false);
    }
  };

  const handleEvaluate = async () => {
    if (!activeProject) return;
    setError(null);
    setNotice(null);
    setEvalBusy(true);
    try {
      const res = await evaluateProjectWithAI({
        title: activeProject.title,
        shortDescription: activeProject.shortDescription,
        detailedDescription: activeProject.detailedDescription,
        techStack: activeProject.techStack,
        objectives: activeProject.objectives,
      });
      setEvalResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvalBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
            Server-Secured Gemini Studio
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-950 dark:text-[#F5F5F5]">
            NEXBRIDGE AI Studio
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
            Six advisory intelligence engines for blueprints, system architecture, investor pitches, teammate matching, mentoring, and pre-reviews.
          </p>
        </div>

        {projects.length > 0 && (
          <div className="shrink-0">
            <label className="block text-[11px] font-medium text-neutral-500 dark:text-[#A3A3A3] mb-1">
              Active Workspace Context
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] min-w-[220px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 6-Mode Studio Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                  : 'font-medium text-neutral-600 dark:text-[#A3A3A3] hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-[#F59E0B]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* 1. Blueprint Generator */}
      {tab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-semibold">Generate Full Technical Blueprint</h2>
            <div>
              <label className="block text-xs font-medium mb-1.5">Project Idea</label>
              <textarea
                rows={4}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g., Real-time campus shuttle ETA and occupancy predictor using IoT beacons and edge ML."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                <option value="AI & Machine Learning">AI & Machine Learning</option>
                <option value="CleanTech & Energy">CleanTech & Energy</option>
                <option value="HealthTech & BioMed">HealthTech & BioMed</option>
                <option value="Robotics & AgriTech">Robotics & AgriTech</option>
                <option value="FinTech & Enterprise">FinTech & Enterprise</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5">Target Users</label>
                <input
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="University campuses"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Team Size</label>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={genBusy}
              className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60"
            >
              {genBusy ? 'Synthesizing Blueprint...' : 'Generate Blueprint'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            {!blueprint ? (
              <div className="py-12 text-center text-sm text-neutral-500 dark:text-[#A3A3A3]">
                Enter an idea on the left to generate a complete technical roadmap, database plan, and phase breakdown.
              </div>
            ) : (
              <div className="space-y-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-[#262626]">
                  <div>
                    <p className="text-xs text-[#C25E00] dark:text-[#F59E0B] font-medium">
                      Estimated Timeline: {blueprint.estimatedTimeline}
                    </p>
                    <h3 className="text-xl font-bold mt-1">{blueprint.title}</h3>
                    <p className="text-xs text-neutral-500 dark:text-[#A3A3A3] mt-1">
                      {blueprint.shortDescription}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingProject}
                    onClick={handleSaveAsProject}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950 shrink-0 hover:bg-[#FFA23A]"
                  >
                    {savingProject ? 'Saving...' : 'Launch as Live Project'}
                  </button>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                    Problem & Solution
                  </h4>
                  <p className="mt-1">{blueprint.problemStatement}</p>
                  <p className="mt-2 text-neutral-600 dark:text-[#A3A3A3]">{blueprint.proposedSolution}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                      Frontend Roadmap
                    </h4>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs">
                      {blueprint.frontendRoadmap.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                      Backend Roadmap
                    </h4>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs">
                      {blueprint.backendRoadmap.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                    Database Recommendation & Stack
                  </h4>
                  <p className="mt-1 text-xs">{blueprint.databaseRecommendations}</p>
                  <p className="mt-2 text-xs font-mono text-[#C25E00] dark:text-[#FFA940]">
                    {blueprint.requiredTechnologies.join(' · ')}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                    Development Phases
                  </h4>
                  <div className="mt-2 space-y-2">
                    {blueprint.developmentPhases.map((ph, i) => (
                      <div key={i} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs">
                        <p className="font-semibold">
                          {ph.phase} · <span className="text-[#F59E0B]">{ph.duration}</span>
                        </p>
                        <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">
                          {ph.deliverables.join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. System Architect */}
      {tab === 'architect' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleDesignArchitecture}
            className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-semibold">System Architecture Blueprint</h2>
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Generate service boundaries, Firestore collection patterns, deployment topology, and a security checklist.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1.5">System / Project Title</label>
              <input
                value={archTitle}
                onChange={(e) => setArchTitle(e.target.value)}
                placeholder="e.g., Autonomous Grid Telemetry Engine"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Technical Scope & Requirements</label>
              <textarea
                rows={4}
                value={archDesc}
                onChange={(e) => setArchDesc(e.target.value)}
                placeholder="Describe data flows, user roles, integrations, and real-time needs..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Security & Compliance Constraints</label>
              <input
                value={archConstraints}
                onChange={(e) => setArchConstraints(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Expected Scale</label>
              <input
                value={archScale}
                onChange={(e) => setArchScale(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <button
              type="submit"
              disabled={archBusy}
              className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60"
            >
              {archBusy ? 'Designing System...' : 'Synthesize Architecture Plan'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            {!archResult ? (
              <div className="py-12 text-center text-sm text-neutral-500 dark:text-[#A3A3A3]">
                Submit your project parameters on the left to produce a structured architecture and security specification.
              </div>
            ) : (
              <div className="space-y-5 text-sm">
                <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                  {archResult.disclaimer}
                </p>
                <div className="pb-4 border-b border-neutral-200 dark:border-[#262626]">
                  <h3 className="text-base font-semibold">Executive Architecture Summary</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-[#A3A3A3]">
                    {archResult.architecture.architectureSummary}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-2">
                    Frontend Stack Layers
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {archResult.architecture.frontendStack.map((item, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs">
                        <p className="font-semibold text-[#C25E00] dark:text-[#FF8C1A]">{item.layer}</p>
                        <p className="font-medium mt-0.5">{item.recommendation}</p>
                        <p className="mt-1 text-neutral-500 dark:text-[#A3A3A3]">{item.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-2">
                    Backend Services & Security Boundaries
                  </h4>
                  <div className="space-y-2">
                    {archResult.architecture.backendServices.map((svc, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs">
                        <p className="font-semibold">{svc.service}</p>
                        <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{svc.responsibility}</p>
                        <p className="mt-1 font-mono text-[11px] text-[#F59E0B]">
                          Boundary: {svc.securityBoundary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-2">
                    Database Collections
                  </h4>
                  <div className="space-y-2">
                    {archResult.architecture.databaseCollections.map((col, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs">
                        <p className="font-mono font-semibold text-[#C25E00] dark:text-[#FFA940]">
                          /{col.collection}
                        </p>
                        <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">
                          Fields: {col.keyFields}
                        </p>
                        <p className="mt-0.5 text-neutral-500 dark:text-[#A3A3A3]">
                          Access: {col.accessPattern}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-200 dark:border-[#262626]">
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                      Deployment Topology
                    </h4>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs">
                      {archResult.architecture.deploymentTopology.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3]">
                      Security Checklist
                    </h4>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs">
                      {archResult.architecture.securityChecklist.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Pitch Assistant */}
      {tab === 'pitch' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleGeneratePitch}
            className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-semibold">Investor Pitch Deck Assistant</h2>
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Craft a slide-by-slide venture pitch narrative and sync it straight into your project workspace.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1.5">Venture Title</label>
              <input
                value={pitchTitle}
                onChange={(e) => setPitchTitle(e.target.value)}
                placeholder="Project or venture name"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">One-Line Hook</label>
              <input
                value={pitchSummary}
                onChange={(e) => setPitchSummary(e.target.value)}
                placeholder="Concise elevator pitch..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Technical Differentiation</label>
              <textarea
                rows={3}
                value={pitchDetails}
                onChange={(e) => setPitchDetails(e.target.value)}
                placeholder="Core product features, validation metrics, and moat..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Target Market / Buyers (Optional)</label>
              <input
                value={pitchMarket}
                onChange={(e) => setPitchMarket(e.target.value)}
                placeholder="e.g., University hospitals, mid-market logistics fleets"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <button
              type="submit"
              disabled={pitchBusy}
              className="w-full py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-60"
            >
              {pitchBusy ? 'Crafting Deck...' : 'Generate Pitch Outline'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6">
            {!pitchResult ? (
              <div className="py-12 text-center text-sm text-neutral-500 dark:text-[#A3A3A3]">
                Generate an investor-ready deck outline with problem, solution, market sizing, and 8-slide narrative.
              </div>
            ) : (
              <div className="space-y-5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-[#262626]">
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                    {pitchResult.disclaimer}
                  </p>
                  {activeProject && (
                    <button
                      type="button"
                      disabled={pitchSyncing}
                      onClick={handleSyncPitchToProject}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950 shrink-0"
                    >
                      {pitchSyncing ? 'Syncing...' : `Sync to ${activeProject.title}`}
                    </button>
                  )}
                </div>

                <div className="p-4 rounded-lg border border-[#FF8C1A]/30 bg-[#FF8C1A]/5">
                  <p className="text-xs font-semibold text-[#C25E00] dark:text-[#FF8C1A]">Elevator Pitch</p>
                  <p className="mt-1 text-sm leading-relaxed">{pitchResult.pitch.elevatorPitch}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626]">
                    <p className="font-semibold text-[#F59E0B]">Problem Narrative</p>
                    <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{pitchResult.pitch.problemSlide}</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626]">
                    <p className="font-semibold text-[#F59E0B]">Solution Narrative</p>
                    <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{pitchResult.pitch.solutionSlide}</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626]">
                    <p className="font-semibold">Market Opportunity</p>
                    <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{pitchResult.pitch.marketOpportunity}</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#262626]">
                    <p className="font-semibold">Business Model</p>
                    <p className="mt-1 text-neutral-600 dark:text-[#A3A3A3]">{pitchResult.pitch.businessModel}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-[#A3A3A3] mb-2">
                    Slide-by-Slide Deck Outline
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pitchResult.pitch.slideDeckOutline.map((sl) => (
                      <div key={sl.slideNumber} className="p-3 rounded-lg border border-neutral-200 dark:border-[#262626] text-xs">
                        <p className="font-semibold">
                          <span className="font-mono text-[#FF8C1A]">0{sl.slideNumber}.</span> {sl.title}
                        </p>
                        <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-neutral-600 dark:text-[#A3A3A3]">
                          {sl.keyPoints.map((kp, i) => (
                            <li key={i}>{kp}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Team Matcher */}
      {tab === 'team-match' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">AI Collaborator & Skill Matcher</h2>
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                Ranks verified ecosystem builders against your active project&apos;s required stack and domain skills.
              </p>
            </div>
            <button
              type="button"
              disabled={!activeProject || matchBusy}
              onClick={handleTeamMatch}
              className="px-4 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] disabled:opacity-50"
            >
              {matchBusy ? 'Scoring Candidates...' : 'Match Teammates for Project'}
            </button>
          </div>

          {!activeProject ? (
            <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
              Create or join a project first to run AI teammate matching.
            </p>
          ) : matches.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              Click &quot;Match Teammates for Project&quot; to evaluate {candidates.length} verified builders for{' '}
              <strong>{activeProject.title}</strong>.
            </p>
          ) : (
            <div className="space-y-4">
              {matchDisclaimer && (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                  {matchDisclaimer}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {matches.map((m) => (
                  <div
                    key={m.uid}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{m.displayName}</p>
                        <span className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
                          {m.suggestedRole}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-[#A3A3A3] leading-relaxed">
                        {m.rationale}
                      </p>
                      <p className="text-[11px] font-mono text-neutral-500">
                        {m.matchedSkills.join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={invitedUids[m.uid]}
                      onClick={() => handleInviteMatch(m)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs font-semibold bg-[#F59E0B] text-neutral-950 disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{invitedUids[m.uid] ? 'Invitation Sent' : 'Send Invite'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Mentor Chat */}
      {tab === 'mentor' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] flex flex-col min-h-[500px]">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-[#262626] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-[#FF8C1A]" />
              <span>AI Project Mentor</span>
            </div>
            <span className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
              {activeProject ? `Context: ${activeProject.title}` : 'General Technical Mentorship'}
            </span>
          </div>

          <div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[420px]">
            {mentorHistory.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-[#A3A3A3]">
                Ask about system architecture, API design, database schemas, debugging, or documentation outlines. Advisory only.
              </p>
            ) : (
              mentorHistory.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-3 rounded-xl text-sm whitespace-pre-wrap leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#FF8C1A] text-neutral-950 font-semibold'
                        : 'bg-neutral-50 dark:bg-[#070707] border border-neutral-200 dark:border-[#262626]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}
            {mentorBusy && (
              <p className="text-xs text-neutral-500">AI Mentor is analyzing your question...</p>
            )}
          </div>

          <form
            onSubmit={handleMentorAsk}
            className="p-4 border-t border-neutral-200 dark:border-[#262626] flex gap-2"
          >
            <input
              value={mentorInput}
              onChange={(e) => setMentorInput(e.target.value)}
              placeholder="Ask for architecture advice, API recommendations, or debugging steps..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
            <button
              type="submit"
              disabled={mentorBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </form>
        </div>
      )}

      {/* 6. Preliminary Evaluator */}
      {tab === 'evaluator' && (
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Preliminary AI Project Evaluator</h2>
              <p className="text-xs text-neutral-500 dark:text-[#A3A3A3]">
                Advisory feedback only — not an official academic grade or investment endorsement.
              </p>
            </div>
            <button
              type="button"
              disabled={!activeProject || evalBusy}
              onClick={handleEvaluate}
              className="px-4 py-2 rounded-lg text-xs bg-[#FF8C1A] text-neutral-950 font-semibold disabled:opacity-50"
            >
              {evalBusy ? 'Evaluating...' : 'Evaluate Active Project'}
            </button>
          </div>

          {evalResult && (
            <div className="space-y-4 pt-4 border-t border-neutral-200 dark:border-[#262626] text-sm">
              <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                {evalResult.disclaimer}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-neutral-200 dark:border-[#262626]">
                  <p className="text-xs font-semibold text-[#C25E00] dark:text-[#FFA940]">Innovation</p>
                  <p className="mt-1 text-xs leading-relaxed">{evalResult.evaluation.innovationFeedback}</p>
                </div>
                <div className="p-4 rounded-lg border border-neutral-200 dark:border-[#262626]">
                  <p className="text-xs font-semibold text-[#F59E0B]">Technical Feasibility</p>
                  <p className="mt-1 text-xs leading-relaxed">{evalResult.evaluation.technicalFeasibility}</p>
                </div>
                <div className="p-4 rounded-lg border border-neutral-200 dark:border-[#262626]">
                  <p className="text-xs font-semibold">Problem-Solving Approach</p>
                  <p className="mt-1 text-xs leading-relaxed">{evalResult.evaluation.problemSolvingApproach}</p>
                </div>
                <div className="p-4 rounded-lg border border-neutral-200 dark:border-[#262626]">
                  <p className="text-xs font-semibold">Completeness Review</p>
                  <p className="mt-1 text-xs leading-relaxed">{evalResult.evaluation.completenessReview}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold">Actionable Improvements</p>
                <ul className="mt-2 list-disc pl-5 text-xs space-y-1 text-neutral-600 dark:text-[#A3A3A3]">
                  {evalResult.evaluation.improvements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
