"use client"
import {useEffect,useState} from "react"
import {CalendarClock} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Textarea} from "@/components/ui/textarea"
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from "@/components/ui/dialog"
import {getTaskDueDates,changeTaskDueDate} from "@/lib/auth/task-due-date-actions"
import {refreshOrganizationTasks,subscribeTaskListRefresh} from "@/lib/auth/task-list-refresh"
import {useLiveWorkspace} from "@/components/workspace/live-workspace-provider"
import {localDateKey} from "@/lib/dashboard-dates"
import type {TaskDueDatePanel} from "@/lib/task-due-dates"
const dueLabel=(date:string|null)=>date?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z")):"No due date"
const timeLabel=(date:string)=>new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date(date))
export function TaskDueDateControl({organizationId,taskId}:{organizationId:string;taskId:string}){
 const {refresh}=useLiveWorkspace()
 const [open,setOpen]=useState(false),[panel,setPanel]=useState<TaskDueDatePanel|null>(null),[date,setDate]=useState(""),[reason,setReason]=useState(""),[requestId,setRequestId]=useState("")
 const [pending,setPending]=useState(false),[error,setError]=useState(""),[attempt,setAttempt]=useState(0),[saved,setSaved]=useState("")
 useEffect(()=>{if(!open)return;let active=true;getTaskDueDates(organizationId,taskId).then(result=>{if(!active)return;if(result.ok)setPanel(result.panel);else setError(result.message)}).catch(()=>{if(active)setError("Due date could not be loaded.")});return()=>{active=false}},[open,organizationId,taskId,attempt])
 async function save(){
  if(!panel?.canChange||pending)return
  setPending(true);setError("")
  try{const result=await changeTaskDueDate(organizationId,taskId,{date,reason,requestId,expectedDueOn:panel.dueOn,expectedAssignee:panel.assigneeId})
   if(result.ok){setSaved("Due date changed to "+dueLabel(date)+".");setOpen(false);refreshOrganizationTasks();refresh()}else setError(result.message)
  }catch{setError("The due date could not be saved. Please try again.")}
  finally{setPending(false)}
 }
 return <div className="relative z-10 flex flex-wrap items-center justify-end gap-2 px-5 py-2.5"><Button size="sm" variant="outline" onClick={()=>{setPanel(null);setDate("");setReason("");setError("");setRequestId(crypto.randomUUID());setOpen(true)}}><CalendarClock className="size-3.5"/>Change due date</Button>{saved?<span role="status" className="text-xs text-primary">{saved}</span>:null}
 <Dialog open={open} onOpenChange={value=>{if(!pending)setOpen(value)}}><DialogContent showCloseButton={!pending} className="sm:max-w-lg"><DialogHeader><DialogTitle>Change due date</DialogTitle><DialogDescription>Keep the previous date and your reason in the task history. The assigned employee receives an in-app notification.</DialogDescription></DialogHeader>
 {!panel?<p role="status" className="text-sm text-muted-foreground">{error?"Task details unavailable.":"Loading current due date…"}</p>:<><div className="rounded-xl bg-muted/50 p-3 text-sm"><p className="font-semibold">{panel.taskTitle}</p><p className="mt-1 text-muted-foreground">Current due date: {dueLabel(panel.dueOn)}</p><p className="mt-1 text-muted-foreground">Assigned to: {panel.assigneeName??"Unassigned"}</p></div>{!panel.canChange?<p role="status" className="text-sm text-muted-foreground">Only a Super admin can reschedule unfinished, non-archived work.</p>:<><label className="grid gap-2 text-sm font-medium">New due date<Input type="date" min={localDateKey(new Date())} value={date} disabled={pending} onChange={event=>{setDate(event.target.value);setRequestId(crypto.randomUUID())}}/></label><label className="grid gap-2 text-sm font-medium">Reason for changing the date<Textarea rows={3} maxLength={1000} value={reason} disabled={pending} onChange={event=>{setReason(event.target.value);setRequestId(crypto.randomUUID())}}/></label><p className="text-xs text-muted-foreground">{reason.length}/1000 · Choose today or a later date.</p></>}</>}
 {error?<div><p role="alert" className="text-sm text-destructive">{error}</p><Button className="mt-2" variant="ghost" size="sm" disabled={pending} onClick={()=>{setPanel(null);setError("");setAttempt(value=>value+1)}}>Reload task details</Button></div>:null}
 <DialogFooter><Button variant="outline" disabled={pending} onClick={()=>setOpen(false)}>Cancel</Button><Button disabled={pending||!panel?.canChange||!date||date===panel.dueOn||!reason.trim()} onClick={()=>void save()}>{pending?"Saving…":"Save new date"}</Button></DialogFooter></DialogContent></Dialog></div>
}
export function TaskDateHistory({organizationId,taskId}:{organizationId:string;taskId:string}){
 const [panel,setPanel]=useState<TaskDueDatePanel|null>(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[showAll,setShowAll]=useState(false)
 useEffect(()=>{let active=true;async function load(){try{const result=await getTaskDueDates(organizationId,taskId);if(active){if(result.ok){setPanel(result.panel);setError(false)}else setError(true)}}catch{if(active)setError(true)}}void load();const unsubscribe=subscribeTaskListRefresh(()=>void load());return()=>{active=false;unsubscribe()}},[organizationId,taskId,attempt])
 return <section className="rounded-2xl border border-border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Due date history</h2>{panel?.canChange?<TaskDueDateControl organizationId={organizationId} taskId={taskId}/>:null}</div>{error?<div><p role="alert" className="mt-3 text-sm text-muted-foreground">Date history could not be loaded.</p><Button variant="ghost" size="sm" onClick={()=>setAttempt(value=>value+1)}>Retry</Button></div>:!panel?<p role="status" className="mt-3 text-sm text-muted-foreground">Loading date history…</p>:panel.history.length?<><ol className="mt-4 divide-y divide-border">{(showAll?panel.history:panel.history.slice(0,5)).map(change=><li key={change.id} className="py-4"><p className="text-sm font-medium">{dueLabel(change.oldDueOn)} → {dueLabel(change.newDueOn)}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{change.reason}</p><p className="mt-2 text-xs text-muted-foreground">{change.changedBy} · <time dateTime={change.createdAt}>{timeLabel(change.createdAt)}</time></p></li>)}</ol>{panel.history.length>5?<Button variant="ghost" size="sm" onClick={()=>setShowAll(value=>!value)}>{showAll?"Show latest 5":"Show all date changes"}</Button>:null}</>:<p className="mt-3 text-sm text-muted-foreground">No due date changes recorded yet.</p>}</section>
}
