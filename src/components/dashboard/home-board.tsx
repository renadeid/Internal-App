"use client"
import {useState} from "react"
import Link from "next/link"
import {useOrganization} from "@/components/auth/organization-provider"
import {useLiveWorkspace} from "@/components/workspace/live-workspace-provider"
import {ProjectKanban} from "@/components/tasks/project-kanban"
import {Button} from "@/components/ui/button"
export function HomeBoard(){
 const {activeOrganization}=useOrganization(),{result,refresh,isRefreshing}=useLiveWorkspace()
 const [projectId,setProjectId]=useState("all"),[scope,setScope]=useState("all")
 if(!result||!activeOrganization)return <p role="status">Loading your board…</p>
 if(result.status!=="ready")return <div className="grid justify-items-start gap-3"><p role="alert">Your board could not be loaded.</p><Button onClick={refresh}>Retry</Button></div>
 const selected=result.projects.some(p=>p.id===projectId)?projectId:"all"
 const tasks=result.tasks.filter(t=>(selected==="all"||t.projectId===selected)&&(scope!=="mine"||t.assigneeId===result.userId))
 return <section className="grid gap-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl font-semibold tracking-tight">Work board</h1><p className="mt-2 text-sm text-muted-foreground">Your workspace tasks in one place. Content follows your access permissions.</p></div><Button variant="outline" disabled={isRefreshing} onClick={refresh}>{isRefreshing?"Refreshing…":"Refresh board"}</Button></div><div className="flex flex-wrap items-center gap-3"><label className="grid gap-1 text-xs font-medium">Project<select aria-label="Choose board project" className="h-10 min-w-56 rounded-lg border bg-card px-3 text-sm" value={selected} onChange={e=>setProjectId(e.target.value)}><option value="all">All accessible projects</option>{result.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="grid gap-1 text-xs font-medium">Tasks<select aria-label="Choose board task scope" className="h-10 rounded-lg border bg-card px-3 text-sm" value={scope} onChange={e=>setScope(e.target.value)}><option value="all">All accessible tasks</option><option value="mine">Assigned to me</option></select></label>{selected!=="all"?<Link href={`/projects/${selected}?view=board`} className="mt-4 text-sm font-medium text-primary underline underline-offset-4">Open project board</Link>:null}</div><div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5"><ProjectKanban key={`${activeOrganization.id}:${selected}:${scope}`} organizationId={activeOrganization.id} projectId={selected==="all"?undefined:selected} tasks={tasks}/></div></section>
}
