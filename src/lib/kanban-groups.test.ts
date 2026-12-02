import {expect,it} from "vitest"
import {kanbanGroups} from "./kanban-groups"
import type {OrganizationTask} from "./auth/organization-tasks"
const task=(id:string,assigneeId:string|null,status:OrganizationTask["status"]="todo"):OrganizationTask=>({id,assigneeId,assigneeName:assigneeId?"Same name":null,status,projectId:"p",projectName:"Project",title:id,description:"",priority:"medium",dueOn:null,archivedAt:null,canWrite:true})
it("keeps people with identical names in separate columns by identity",()=>{const groups=kanbanGroups([task("1","a"),task("2","b"),task("3",null)],"assignee");expect(groups.map(g=>g.tasks.map(t=>t.id))).toEqual([["3"],["1"],["2"]])})
it("never seeds review or approval from Add task",()=>{const groups=kanbanGroups([task("1","a","in_review")],"status");expect(groups.find(g=>g.key==="in_review")?.seed).toBeNull();expect(groups.find(g=>g.key==="done")?.seed).toBeNull();expect(groups.find(g=>g.key==="in_progress")?.seed).toEqual({status:"in_progress"})})
it("keeps empty status and priority lanes available",()=>{expect(kanbanGroups([],"status")).toHaveLength(4);expect(kanbanGroups([],"priority").map(g=>g.key)).toEqual(["urgent","high","medium","low"])})
