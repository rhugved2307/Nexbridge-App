import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase/config';
import {
  Announcement,
  AppNotification,
  AuditLog,
  ChatMessage,
  CollaborationRequest,
  Conversation,
  Department,
  Evaluation,
  Institution,
  InstitutionMembership,
  InvestorInterest,
  Meeting,
  Milestone,
  ModerationReport,
  Project,
  ProjectApprovalStatus,
  ProjectDiscussion,
  ProjectFile,
  ProjectMember,
  ProjectPermissions,
  ProjectStage,
  ProjectTask,
  ProjectVisibility,
  PublicProjectIndexEntry,
  ScopedRole,
  Submission,
  Team,
  UserProfile,
  UserRole,
} from '../types/models';
import { CONTRIBUTOR_PERMISSIONS, OWNER_PERMISSIONS } from './authorizationService';

const DEFAULT_LIMIT = 40;

// --- Users ---
export async function listApprovedUsers(max = DEFAULT_LIMIT): Promise<UserProfile[]> {
  try {
    const q = query(
      collection(db, 'users'),
      where('approvalStatus', '==', 'approved'),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function listAllUsersForAdmin(max = 60): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAndStatus(params: {
  targetUid: string;
  role: UserRole;
  approvalStatus: 'approved' | 'pending' | 'suspended';
  actorUid: string;
}) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.targetUid), {
      role: params.role,
      approvalStatus: params.approvalStatus,
      updatedAt: serverTimestamp(),
    });
    if (params.role === 'admin' && params.approvalStatus === 'approved') {
      batch.set(doc(db, 'admins', params.targetUid), {
        uid: params.targetUid,
        email: 'admin@projectsphere.local',
        createdAt: serverTimestamp(),
      });
    }
    const logRef = doc(collection(db, 'auditLogs'));
    batch.set(logRef, {
      actorUid: params.actorUid,
      action: `Updated role to ${params.role} (${params.approvalStatus})`,
      targetType: 'user',
      targetId: params.targetUid,
      details: `Set role=${params.role}, status=${params.approvalStatus}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${params.targetUid}`);
  }
}

// --- Institutions & Departments ---
export async function listInstitutions(): Promise<Institution[]> {
  try {
    const q = query(collection(db, 'institutions'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Institution));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'institutions');
  }
}

export async function createInstitution(data: {
  name: string;
  domain?: string;
  city?: string;
  country?: string;
  verified: boolean;
  createdBy: string;
}): Promise<string> {
  try {
    const refDoc = doc(collection(db, 'institutions'));
    await setDoc(refDoc, {
      name: data.name,
      domain: data.domain || '',
      city: data.city || '',
      country: data.country || '',
      verified: data.verified,
      createdBy: data.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refDoc.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'institutions');
  }
}

export async function verifyInstitution(institutionId: string, verified: boolean) {
  try {
    await updateDoc(doc(db, 'institutions', institutionId), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `institutions/${institutionId}`);
  }
}

export async function listDepartments(): Promise<Department[]> {
  try {
    const q = query(collection(db, 'departments'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Department));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'departments');
  }
}

export async function createDepartment(data: {
  institutionId: string;
  name: string;
  code?: string;
  headName?: string;
  description?: string;
}) {
  try {
    const refDoc = doc(collection(db, 'departments'));
    await setDoc(refDoc, {
      institutionId: data.institutionId,
      name: data.name,
      code: data.code || '',
      headName: data.headName || '',
      description: data.description || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refDoc.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'departments');
  }
}

// --- Multi-Tenant Institution Memberships ---
export async function listMyMemberships(uid: string): Promise<InstitutionMembership[]> {
  try {
    const q = query(collection(db, 'memberships'), where('uid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as InstitutionMembership));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'memberships');
  }
}

export async function listInstitutionMemberships(institutionId: string): Promise<InstitutionMembership[]> {
  try {
    const q = query(
      collection(db, 'memberships'),
      where('institutionId', '==', institutionId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as InstitutionMembership));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'memberships');
  }
}

export async function upsertInstitutionMembership(params: {
  uid: string;
  displayName: string;
  institutionId: string;
  institutionName: string;
  departmentId?: string;
  departmentName?: string;
  scopedRole: ScopedRole;
  status?: 'active' | 'pending';
}): Promise<string> {
  const membershipId = `${params.institutionId}_${params.uid}`;
  const defaultStatus =
    params.status ??
    (params.scopedRole === 'student' || params.scopedRole === 'developer' ? 'active' : 'pending');
  try {
    const memRef = doc(db, 'memberships', membershipId);
    await setDoc(memRef, {
      uid: params.uid,
      displayName: params.displayName.slice(0, 120),
      institutionId: params.institutionId,
      institutionName: params.institutionName.slice(0, 160),
      departmentId: (params.departmentId || '').slice(0, 128),
      departmentName: (params.departmentName || '').slice(0, 120),
      scopedRole: params.scopedRole,
      status: defaultStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return membershipId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `memberships/${membershipId}`);
  }
}

export async function updateInstitutionMembershipStatus(params: {
  membershipId: string;
  status: 'active' | 'pending' | 'revoked';
  scopedRole?: ScopedRole;
  verifierUid: string;
}) {
  try {
    const patch: Record<string, unknown> = {
      status: params.status,
      verifiedBy: params.verifierUid,
      updatedAt: serverTimestamp(),
    };
    if (params.scopedRole) patch.scopedRole = params.scopedRole;
    await updateDoc(doc(db, 'memberships', params.membershipId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `memberships/${params.membershipId}`);
  }
}

function buildPublicProjectIndexPayload(projectId: string, project: {
  title: string;
  shortDescription: string;
  category: string;
  stage: ProjectStage;
  ownerId: string;
  ownerName: string;
  institutionName?: string;
  techStack: string[];
  requiredSkills: string[];
  imageUrl?: string;
  progressPercent: number;
  bookmarkCount: number;
}) {
  const entry: Record<string, unknown> = {
    projectId,
    title: project.title.slice(0, 160),
    shortDescription: project.shortDescription.slice(0, 400),
    category: project.category.slice(0, 80),
    stage: project.stage,
    visibility: 'public',
    approvalStatus: 'approved',
    ownerId: project.ownerId,
    ownerName: project.ownerName.slice(0, 120),
    techStack: (project.techStack || []).slice(0, 15),
    requiredSkills: (project.requiredSkills || []).slice(0, 15),
    progressPercent: Math.round(project.progressPercent ?? 0),
    bookmarkCount: Math.round(project.bookmarkCount ?? 0),
    updatedAt: serverTimestamp(),
  };
  if (project.institutionName) entry.institutionName = project.institutionName.slice(0, 160);
  if (project.imageUrl) entry.imageUrl = project.imageUrl.slice(0, 500);
  return entry;
}

// --- Projects ---
export async function createProject(params: {
  title: string;
  shortDescription: string;
  detailedDescription: string;
  category: string;
  stage: ProjectStage;
  visibility: ProjectVisibility;
  ownerId: string;
  ownerName: string;
  ownerSkills?: string[];
  institutionId?: string;
  institutionName?: string;
  departmentId?: string;
  departmentName?: string;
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
  autoApprove?: boolean;
}): Promise<string> {
  try {
    const projectRef = doc(collection(db, 'projects'));
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      title: params.title.slice(0, 160),
      shortDescription: params.shortDescription.slice(0, 400),
      detailedDescription: params.detailedDescription.slice(0, 6000),
      category: params.category.slice(0, 80),
      stage: params.stage,
      visibility: params.visibility,
      approvalStatus: params.autoApprove ? 'approved' : 'pending',
      ownerId: params.ownerId,
      ownerName: params.ownerName.slice(0, 120),
      memberIds: [params.ownerId],
      techStack: params.techStack.slice(0, 15),
      requiredSkills: params.requiredSkills.slice(0, 15),
      progressPercent: 10,
      bookmarkCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.institutionId) payload.institutionId = params.institutionId;
    if (params.institutionName) payload.institutionName = params.institutionName;
    if (params.departmentId) payload.departmentId = params.departmentId;
    if (params.departmentName) payload.departmentName = params.departmentName;
    if (params.objectives) payload.objectives = params.objectives.slice(0, 2000);
    if (params.expectedOutcomes) payload.expectedOutcomes = params.expectedOutcomes.slice(0, 2000);
    if (params.imageUrl) payload.imageUrl = params.imageUrl.slice(0, 500);
    if (params.repoUrl) payload.repoUrl = params.repoUrl.slice(0, 300);
    if (params.liveUrl) payload.liveUrl = params.liveUrl.slice(0, 300);
    if (params.pitchProblem) payload.pitchProblem = params.pitchProblem.slice(0, 2000);
    if (params.pitchSolution) payload.pitchSolution = params.pitchSolution.slice(0, 2000);
    if (params.pitchMarket) payload.pitchMarket = params.pitchMarket.slice(0, 2000);
    if (params.pitchBusinessModel) payload.pitchBusinessModel = params.pitchBusinessModel.slice(0, 2000);
    if (params.pitchRoadmap) payload.pitchRoadmap = params.pitchRoadmap.slice(0, 2000);
    if (params.startDate) payload.startDate = params.startDate;
    if (params.targetDate) payload.targetDate = params.targetDate;

    batch.set(projectRef, payload);
    batch.set(doc(db, 'projects', projectRef.id, 'members', params.ownerId), {
      uid: params.ownerId,
      displayName: params.ownerName.slice(0, 120),
      memberRole: 'owner',
      skills: (params.ownerSkills || []).slice(0, 15),
      permissions: OWNER_PERMISSIONS,
      joinedAt: serverTimestamp(),
    });
    if (params.visibility === 'public' && params.autoApprove) {
      batch.set(
        doc(db, 'publicProjectIndex', projectRef.id),
        buildPublicProjectIndexPayload(projectRef.id, {
          title: params.title,
          shortDescription: params.shortDescription,
          category: params.category,
          stage: params.stage,
          ownerId: params.ownerId,
          ownerName: params.ownerName,
          institutionName: params.institutionName,
          techStack: params.techStack,
          requiredSkills: params.requiredSkills,
          imageUrl: params.imageUrl,
          progressPercent: 10,
          bookmarkCount: 0,
        })
      );
    }
    await batch.commit();
    return projectRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'projects');
  }
}

export async function getProjectById(projectId: string): Promise<Project | null> {
  try {
    const snap = await getDoc(doc(db, 'projects', projectId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Project;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `projects/${projectId}`);
  }
}

export async function updateProject(projectId: string, patch: Partial<Project>) {
  try {
    const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const allowed = [
      'title',
      'shortDescription',
      'detailedDescription',
      'category',
      'stage',
      'visibility',
      'mentorId',
      'mentorName',
      'techStack',
      'requiredSkills',
      'objectives',
      'expectedOutcomes',
      'imageUrl',
      'repoUrl',
      'liveUrl',
      'pitchProblem',
      'pitchSolution',
      'pitchMarket',
      'pitchBusinessModel',
      'pitchRoadmap',
      'startDate',
      'targetDate',
      'progressPercent',
      'sharedInvestorIds',
    ] as const;
    for (const k of allowed) {
      if (patch[k] !== undefined) safe[k] = patch[k];
    }
    const projRef = doc(db, 'projects', projectId);
    const snap = await getDoc(projRef);
    if (!snap.exists()) {
      await updateDoc(projRef, safe);
      return;
    }
    const merged = { ...(snap.data() as Project), ...patch };
    const batch = writeBatch(db);
    batch.update(projRef, safe);
    const indexRef = doc(db, 'publicProjectIndex', projectId);
    if (merged.visibility === 'public' && merged.approvalStatus === 'approved') {
      batch.set(indexRef, buildPublicProjectIndexPayload(projectId, merged));
    } else if (snap.data().visibility === 'public' && snap.data().approvalStatus === 'approved') {
      batch.delete(indexRef);
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}`);
  }
}

export async function reviewProjectApproval(params: {
  projectId: string;
  approvalStatus: ProjectApprovalStatus;
  mentorId?: string;
  mentorName?: string;
}) {
  try {
    const patch: Record<string, unknown> = {
      approvalStatus: params.approvalStatus,
      updatedAt: serverTimestamp(),
    };
    if (params.mentorId !== undefined) patch.mentorId = params.mentorId;
    if (params.mentorName !== undefined) patch.mentorName = params.mentorName;
    const projRef = doc(db, 'projects', params.projectId);
    const snap = await getDoc(projRef);
    const batch = writeBatch(db);
    batch.update(projRef, patch);
    if (snap.exists()) {
      const merged = { ...(snap.data() as Project), ...patch } as Project;
      const indexRef = doc(db, 'publicProjectIndex', params.projectId);
      if (merged.visibility === 'public' && params.approvalStatus === 'approved') {
        batch.set(indexRef, buildPublicProjectIndexPayload(params.projectId, merged));
      } else if (snap.data().visibility === 'public' && snap.data().approvalStatus === 'approved') {
        batch.delete(indexRef);
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${params.projectId}`);
  }
}

export async function deleteProject(projectId: string) {
  try {
    const indexRef = doc(db, 'publicProjectIndex', projectId);
    const indexSnap = await getDoc(indexRef);
    const batch = writeBatch(db);
    if (indexSnap.exists()) {
      batch.delete(indexRef);
    }
    batch.delete(doc(db, 'projects', projectId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
  }
}

export async function listPublicProjectIndex(
  max = 24,
  category?: string,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<{ items: PublicProjectIndexEntry[]; lastDoc: QueryDocumentSnapshot<DocumentData> | null }> {
  try {
    const constraints = [
      where('visibility', '==', 'public'),
      where('approvalStatus', '==', 'approved'),
      ...(category && category !== 'All' ? [where('category', '==', category)] : []),
      orderBy('updatedAt', 'desc'),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(max),
    ];
    const q = query(collection(db, 'publicProjectIndex'), ...constraints);
    const snap = await getDocs(q);
    return {
      items: snap.docs.map((d) => ({ id: d.id, ...d.data() } as PublicProjectIndexEntry)),
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'publicProjectIndex');
  }
}

export async function listMyMemberProjects(uid: string): Promise<Project[]> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('memberIds', 'array-contains', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function listPublicApprovedProjects(max = 30): Promise<Project[]> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('visibility', '==', 'public'),
      where('approvalStatus', '==', 'approved'),
      orderBy('updatedAt', 'desc'),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function listMentoredProjects(mentorUid: string): Promise<Project[]> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('mentorId', '==', mentorUid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function listAllProjectsForGovernance(max = 50): Promise<Project[]> {
  try {
    const q = query(collection(db, 'projects'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function listSharedInvestorProjects(investorUid: string): Promise<Project[]> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('visibility', '==', 'selected_investors'),
      where('sharedInvestorIds', 'array-contains', investorUid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

// --- Subcollections: Members, Tasks, Milestones, Files, Discussions, Submissions, Evaluations ---
export async function listProjectMembers(projectId: string): Promise<ProjectMember[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'members'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectMember));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/members`);
  }
}

export async function updateProjectMemberPermissions(
  projectId: string,
  memberUid: string,
  permissions: ProjectPermissions
) {
  try {
    await updateDoc(doc(db, 'projects', projectId, 'members', memberUid), {
      permissions,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}/members/${memberUid}`);
  }
}

export async function listProjectTasks(projectId: string): Promise<ProjectTask[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'tasks'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectTask));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/tasks`);
  }
}

export async function createProjectTask(
  projectId: string,
  data: {
    title: string;
    description?: string;
    status: ProjectTask['status'];
    priority: ProjectTask['priority'];
    assigneeId?: string;
    assigneeName?: string;
    dueDate?: string;
    createdBy: string;
  }
): Promise<string> {
  try {
    const refDoc = doc(collection(db, 'projects', projectId, 'tasks'));
    await setDoc(refDoc, {
      projectId,
      title: data.title,
      description: data.description || '',
      status: data.status,
      priority: data.priority,
      assigneeId: data.assigneeId || '',
      assigneeName: data.assigneeName || '',
      dueDate: data.dueDate || '',
      createdBy: data.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refDoc.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${projectId}/tasks`);
  }
}

export async function updateProjectTask(
  projectId: string,
  taskId: string,
  patch: Partial<ProjectTask>
) {
  try {
    const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
    for (const k of ['title', 'description', 'status', 'priority', 'assigneeId', 'assigneeName', 'dueDate'] as const) {
      if (patch[k] !== undefined) safe[k] = patch[k];
    }
    await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), safe);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}/tasks/${taskId}`);
  }
}

export async function deleteProjectTask(projectId: string, taskId: string) {
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'tasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}/tasks/${taskId}`);
  }
}

export async function listMilestones(projectId: string): Promise<Milestone[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'milestones'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Milestone));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/milestones`);
  }
}

export async function createMilestone(
  projectId: string,
  data: {
    title: string;
    description?: string;
    dueDate: string;
    status: Milestone['status'];
    createdBy: string;
  }
) {
  try {
    const refDoc = doc(collection(db, 'projects', projectId, 'milestones'));
    await setDoc(refDoc, {
      projectId,
      title: data.title,
      description: data.description || '',
      dueDate: data.dueDate,
      status: data.status,
      createdBy: data.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refDoc.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${projectId}/milestones`);
  }
}

export async function updateMilestoneStatus(
  projectId: string,
  milestoneId: string,
  status: Milestone['status']
) {
  try {
    await updateDoc(doc(db, 'projects', projectId, 'milestones', milestoneId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}/milestones/${milestoneId}`);
  }
}

export async function listProjectFiles(projectId: string): Promise<ProjectFile[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'files'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectFile));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/files`);
  }
}

export async function uploadProjectFile(params: {
  projectId: string;
  file: File;
  uploadedBy: string;
  uploadedByName: string;
}): Promise<ProjectFile> {
  if (params.file.size > 15 * 1024 * 1024) {
    throw new Error('File exceeds 15 MB upload limit.');
  }
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `projects/${params.projectId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, params.file);
  const downloadUrl = await getDownloadURL(storageRef);

  try {
    const fileDoc = doc(collection(db, 'projects', params.projectId, 'files'));
    await setDoc(fileDoc, {
      projectId: params.projectId,
      name: params.file.name.slice(0, 200),
      fileType: (params.file.type || 'application/octet-stream').slice(0, 120),
      sizeBytes: params.file.size,
      storagePath,
      downloadUrl,
      uploadedBy: params.uploadedBy,
      uploadedByName: params.uploadedByName.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    return {
      id: fileDoc.id,
      projectId: params.projectId,
      name: params.file.name,
      fileType: params.file.type || 'application/octet-stream',
      sizeBytes: params.file.size,
      storagePath,
      downloadUrl,
      uploadedBy: params.uploadedBy,
      uploadedByName: params.uploadedByName,
      createdAt: new Date(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${params.projectId}/files`);
  }
}

export async function registerExternalProjectFile(params: {
  projectId: string;
  name: string;
  downloadUrl: string;
  fileType: string;
  uploadedBy: string;
  uploadedByName: string;
}) {
  try {
    const fileDoc = doc(collection(db, 'projects', params.projectId, 'files'));
    await setDoc(fileDoc, {
      projectId: params.projectId,
      name: params.name.slice(0, 200),
      fileType: params.fileType.slice(0, 120),
      sizeBytes: 0,
      downloadUrl: params.downloadUrl.slice(0, 1000),
      uploadedBy: params.uploadedBy,
      uploadedByName: params.uploadedByName.slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${params.projectId}/files`);
  }
}

export async function listDiscussions(projectId: string): Promise<ProjectDiscussion[]> {
  try {
    const q = query(
      collection(db, 'projects', projectId, 'discussions'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectDiscussion));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/discussions`);
  }
}

export async function postDiscussion(params: {
  projectId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
}) {
  try {
    const refDoc = doc(collection(db, 'projects', params.projectId, 'discussions'));
    await setDoc(refDoc, {
      projectId: params.projectId,
      authorId: params.authorId,
      authorName: params.authorName.slice(0, 120),
      authorRole: params.authorRole,
      body: params.body.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${params.projectId}/discussions`);
  }
}

export async function listSubmissions(projectId: string): Promise<Submission[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'submissions'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Submission));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/submissions`);
  }
}

export async function submitProjectForEvaluation(params: {
  projectId: string;
  submittedBy: string;
  submittedByName: string;
  summary: string;
  deliverableUrl?: string;
}) {
  try {
    const existingPending = await getDocs(
      query(
        collection(db, 'projects', params.projectId, 'submissions'),
        where('status', '==', 'submitted'),
        limit(1)
      )
    );
    if (!existingPending.empty) {
      throw new Error('An active evaluation submission is already awaiting faculty review.');
    }
    const batch = writeBatch(db);
    const subRef = doc(collection(db, 'projects', params.projectId, 'submissions'));
    batch.set(subRef, {
      projectId: params.projectId,
      submittedBy: params.submittedBy,
      submittedByName: params.submittedByName.slice(0, 120),
      summary: params.summary.slice(0, 3000),
      deliverableUrl: (params.deliverableUrl || '').slice(0, 400),
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'projects', params.projectId), {
      stage: 'Under Review',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return subRef.id;
  } catch (err) {
    if (err instanceof Error && err.message.includes('already awaiting faculty review')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, `projects/${params.projectId}/submissions`);
  }
}

export async function listEvaluations(projectId: string): Promise<Evaluation[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'evaluations'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Evaluation));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `projects/${projectId}/evaluations`);
  }
}

export async function submitEvaluation(params: {
  projectId: string;
  projectOwnerId: string;
  projectTitle: string;
  submissionId?: string;
  evaluatorId: string;
  evaluatorName: string;
  grade: string;
  score: number;
  feedback: string;
  recommendation?: string;
}) {
  try {
    const batch = writeBatch(db);
    const evalRef = doc(collection(db, 'projects', params.projectId, 'evaluations'));
    batch.set(evalRef, {
      projectId: params.projectId,
      submissionId: params.submissionId || '',
      evaluatorId: params.evaluatorId,
      evaluatorName: params.evaluatorName.slice(0, 120),
      grade: params.grade.slice(0, 20),
      score: Math.round(params.score),
      feedback: params.feedback.slice(0, 3000),
      recommendation: (params.recommendation || '').slice(0, 1000),
      createdAt: serverTimestamp(),
    });
    if (params.submissionId) {
      batch.update(doc(db, 'projects', params.projectId, 'submissions', params.submissionId), {
        status: 'evaluated',
        updatedAt: serverTimestamp(),
      });
    }
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      recipientUid: params.projectOwnerId,
      actorUid: params.evaluatorId,
      title: `Project Evaluated: ${params.projectTitle}`,
      body: `${params.evaluatorName} graded your submission (${params.grade}, ${params.score}/100).`,
      type: 'evaluation',
      linkPath: `/projects/${params.projectId}`,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${params.projectId}/evaluations`);
  }
}

// --- Collaboration Requests & Teams ---
export async function listMyTeams(uid: string): Promise<Team[]> {
  try {
    const q = query(collection(db, 'teams'), where('memberIds', 'array-contains', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Team));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'teams');
  }
}

export async function createTeam(params: {
  name: string;
  projectId: string;
  projectTitle: string;
  ownerId: string;
  memberIds: string[];
  description?: string;
}) {
  try {
    const refDoc = doc(collection(db, 'teams'));
    await setDoc(refDoc, {
      name: params.name.slice(0, 120),
      projectId: params.projectId,
      projectTitle: params.projectTitle.slice(0, 160),
      ownerId: params.ownerId,
      memberIds: Array.from(new Set([params.ownerId, ...params.memberIds])).slice(0, 15),
      description: (params.description || '').slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refDoc.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'teams');
  }
}

export async function sendCollaborationRequest(params: {
  projectId: string;
  projectTitle: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  type: 'invite' | 'join_request';
  message?: string;
}) {
  const deterministicId =
    params.type === 'invite'
      ? `${params.projectId}_${params.toUid}`
      : `${params.projectId}_${params.fromUid}_join`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'collaborationRequests', deterministicId), {
      projectId: params.projectId,
      projectTitle: params.projectTitle.slice(0, 160),
      fromUid: params.fromUid,
      fromName: params.fromName.slice(0, 120),
      toUid: params.toUid,
      toName: params.toName.slice(0, 120),
      type: params.type,
      message: (params.message || '').slice(0, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      recipientUid: params.toUid,
      actorUid: params.fromUid,
      title: params.type === 'invite' ? 'Team Invitation' : 'Project Join Request',
      body: `${params.fromName} ${params.type === 'invite' ? 'invited you to collaborate on' : 'requested to join'} ${params.projectTitle}.`,
      type: 'invite',
      linkPath: '/teams',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'collaborationRequests');
  }
}

export async function listMyCollaborationRequests(uid: string): Promise<{
  incoming: CollaborationRequest[];
  outgoing: CollaborationRequest[];
}> {
  try {
    const [inSnap, outSnap] = await Promise.all([
      getDocs(query(collection(db, 'collaborationRequests'), where('toUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'collaborationRequests'), where('fromUid', '==', uid), limit(30))),
    ]);
    return {
      incoming: inSnap.docs.map((d) => ({ id: d.id, ...d.data() } as CollaborationRequest)),
      outgoing: outSnap.docs.map((d) => ({ id: d.id, ...d.data() } as CollaborationRequest)),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'collaborationRequests');
  }
}

export async function respondToCollaborationRequest(params: {
  request: CollaborationRequest;
  decision: 'accepted' | 'declined';
  responderProfile: UserProfile;
}) {
  const { request, decision, responderProfile } = params;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'collaborationRequests', request.id);
    batch.update(reqRef, {
      status: decision,
      updatedAt: serverTimestamp(),
    });

    if (decision === 'accepted' && request.type === 'invite') {
      const projSnap = await getDoc(doc(db, 'projects', request.projectId));
      if (projSnap.exists()) {
        const proj = projSnap.data() as Project;
        const nextMembers = Array.from(new Set([...(proj.memberIds || []), responderProfile.uid])).slice(0, 15);
        batch.update(doc(db, 'projects', request.projectId), {
          memberIds: nextMembers,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'projects', request.projectId, 'members', responderProfile.uid), {
          uid: responderProfile.uid,
          displayName: responderProfile.displayName,
          memberRole: 'contributor',
          skills: (responderProfile.skills || []).slice(0, 15),
          permissions: CONTRIBUTOR_PERMISSIONS,
          joinedAt: serverTimestamp(),
        });
      }
    }

    if (decision === 'accepted' && request.type === 'join_request') {
      const projSnap = await getDoc(doc(db, 'projects', request.projectId));
      if (projSnap.exists()) {
        const proj = projSnap.data() as Project;
        const nextMembers = Array.from(new Set([...(proj.memberIds || []), request.fromUid])).slice(0, 15);
        batch.update(doc(db, 'projects', request.projectId), {
          memberIds: nextMembers,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'projects', request.projectId, 'members', request.fromUid), {
          uid: request.fromUid,
          displayName: request.fromName,
          memberRole: 'contributor',
          skills: [],
          permissions: CONTRIBUTOR_PERMISSIONS,
          joinedAt: serverTimestamp(),
        });
      }
    }

    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      recipientUid: request.fromUid,
      actorUid: responderProfile.uid,
      title: `Collaboration Request ${decision === 'accepted' ? 'Accepted' : 'Declined'}`,
      body: `${responderProfile.displayName} ${decision} the request for ${request.projectTitle}.`,
      type: 'invite',
      linkPath: `/projects/${request.projectId}`,
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `collaborationRequests/${request.id}`);
  }
}

// --- Real-Time Messaging ---
export function subscribeConversations(
  uid: string,
  onData: (items: Conversation[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'conversations'),
    where('participantIds', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation)));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'conversations');
    }
  );
}

export function subscribeMessages(
  conversationId: string,
  onData: (items: ChatMessage[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage)));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, `conversations/${conversationId}/messages`);
    }
  );
}

export async function createOrGetDirectConversation(params: {
  me: UserProfile;
  other: { uid: string; displayName: string };
  projectId?: string;
  customTitle?: string;
}): Promise<string> {
  const sorted = [params.me.uid, params.other.uid].sort();
  const convId = params.projectId
    ? `proj_${params.projectId}_${sorted.join('_')}`
    : `dm_${sorted.join('_')}`;
  try {
    const convRef = doc(db, 'conversations', convId);
    const snap = await getDoc(convRef);
    if (snap.exists()) return convId;
    await setDoc(convRef, {
      type: params.projectId ? 'project' : 'direct',
      title: params.customTitle || `${params.me.displayName} & ${params.other.displayName}`,
      projectId: params.projectId || '',
      participantIds: sorted,
      participantNames: {
        [params.me.uid]: params.me.displayName,
        [params.other.uid]: params.other.displayName,
      },
      lastMessage: '',
      lastSenderId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return convId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}`);
  }
}

export async function sendChatMessage(params: {
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
}) {
  try {
    const batch = writeBatch(db);
    const msgRef = doc(collection(db, 'conversations', params.conversationId, 'messages'));
    batch.set(msgRef, {
      conversationId: params.conversationId,
      senderId: params.senderId,
      senderName: params.senderName.slice(0, 120),
      body: params.body.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'conversations', params.conversationId), {
      lastMessage: params.body.slice(0, 200),
      lastSenderId: params.senderId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${params.conversationId}/messages`);
  }
}

// --- Notifications ---
export function subscribeNotifications(
  uid: string,
  onData: (items: AppNotification[]) => void
) {
  const q = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export async function markNotificationRead(notificationId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// --- Investor Interests & Meetings ---
export async function listMyInvestorInterests(investorUid: string): Promise<InvestorInterest[]> {
  try {
    const q = query(
      collection(db, 'investorInterests'),
      where('investorUid', '==', investorUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as InvestorInterest));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'investorInterests');
  }
}

export async function upsertInvestorInterest(params: {
  project: Project;
  investor: UserProfile;
  bookmarked: boolean;
  interestStatus: InvestorInterest['interestStatus'];
  notes?: string;
}) {
  const docId = `${params.project.id}_${params.investor.uid}`;
  try {
    const refDoc = doc(db, 'investorInterests', docId);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        projectId: params.project.id,
        projectTitle: params.project.title.slice(0, 160),
        projectOwnerId: params.project.ownerId,
        investorUid: params.investor.uid,
        investorName: params.investor.displayName.slice(0, 120),
        investorFirm: (params.investor.firmName || 'Independent Investor').slice(0, 160),
        bookmarked: params.bookmarked,
        interestStatus: params.interestStatus,
        notes: (params.notes || '').slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (params.interestStatus !== 'watching') {
        await addDoc(collection(db, 'notifications'), {
          recipientUid: params.project.ownerId,
          actorUid: params.investor.uid,
          title: 'Investor Interest Signal',
          body: `${params.investor.displayName} expressed interest in ${params.project.title}.`,
          type: 'system',
          linkPath: `/projects/${params.project.id}`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    } else {
      await updateDoc(refDoc, {
        bookmarked: params.bookmarked,
        interestStatus: params.interestStatus,
        notes: (params.notes || '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `investorInterests/${docId}`);
  }
}

export async function listMyMeetings(uid: string): Promise<Meeting[]> {
  try {
    const [reqSnap, recSnap] = await Promise.all([
      getDocs(query(collection(db, 'meetings'), where('requesterUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'meetings'), where('recipientUid', '==', uid), limit(30))),
    ]);
    const map = new Map<string, Meeting>();
    for (const d of reqSnap.docs) map.set(d.id, { id: d.id, ...d.data() } as Meeting);
    for (const d of recSnap.docs) map.set(d.id, { id: d.id, ...d.data() } as Meeting);
    return Array.from(map.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'meetings');
  }
}

export async function requestMeeting(params: {
  projectId: string;
  projectTitle: string;
  requesterUid: string;
  requesterName: string;
  requesterRole: string;
  recipientUid: string;
  recipientName: string;
  proposedDate: string;
  agenda: string;
}) {
  try {
    const batch = writeBatch(db);
    const refDoc = doc(collection(db, 'meetings'));
    batch.set(refDoc, {
      projectId: params.projectId,
      projectTitle: params.projectTitle.slice(0, 160),
      requesterUid: params.requesterUid,
      requesterName: params.requesterName.slice(0, 120),
      requesterRole: params.requesterRole,
      recipientUid: params.recipientUid,
      recipientName: params.recipientName.slice(0, 120),
      proposedDate: params.proposedDate.slice(0, 64),
      agenda: params.agenda.slice(0, 1000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      recipientUid: params.recipientUid,
      actorUid: params.requesterUid,
      title: `Meeting Request: ${params.projectTitle}`,
      body: `${params.requesterName} proposed a meeting on ${params.proposedDate}.`,
      type: 'meeting',
      linkPath: '/messages',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'meetings');
  }
}

export async function respondToMeeting(params: {
  meeting: Meeting;
  decision: 'accepted' | 'declined';
  meetingLink?: string;
}) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'meetings', params.meeting.id), {
      status: params.decision,
      meetingLink: (params.meetingLink || '').slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      recipientUid: params.meeting.requesterUid,
      actorUid: auth.currentUser?.uid || params.meeting.recipientUid,
      title: `Meeting ${params.decision === 'accepted' ? 'Confirmed' : 'Declined'}`,
      body: `${params.meeting.recipientName} ${params.decision} your meeting for ${params.meeting.projectTitle}.`,
      type: 'meeting',
      linkPath: '/messages',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `meetings/${params.meeting.id}`);
  }
}

// --- Announcements, Reports, Audit Logs ---
export async function listAnnouncements(): Promise<Announcement[]> {
  try {
    const q = query(collection(db, 'announcements'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Announcement));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'announcements');
  }
}

export async function createAnnouncement(params: {
  title: string;
  body: string;
  scope: Announcement['scope'];
  institutionId?: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
}) {
  try {
    const refDoc = doc(collection(db, 'announcements'));
    await setDoc(refDoc, {
      title: params.title.slice(0, 160),
      body: params.body.slice(0, 2000),
      scope: params.scope,
      institutionId: params.institutionId || '',
      authorUid: params.authorUid,
      authorName: params.authorName.slice(0, 120),
      authorRole: params.authorRole,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'announcements');
  }
}

export async function listReports(): Promise<ModerationReport[]> {
  try {
    const q = query(collection(db, 'reports'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ModerationReport));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reports');
  }
}

export async function createReport(params: {
  targetType: 'project' | 'user';
  targetId: string;
  targetTitle: string;
  reporterUid: string;
  reason: string;
}) {
  try {
    const refDoc = doc(collection(db, 'reports'));
    await setDoc(refDoc, {
      targetType: params.targetType,
      targetId: params.targetId,
      targetTitle: params.targetTitle.slice(0, 160),
      reporterUid: params.reporterUid,
      reason: params.reason.slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'reports');
  }
}

export async function resolveReport(reportId: string, status: 'reviewed' | 'resolved', notes: string) {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      resolutionNotes: notes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

// Explicit admin-triggered catalog initialization (never auto-runs on mount)
export async function seedInitialEcosystem(adminProfile: UserProfile): Promise<void> {
  try {
    const batch = writeBatch(db);

    const instRef = doc(db, 'institutions', 'inst_stanford_innovation');
    batch.set(instRef, {
      name: 'Pacific Institute of Technology & Innovation',
      domain: 'pacifictech.edu',
      city: 'San Francisco',
      country: 'United States',
      verified: true,
      createdBy: adminProfile.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const dept1Ref = doc(db, 'departments', 'dept_ai_systems');
    batch.set(dept1Ref, {
      institutionId: instRef.id,
      name: 'Autonomous Systems & Applied AI',
      code: 'CS-AI',
      headName: 'Dr. Elena Rostova',
      description: 'Applied machine learning, robotics, and energy optimization research.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const dept2Ref = doc(db, 'departments', 'dept_biomed_eng');
    batch.set(dept2Ref, {
      institutionId: instRef.id,
      name: 'Biomedical Engineering & Diagnostics',
      code: 'BIO-ENG',
      headName: 'Prof. Marcus Vance',
      description: 'Wearable telemetry, point-of-care diagnostics, and medical devices.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const showcaseSeeds = [
      {
        id: 'proj_nexusgrid_microgrid',
        title: 'NexusGrid AI Microgrid Controller',
        shortDescription:
          'Edge-intelligent load balancing hardware and cloud telemetry engine cutting campus peak grid waste by 34%.',
        detailedDescription:
          'NexusGrid combines an ARM Cortex-M7 edge controller with predictive solar and battery dispatch models so university campuses and micro-utilities stabilize renewable loads autonomously.',
        category: 'CleanTech & Energy',
        stage: 'In Progress' as ProjectStage,
        imageUrl: '/src/assets/images/project_neural_grid_1797519720143.jpg',
        techStack: ['Rust', 'TypeScript', 'React', 'TensorFlow Lite', 'MQTT'],
        requiredSkills: ['Embedded Systems', 'Power Electronics', 'ML Forecasting'],
        pitchProblem: 'Campus microgrids lose up to 34% of solar generation during rapid cloud-cover transients due to reactive legacy inverters.',
        pitchSolution: 'Sub-50ms edge inference forecasting paired with modular solid-state load routing across battery banks.',
        pitchMarket: '$18.4B global campus and commercial microgrid automation market growing at 14.2% CAGR.',
        pitchBusinessModel: 'Hardware controller unit license plus annual SaaS fleet optimization subscription.',
        pitchRoadmap: 'Q1: UL Hardware Certification · Q2: 3 Campus Pilots · Q4: Commercial Utility Rollout.',
        progressPercent: 72,
      },
      {
        id: 'proj_medisense_biosensor',
        title: 'MediSense Continuous Optical Biosensor',
        shortDescription:
          'Non-invasive wearable multi-wavelength photoplethysmography sensor for early atrial and hypoxia alerts.',
        detailedDescription:
          'MediSense integrates a dual-band optical front-end with clinical-grade motion artifact cancellation to stream continuous SpO2 and HRV telemetry to hospital triage dashboards.',
        category: 'HealthTech & BioMed',
        stage: 'Under Review' as ProjectStage,
        imageUrl: '/src/assets/images/project_bio_sensor_1797519719460.jpg',
        techStack: ['C++', 'Python', 'React', 'Firebase', 'BLE 5.3'],
        requiredSkills: ['Signal Processing', 'Biomedical Optics', 'Mobile BLE'],
        pitchProblem: 'Outpatient post-surgical monitoring lacks continuous clinical-grade pulse and perfusion telemetry outside ICU beds.',
        pitchSolution: 'Wearable ring-and-wrist optical array with real-time motion-compensated signal filtering.',
        pitchMarket: '$11.2B remote patient monitoring device segment across outpatient surgical clinics.',
        pitchBusinessModel: 'B2B hospital kit leasing with per-patient monthly monitoring telemetry fees.',
        pitchRoadmap: 'Q1: IRB Clinical Validation · Q2: FDA 510(k) Pre-Sub · Q4: Regional Health System Pilot.',
        progressPercent: 85,
      },
      {
        id: 'proj_agriswarm_drone',
        title: 'AgriVision Multispectral Autonomous Drone',
        shortDescription:
          'Autonomous carbon-fiber hexacopter running onboard crop stress segmentation across 400-acre farms.',
        detailedDescription:
          'AgriVision captures synchronized 5-band multispectral imagery and executes onboard NDVI anomaly detection to pinpoint nitrogen deficiency and irrigation leaks before yield loss.',
        category: 'Robotics & AgriTech',
        stage: 'Completed' as ProjectStage,
        imageUrl: '/src/assets/images/project_agri_drone_1797519720384.jpg',
        techStack: ['ROS2', 'Python', 'PyTorch', 'TypeScript', 'PX4'],
        requiredSkills: ['Computer Vision', 'Flight Control', 'GIS Mapping'],
        pitchProblem: 'Commercial farms over-apply 22% of nitrogen fertilizer due to delayed satellite revisit cycles and cloud obstruction.',
        pitchSolution: 'Automated RTK-guided drone sorties generating actionable variable-rate prescription maps within 15 minutes of landing.',
        pitchMarket: '$6.8B precision agriculture robotics and aerial scouting sector.',
        pitchBusinessModel: 'Per-acre seasonal scouting contracts and autonomous hangar hardware subscriptions.',
        pitchRoadmap: 'Q1: Co-op Beta Launch · Q3: Multi-Drone Swarm Sync · Q4: Nationwide Ag-Retail Partnerships.',
        progressPercent: 100,
      },
      {
        id: 'proj_veriledger_audit',
        title: 'VeriLedger Academic Credential & IP Vault',
        shortDescription:
          'Cryptographic timestamping and university IP provenance engine for student research and patent disclosures.',
        detailedDescription:
          'VeriLedger empowers university technology transfer offices and student inventors to anchor milestone artifacts, lab notebooks, and co-author attribution with tamper-evident audit trails.',
        category: 'FinTech & Enterprise',
        stage: 'Planning' as ProjectStage,
        imageUrl: '/src/assets/images/project_fintech_ledger_1797519718156.jpg',
        techStack: ['TypeScript', 'Node.js', 'PostgreSQL', 'React', 'WebCrypto'],
        requiredSkills: ['Applied Cryptography', 'Full-Stack TS', 'Enterprise UX'],
        pitchProblem: 'University tech-transfer offices spend weeks reconciling lab attribution disputes prior to provisional patent filings.',
        pitchSolution: 'Zero-friction Git and lab-notebook webhooks that generate verifiable institutional provenance certificates.',
        pitchMarket: '4,200+ global research universities and corporate R&D incubators.',
        pitchBusinessModel: 'Institutional annual SaaS seat licensing by active research lab count.',
        pitchRoadmap: 'Q1: Tech-Transfer Pilot · Q2: GitHub & Overleaf Integrations · Q3: Multi-Campus Federation.',
        progressPercent: 40,
      },
    ];

    for (const p of showcaseSeeds) {
      const pRef = doc(db, 'projects', p.id);
      batch.set(pRef, {
        title: p.title,
        shortDescription: p.shortDescription,
        detailedDescription: p.detailedDescription,
        category: p.category,
        stage: p.stage,
        visibility: 'public',
        approvalStatus: 'approved',
        ownerId: adminProfile.uid,
        ownerName: adminProfile.displayName,
        institutionId: instRef.id,
        institutionName: 'Pacific Institute of Technology & Innovation',
        departmentId: dept1Ref.id,
        departmentName: 'Autonomous Systems & Applied AI',
        memberIds: [adminProfile.uid],
        techStack: p.techStack,
        requiredSkills: p.requiredSkills,
        objectives: 'Validate engineering architecture, complete milestone deliverables, and prepare investor-ready pitch documentation.',
        expectedOutcomes: 'Working prototype, documented repository, and verified institutional evaluation.',
        imageUrl: p.imageUrl,
        pitchProblem: p.pitchProblem,
        pitchSolution: p.pitchSolution,
        pitchMarket: p.pitchMarket,
        pitchBusinessModel: p.pitchBusinessModel,
        pitchRoadmap: p.pitchRoadmap,
        progressPercent: p.progressPercent,
        bookmarkCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(
        doc(db, 'publicProjectIndex', p.id),
        buildPublicProjectIndexPayload(p.id, {
          title: p.title,
          shortDescription: p.shortDescription,
          category: p.category,
          stage: p.stage,
          ownerId: adminProfile.uid,
          ownerName: adminProfile.displayName,
          institutionName: 'Pacific Institute of Technology & Innovation',
          techStack: p.techStack,
          requiredSkills: p.requiredSkills,
          imageUrl: p.imageUrl,
          progressPercent: p.progressPercent,
          bookmarkCount: 0,
        })
      );
    }

    batch.set(doc(db, 'memberships', `${instRef.id}_${adminProfile.uid}`), {
      uid: adminProfile.uid,
      displayName: adminProfile.displayName,
      institutionId: instRef.id,
      institutionName: 'Pacific Institute of Technology & Innovation',
      departmentId: dept1Ref.id,
      departmentName: 'Autonomous Systems & Applied AI',
      scopedRole: 'institution_admin',
      status: 'active',
      verifiedBy: adminProfile.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const annRef = doc(db, 'announcements', 'ann_spring_demo_day');
    batch.set(annRef, {
      title: 'Spring Innovation Showcase & Investor Demo Day',
      body: 'Approved student and faculty ventures are invited to submit final pitch materials by Friday to qualify for the Pacific Tech Venture Showcase.',
      scope: 'global',
      institutionId: instRef.id,
      authorUid: adminProfile.uid,
      authorName: adminProfile.displayName,
      authorRole: 'admin',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seedInitialEcosystem');
  }
}
