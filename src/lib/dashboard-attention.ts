import type {OrganizationTask} from "@/lib/auth/organization-tasks"
import type {DepartmentRequest} from "@/lib/department-requests"
import {dueInfo} from "@/lib/dashboard-dates"
export type AttentionItem={id:string;title:string;detail:string;href:string;kind:"request"|"review"|"unassigned"|"overdue";action:string;overdue?:boolean;unassigned?:boolean;projectId?:string;departmentName?:string}
export function matchesAttention(item:AttentionItem,filter:string){return filter==="all"|| (filter==="overdue"?!!item.overdue:filter==="unassigned"?!!item.unassigned:item.kind===filter)}
export function dashboardAttention(tasks:OrganizationTask[],requests:DepartmentRequest[],reviewableIds:string[],today:string):AttentionItem[]{
 const requestItems:AttentionItem[]=requests.filter(r=>r.canManage&&!r.archivedAt&&r.status==="submitted").map(r=>({id:"request:"+r.id,title:r.title,detail:"From "+r.requesterName,href:"/requests?request="+r.id,kind:"request",action:"Review request",departmentName:r.departmentName}))
 const rank={urgent:0,high:1,medium:2,low:3}
 const work=tasks.filter(t=>!t.archivedAt&&t.status!=="done").sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.dueOn??"9999").localeCompare(b.dueOn??"9999"))
 const taskItems:AttentionItem[]=work.flatMap(t=>{
 const overdue=dueInfo(t.dueOn,today).group==="overdue",unassigned=!t.assigneeId,review=t.status==="in_review"
 if(!overdue&&!unassigned&&!review)return []
 const kind=review?"review":unassigned?"unassigned":"overdue"
 return [{id:"task:"+t.id,title:t.title,detail:[review?"Awaiting review":unassigned?"No assignee":t.assigneeName,overdue?dueInfo(t.dueOn,today).label:null,review&&!reviewableIds.includes(t.id)?"Another reviewer must approve":null].filter(Boolean).join(" · "),href:"/tasks/"+t.id,kind,action:review?(reviewableIds.includes(t.id)?"Review delivery":"View delivery"):unassigned?"Assign owner":"Open task",overdue,unassigned,projectId:t.projectId}]
 })
 return [...requestItems,...taskItems.filter(t=>t.kind==="review"),...taskItems.filter(t=>t.kind!=="review")]
}
