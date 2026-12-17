import { z } from 'zod';

// Synchronized volumetric limits with firebase-blueprint.json
export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 120,
  BIO_MAX: 800,
  TITLE_MAX: 160,
  SHORT_DESC_MAX: 400,
  DETAILED_DESC_MAX: 6000,
  OBJECTIVES_MAX: 2000,
  TASK_TITLE_MAX: 180,
  TASK_DESC_MAX: 1500,
  MILESTONE_TITLE_MAX: 180,
  SUMMARY_MAX: 3000,
  FEEDBACK_MAX: 3000,
  MESSAGE_MAX: 2000,
  AGENDA_MAX: 1000,
  URL_MAX: 300,
} as const;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(FIELD_LIMITS.DISPLAY_NAME_MAX),
  email: z.string().trim().email('Enter a valid email address.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  requestedRole: z.enum(['student', 'teacher', 'faculty', 'investor']),
  institutionName: z.string().trim().max(160).optional(),
  departmentName: z.string().trim().max(120).optional(),
  skillsText: z.string().trim().max(300).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(160),
});

export const projectSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(FIELD_LIMITS.TITLE_MAX),
  shortDescription: z
    .string()
    .trim()
    .min(10, 'Short description must be at least 10 characters.')
    .max(FIELD_LIMITS.SHORT_DESC_MAX),
  detailedDescription: z
    .string()
    .trim()
    .min(10, 'Detailed description must be at least 10 characters.')
    .max(FIELD_LIMITS.DETAILED_DESC_MAX),
  category: z.string().trim().min(2, 'Select a category.').max(80),
  stage: z.enum(['Idea', 'Planning', 'In Progress', 'Under Review', 'Completed', 'Archived']),
  visibility: z.enum(['private', 'institution', 'public', 'selected_investors']),
  techStackInput: z.string().trim().max(400),
  requiredSkillsInput: z.string().trim().max(400),
  objectives: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  expectedOutcomes: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  repoUrl: z.string().trim().max(FIELD_LIMITS.URL_MAX).optional(),
  liveUrl: z.string().trim().max(FIELD_LIMITS.URL_MAX).optional(),
  startDate: z.string().trim().max(32).optional(),
  targetDate: z.string().trim().max(32).optional(),
  pitchProblem: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  pitchSolution: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  pitchMarket: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  pitchBusinessModel: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
  pitchRoadmap: z.string().trim().max(FIELD_LIMITS.OBJECTIVES_MAX).optional(),
});

export const taskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required.').max(FIELD_LIMITS.TASK_TITLE_MAX),
  description: z.string().trim().max(FIELD_LIMITS.TASK_DESC_MAX).optional(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']),
  priority: z.enum(['low', 'medium', 'high']),
  assigneeName: z.string().trim().max(120).optional(),
  dueDate: z.string().trim().max(32).optional(),
});

export const milestoneSchema = z.object({
  title: z.string().trim().min(2, 'Milestone title is required.').max(FIELD_LIMITS.MILESTONE_TITLE_MAX),
  description: z.string().trim().max(1200).optional(),
  dueDate: z.string().trim().min(4, 'Target date is required.').max(32),
  status: z.enum(['upcoming', 'in_progress', 'completed']),
});

export const submissionSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(10, 'Provide a concise summary of completed work (min 10 chars).')
    .max(FIELD_LIMITS.SUMMARY_MAX),
  deliverableUrl: z.string().trim().max(400).optional(),
});

export const evaluationSchema = z.object({
  grade: z.string().trim().min(1, 'Grade is required.').max(20),
  score: z.coerce.number().int().min(0).max(100),
  feedback: z
    .string()
    .trim()
    .min(5, 'Provide constructive feedback.')
    .max(FIELD_LIMITS.FEEDBACK_MAX),
  recommendation: z.string().trim().max(1000).optional(),
});

export const meetingSchema = z.object({
  proposedDate: z.string().trim().min(4, 'Select a proposed date/time.').max(64),
  agenda: z.string().trim().min(5, 'Provide a clear meeting agenda.').max(FIELD_LIMITS.AGENDA_MAX),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(FIELD_LIMITS.DISPLAY_NAME_MAX),
  institutionName: z.string().trim().max(160).optional(),
  departmentName: z.string().trim().max(120).optional(),
  year: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(FIELD_LIMITS.BIO_MAX).optional(),
  skillsInput: z.string().trim().max(400),
  portfolioUrl: z.string().trim().max(FIELD_LIMITS.URL_MAX).optional(),
  githubUrl: z.string().trim().max(FIELD_LIMITS.URL_MAX).optional(),
  linkedinUrl: z.string().trim().max(FIELD_LIMITS.URL_MAX).optional(),
  firmName: z.string().trim().max(160).optional(),
  expertise: z.string().trim().max(240).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  organization: z.string().trim().max(150).optional(),
  role: z.string().trim().max(50).optional(),
  message: z.string().trim().min(10).max(2500),
});
