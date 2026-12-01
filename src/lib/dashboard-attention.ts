import type {OrganizationTask} from "@/lib/auth/organization-tasks"
import type {DepartmentRequest} from "@/lib/department-requests"
import {dueInfo} from "@/lib/dashboard-dates"
export type AttentionItem={id:string;title:string;detail:string;href:string;kind:"request"|"review"|"overdue";action:string;projectId?:string;departmentName?:string}
export function dashboardAttention(tasks:OrganizationTask[],requests:DepartmentRequest[],reviewableIds:string[],today:string):AttentionItem[]{
 const requestItems:AttentionItem[]=requests.filter(r=>r.canManage&&!r.archivedAt&&r.status==="submitted").map(r=>({id:"request:"+r.id,title:r.title,detail:"From "+r.requesterName,href:"/requests?request="+r.id,kind:"request",action:"Review request",departmentName:r.departmentName}))
 const reviews:AttentionItem[]=tasks.filter(t=>t.status==="in_review"&&reviewableIds.includes(t.id)).map(t=>({id:"review:"+t.id,title:t.title,detail:t.assigneeName??"Assigned employee",href:"/tasks/"+t.id,kind:"review",action:"Review delivery",projectId:t.projectId}))
 const overdue:AttentionItem[]=tasks.filter(t=>t.status!=="done"&&t.status!=="in_review"&&dueInfo(t.dueOn,today).group==="overdue").sort((a,b)=>(a.dueOn??"").localeCompare(b.dueOn??"")).map(t=>({id:"overdue:"+t.id,title:t.title,detail:dueInfo(t.dueOn,today).label,href:"/tasks/"+t.id,kind:"overdue",action:"Open task",projectId:t.projectId}))
 return [...requestItems,...reviews,...overdue]
}
