import {
  InstitutionMembership,
  PlatformRole,
  Project,
  ProjectMember,
  ProjectPermissions,
  ScopedRole,
  UserProfile,
} from '../types/models';

export const OWNER_PERMISSIONS: ProjectPermissions = {
  viewDetails: true,
  viewFiles: true,
  editDetails: true,
  manageMembers: true,
  manageTasks: true,
  uploadFiles: true,
  viewProgress: true,
  submitEvaluations: false,
  manageSharing: true,
};

export const CONTRIBUTOR_PERMISSIONS: ProjectPermissions = {
  viewDetails: true,
  viewFiles: true,
  editDetails: false,
  manageMembers: false,
  manageTasks: true,
  uploadFiles: true,
  viewProgress: true,
  submitEvaluations: false,
  manageSharing: false,
};

export const MENTOR_PERMISSIONS: ProjectPermissions = {
  viewDetails: true,
  viewFiles: true,
  editDetails: false,
  manageMembers: false,
  manageTasks: false,
  uploadFiles: false,
  viewProgress: true,
  submitEvaluations: true,
  manageSharing: false,
};

export const READONLY_PERMISSIONS: ProjectPermissions = {
  viewDetails: true,
  viewFiles: false,
  editDetails: false,
  manageMembers: false,
  manageTasks: false,
  uploadFiles: false,
  viewProgress: true,
  submitEvaluations: false,
  manageSharing: false,
};

export const NONE_PERMISSIONS: ProjectPermissions = {
  viewDetails: false,
  viewFiles: false,
  editDetails: false,
  manageMembers: false,
  manageTasks: false,
  uploadFiles: false,
  viewProgress: false,
  submitEvaluations: false,
  manageSharing: false,
};

export function getDefaultPermissionsForMemberRole(
  memberRole: ProjectMember['memberRole']
): ProjectPermissions {
  if (memberRole === 'owner') return { ...OWNER_PERMISSIONS };
  if (memberRole === 'mentor') return { ...MENTOR_PERMISSIONS };
  return { ...CONTRIBUTOR_PERMISSIONS };
}

export function isPlatformAdmin(user: UserProfile | null): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    (user.platformRole as PlatformRole | undefined) === 'platform_admin'
  );
}

export function hasScopedRole(
  user: UserProfile | null,
  role: ScopedRole,
  memberships: InstitutionMembership[] = [],
  institutionId?: string
): boolean {
  if (!user) return false;
  if (isPlatformAdmin(user)) return true;

  if (user.approvalStatus === 'approved' && (user.role as string) === role) {
    if (!institutionId || user.institutionId === institutionId) return true;
  }

  if (user.scopedRoles?.includes(role)) {
    if (!institutionId || user.institutionId === institutionId) return true;
  }

  return memberships.some(
    (m) =>
      m.uid === user.uid &&
      m.status === 'active' &&
      m.scopedRole === role &&
      (!institutionId || m.institutionId === institutionId)
  );
}

export function hasActiveInstitutionAccess(
  user: UserProfile | null,
  institutionId: string | undefined,
  memberships: InstitutionMembership[] = []
): boolean {
  if (!user || !institutionId) return false;
  if (isPlatformAdmin(user)) return true;
  if (user.institutionId === institutionId && user.approvalStatus === 'approved') return true;
  return memberships.some(
    (m) => m.uid === user.uid && m.institutionId === institutionId && m.status === 'active'
  );
}

export function getEffectiveProjectPermissions(params: {
  user: UserProfile | null;
  project: Project;
  memberRecord?: ProjectMember | null;
  memberships?: InstitutionMembership[];
}): ProjectPermissions {
  const { user, project, memberRecord, memberships = [] } = params;
  if (!user) {
    return project.visibility === 'public' && project.approvalStatus === 'approved'
      ? { ...READONLY_PERMISSIONS }
      : { ...NONE_PERMISSIONS };
  }

  if (isPlatformAdmin(user)) {
    return {
      ...OWNER_PERMISSIONS,
      submitEvaluations: true,
    };
  }

  if (project.ownerId === user.uid) {
    return { ...OWNER_PERMISSIONS };
  }

  if (memberRecord?.permissions) {
    return {
      ...getDefaultPermissionsForMemberRole(memberRecord.memberRole),
      ...memberRecord.permissions,
    };
  }

  if (project.mentorId === user.uid) {
    return { ...MENTOR_PERMISSIONS };
  }

  if (project.memberIds?.includes(user.uid)) {
    return { ...CONTRIBUTOR_PERMISSIONS };
  }

  const isFacultyOrTeacher =
    user.approvalStatus === 'approved' && (user.role === 'faculty' || user.role === 'teacher');

  if (isFacultyOrTeacher) {
    return {
      ...READONLY_PERMISSIONS,
      viewFiles: true,
      submitEvaluations: true,
    };
  }

  if (
    project.visibility === 'selected_investors' &&
    project.sharedInvestorIds?.includes(user.uid)
  ) {
    return { ...READONLY_PERMISSIONS };
  }

  if (
    project.visibility === 'institution' &&
    hasActiveInstitutionAccess(user, project.institutionId, memberships)
  ) {
    return { ...READONLY_PERMISSIONS };
  }

  if (project.visibility === 'public' && project.approvalStatus === 'approved') {
    return { ...READONLY_PERMISSIONS };
  }

  return { ...NONE_PERMISSIONS };
}

export function canPerformProjectAction(
  perms: ProjectPermissions,
  action: keyof ProjectPermissions
): boolean {
  return Boolean(perms[action]);
}
