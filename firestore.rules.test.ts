import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: Record<string, { properties: Record<string, unknown> }>;
};

test('Dirty Dozen #1: Self-escalation to admin/faculty/teacher/investor/platform_admin is blocked', () => {
  assert.match(rules, /function isValidUserProfile\(/);
  assert.match(rules, /incoming\(\)\.role == 'student'/);
  assert.match(rules, /incoming\(\)\.platformRole == 'user'/);
  assert.match(rules, /function isBootstrappedAdmin\(/);
});

test('Dirty Dozen #2: Strict field allowlists prevent shadow ghost field injection', () => {
  assert.match(rules, /keys\(\)\.hasOnly\(/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /function isValidPermissionsMap\(p\)/);
});

test('Dirty Dozen #3: Unverified emails are blocked by isVerifiedUser()', () => {
  assert.match(rules, /function isVerifiedUser\(/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
});

test('Dirty Dozen #4: User PII subcollection restricts reads to owner or admin', () => {
  assert.match(rules, /match \/private\/\{docId\}/);
  assert.match(rules, /allow get: if isValidId\(userId\) && isValidId\(docId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
  assert.match(rules, /allow list: if isOwner\(userId\) \|\| isAdmin\(\);/);
});

test('Dirty Dozen #5: Project reads require visibility/membership/tenant/governance scope', () => {
  assert.match(rules, /function canReadProjectData\(proj\)/);
  assert.match(rules, /proj\.visibility == 'public' && proj\.approvalStatus == 'approved'/);
  assert.match(rules, /hasActiveInstitutionMembership\(proj\.institutionId\)/);
});

test('Dirty Dozen #6: Document ID length and pattern enforced via isValidId()', () => {
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /id\.size\(\) >= 1 && id\.size\(\) <= 128/);
});

test('Dirty Dozen #7: Subcollections enforce parent project existence (Master Gate)', () => {
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/projects\/\$\(projectId\)\)/);
});

test('Dirty Dozen #8: Investor access to private/institution projects is blocked', () => {
  assert.match(rules, /proj\.visibility == 'selected_investors' && request\.auth\.uid in proj\.sharedInvestorIds/);
});

test('Dirty Dozen #9: Students cannot create official evaluations', () => {
  assert.match(rules, /match \/evaluations\/\{evaluationId\}/);
  assert.match(rules, /\(isTeacher\(\) \|\| isFaculty\(\) \|\| isAdmin\(\)\)/);
});

test('Dirty Dozen #10: Creation timestamps must equal request.time', () => {
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
});

test('Dirty Dozen #11: Terminal states (Archived projects, evaluated submissions, resolved reports) are locked', () => {
  assert.match(rules, /existing\(\)\.stage != 'Archived'/);
  assert.match(rules, /existing\(\)\.status != 'evaluated'/);
  assert.match(rules, /existing\(\)\.status != 'resolved'/);
});

test('Dirty Dozen #12: Array sizes are bounded against exhaustion', () => {
  assert.match(rules, /isBoundedStringList\(data\.techStack, 15\)/);
  assert.match(rules, /isBoundedStringList\(data\.memberIds, 15\)/);
  assert.ok(blueprint.entities.Project.properties.techStack);
});

test('Dirty Dozen #13: Multi-tenant institution membership self-escalation is blocked', () => {
  assert.match(rules, /match \/memberships\/\{membershipId\}/);
  assert.match(rules, /membershipId == \(incoming\(\)\.institutionId \+ '_' \+ incoming\(\)\.uid\)/);
  assert.match(rules, /incoming\(\)\.scopedRole in \['student', 'developer'\] && incoming\(\)\.status == 'active'/);
  assert.ok(blueprint.entities.InstitutionMembership);
});

test('Dirty Dozen #14: Public discovery index strictly enforces public + approved status', () => {
  assert.match(rules, /match \/publicProjectIndex\/\{projectId\}/);
  assert.match(rules, /function isValidPublicProjectIndex\(data, projectId\)/);
  assert.match(rules, /data\.visibility == 'public'/);
  assert.match(rules, /data\.approvalStatus == 'approved'/);
  assert.ok(blueprint.entities.PublicProjectIndex);
});
