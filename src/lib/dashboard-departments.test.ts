import {expect,it} from "vitest"
import {scopeDashboard} from "./dashboard-departments"
const data={
 projects:[{id:"marketing-project",leadDepartmentId:"marketing"},{id:"ops-project",leadDepartmentId:"operations"}],
 projectDepartments:[{project_id:"marketing-project",department_id:"operations"},{project_id:"unreadable-project",department_id:"operations"}],
 tasks:[{id:"marketing-task",projectId:"marketing-project"},{id:"ops-task",projectId:"ops-project"}],
 campaigns:[{id:"campaign",projectId:"marketing-project"}],
 assets:[{id:"marketing-asset",departmentIds:["marketing"]},{id:"ops-asset",departmentIds:["operations"]}],
 activity:[
  {id:"m",project_id:"marketing-project",campaign_id:null,asset_id:null},
  {id:"o",project_id:"ops-project",campaign_id:null,asset_id:null},
  {id:"asset",project_id:"marketing-project",campaign_id:null,asset_id:"ops-asset"},
  {id:"general",project_id:null,campaign_id:null,asset_id:null},
 ],
}
it("returns the complete accessible view for All departments",()=>{expect(scopeDashboard(data,null)).toBe(data)})
it("filters tasks, campaigns and project activity consistently",()=>{const view=scopeDashboard(data,"marketing");expect(view.projects.map(p=>p.id)).toEqual(["marketing-project"]);expect(view.tasks.map(t=>t.id)).toEqual(["marketing-task"]);expect(view.campaigns).toHaveLength(1);expect(view.activity.map(a=>a.id)).toEqual(["m"])})
it("includes participating department projects without inventing access",()=>{const view=scopeDashboard(data,"operations");expect(view.projects.map(p=>p.id)).toEqual(["marketing-project","ops-project"]);expect(view.projects.some(p=>p.id==="unreadable-project")).toBe(false)})
it("uses asset owner departments rather than the linked project's department",()=>{expect(scopeDashboard(data,"marketing").assets.map(a=>a.id)).toEqual(["marketing-asset"]);expect(scopeDashboard(data,"operations").activity.map(a=>a.id)).toContain("asset")})
it("shows an empty department without leaking general or other department content",()=>{const view=scopeDashboard(data,"sales");for(const key of ["projects","tasks","campaigns","assets","activity"] as const)expect(view[key]).toEqual([])})
