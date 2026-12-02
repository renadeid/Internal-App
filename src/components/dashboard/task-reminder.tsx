"use client"
import {TaskDueDateControl} from "@/components/tasks/task-due-dates"
import {useEffect,useState} from "react"
import {BellRing} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Textarea} from "@/components/ui/textarea"
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from "@/components/ui/dialog"
import {getTaskReminder,sendTaskReminder} from "@/lib/auth/task-reminder-actions"
import {defaultReminder,type TaskReminderPanel} from "@/lib/task-reminders"
import {useLiveWorkspace} from "@/components/workspace/live-workspace-provider"
import {useOrganization} from "@/components/auth/organization-provider"
import {dueInfo,localDateKey} from "@/lib/dashboard-dates"
import type {OrganizationTask} from "@/lib/auth/organization-tasks"
const dateLabel=(value:string)=>new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",dateStyle:"medium",timeStyle:"short"}).format(new Date(value))
export function TaskReminderForTask({task,showDueDateAction=true}:{task:OrganizationTask;showDueDateAction?:boolean}){
 const {result}=useLiveWorkspace(),{activeOrganization}=useOrganization()
 const [today]=useState(()=>localDateKey(new Date()))
 if(result?.status!=="ready"||result.role!=="org_admin"||!activeOrganization||task.archivedAt||task.status==="done"||dueInfo(task.dueOn,today).group!=="overdue")return null
 if(!showDueDateAction&&(!task.assigneeId||task.assigneeId===result.userId))return null
 return <div className="relative z-10">{showDueDateAction?<TaskDueDateControl organizationId={activeOrganization.id} taskId={task.id}/>:null}{task.assigneeId&&task.assigneeId!==result.userId?<TaskReminder organizationId={activeOrganization.id} taskId={task.id}/>:null}</div>
}
export function TaskReminder({organizationId,taskId}:{organizationId:string;taskId:string}){
 const [open,setOpen]=useState(false),[panel,setPanel]=useState<TaskReminderPanel|null>(null),[loadError,setLoadError]=useState("")
 const [message,setMessage]=useState(defaultReminder),[error,setError]=useState(""),[sent,setSent]=useState(""),[pending,setPending]=useState(false),[generation,setGeneration]=useState(0)
 const [requestId,setRequestId]=useState("")
 useEffect(()=>{let active=true;getTaskReminder(organizationId,taskId).then(result=>{if(!active)return;if(result.ok){setPanel(result.panel);setLoadError("")}else setLoadError(result.message)}).catch(()=>{if(active)setLoadError("Reminder could not be loaded.")});return()=>{active=false}},[organizationId,taskId,generation])
 async function send(){
  if(!panel?.recipientId||!panel.canSend||pending)return
  setPending(true);setError("")
  try{const result=await sendTaskReminder(organizationId,taskId,{recipientId:panel.recipientId,requestId,message})
   if(result.ok){setSent(result.result.sentAt);setOpen(false);setGeneration(value=>value+1)}else{setError(result.message);setGeneration(value=>value+1)}
  }catch{setError("Reminder could not be sent. Please try again.")}
  finally{setPending(false)}
 }
 return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 px-5 py-2.5"><Button variant="outline" size="sm" onClick={()=>{setError("");setRequestId(crypto.randomUUID());setOpen(true);setGeneration(value=>value+1)}}><BellRing className="size-3.5"/>Send reminder</Button>
 {(sent||panel?.lastSentAt)?<span role="status" className="text-[11px] text-muted-foreground">Last sent: {dateLabel(sent||panel!.lastSentAt!)}</span>:null}
 <Dialog open={open} onOpenChange={value=>{if(!pending)setOpen(value)}}><DialogContent showCloseButton={!pending} className="sm:max-w-lg"><DialogHeader><DialogTitle>Send task reminder</DialogTitle><DialogDescription>Send an in-app notification to the employee assigned to this overdue task.</DialogDescription></DialogHeader>
 {!panel?<p role={loadError?"alert":"status"} className="text-sm text-muted-foreground">{loadError||"Loading reminder…"}</p>:<><div className="rounded-xl bg-muted/50 p-3 text-sm"><p className="font-semibold">{panel.taskTitle}</p><p className="mt-1 text-muted-foreground">To: {panel.recipientName??"Unassigned"}</p>{panel.lastSentAt?<p className="mt-2 text-xs text-muted-foreground">Last reminder: {dateLabel(panel.lastSentAt)}</p>:null}</div><label className="grid gap-2 text-sm font-medium">Message<Textarea value={message} maxLength={600} rows={4} disabled={pending||!panel.canSend} onChange={event=>{setMessage(event.target.value);setRequestId(crypto.randomUUID())}}/></label><p className="text-xs text-muted-foreground">{message.length}/600 · One reminder per task and recipient every 24 hours.</p>{!panel.canSend?<p role="status" className="text-sm text-muted-foreground">{panel.reason}{panel.nextAllowedAt?` Next available: ${dateLabel(panel.nextAllowedAt)}.`:""}</p>:null}</>}
 {error||loadError?<p role="alert" className="text-sm text-destructive">{error||loadError}</p>:null}
 <DialogFooter><Button variant="outline" disabled={pending} onClick={()=>setOpen(false)}>Cancel</Button><Button disabled={pending||!panel?.canSend||!!loadError||!message.trim()} onClick={()=>void send()}>{pending?"Sending…":"Send reminder"}</Button></DialogFooter></DialogContent></Dialog></div>
}
