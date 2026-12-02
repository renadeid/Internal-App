# Task due date changes

Apply `supabase/migrations/20261202100000_task_due_date_changes.sql` before deploying the UI.

Super admins can use **Change due date** on overdue tasks or in a task's date history panel. A new date (today or later, Cairo time) and a reason are required. Completed and archived work cannot be rescheduled through this action.

The operation stores the previous and new date, reason, actor and assignee at the time of change. It updates the task and sends an in-app notification only to its assignee, when that employee still has access and is not the sender. Retries use an idempotency key; concurrent date or assignee changes require reloading the task.

The history panel records changes made through this dedicated action. Legacy general task editing does not produce these history entries. Employees with assigned-only access see entries recorded for them as assignee; full-history access sees the full date log.

Validation: `npm test`, `npx tsc --noEmit`, targeted ESLint, and the isolated PostgreSQL suite (`scripts/test-super-admin.mjs`) cover authorization, stale updates, validation, history privacy, retries and targeted notifications.
