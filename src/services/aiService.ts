import { auth } from '../firebase/config';
import {
  AIArchitecturePlan,
  AIEvaluationFeedback,
  AIGeneratedBlueprint,
  AIPitchOutline,
  AITeamRecommendation,
  ProjectVisibility,
  UserProfile,
} from '../types/models';

async function postAI<T>(endpoint: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to use AI capabilities.');
  }
  const token = await user.getIdToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status})`);
  }
  return data as T;
}

export async function generateProjectBlueprint(params: {
  idea: string;
  category?: string;
  targetAudience?: string;
  teamSize?: number;
}): Promise<{ blueprint: AIGeneratedBlueprint; disclaimer: string }> {
  return postAI('/api/ai/project-generator', params);
}

export async function designProjectArchitecture(params: {
  title: string;
  description: string;
  category?: string;
  constraints?: string;
  expectedScale?: string;
}): Promise<{ architecture: AIArchitecturePlan; disclaimer: string }> {
  return postAI('/api/ai/project-architect', params);
}

export async function generatePitchOutline(params: {
  title: string;
  shortDescription: string;
  detailedDescription: string;
  targetMarket?: string;
  stage?: string;
  techStack?: string[];
}): Promise<{ pitch: AIPitchOutline; disclaimer: string }> {
  return postAI('/api/ai/pitch-assistant', params);
}

export async function askProjectMentor(params: {
  message: string;
  projectContext?: {
    title?: string;
    category?: string;
    stage?: string;
    techStack?: string[];
    description?: string;
  };
  history?: { role: 'user' | 'assistant'; text: string }[];
}): Promise<{ reply: string; disclaimer: string }> {
  return postAI('/api/ai/mentor', params);
}

export async function recommendTeammates(params: {
  projectTitle: string;
  projectDescription: string;
  requiredSkills: string[];
  candidates: UserProfile[];
}): Promise<{ recommendations: AITeamRecommendation[]; disclaimer: string }> {
  const compactCandidates = params.candidates.slice(0, 25).map((c) => ({
    uid: c.uid,
    displayName: c.displayName,
    role: c.role,
    departmentName: c.departmentName || '',
    year: c.year || '',
    skills: c.skills || [],
    bio: c.bio || '',
  }));
  return postAI('/api/ai/team-match', {
    projectTitle: params.projectTitle,
    projectDescription: params.projectDescription,
    requiredSkills: params.requiredSkills,
    candidates: compactCandidates,
  });
}

export async function evaluateProjectWithAI(params: {
  title: string;
  shortDescription: string;
  detailedDescription: string;
  techStack?: string[];
  objectives?: string;
  deliverableSummary?: string;
}): Promise<{ evaluation: AIEvaluationFeedback; disclaimer: string }> {
  return postAI('/api/ai/evaluate', params);
}

export async function validateProjectPolicy(params: {
  visibility: ProjectVisibility;
  institutionId?: string;
  sharedInvestorIds?: string[];
  techStack?: string[];
  requiredSkills?: string[];
}): Promise<{
  valid: boolean;
  visibility: ProjectVisibility;
  publicIndexEligible: boolean;
  warnings: string[];
}> {
  return postAI('/api/projects/validate-policy', params);
}
