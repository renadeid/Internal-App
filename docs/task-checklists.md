# Task checklists

The task detail page shows checklist progress separately from delivery approval. Completing every step does not submit or approve the task.

Existing project writers can add, rename, remove and restore steps. Assigned-only employees with task submission access can toggle steps. All readers use the existing task-work read policy; the feature grants no additional task or project access. Writes require an unarchived task and project and a task status of `todo` or `in_progress`. During review and after completion, checklists are read only.

The protected RPC serializes writes against the task, validates item versions, supports idempotent adds and limits active steps to 50. Removed steps remain recoverable and are excluded from progress. Direct table access is revoked.

Validation: TypeScript, ESLint, six unit tests, and a live transactional SQL test rolled back in company-hub-test. The SQL test covered assigned-only permissions, unrelated task and tenant denial, add retries, stale versions, rename, remove/restore, the 50-step limit and the review lock. No test records were retained.

Migration: `supabase/migrations/20261130210000_task_checklists.sql`.
