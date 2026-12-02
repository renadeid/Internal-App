import type {OrganizationProject} from "./auth/organization-projects"
import type {OrganizationTask} from "./auth/organization-tasks"
import {dueInfo} from "./dashboard-dates"

export type ProjectHealth={label:string;reasons:string[];attention:boolean;rank:number;tone:"danger"|"warning"|"neutral"|"success";total:number;done:number;open:number;late:number;percent:number|null}
export function projectHealth(project:Pick<OrganizationProject,"id"|"status"|"dueOn">,tasks:OrganizationTask[],today:string):ProjectHealth{
 const work=tasks.filter(task=>task.projectId===project.id&&!task.archivedAt),unfinished=work.filter(task=>task.status!=="done")
 const total=work.length,open=unfinished.length,done=total-open,late=unfinished.filter(task=>dueInfo(task.dueOn,today).group==="overdue").length
 const base={total,open,done,late,percent:total?Math.round(done/total*100):null}
 const deadline=dueInfo(project.dueOn,today)
 const reasons:string[]=[]
 if(deadline.group==="overdue"&&(open>0||total===0))reasons.push("Project deadline: "+deadline.label)
 if(late)reasons.push(`${late} overdue ${late===1?"task":"tasks"}`)
 if(!total)reasons.push("No tasks planned yet")
 if(project.status==="on_hold")reasons.push("Project is on hold")
 if(deadline.group==="overdue"&&(open>0||!total))return {...base,label:"Deadline passed",reasons,attention:true,rank:0,tone:"danger"}
 if(late)return {...base,label:"At risk",reasons,attention:true,rank:1,tone:"danger"}
 if(!total)return {...base,label:"Not planned",reasons,attention:true,rank:2,tone:"warning"}
 if(!open)return {...base,label:"Tasks complete",reasons:["All tasks are done; confirm project closure"],attention:false,rank:7,tone:"success"}
 if(project.status==="on_hold")return {...base,label:"On hold",reasons:["Delivery is paused"],attention:false,rank:4,tone:"neutral"}
 if(deadline.group==="today"||deadline.group==="week")return {...base,label:"Due soon",reasons:[`${open} open ${open===1?"task":"tasks"} · ${deadline.label}`],attention:true,rank:3,tone:"warning"}
 if(!project.dueOn)return {...base,label:"No deadline",reasons:["Set a project due date to assess delivery timing"],attention:false,rank:5,tone:"neutral"}
 return {...base,label:"On track",reasons:["No overdue tasks or approaching project deadline"],attention:false,rank:6,tone:"success"}
}
