# ProjectSphere — Firestore Database Schema (V2.0)

Database Engine: Cloud Firestore (Enterprise Edition, database ID configured via `firebase-applet-config.json`).

## Collections & Subcollections

| Path | Ownership / Key | Required Fields | Query Patterns | Retention Policy |
| :--- | :--- | :--- | :--- | :--- |
| `/users/{userId}` | Owner (`uid == auth.uid`) | `uid`, `displayName`, `role`, `requestedRole`, `approvalStatus`, `skills`, `createdAt`, `updatedAt` (optional `scopedRoles`, `platformRole`, `institutionId`, `departmentId`) | Filter by `approvalStatus == 'approved'` (limit 40) | Active until admin deletion |
| `/users/{userId}/private/info` | Owner or Platform Admin only | `uid`, `email`, `updatedAt` (optional `phone`) | Direct `get` by owner/admin | Strictly isolated PII |
| `/admins/{userId}` | Platform Admin registry | `uid`, `email`, `createdAt` | Rule `exists()` check | Admin lifecycle |
| `/institutions/{institutionId}` | Creator / Verified by Admin | `name`, `verified`, `createdBy`, `createdAt`, `updatedAt` | `verified == true` or admin list | Permanent institutional record |
| `/departments/{departmentId}` | Institution / Faculty | `institutionId`, `name`, `createdAt`, `updatedAt` | Filter by `institutionId` | Permanent academic structure |
| `/memberships/{membershipId}` | Deterministic `${institutionId}_${uid}` | `uid`, `displayName`, `institutionId`, `institutionName`, `scopedRole`, `status`, `createdAt`, `updatedAt` | `where('uid', '==', uid)`, `where('institutionId', '==', id)` | Active / pending / revoked |
| `/projects/{projectId}` | `ownerId` + `memberIds` | `title`, `shortDescription`, `detailedDescription`, `category`, `stage`, `visibility`, `approvalStatus`, `ownerId`, `ownerName`, `memberIds`, `techStack`, `requiredSkills`, `progressPercent`, `bookmarkCount`, `createdAt`, `updatedAt` | `memberIds array-contains uid`, `mentorId == uid`, `visibility + approvalStatus` | Archived projects locked |
| `/publicProjectIndex/{projectId}` | Sanitized public projection | `projectId`, `title`, `shortDescription`, `category`, `stage`, `ownerName`, `techStack`, `requiredSkills`, `progressPercent`, `updatedAt` | Paginated public catalog (`orderBy('updatedAt', 'desc')`, `limit`) | Synced only when `public` + `approved` |
| `/projects/{projectId}/members/{memberId}` | Project Owner / Admin | `uid`, `displayName`, `memberRole`, `joinedAt` (optional `skills`, `permissions`) | Subcollection list (limit 20) | Synced with `memberIds` |
| `/projects/{projectId}/tasks/{taskId}` | Project Members | `projectId`, `title`, `status`, `priority`, `createdBy`, `createdAt`, `updatedAt` | Subcollection list (limit 60) | Active project lifetime |
| `/projects/{projectId}/milestones/{milestoneId}` | Project Members | `projectId`, `title`, `dueDate`, `status`, `createdBy`, `createdAt`, `updatedAt` | Subcollection list (limit 30) | Active project lifetime |
| `/projects/{projectId}/files/{fileId}` | Project Members | `projectId`, `name`, `fileType`, `sizeBytes`, `downloadUrl`, `uploadedBy`, `uploadedByName`, `createdAt` | Subcollection list (limit 30) | Linked to Storage object |
| `/projects/{projectId}/discussions/{commentId}` | Members / Teachers / Admin | `projectId`, `authorId`, `authorName`, `authorRole`, `body`, `createdAt` | `orderBy('createdAt', 'asc')` (limit 50) | Immutable after creation |
| `/projects/{projectId}/submissions/{submissionId}` | Project Members | `projectId`, `submittedBy`, `submittedByName`, `summary`, `status`, `createdAt`, `updatedAt` | Subcollection list (limit 20) | Terminal lock once `evaluated` |
| `/projects/{projectId}/evaluations/{evaluationId}` | Teacher / Faculty / Admin | `projectId`, `evaluatorId`, `evaluatorName`, `grade`, `score`, `feedback`, `createdAt` | Subcollection list (limit 20) | Immutable academic record |
| `/teams/{teamId}` | `ownerId` + `memberIds` | `name`, `projectId`, `ownerId`, `memberIds`, `createdAt`, `updatedAt` | `memberIds array-contains uid` | Active project lifetime |
| `/collaborationRequests/{requestId}` | Deterministic invite/join ID | `projectId`, `projectTitle`, `fromUid`, `fromName`, `toUid`, `toName`, `type`, `status`, `createdAt`, `updatedAt` | `toUid == uid` and `fromUid == uid` | Idempotent invite state |
| `/conversations/{conversationId}` | `participantIds` | `type`, `title`, `participantIds`, `createdAt`, `updatedAt` | `participantIds array-contains uid` | Active threads |
| `/conversations/{conversationId}/messages/{messageId}` | Conversation participants | `conversationId`, `senderId`, `senderName`, `body`, `createdAt` | `orderBy('createdAt', 'asc')` (limit 80) | Append-only |
| `/notifications/{notificationId}` | `recipientUid` | `recipientUid`, `actorUid`, `title`, `body`, `type`, `read`, `createdAt` | `recipientUid == uid orderBy('createdAt', 'desc')` | User-dismissible |
| `/investorInterests/{interestId}` | `${projectId}_${investorUid}` | `projectId`, `projectTitle`, `projectOwnerId`, `investorUid`, `investorName`, `bookmarked`, `interestStatus`, `createdAt`, `updatedAt` | `investorUid == uid` | Investor watchlist |
| `/meetings/{meetingId}` | `requesterUid` / `recipientUid` | `projectId`, `projectTitle`, `requesterUid`, `requesterName`, `requesterRole`, `recipientUid`, `recipientName`, `proposedDate`, `agenda`, `status`, `createdAt`, `updatedAt` | Dual query on requester & recipient | Audit record |
| `/announcements/{announcementId}` | Teacher / Faculty / Admin | `title`, `body`, `scope`, `authorUid`, `authorName`, `authorRole`, `createdAt` | `scope == 'global'` or tenant match | Campus/platform notices |
| `/reports/{reportId}` | Reporter / Admin | `targetType`, `targetId`, `targetTitle`, `reporterUid`, `reason`, `status`, `createdAt`, `updatedAt` | Reporter own or Admin queue | Terminal lock when `resolved` |
| `/auditLogs/{logId}` | Faculty / Admin write; Admin read | `actorUid`, `action`, `targetType`, `targetId`, `details`, `createdAt` | Admin governance view (limit 40) | Immutable (`update, delete: if false`) |

## Composite Indexes (`firestore.indexes.json`)
- `projects`: `(visibility ASC, approvalStatus ASC, updatedAt DESC)`
- `projects`: `(ownerId ASC, updatedAt DESC)`
- `projects`: `(memberIds CONTAINS, updatedAt DESC)`
- `publicProjectIndex`: `(category ASC, updatedAt DESC)` and `(stage ASC, updatedAt DESC)`
- `memberships`: `(uid ASC, status ASC)` and `(institutionId ASC, status ASC)`
- `conversations`: `(participantIds CONTAINS, updatedAt DESC)`
- `notifications`: `(recipientUid ASC, createdAt DESC)`
