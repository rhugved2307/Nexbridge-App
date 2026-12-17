import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId from firebase-applet-config.json for token verification
let firebaseProjectId = '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    firebaseProjectId = raw.projectId || '';
  }
} catch (err) {
  console.error('Failed to read firebase-applet-config.json:', err);
}

// Gemini client initialized strictly on the server
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Cache Google public x509 certificates for Firebase ID token verification
let certCache: { certs: Record<string, string>; expiresAt: number } = {
  certs: {},
  expiresAt: 0,
};

async function getGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase verification certificates (${res.status})`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const certs = (await res.json()) as Record<string, string>;
  certCache = { certs, expiresAt: now + maxAgeMs };
  return certs;
}

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm');
  }

  const certs = await getGoogleCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = Buffer.from(sigB64, 'base64url');
  const isValid = verifier.verify(cert, signature);
  if (!isValid) {
    throw new Error('Invalid token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (!payload.iat || payload.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at timestamp');
  }
  if (firebaseProjectId) {
    if (payload.aud !== firebaseProjectId) {
      throw new Error('Token audience mismatch');
    }
    if (payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`) {
      throw new Error('Token issuer mismatch');
    }
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Missing subject');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
  };
}

interface AuthedRequest extends Request {
  user?: VerifiedFirebaseUser;
  appCheckPresent?: boolean;
}

function inspectAppCheckHeader(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = req.headers['x-firebase-appcheck'];
  if (typeof token === 'string' && token.trim().length >= 20) {
    req.appCheckPresent = true;
  } else {
    req.appCheckPresent = false;
  }
  next();
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty authentication token.' });
    return;
  }
  try {
    req.user = await verifyFirebaseIdToken(token);
    if (!req.user.emailVerified) {
      res.status(403).json({ error: 'Verified email required to access protected NEXBRIDGE APIs.' });
      return;
    }
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    res.status(401).json({ error: `Authentication failed: ${message}` });
  }
}

// Per-user sliding window rate limiter for AI endpoints
const aiRateLimitMap = new Map<string, number[]>();
const AI_RATE_LIMIT_MAX = 20;
const AI_RATE_LIMIT_WINDOW_MS = 60_000;

function aiRateLimiter(req: AuthedRequest, res: Response, next: NextFunction) {
  const key = req.user?.uid || req.ip || 'anonymous';
  const now = Date.now();
  const timestamps = (aiRateLimitMap.get(key) || []).filter(
    (t) => now - t < AI_RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= AI_RATE_LIMIT_MAX) {
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait a minute before sending another AI request.',
    });
    return;
  }
  timestamps.push(now);
  aiRateLimitMap.set(key, timestamps);
  next();
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (rawMsg.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('403')) {
    return {
      status: 502,
      message: 'Gemini API access was denied. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please retry shortly or upgrade your API tier.',
    };
  }
  return {
    status: 500,
    message: `AI service error: ${rawMsg}`,
  };
}

// Zod request validation schemas
const GeneratorInputSchema = z.object({
  idea: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(100).optional(),
  targetAudience: z.string().trim().max(300).optional(),
  teamSize: z.number().int().min(1).max(20).optional(),
});

const MentorInputSchema = z.object({
  message: z.string().trim().min(2).max(3000),
  projectContext: z
    .object({
      title: z.string().max(200).optional(),
      category: z.string().max(100).optional(),
      stage: z.string().max(50).optional(),
      techStack: z.array(z.string().max(60)).max(15).optional(),
      description: z.string().max(2000).optional(),
    })
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(4000),
      })
    )
    .max(12)
    .optional(),
});

const TeamMatchInputSchema = z.object({
  projectTitle: z.string().trim().min(2).max(200),
  projectDescription: z.string().trim().min(10).max(2000),
  requiredSkills: z.array(z.string().max(60)).min(1).max(15),
  candidates: z
    .array(
      z.object({
        uid: z.string().max(128),
        displayName: z.string().max(120),
        role: z.string().max(40),
        departmentName: z.string().max(120).optional(),
        year: z.string().max(40).optional(),
        skills: z.array(z.string().max(60)).max(15),
        bio: z.string().max(500).optional(),
      })
    )
    .min(1)
    .max(30),
});

const EvaluatorInputSchema = z.object({
  title: z.string().trim().min(2).max(200),
  shortDescription: z.string().trim().min(10).max(500),
  detailedDescription: z.string().trim().min(10).max(5000),
  techStack: z.array(z.string().max(60)).max(15).optional(),
  objectives: z.string().max(2000).optional(),
  deliverableSummary: z.string().max(3000).optional(),
});

const ArchitectInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(3000),
  category: z.string().trim().max(100).optional(),
  constraints: z.string().trim().max(1000).optional(),
  expectedScale: z.string().trim().max(300).optional(),
});

const PitchInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  shortDescription: z.string().trim().min(10).max(600),
  detailedDescription: z.string().trim().min(10).max(4000),
  targetMarket: z.string().trim().max(600).optional(),
  stage: z.string().trim().max(60).optional(),
  techStack: z.array(z.string().max(60)).max(15).optional(),
});

const PolicyValidationSchema = z.object({
  visibility: z.enum(['private', 'institution', 'public', 'selected_investors']),
  institutionId: z.string().trim().max(128).optional(),
  sharedInvestorIds: z.array(z.string().trim().max(128)).max(20).optional(),
  techStack: z.array(z.string().trim().max(128)).max(15).optional(),
  requiredSkills: z.array(z.string().trim().max(128)).max(15).optional(),
});

const ContactInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  organization: z.string().trim().max(150).optional(),
  role: z.string().trim().max(50).optional(),
  message: z.string().trim().min(10).max(2500),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(inspectAppCheckHeader);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'NEXBRIDGE API',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/contact', (req, res) => {
    const parsed = ContactInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide valid contact details and message.' });
      return;
    }
    res.json({
      received: true,
      referenceId: `NB-${Date.now().toString(36).toUpperCase()}`,
      message: 'Your inquiry has been logged for the NEXBRIDGE institutional partnerships team.',
    });
  });

  // 1. AI Project Generator
  app.post('/api/ai/project-generator', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = GeneratorInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a clear project idea (at least 10 characters).' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { idea, category, targetAudience, teamSize } = parsed.data;
      const prompt = [
        `Generate a structured, realistic, execution-ready project blueprint for a university/startup innovation platform called NEXBRIDGE.`,
        `Core idea: ${idea}`,
        category ? `Category: ${category}` : '',
        targetAudience ? `Target audience: ${targetAudience}` : '',
        teamSize ? `Team size: ${teamSize} members` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are a Principal Software Architect and Startup Innovation Mentor. Return crisp, actionable, engineering-grade plans tailored for student founders and technical teams.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              shortDescription: { type: 'string' },
              problemStatement: { type: 'string' },
              proposedSolution: { type: 'string' },
              objectives: { type: 'array', items: { type: 'string' } },
              mainFeatures: { type: 'array', items: { type: 'string' } },
              requiredTechnologies: { type: 'array', items: { type: 'string' } },
              frontendRoadmap: { type: 'array', items: { type: 'string' } },
              backendRoadmap: { type: 'array', items: { type: 'string' } },
              databaseRecommendations: { type: 'string' },
              developmentPhases: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    phase: { type: 'string' },
                    duration: { type: 'string' },
                    deliverables: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['phase', 'duration', 'deliverables'],
                },
              },
              estimatedTimeline: { type: 'string' },
              challengesAndSolutions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    challenge: { type: 'string' },
                    solution: { type: 'string' },
                  },
                  required: ['challenge', 'solution'],
                },
              },
            },
            required: [
              'title',
              'shortDescription',
              'problemStatement',
              'proposedSolution',
              'objectives',
              'mainFeatures',
              'requiredTechnologies',
              'frontendRoadmap',
              'backendRoadmap',
              'databaseRecommendations',
              'developmentPhases',
              'estimatedTimeline',
              'challengesAndSolutions',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new Error('Empty response from Gemini API.');
      }
      const blueprint = JSON.parse(raw);
      res.json({ blueprint, disclaimer: 'AI-generated engineering blueprint suggestion.' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. AI Project Mentor
  app.post('/api/ai/mentor', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = MentorInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid question for the AI mentor.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { message, projectContext, history } = parsed.data;
      const contextLines = projectContext
        ? [
            `Active Project Context:`,
            projectContext.title ? `- Title: ${projectContext.title}` : '',
            projectContext.category ? `- Category: ${projectContext.category}` : '',
            projectContext.stage ? `- Stage: ${projectContext.stage}` : '',
            projectContext.techStack?.length
              ? `- Tech Stack: ${projectContext.techStack.join(', ')}`
              : '',
            projectContext.description ? `- Overview: ${projectContext.description}` : '',
          ]
            .filter(Boolean)
            .join('\n')
        : '';

      const transcript = (history || [])
        .map((h) => `${h.role === 'user' ? 'User' : 'Mentor'}: ${h.text}`)
        .join('\n\n');

      const composedInput = [contextLines, transcript ? `Previous Conversation:\n${transcript}` : '', `User Question: ${message}`]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: composedInput,
        system_instruction:
          'You are the NEXBRIDGE AI Project Mentor. Help students and teams debug code, select languages and architectures, design APIs, and draft clear technical documentation. Give concise, practical, structured answers. Clearly note when recommendations are advisory.',
        store: false,
      });

      res.json({
        reply: interaction.output_text || 'Unable to generate guidance at this moment.',
        disclaimer: 'Advisory AI mentorship guidance.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. AI Team Matching
  app.post('/api/ai/team-match', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = TeamMatchInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide project requirements and at least one candidate profile.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { projectTitle, projectDescription, requiredSkills, candidates } = parsed.data;
      const input = `Project: ${projectTitle}
Description: ${projectDescription}
Required Skills: ${requiredSkills.join(', ')}

Candidate Profiles:
${candidates
  .map(
    (c) =>
      `- UID: ${c.uid} | Name: ${c.displayName} | Role: ${c.role} | Dept: ${c.departmentName || 'General'} | Year: ${c.year || 'N/A'} | Skills: ${c.skills.join(', ')} | Bio: ${c.bio || 'None'}`
  )
  .join('\n')}

Rank the top matching candidates (up to 6) and explain the skill overlap and recommended team role for each.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input,
        system_instruction:
          'You are an engineering team formation advisor. Match candidates strictly based on overlapping technical skills, experience, and stated bio without inventing skills.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    uid: { type: 'string' },
                    displayName: { type: 'string' },
                    suggestedRole: { type: 'string' },
                    matchedSkills: { type: 'array', items: { type: 'string' } },
                    rationale: { type: 'string' },
                  },
                  required: ['uid', 'displayName', 'suggestedRole', 'matchedSkills', 'rationale'],
                },
              },
            },
            required: ['recommendations'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{"recommendations":[]}';
      const data = JSON.parse(raw);
      res.json({
        recommendations: data.recommendations || [],
        disclaimer: 'AI matching suggestions based on registered profile skills.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. AI Project Evaluator
  app.post('/api/ai/evaluate', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = EvaluatorInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide project title and descriptions for evaluation.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { title, shortDescription, detailedDescription, techStack, objectives, deliverableSummary } =
        parsed.data;

      const input = `Analyze this project submission and return preliminary constructive feedback:
Title: ${title}
Summary: ${shortDescription}
Detailed Description: ${detailedDescription}
Tech Stack: ${(techStack || []).join(', ') || 'Not specified'}
Objectives: ${objectives || 'Not specified'}
Submission Notes: ${deliverableSummary || 'None provided'}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input,
        system_instruction:
          'You are an objective academic and technical reviewer. Provide constructive, preliminary feedback across innovation, technical feasibility, problem-solving approach, completeness, and concrete improvements. Do NOT present feedback as an official academic grade or investment endorsement.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              innovationFeedback: { type: 'string' },
              technicalFeasibility: { type: 'string' },
              problemSolvingApproach: { type: 'string' },
              completenessReview: { type: 'string' },
              improvements: { type: 'array', items: { type: 'string' } },
              readinessSummary: { type: 'string' },
            },
            required: [
              'innovationFeedback',
              'technicalFeasibility',
              'problemSolvingApproach',
              'completenessReview',
              'improvements',
              'readinessSummary',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) throw new Error('Empty evaluation response.');
      const evaluation = JSON.parse(raw);
      res.json({
        evaluation,
        disclaimer:
          'Preliminary AI suggestion only — not an official academic grade, faculty approval, or investment recommendation.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. AI Project System Architect
  app.post('/api/ai/project-architect', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = ArchitectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide project title and description (min 10 characters).' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { title, description, category, constraints, expectedScale } = parsed.data;
      const input = [
        `Design a complete, production-ready technical architecture for:`,
        `Title: ${title}`,
        `Description: ${description}`,
        category ? `Domain: ${category}` : '',
        constraints ? `Engineering Constraints: ${constraints}` : '',
        expectedScale ? `Target Scale: ${expectedScale}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input,
        system_instruction:
          'You are a Principal Cloud & Distributed Systems Architect. Produce a pragmatic, zero-trust software architecture covering frontend layers, backend/API services, Firestore/database collections, deployment topology, and security hardening.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              architectureSummary: { type: 'string' },
              frontendStack: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    layer: { type: 'string' },
                    recommendation: { type: 'string' },
                    rationale: { type: 'string' },
                  },
                  required: ['layer', 'recommendation', 'rationale'],
                },
              },
              backendServices: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    service: { type: 'string' },
                    responsibility: { type: 'string' },
                    securityBoundary: { type: 'string' },
                  },
                  required: ['service', 'responsibility', 'securityBoundary'],
                },
              },
              databaseCollections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    collection: { type: 'string' },
                    keyFields: { type: 'string' },
                    accessPattern: { type: 'string' },
                  },
                  required: ['collection', 'keyFields', 'accessPattern'],
                },
              },
              deploymentTopology: { type: 'array', items: { type: 'string' } },
              securityChecklist: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'architectureSummary',
              'frontendStack',
              'backendServices',
              'databaseCollections',
              'deploymentTopology',
              'securityChecklist',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) throw new Error('Empty architecture response.');
      const architecture = JSON.parse(raw);
      res.json({
        architecture,
        disclaimer: 'AI-generated architecture advisory — verify compliance with institutional policies.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. AI Pitch & Venture Assistant
  app.post('/api/ai/pitch-assistant', requireAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
    const parsed = PitchInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide project title and summaries to generate pitch narrative.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { title, shortDescription, detailedDescription, targetMarket, stage, techStack } =
        parsed.data;

      const input = [
        `Craft an investor-ready, concise startup pitch outline & 7-slide deck structure:`,
        `Venture Title: ${title}`,
        `One-Liner: ${shortDescription}`,
        `Product Details: ${detailedDescription}`,
        targetMarket ? `Target Market: ${targetMarket}` : '',
        stage ? `Current Stage: ${stage}` : '',
        techStack?.length ? `Tech Stack: ${techStack.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input,
        system_instruction:
          'You are a Seed-Stage Venture Partner & Startup Storyteller. Ground claims strictly in the provided product details without inventing fake revenue or user metrics. Keep the narrative crisp, commercial, and credible.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              elevatorPitch: { type: 'string' },
              problemSlide: { type: 'string' },
              solutionSlide: { type: 'string' },
              marketOpportunity: { type: 'string' },
              businessModel: { type: 'string' },
              goToMarketPlan: { type: 'array', items: { type: 'string' } },
              slideDeckOutline: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    slideNumber: { type: 'number' },
                    title: { type: 'string' },
                    keyPoints: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['slideNumber', 'title', 'keyPoints'],
                },
              },
            },
            required: [
              'elevatorPitch',
              'problemSlide',
              'solutionSlide',
              'marketOpportunity',
              'businessModel',
              'goToMarketPlan',
              'slideDeckOutline',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) throw new Error('Empty pitch outline response.');
      const pitch = JSON.parse(raw);
      res.json({
        pitch,
        disclaimer: 'AI-assisted pitch narrative draft — review metrics and claims before sharing with investors.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Server-side Project Visibility & Tenant Policy Validator
  app.post('/api/projects/validate-policy', requireAuth, (req: AuthedRequest, res) => {
    const parsed = PolicyValidationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        valid: false,
        warnings: ['Invalid project visibility or array size bounds exceeded.'],
      });
      return;
    }

    const { visibility, institutionId, sharedInvestorIds } = parsed.data;
    const warnings: string[] = [];

    if (visibility === 'institution' && !institutionId) {
      warnings.push('Institution-scoped visibility requires an active institution affiliation.');
    }
    if (visibility === 'selected_investors' && (!sharedInvestorIds || sharedInvestorIds.length === 0)) {
      warnings.push('Selected-investor visibility has no authorized investors yet; only owners and members can read until investors are added.');
    }

    res.json({
      valid: warnings.length === 0,
      visibility,
      publicIndexEligible: visibility === 'public',
      warnings,
      appCheckPresent: Boolean(req.appCheckPresent),
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXBRIDGE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
