"use client"
import {useRef,useState} from "react"
import {Plus,Search} from "lucide-react"
import {BoardCard} from "./organization-tasks-view"
import {localDateKey} from "@/lib/dashboard-dates"
import {canChangeStatus,compareTasks,withDue,type DatedTask,type TaskSort} from "@/lib/task-board"
import {kanbanGroups,type KanbanGrouping,type TaskSeed} from "@/lib/kanban-groups"
import {setOrganizationTaskStatus} from "@/lib/auth/task-creation-actions"
import {refreshOrganizationTasks} from "@/lib/auth/task-list-refresh"
import {useLiveWorkspace} from "@/components/workspace/live-workspace-provider"
import {taskPriorityLabel,type OrganizationTask,type TaskStatusValue} from "@/lib/auth/organization-tasks"
import {cn} from "@/lib/utils"
export function ProjectKanban({organizationId,projectId,tasks,onCreate}:{organizationId:string;projectId?:string;tasks:OrganizationTask[];onCreate?:(seed:TaskSeed)=>void}){
 const [group,setGroup]=useState<KanbanGrouping>("status"),[query,setQuery]=useState(""),[assignee,setAssignee]=useState("all"),[priority,setPriority]=useState("all"),[sort,setSort]=useState<TaskSort>("priority")
 const [pendingId,setPendingId]=useState<string|null>(null),[error,setError]=useState<{taskId:string;message:string}|null>(null),[dragging,setDragging]=useState<DatedTask|null>(null),[over,setOver]=useState<string|null>(null),[collapsed,setCollapsed]=useState<Record<string,boolean>>({})
 const saving=useRef(false),{refresh}=useLiveWorkspace()
 const people=[...new Map(tasks.filter(t=>t.assigneeId).map(t=>[t.assigneeId!,t.assigneeName??"Employee"])).entries()].sort((a,b)=>a[1].localeCompare(b[1]))
 const needle=query.trim().toLowerCase(),filtered=tasks.filter(t=>(assignee==="all"||(assignee==="unassigned"?!t.assigneeId:t.assigneeId===assignee))&&(priority==="all"||t.priority===priority)&&(!needle||[t.title,t.description,t.assigneeName??""].join(" ").toLowerCase().includes(needle)))
 const columns=kanbanGroups(tasks,group),today=localDateKey(new Date())
 async function move(task:OrganizationTask,next:TaskStatusValue){
  if(saving.current||(projectId&&task.projectId!==projectId)||!canChangeStatus(task)||!["todo","in_progress"].includes(next)||next===task.status)return
  saving.current=true;setPendingId(task.id);setError(null)
  try{const result=await setOrganizationTaskStatus({organizationId,projectId:task.projectId,taskId:task.id,status:next});if(result.status==="updated"){refreshOrganizationTasks();refresh()}else setError({taskId:task.id,message:"Move could not be saved. Refresh to check the task and your access."})}
  catch{setError({taskId:task.id,message:"Move could not be saved. Please try again."})}
  finally{saving.current=false;setPendingId(null)}
 }
 const field="h-9 rounded-lg border border-border bg-background px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-ring"
 return <div className="grid gap-4">
  <div className="flex flex-wrap items-center gap-2 border-y border-border py-3">
   <label className="flex items-center gap-2 text-xs font-medium">Group by<select className={field} value={group} onChange={e=>{setGroup(e.target.value as KanbanGrouping);setCollapsed({});setDragging(null)}}><option value="status">Status</option><option value="assignee">Assignee</option><option value="priority">Priority</option></select></label>
   <select aria-label="Filter board by assignee" className={field} value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="all">All assignees</option><option value="unassigned">Unassigned</option>{people.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
   <select aria-label="Filter board by priority" className={field} value={priority} onChange={e=>setPriority(e.target.value)}><option value="all">All priorities</option>{(["urgent","high","medium","low"] as const).map(p=><option key={p} value={p}>{taskPriorityLabel(p)}</option>)}</select>
   <select aria-label="Sort board" className={field} value={sort} onChange={e=>setSort(e.target.value as TaskSort)}><option value="priority">Priority first</option><option value="due">Due date</option><option value="title">Task name</option></select>
   <label className="relative ms-auto"><Search aria-hidden className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground"/><input aria-label="Search board tasks" placeholder="Search tasks…" className={cn(field,"w-48 pl-8")} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   {(needle||assignee!=="all"||priority!=="all")?<button className="text-xs text-primary underline" onClick={()=>{setQuery("");setAssignee("all");setPriority("all")}}>Clear filters</button>:null}
  </div>
  <p className="text-xs text-muted-foreground">{group==="status"?"Drag between To do and In progress. Submit work inside a task for review; approval moves it to Done.":"Grouped for visibility. Switch to Status to drag tasks; change assignees and priorities from List → Edit."} <span role="status">{filtered.length} of {tasks.length} tasks</span></p>
  <div className="overflow-x-auto pb-3"><div className="flex min-w-full items-start gap-4">
   {columns.map((column,index)=>{const ids=new Set(filtered.map(t=>t.id)),items=withDue(column.tasks.filter(t=>ids.has(t.id)),today).sort(compareTasks(sort)),closed=collapsed[column.key];const accepts=group==="status"&&dragging&&canChangeStatus(dragging)&&["todo","in_progress"].includes(column.key)&&dragging.status!==column.key&&!pendingId
    return <section key={column.key} aria-label={`${column.label} column`} onDragOver={event=>{if(accepts){event.preventDefault();event.dataTransfer.dropEffect="move";setOver(column.key)}}} onDragLeave={()=>setOver(null)} onDrop={event=>{event.preventDefault();if(accepts&&dragging)void move(dragging,column.key as TaskStatusValue);setDragging(null);setOver(null)}} className={cn("min-h-72 w-72 shrink-0 rounded-xl border border-border/70 bg-muted/35 p-2.5 xl:flex-1",over===column.key&&"border-primary bg-primary/5")}>
     <header className="mb-3 flex items-center gap-2 border-b border-border pb-3"><button aria-expanded={!closed} aria-label={`${closed?"Expand":"Collapse"} ${column.label}`} onClick={()=>setCollapsed(s=>({...s,[column.key]:!s[column.key]}))} className="rounded p-1 hover:bg-background">{closed?"›":"⌄"}</button><span className={cn("size-2 rounded-full",index===0?"bg-[var(--color-navy-500)]":index===1?"bg-[var(--color-teal-500)]":index===2?"bg-[var(--color-purple-500)]":"bg-emerald-600")}/><h3 className="text-sm font-semibold">{column.label}</h3><span className="text-xs text-muted-foreground">{items.length}</span>{onCreate&&column.seed?<button aria-label={`Add task in ${column.label}`} title="Add task" onClick={()=>onCreate(column.seed!)} className="ms-auto rounded p-1 hover:bg-background"><Plus className="size-4"/></button>:null}</header>
     {!closed?<div className="grid gap-3">{items.map((task,i)=><BoardCard key={task.id} task={task} today={today} index={i} dragging={dragging?.id===task.id} onDragStart={()=>{if(group==="status")setDragging(task)}} onDragEnd={()=>{setDragging(null);setOver(null)}} dragEnabled={group==="status"} pendingId={pendingId} rowError={error} onStatus={move} showAssignee/>)}{!items.length?<p className="py-8 text-center text-xs text-muted-foreground">{column.tasks.length?"No matching tasks":"No tasks yet"}</p>:null}{onCreate&&column.seed?<button className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs text-muted-foreground hover:bg-background hover:text-primary" onClick={()=>onCreate(column.seed!)}><Plus className="size-3.5"/>Add task</button>:null}{group==="status"&&["in_review","done"].includes(column.key)?<p className="px-2 text-xs leading-5 text-muted-foreground">{column.key==="in_review"?"Work appears here after submission.":"Approved work appears here."}</p>:null}</div>:null}
    </section>})}
  </div></div>
 </div>
}
