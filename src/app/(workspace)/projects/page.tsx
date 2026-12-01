import { Suspense } from "react"
import { DepartmentRouteFilter } from "@/components/workspace/department-route-filter"
import type { Metadata } from "next"

import { ProjectsView } from "@/components/projects/projects-view"

export const metadata: Metadata = {
  title: "Projects",
}

export default function ProjectsPage() {
  return <Suspense fallback={<p>Loading projects…</p>}><DepartmentRouteFilter><ProjectsView /></DepartmentRouteFilter></Suspense>
}
