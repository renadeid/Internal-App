import {expect,it} from "vitest"
import {dashboardWorkload,workloadTaskHref} from "./dashboard-workload"
import type {OrganizationTask} from "./auth/organization-tasks"
const task=(id:string,changes:Partial<OrganizationTask>={}):OrganizationTask=>({id,title:id,projectId:"project",projectName:"Project",description:"",status:"todo",priority:"medium",assigneeId:"a",assigneeName:"Alex",dueOn:null,archivedAt:null,canWrite:true,...changes})
it("counts open work and overlapping urgency and deadline indicators without counting completed, archived or unassigned work",()=>{
 const people=dashboardWorkload([task("late",{dueOn:"2026-11-30",priority:"urgent"}),task("today",{dueOn:"2026-12-01"}),task("six-days",{dueOn:"2026-12-07"}),task("seven-days",{dueOn:"2026-12-08"}),task("done",{status:"done",dueOn:"2026-11-01"}),task("archived",{archivedAt:"2026-11-30"}),task("unassigned",{assigneeId:null})],"2026-12-01")
 expect(people).toEqual([{id:"a",name:"Alex",open:4,overdue:1,urgent:1,dueSoon:2}])
})
it("keeps employees with matching names separate and prioritizes late then urgent work",()=>{
 const people=dashboardWorkload([task("normal"),task("urgent",{assigneeId:"b",priority:"urgent"}),task("late",{assigneeId:"c",dueOn:"2026-11-30"})],"2026-12-01")
 expect(people.map(person=>person.id)).toEqual(["c","b","a"])
 expect(people.map(person=>person.open)).toEqual([1,1,1])
})
it("links to exact employee IDs and retains the selected department",()=>{
 const url=new URL(workloadTaskHref("employee-id","marketing"),"https://example.test")
 expect(Object.fromEntries(url.searchParams)).toEqual({assignee:"employee-id",status:"open",department:"marketing"})
 expect(new URL(workloadTaskHref("employee-id",null),"https://example.test").searchParams.has("department")).toBe(false)
})
