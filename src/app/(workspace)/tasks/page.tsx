import { Suspense } from "react"
import { DepartmentRouteFilter } from "@/components/workspace/department-route-filter"
import type { Metadata } from "next"

import { OrganizationTasksView } from "@/components/tasks/organization-tasks-view"

export const metadata: Metadata = {
  title: "My Tasks",
}

export default function TasksPage() {
  return <Suspense fallback={<p>Loading tasks…</p>}><DepartmentRouteFilter><OrganizationTasksView /></DepartmentRouteFilter></Suspense>
}
