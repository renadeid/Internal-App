import {taskPriorityLabel,taskStatusLabel,taskStatusValues,type OrganizationTask,type TaskPriorityValue} from "@/lib/auth/organization-tasks"
export type KanbanGrouping="status"|"assignee"|"priority"
export type TaskSeed={status?:"todo"|"in_progress";priority?:TaskPriorityValue;assigneeId?:string}
export function kanbanGroups(tasks:OrganizationTask[],group:KanbanGrouping){
 if(group==="status")return taskStatusValues.map(key=>({key,label:taskStatusLabel(key),seed:["todo","in_progress"].includes(key)?{status:key as "todo"|"in_progress"}:null,tasks:tasks.filter(t=>t.status===key)}))
 if(group==="priority")return (["urgent","high","medium","low"] as const).map(key=>({key,label:taskPriorityLabel(key),seed:{priority:key} as TaskSeed,tasks:tasks.filter(t=>t.priority===key)}))
 const people=new Map<string,string>();for(const task of tasks)if(task.assigneeId)people.set(task.assigneeId,task.assigneeName??"Employee")
 return [{key:"unassigned",label:"Unassigned",seed:{assigneeId:"unassigned"} as TaskSeed,tasks:tasks.filter(t=>!t.assigneeId)},...[...people].sort((a,b)=>a[1].localeCompare(b[1])).map(([key,label])=>({key,label,seed:{assigneeId:key} as TaskSeed,tasks:tasks.filter(t=>t.assigneeId===key)}))]
}
