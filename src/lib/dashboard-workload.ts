import type {OrganizationTask} from "./auth/organization-tasks"
import {dueInfo} from "./dashboard-dates"

export function dashboardWorkload(tasks:OrganizationTask[],today:string){
 const people=new Map<string,{id:string;name:string;open:number;overdue:number;urgent:number;dueSoon:number}>()
 for(const task of tasks){
  if(task.archivedAt||task.status==="done"||!task.assigneeId)continue
  const person=people.get(task.assigneeId)??{id:task.assigneeId,name:task.assigneeName??"Team member",open:0,overdue:0,urgent:0,dueSoon:0}
  const due=dueInfo(task.dueOn,today)
  person.open++
  if(due.group==="overdue")person.overdue++
  if(task.priority==="urgent")person.urgent++
  if(due.group==="today"||due.group==="week")person.dueSoon++
  people.set(person.id,person)
 }
 return [...people.values()].sort((a,b)=>b.overdue-a.overdue||b.urgent-a.urgent||b.dueSoon-a.dueSoon||b.open-a.open||a.name.localeCompare(b.name))
}
export function workloadTaskHref(assigneeId:string,departmentId:string|null){
 const params=new URLSearchParams({assignee:assigneeId,status:"open"})
 if(departmentId)params.set("department",departmentId)
 return "/tasks?"+params.toString()
}
