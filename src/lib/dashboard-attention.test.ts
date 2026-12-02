import {expect,it} from "vitest"
import {dashboardAttention,matchesAttention} from "./dashboard-attention"
import type {OrganizationTask} from "./auth/organization-tasks"
import type {DepartmentRequest} from "./department-requests"
const task=(id:string,status:OrganizationTask["status"],dueOn:string|null):OrganizationTask=>({id,status,dueOn,title:id,description:"",projectId:"project",projectName:"Project",priority:"medium",assigneeId:"employee",assigneeName:"Employee",archivedAt:null,canWrite:true})
const request=(id:string,canManage:boolean,archivedAt:string|null,status:DepartmentRequest["status"]):DepartmentRequest=>({id,canManage,archivedAt,status,title:id,brief:"Brief",referenceUrl:null,departmentId:"dept",departmentName:"Marketing",isMine:false,requesterName:"Sender",priority:"medium",dueOn:null,decisionNote:"",reviewerName:null,reviewedAt:null,createdAt:"2026-11-30",taskId:null,taskStatus:null,taskArchived:false,assigneeName:null,result:null})
it("prioritizes actionable department requests, authorized reviews, then overdue tasks",()=>{
 const items=dashboardAttention([task("late","todo","2026-11-01"),task("review","in_review","2026-11-01")],[request("request",true,null,"submitted")],["review"],"2026-11-30")
 expect(items.map(i=>i.kind)).toEqual(["request","review","overdue"])
 expect(items[0].href).toBe("/requests?request=request")
})
it("does not advertise approval actions without review permission",()=>{expect(dashboardAttention([task("review","in_review","2026-11-01")],[],[],"2026-11-30")[0].action).toBe("View delivery")})
it("excludes archived, already decided and other department leads' requests",()=>{expect(dashboardAttention([],[request("archived",true,"2026-11-30","submitted"),request("accepted",true,null,"accepted"),request("private",false,null,"submitted")],[],"2026-11-30")).toEqual([])})
it("does not treat completed work or future tasks as overdue",()=>{expect(dashboardAttention([task("done","done","2026-11-01"),task("future","todo","2026-12-01")],[],[],"2026-11-30")).toEqual([])})

it("counts overdue reviews in both filters but lists each task once",()=>{
 const tasks=[task("review","in_review","2026-11-01"),task("late","todo","2026-11-02")]
 const items=dashboardAttention(tasks,[],["review"],"2026-11-30")
 expect(items).toHaveLength(2)
 expect(items.filter(i=>matchesAttention(i,"overdue"))).toHaveLength(2)
 expect(items.filter(i=>matchesAttention(i,"review"))).toHaveLength(1)
})
it("includes unassigned tasks and excludes archived tasks",()=>{
 const items=dashboardAttention([{...task("unassigned","todo",null),assigneeId:null},{...task("archived","todo","2026-11-01"),archivedAt:"2026-11-29"}],[],[],"2026-11-30")
 expect(items).toHaveLength(1)
 expect(matchesAttention(items[0],"unassigned")).toBe(true)
 expect(items[0].action).toBe("Assign owner")
})
it("puts urgent late work before lower priority work",()=>{
 const items=dashboardAttention([task("medium","todo","2026-11-01"),{...task("urgent","todo","2026-11-20"),priority:"urgent"}],[],[],"2026-11-30")
 expect(items[0].title).toBe("urgent")
})
