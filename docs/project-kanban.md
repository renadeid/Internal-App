# Project Kanban

Home also provides Overview / Board navigation (`/?view=board`). The Home board uses the authorized workspace snapshot, with project and assigned-to-me filters. Cross-project status moves pass the task's own project ID to the existing authenticated action. The Home board does not create tasks into an ambiguous project; its project shortcut opens the project's full board with creation controls.

Projects open on Overview, with visible Board, List and Files navigation. The URL query `view=board`, `view=list` or `view=files` opens the corresponding view directly and survives reload. Overview includes authorized task totals, approval progress, attention items and an Open board link. Project access and public sharing controls remain on Overview. Files is hidden for assigned-only project access; directly requesting that view does not render the file component.

Board provides Kanban; List provides task editing and archiving. Board cards use the same authorized task status action as My tasks. Only To do and In progress can be changed directly. Review requires a submission, and Done requires approval.

The board supports grouping by Status, Assignee and Priority, with search, assignee/priority filters, sorting and collapsible columns. Counts reflect visible filtered cards. Dragging changes status only in Status grouping. Other grouping modes are for visibility; editing assignments and priorities remains available in List → Edit.

Add task inside a column opens a draft seeded with that column's status, priority or eligible assignee. Review and Done columns cannot create tasks directly. The existing creation action still validates project access and eligible assignees. The draft is saved only after the user fills it and submits.

Drag-and-drop and card buttons use the same permission checks. Assigned-only members see only their authorized tasks; the board does not broaden project access. No database migration is needed.
