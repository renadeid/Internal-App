# Manual task reminders

Super admins can send an in-app reminder from an overdue employee task in the dashboard's Needs your attention list, the task list or board, and the task detail page. This includes the employee task view opened from Team workload. The dialog shows the current employee, editable message and last reminder time. Notifications link directly to the task. Email is not used.

Apply `supabase/migrations/20261201150000_task_reminders.sql` once before deploying this feature. It adds the private reminder log, authorized RPCs and notification access protection. No existing task or employee data is modified by the migration.

Rules:

- Only the organization's Super admin can send.
- The task and project must be active, the task unfinished and overdue by the Africa/Cairo calendar date.
- The employee must still be the expected assignee and have current access. Self-reminders are disabled.
- One reminder per task and assignee in a rolling 24-hour period, across all Super admins.
- Task row locks serialize concurrent requests. Retrying the same request ID is idempotent.
- Messages contain 1–600 plain-text characters.
- Notification history becomes unavailable if the recipient loses task access.

To try it, open the dashboard as Super admin, select Overdue and click Send reminder on another employee's task. Review the employee and message, then send. The employee can open Notifications and follow the reminder to the task. Reopening the dialog shows Last reminder and blocks another send until the cooldown expires.

Verification: `npm test` covers input/action handling; `node scripts/test-super-admin.mjs <pglite runtime directory>` verifies real PostgreSQL permissions, delivery, retries, cooldown and revoked access in an isolated database.
