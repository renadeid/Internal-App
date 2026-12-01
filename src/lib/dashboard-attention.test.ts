import {expect,it} from "vitest"
import {dashboardAttention} from "./dashboard-attention"
import type {OrganizationTask} from "./auth/organization-tasks"
import type {DepartmentRequest} from "./department-requests"
const task=(id:string,status:OrganizationTask["status"],dueOn:string|null):OrganizationTask=>({id,status,dueOn,title:id,description:"",projectId:"project",projectName:"Project",priority:"medium",assigneeId:"employee",assigneeName:"Employee",archivedAt:null,canWrite:true})
const request=(id:string,canManage:boolean,archivedAt:string|null,status:DepartmentRequest["status"]):DepartmentRequest=>({id,canManage,archivedAt,status,title:id,brief:"Brief",referenceUrl:null,departmentId:"dept",departmentName:"Marketing",isMine:false,requesterName:"Sender",priority:"medium",dueOn:null,decisionNote:"",reviewerName:null,reviewedAt:null,createdAt:"2026-11-30",taskId:null,taskStatus:null,taskArchived:false,assigneeName:null,result:null})
it("prioritizes actionable department requests, authorized reviews, then overdue tasks",()=>{
 const items=dashboardAttention([task("late","todo","2026-11-01"),task("review","in_review","2026-11-01")],[request("request",true,null,"submitted")],["review"],"2026-11-30")
 expect(items.map(i=>i.kind)).toEqual(["request","review","overdue"])
 expect(items[0].href).toBe("/requests?request=request")
})
it("does not advertise approval actions without review permission",()=>{expect(dashboardAttention([task("review","in_review","2026-11-01")],[],[],"2026-11-30")).toEqual([])})
it("excludes archived, already decided and other department leads' requests",()=>{expect(dashboardAttention([],[request("archived",true,"2026-11-30","submitted"),request("accepted",true,null,"accepted"),request("private",false,null,"submitted")],[],"2026-11-30")).toEqual([])})
it("does not treat completed work or future tasks as overdue",()=>{expect(dashboardAttention([task("done","done","2026-11-01"),task("future","todo","2026-12-01")],[],[],"2026-11-30")).toEqual([])})
