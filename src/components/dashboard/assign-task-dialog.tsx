"use client"

import {useEffect,useState} from "react"
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from "@/components/ui/dialog"
import {Button} from "@/components/ui/button"
import {assignUnassignedTask,getTaskCreationAccess} from "@/lib/auth/task-creation-actions"
import {refreshOrganizationTasks} from "@/lib/auth/task-list-refresh"
import type {OrganizationTask,TaskCreationAccess} from "@/lib/auth/organization-tasks"

export function AssignTaskDialog({organizationId,task,onClose,onAssigned}:{organizationId:string;task:OrganizationTask;onClose:()=>void;onAssigned:(message:string)=>void}){
 const [access,setAccess]=useState<TaskCreationAccess|null>(null),[selected,setSelected]=useState(""),[pending,setPending]=useState(false),[error,setError]=useState("")
 const [generation,setGeneration]=useState(0)
 useEffect(()=>{let active=true;getTaskCreationAccess(organizationId,task.projectId).then(value=>{if(active)setAccess(value)}).catch(()=>{if(active)setAccess({status:"error"})});return()=>{active=false}},[organizationId,task.projectId,generation])
 const members=access?.status==="ready"&&"assignees" in access?access.assignees:[]
 async function assign(){
  if(!selected||pending)return
  setPending(true);setError("")
  try{
   const result=await assignUnassignedTask({organizationId,projectId:task.projectId,taskId:task.id,assigneeId:selected})
   if(result.status==="updated"){refreshOrganizationTasks();onAssigned(`Assigned ${task.title} to ${members.find(member=>member.id===selected)?.name??"the selected employee"}.`)}
   else setError(result.status==="invalid"?result.message:result.status==="denied"?"Only a Super admin can assign from this dashboard.":"Assignment could not be saved. Refresh and try again.")
  }catch{setError("Assignment could not be saved. Please try again.")}
  finally{setPending(false)}
 }
 return <Dialog open onOpenChange={open=>{if(!open&&!pending)onClose()}}><DialogContent showCloseButton={!pending} className="sm:max-w-md"><DialogHeader><DialogTitle>Assign task</DialogTitle><DialogDescription>{task.title} · {task.projectName??"Project"}</DialogDescription></DialogHeader>
 {!access?<p role="status" className="text-sm text-muted-foreground">Loading project members…</p>:access.status!=="ready"?<div className="grid gap-3"><p role="alert" className="text-sm text-destructive">Project members could not be loaded.</p><Button variant="outline" onClick={()=>{setAccess(null);setGeneration(value=>value+1)}}>Retry</Button></div>:members.length?<label className="grid gap-2 text-sm font-medium">Assign to<select autoFocus aria-label="Assign to" value={selected} disabled={pending} onChange={event=>setSelected(event.target.value)} className="h-11 rounded-xl border border-border bg-background px-3 font-normal"><option value="">Choose a project member</option>{members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</select></label>:<p role="status" className="text-sm text-muted-foreground">No eligible project members. Grant project access first, then reopen this dialog.</p>}
 <p className="text-xs leading-5 text-muted-foreground">Only employees who already have access to this project are listed.</p>
 {error?<p role="alert" className="text-sm text-destructive">{error}</p>:null}
 <DialogFooter><Button variant="outline" disabled={pending} onClick={onClose}>Cancel</Button><Button disabled={pending||!members.some(member=>member.id===selected)} onClick={()=>void assign()}>{pending?"Assigning…":"Assign task"}</Button></DialogFooter></DialogContent></Dialog>
}
