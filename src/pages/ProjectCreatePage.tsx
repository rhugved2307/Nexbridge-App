import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Eye, Globe, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { createProject, listInstitutions } from '../services/firestoreService';
import { generateProjectBlueprint, validateProjectPolicy } from '../services/aiService';
import { projectSchema } from '../validations/schemas';
import { Institution, ProjectVisibility } from '../types/models';

type ProjectFormValues = z.infer<typeof projectSchema>;

const CATEGORIES = [
  'AI & Machine Learning',
  'CleanTech & Energy',
  'HealthTech & BioMed',
  'Robotics & AgriTech',
  'FinTech & Enterprise',
  'EdTech & Social Impact',
  'Cybersecurity & Cloud',
];

const VISIBILITY_TIERS: {
  id: ProjectVisibility;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'private',
    label: 'Private Workspace',
    desc: 'Only you and invited team members.',
    icon: Lock,
  },
  {
    id: 'institution',
    label: 'Institution Only',
    desc: 'Verified faculty and peers in selected campus.',
    icon: Building2,
  },
  {
    id: 'selected_investors',
    label: 'Selected Investors',
    desc: 'Explicitly authorized angel & VC invitees.',
    icon: Eye,
  },
  {
    id: 'public',
    label: 'Public Showcase',
    desc: 'Indexed in global discovery upon approval.',
    icon: Globe,
  },
];

export function ProjectCreatePage() {
  const { profile, memberships } = useAuth();
  const navigate = useNavigate();
  const [aiIdea, setAiIdea] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [policyWarnings, setPolicyWarnings] = useState<string[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selectedInstId, setSelectedInstId] = useState<string>(profile?.institutionId || '');

  useEffect(() => {
    listInstitutions()
      .then((list) => setInstitutions(list.filter((i) => i.verified)))
      .catch(() => {});
  }, []);

  const affiliatedInstitutions = useMemo(() => {
    const map = new Map<string, string>();
    if (profile?.institutionId && profile?.institutionName) {
      map.set(profile.institutionId, profile.institutionName);
    }
    for (const m of memberships) {
      if (m.status === 'active') {
        map.set(m.institutionId, m.institutionName);
      }
    }
    for (const inst of institutions) {
      if (!map.has(inst.id)) {
        map.set(inst.id, inst.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [profile?.institutionId, profile?.institutionName, memberships, institutions]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      category: 'AI & Machine Learning',
      stage: 'Planning',
      visibility: 'public',
      techStackInput: 'TypeScript, React, Firebase',
      requiredSkillsInput: 'Full-Stack Engineering, UI Design',
    },
  });

  const currentVisibility = watch('visibility');

  const handleAIFill = async () => {
    if (aiIdea.trim().length < 10) {
      setError('Enter at least 10 characters in the AI Idea Assistant before generating.');
      return;
    }
    setError(null);
    setAiBusy(true);
    try {
      const { blueprint } = await generateProjectBlueprint({ idea: aiIdea.trim() });
      setValue('title', blueprint.title);
      setValue('shortDescription', blueprint.shortDescription);
      setValue(
        'detailedDescription',
        `${blueprint.problemStatement}\n\nProposed Solution:\n${blueprint.proposedSolution}\n\nKey Features:\n- ${blueprint.mainFeatures.join('\n- ')}\n\nDatabase Recommendation:\n${blueprint.databaseRecommendations}`
      );
      setValue('objectives', blueprint.objectives.join('\n'));
      setValue('techStackInput', blueprint.requiredTechnologies.slice(0, 10).join(', '));
      setValue('pitchProblem', blueprint.problemStatement);
      setValue('pitchSolution', blueprint.proposedSolution);
      setValue(
        'pitchRoadmap',
        blueprint.developmentPhases
          .map((p) => `${p.phase} (${p.duration}): ${p.deliverables.join(', ')}`)
          .join('\n')
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate blueprint.');
    } finally {
      setAiBusy(false);
    }
  };

  const onSubmit = async (values: ProjectFormValues) => {
    if (!profile) return;
    setError(null);
    setPolicyWarnings([]);
    try {
      const techStack = values.techStackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      const requiredSkills = values.requiredSkillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);

      const chosenInst = affiliatedInstitutions.find((i) => i.id === selectedInstId);
      if (values.visibility === 'institution' && !chosenInst) {
        setError('Institution-only visibility requires selecting an institutional tenant below.');
        return;
      }

      // Server-side policy pre-flight check
      try {
        const policy = await validateProjectPolicy({
          visibility: values.visibility,
          institutionId: chosenInst?.id,
          techStack,
          requiredSkills,
        });
        if (!policy.valid) {
          setPolicyWarnings(policy.warnings);
          setError(policy.warnings[0] || 'Project visibility policy validation failed.');
          return;
        }
        if (policy.warnings.length > 0) {
          setPolicyWarnings(policy.warnings);
        }
      } catch {
        // Proceed cleanly if offline or server unreachable; Firestore rules still enforce authority.
      }

      const newId = await createProject({
        title: values.title,
        shortDescription: values.shortDescription,
        detailedDescription: values.detailedDescription,
        category: values.category,
        stage: values.stage,
        visibility: values.visibility,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        ownerSkills: profile.skills,
        institutionId: chosenInst?.id || undefined,
        institutionName: chosenInst?.name || undefined,
        departmentId: profile.departmentId,
        departmentName: profile.departmentName,
        techStack,
        requiredSkills,
        objectives: values.objectives,
        expectedOutcomes: values.expectedOutcomes,
        repoUrl: values.repoUrl,
        liveUrl: values.liveUrl,
        pitchProblem: values.pitchProblem,
        pitchSolution: values.pitchSolution,
        pitchMarket: values.pitchMarket,
        pitchBusinessModel: values.pitchBusinessModel,
        pitchRoadmap: values.pitchRoadmap,
        startDate: values.startDate,
        targetDate: values.targetDate,
        autoApprove: profile.role === 'admin',
      });
      navigate(`/projects/${newId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-medium text-[#C25E00] dark:text-[#FF8C1A]">
          Multi-Tenant Project Studio
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Create Innovation Project</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-[#A3A3A3]">
          Define your technical blueprint, institutional affiliation, 4-tier visibility controls, and investor pitch narrative.
        </p>
      </div>

      {/* Inline AI Prefill Box */}
      <div className="rounded-xl border border-[#FF8C1A]/30 bg-[#FF8C1A]/5 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#C25E00] dark:text-[#FFA940]">
          <Sparkles className="w-4 h-4" />
          <span>Optional: Draft with Gemini AI Project Generator</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={aiIdea}
            onChange={(e) => setAiIdea(e.target.value)}
            placeholder="Describe your idea in 1-2 sentences (e.g., Campus food waste tracker with computer vision)..."
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#070707] focus:outline-none focus:border-[#FF8C1A]"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={handleAIFill}
            className="px-4 py-2 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {aiBusy ? 'Generating...' : 'Auto-Fill Blueprint'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          {error}
        </div>
      )}
      {policyWarnings.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300 space-y-1">
          {policyWarnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-xl border border-neutral-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1.5">Project Title</label>
            <input
              {...register('title')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              placeholder="e.g., Smart Campus Microgrid Controller"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Category</label>
            <select
              {...register('category')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5">Stage</label>
              <select
                {...register('stage')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                <option value="Idea">Idea</option>
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="Under Review">Under Review</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Tenant Affiliation</label>
              <select
                value={selectedInstId}
                onChange={(e) => setSelectedInstId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              >
                <option value="">Independent / Global</option>
                {affiliatedInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4-Tier Visibility Selector Cards */}
          <div className="sm:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium">Controlled Project Visibility</label>
              <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-[#A3A3A3]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF8C1A]" />
                <span>Enforced in Firestore Security Rules</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {VISIBILITY_TIERS.map((tier) => {
                const Icon = tier.icon;
                const active = currentVisibility === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setValue('visibility', tier.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#FF8C1A] bg-[#FF8C1A]/10'
                        : 'border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707] hover:border-neutral-400 dark:hover:border-neutral-600'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-[#FF8C1A]' : 'text-neutral-500 dark:text-[#A3A3A3]'
                      }`}
                    />
                    <p className="mt-2 text-xs font-semibold">{tier.label}</p>
                    <p className="mt-1 text-[11px] text-neutral-500 dark:text-[#A3A3A3] leading-snug">
                      {tier.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1.5">Short Summary</label>
            <input
              {...register('shortDescription')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              placeholder="One-sentence elevator overview of what you are building."
            />
            {errors.shortDescription && (
              <p className="mt-1 text-xs text-rose-500">{errors.shortDescription.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1.5">Detailed Engineering Description</label>
            <textarea
              rows={5}
              {...register('detailedDescription')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              placeholder="Architecture, technical scope, and implementation methodology..."
            />
            {errors.detailedDescription && (
              <p className="mt-1 text-xs text-rose-500">{errors.detailedDescription.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Technology Stack (comma-separated)</label>
            <input
              {...register('techStackInput')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Required Team Skills (comma-separated)</label>
            <input
              {...register('requiredSkillsInput')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Start Date</label>
            <input
              type="date"
              {...register('startDate')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Target Completion Date</label>
            <input
              type="date"
              {...register('targetDate')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">GitHub Repository URL</label>
            <input
              {...register('repoUrl')}
              placeholder="https://github.com/team/project"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Live Demo URL</label>
            <input
              {...register('liveUrl')}
              placeholder="https://demo.example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
            />
          </div>
        </div>

        <div className="pt-5 border-t border-neutral-200 dark:border-[#262626] space-y-4">
          <h2 className="text-sm font-semibold">Investor Pitch &amp; Objectives (Optional)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Problem Statement</label>
              <textarea
                rows={3}
                {...register('pitchProblem')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Proposed Solution</label>
              <textarea
                rows={3}
                {...register('pitchSolution')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Market Opportunity</label>
              <textarea
                rows={2}
                {...register('pitchMarket')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Business Model</label>
              <textarea
                rows={2}
                {...register('pitchBusinessModel')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5">Objectives &amp; Future Roadmap</label>
              <textarea
                rows={3}
                {...register('pitchRoadmap')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-[#262626] bg-neutral-50 dark:bg-[#070707]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 rounded-lg text-sm font-medium border border-neutral-200 dark:border-[#262626]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-lg text-sm bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Creating Project...' : 'Create Project Workspace'}
          </button>
        </div>
      </form>
    </div>
  );
}
