# Department requests

Apply `supabase/migrations/20261125190000_department_requests.sql` to the deployed database before deploying the page.

Members, team leads and Super admins can send requests. Admins and viewers cannot send requests. Senders see their own requests. Super admins see the organization inbox; team leads see requests addressed to departments in which they hold the manager membership. A team lead without a department manager membership has no inbox access.

Only a department's authorized reviewer can accept or decline its requests. Accepting requires an active project linked to that department, full existing task-creation access, and an existing project member who can submit work. No memberships, project permissions or invitation permissions are granted. The request row is locked before creating a task, so concurrent decisions cannot create duplicate tasks. A sender can cancel only before triage. Declining requires a reason.

The brief, priority, requested due date and optional HTTPS reference link become the task's initial details. Reference files are linked from a shared folder; request intake does not upload separate attachments. Submission uploads and revisions use the existing task delivery workflow.

Senders see task progress and the latest approved result only when the task is Done and its current assignee submitted that revision. Draft and pending submissions are not returned. An authenticated download route checks membership and request ownership/department reviewer access before issuing a 60-second URL from the private task-submissions bucket. Linking a request does not grant access to other project tasks or earlier submissions. A task link is shown only when the viewer already has task access.

The page supports Sent by me, Department inbox, search, department/status filters, six requests per page and manual refresh. It does not send email or grant extra project access. Database assertions in `supabase/tests/department_requests.sql` run in a transaction and roll back all test data; they use the existing Security Org A test actors and Workflow Check project.

## In-app notifications

Apply `20261125200000_department_request_notifications.sql`. New requests notify the organization's Super admins and the receiving department's team leads with manager membership. Acceptance/decline notify the sender; acceptance also notifies the assigned employee with a task link. Final approval notifies the sender with a request link. No notification is sent to the actor for their own action; when the sender is also the assigned employee, the existing task approval notification covers final approval without a duplicate.

Events are emitted by database triggers in the same transaction as the workflow change. The recipient/event key is unique. Existing requests are not backfilled. Request notifications are readable only while the recipient retains the corresponding request or assigned-task access. Routing fields cannot be edited by clients. The bell loads independently of dashboard data, checks every 30 seconds while the tab is visible, refreshes on focus/open, and marks a notification read when opened. Links open the specific request dialog or task page. Email, browser push and request comments are outside this change.

## Archive and restore

Apply `20261125220000_archive_department_requests.sql`. Super admins can archive or restore any request in their organization; team leads can manage requests for departments where they are managers. Other roles cannot archive, including their own requests. Current requests exclude archived rows. Choose Archived requests to view and restore them. Archive metadata is separate from the acceptance status and task progress. Archived requests cannot be accepted, declined or cancelled until restored. Archiving preserves the linked task and its delivery workflow.

## Request discussions

Apply `20261130200000_department_request_comments.sql`. Discussions are visible to the request sender and the same authorized department reviewers who can already read the request. Members, team leads and Super admins in that audience can comment; archived requests and read-only roles cannot. Assignees do not gain request discussion access just by being assigned the linked task.

Comments are plain text, up to 4,000 characters, with database-stamped author and time. The database serializes posting with archiving, and a client-generated UUID makes retrying one submission idempotent. Twenty comments are loaded per cursor page. Replies notify the sender and department reviewers except the author; notification titles never contain the comment body. The existing request notification access checks continue to apply. Refresh comments to see new replies. No editing or deletion is provided.

Database rollback checks verified sender/reviewer access, unrelated-member denial, tenant isolation, blank/oversized input, idempotent notifications, 20+4 cursor pagination, archive read-only behavior, and denial when the request owner is missing. No temporary request or comment was retained.
