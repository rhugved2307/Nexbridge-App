# ProjectSphere — Role & Permission Matrix (RBAC + ABAC)

## 1. Platform & Scoped Role Hierarchy

| Layer | Roles | Provisioning Rule |
| :--- | :--- | :--- |
| **Platform Roles** | `user`, `platform_admin` | Ordinary users always default to `user`. `platform_admin` is restricted to the verified bootstrap administrator or explicitly promoted `admins/{uid}` entries. |
| **Scoped Ecosystem Roles** | `student`, `developer`, `teacher`, `mentor`, `faculty`, `institution_admin`, `investor` | `student` and `developer` activate immediately upon email verification. `teacher`, `mentor`, `faculty`, `institution_admin`, and `investor` remain `pending` until approved by an authorized `faculty` or `platform_admin` and recorded in `auditLogs`. |
| **Multi-Institution Memberships** | `/memberships/{institutionId}_{uid}` | A single user can participate across multiple institutions simultaneously (e.g., `student` at University A, `mentor` at Incubator B) or operate independently without an institution. |

## 2. Granular Project Permission Matrix (ABAC)

| Capability | Project Owner | Contributor (Default) | Assigned Mentor | Teacher / Faculty | Approved Investor | Platform Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `viewDetails` | Yes | Yes | Yes | Yes (tenant/public) | Public / Selected | Yes |
| `viewFiles` | Yes | Yes | Yes | No (private vault) | No (unless shared) | Yes |
| `editDetails` | Yes | Configurable | Configurable | Stage/Mentor/Approval | No | Yes |
| `manageMembers` | Yes | Configurable | No | Assign Mentor | No | Yes |
| `manageTasks` | Yes | Yes | Yes | No | No | Yes |
| `uploadFiles` | Yes | Yes | Yes | No | No | Yes |
| `viewProgress` | Yes | Yes | Yes | Yes | Public summary | Yes |
| `submitEvaluations` | No | No | Official Eval | Official Eval | No | Yes |
| `manageSharing` | Yes | No | No | No | No | Yes |

## 3. Visibility Enforcement Rules

- **`private`**: Blocked for everyone except `ownerId`, `memberIds`, `mentorId`, and `platform_admin`.
- **`institution`**: Readable by active members of `proj.institutionId` (verified via `memberships` or `users.institutionId`) plus project members and governance.
- **`selected_investors`**: Readable only by project members and verified investors listed in `proj.sharedInvestorIds`.
- **`public`**: Sanitized summary indexed in `publicProjectIndex/{projectId}` strictly when `approvalStatus == 'approved'`.
