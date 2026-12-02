import {expect,it} from "vitest"
import {projectHealth} from "./project-health"
import type {OrganizationTask} from "./auth/organization-tasks"
const project={id:"p",status:"in_progress" as const,dueOn:"2026-12-20"}
const task=(id:string,extra:Partial<OrganizationTask>={}):OrganizationTask=>({id,title:id,projectId:"p",projectName:"Project",description:"",status:"todo",priority:"medium",assigneeId:null,assigneeName:null,dueOn:null,archivedAt:null,canWrite:true,...extra})
const today="2026-12-01"
it("flags a passed project deadline with a concrete reason",()=>{
 const health=projectHealth({...project,dueOn:"2026-11-30"},[task("open")],today)
 expect(health.label).toBe("Deadline passed");expect(health.attention).toBe(true);expect(health.reasons).toContain("Project deadline: 1 day late")
})
it("flags late tasks even if the project deadline is still ahead",()=>{
 const health=projectHealth(project,[task("late",{dueOn:"2026-11-30"}),task("review",{dueOn:"2026-11-20",status:"in_review"})],today)
 expect(health.label).toBe("At risk");expect(health.late).toBe(2);expect(health.reasons).toContain("2 overdue tasks")
})
it("does not give an empty project a misleading percentage",()=>{
 const health=projectHealth(project,[],today)
 expect(health.label).toBe("Not planned");expect(health.percent).toBeNull();expect(health.attention).toBe(true)
})
it("completed tasks do not falsely create a delivery risk after a deadline",()=>{
 const health=projectHealth({...project,dueOn:"2026-11-30"},[task("done",{status:"done",dueOn:"2026-11-01"})],today)
 expect(health.label).toBe("Tasks complete");expect(health.attention).toBe(false);expect(health.percent).toBe(100)
})
it("excludes archived tasks and other projects from progress and late counts",()=>{
 const health=projectHealth(project,[task("archived",{archivedAt:today,dueOn:"2026-11-01"}),task("other",{projectId:"other",dueOn:"2026-11-01"}),task("done",{status:"done"}),task("open")],today)
 expect(health.total).toBe(2);expect(health.late).toBe(0);expect(health.percent).toBe(50);expect(health.label).toBe("On track")
})
it("keeps paused projects distinct but still reports overdue work",()=>{
 expect(projectHealth({...project,status:"on_hold"},[task("open")],today).label).toBe("On hold")
 const late=projectHealth({...project,status:"on_hold"},[task("late",{dueOn:"2026-11-30"})],today)
 expect(late.label).toBe("At risk");expect(late.reasons).toContain("Project is on hold")
})
it("distinguishes approaching deadlines from missing dates",()=>{
 expect(projectHealth({...project,dueOn:"2026-12-07"},[task("open")],today).label).toBe("Due soon")
 expect(projectHealth({...project,dueOn:null},[task("open")],today).label).toBe("No deadline")
})
