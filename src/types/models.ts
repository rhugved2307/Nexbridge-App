export type UserRole = 'student' | 'teacher' | 'faculty' | 'investor' | 'admin';
export type ScopedRole =
  | 'student'
  | 'teacher'
  | 'faculty'
  | 'institution_admin'
  | 'investor'
  | 'mentor'
  | 'developer';
export type PlatformRole = 'user' | 'platform_admin';
export type ApprovalStatus = 'approved' | 'pending' | 'suspended';
export type ProjectStage =
  | 'Idea'
  | 'Planning'
  | 'In Progress'
  | 'Under Review'
  | 'Completed'
  | 'Archived';
export type ProjectVisibility = 'private' | 'institution' | 'public' | 'selected_investors';
export type ProjectApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ProjectPermissions {
  viewDetails: boolean;
  viewFiles: boolean;
  editDetails: boolean;
  manageMembers: boolean;
  manageTasks: boolean;
  uploadFiles: boolean;
  viewProgress: boolean;
  submitEvaluations: boolean;
  manageSharing: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  requestedRole: UserRole;
  scopedRoles?: ScopedRole[];
  platformRole?: PlatformRole;
  approvalStatus: ApprovalStatus;
  institutionId?: string;
  institutionName?: string;
  departmentId?: string;
  departmentName?: string;
  year?: string;
  bio?: string;
  skills: string[];
  avatarUrl?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  firmName?: string;
  expertise?: string;
  createdAt: any;
  updatedAt: any;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  updatedAt: any;
}

export interface Institution {
  id: string;
  name: string;
  domain?: string;
  city?: string;
  country?: string;
  verified: boolean;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

export interface Department {
  id: string;
  institutionId: string;
  name: string;
  code?: string;
  headUid?: string;
  headName?: string;
  description?: string;
  createdAt: any;
  updatedAt: any;
}

export interface InstitutionMembership {
  id: string;
  uid: string;
  displayName: string;
  institutionId: string;
  institutionName: string;
  departmentId?: string;
  departmentName?: string;
  scopedRole: ScopedRole;
  status: 'active' | 'pending' | 'revoked';
  verifiedBy?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Project {
  id: string;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  category: string;
  stage: ProjectStage;
  visibility: ProjectVisibility;
  approvalStatus: ProjectApprovalStatus;
  ownerId: string;
  ownerName: string;
  institutionId?: string;
  institutionName?: string;
  departmentId?: string;
  departmentName?: string;
  mentorId?: string;
  mentorName?: string;
  memberIds: string[];
  sharedInvestorIds?: string[];
  techStack: string[];
  requiredSkills: string[];
  objectives?: string;
  expectedOutcomes?: string;
  imageUrl?: string;
  repoUrl?: string;
  liveUrl?: string;
  pitchProblem?: string;
  pitchSolution?: string;
  pitchMarket?: string;
  pitchBusinessModel?: string;
  pitchRoadmap?: string;
  startDate?: string;
  targetDate?: string;
  progressPercent: number;
  bookmarkCount: number;
  createdAt: any;
  updatedAt: any;
}

export interface PublicProjectIndexEntry {
  id: string;
  projectId: string;
  title: string;
  shortDescription: string;
  category: string;
  stage: ProjectStage;
  visibility: 'public';
  approvalStatus: 'approved';
  ownerId: string;
  ownerName: string;
  institutionName?: string;
  techStack: string[];
  requiredSkills: string[];
  imageUrl?: string;
  progressPercent: number;
  bookmarkCount: number;
  updatedAt: any;
}

export interface ProjectMember {
  id: string;
  uid: string;
  displayName: string;
  memberRole: 'owner' | 'contributor' | 'mentor';
  skills?: string[];
  permissions?: ProjectPermissions;
  joinedAt: any;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string;
  assigneeName?: string;
  dueDate?: string;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

export type MilestoneStatus = 'upcoming' | 'in_progress' | 'completed';

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  dueDate: string;
  status: MilestoneStatus;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  fileType: string;
  sizeBytes: number;
  storagePath?: string;
  downloadUrl: string;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: any;
}

export interface ProjectDiscussion {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: any;
}

export interface Submission {
  id: string;
  projectId: string;
  submittedBy: string;
  submittedByName: string;
  summary: string;
  deliverableUrl?: string;
  status: 'submitted' | 'under_review' | 'evaluated';
  createdAt: any;
  updatedAt: any;
}

export interface Evaluation {
  id: string;
  projectId: string;
  submissionId?: string;
  evaluatorId: string;
  evaluatorName: string;
  grade: string;
  score: number;
  feedback: string;
  recommendation?: string;
  createdAt: any;
}

export interface Team {
  id: string;
  name: string;
  projectId: string;
  projectTitle?: string;
  ownerId: string;
  memberIds: string[];
  description?: string;
  createdAt: any;
  updatedAt: any;
}

export interface CollaborationRequest {
  id: string;
  projectId: string;
  projectTitle: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  type: 'invite' | 'join_request';
  message?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: any;
  updatedAt: any;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'team' | 'project';
  title: string;
  projectId?: string;
  participantIds: string[];
  participantNames?: Record<string, string>;
  lastMessage?: string;
  lastSenderId?: string;
  createdAt: any;
  updatedAt: any;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: any;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  actorUid: string;
  title: string;
  body: string;
  type: 'invite' | 'evaluation' | 'meeting' | 'message' | 'approval' | 'system';
  linkPath?: string;
  read: boolean;
  createdAt: any;
}

export interface InvestorInterest {
  id: string;
  projectId: string;
  projectTitle: string;
  projectOwnerId: string;
  investorUid: string;
  investorName: string;
  investorFirm?: string;
  bookmarked: boolean;
  interestStatus: 'watching' | 'interested' | 'pitch_requested';
  notes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Meeting {
  id: string;
  projectId: string;
  projectTitle: string;
  requesterUid: string;
  requesterName: string;
  requesterRole: string;
  recipientUid: string;
  recipientName: string;
  proposedDate: string;
  agenda: string;
  status: 'pending' | 'accepted' | 'declined';
  meetingLink?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  scope: 'global' | 'institution' | 'department';
  institutionId?: string;
  departmentId?: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  createdAt: any;
}

export interface ModerationReport {
  id: string;
  targetType: 'project' | 'user';
  targetId: string;
  targetTitle: string;
  reporterUid: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  resolutionNotes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: any;
}

export interface AIGeneratedBlueprint {
  title: string;
  shortDescription: string;
  problemStatement: string;
  proposedSolution: string;
  objectives: string[];
  mainFeatures: string[];
  requiredTechnologies: string[];
  frontendRoadmap: string[];
  backendRoadmap: string[];
  databaseRecommendations: string;
  developmentPhases: {
    phase: string;
    duration: string;
    deliverables: string[];
  }[];
  estimatedTimeline: string;
  challengesAndSolutions: {
    challenge: string;
    solution: string;
  }[];
}

export interface AIArchitecturePlan {
  architectureSummary: string;
  frontendStack: { layer: string; recommendation: string; rationale: string }[];
  backendServices: { service: string; responsibility: string; securityBoundary: string }[];
  databaseCollections: { collection: string; keyFields: string; accessPattern: string }[];
  deploymentTopology: string[];
  securityChecklist: string[];
}

export interface AIPitchOutline {
  elevatorPitch: string;
  problemSlide: string;
  solutionSlide: string;
  marketOpportunity: string;
  businessModel: string;
  goToMarketPlan: string[];
  slideDeckOutline: { slideNumber: number; title: string; keyPoints: string[] }[];
}

export interface AITeamRecommendation {
  uid: string;
  displayName: string;
  suggestedRole: string;
  matchedSkills: string[];
  rationale: string;
}

export interface AIEvaluationFeedback {
  innovationFeedback: string;
  technicalFeasibility: string;
  problemSolvingApproach: string;
  completenessReview: string;
  improvements: string[];
  readinessSummary: string;
}
