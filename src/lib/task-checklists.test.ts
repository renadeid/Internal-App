import {expect,it} from "vitest"
import {checklistProgress,checklistTitle,type ChecklistItem} from "./task-checklists"
it("ignores removed steps when computing delivery progress",()=>{
 const item=(completedAt:string|null,removedAt:string|null):ChecklistItem=>({id:"step",title:"Draft",completedAt,removedAt,updatedAt:"2026-11-30"})
 expect(checklistProgress([item("done",null),item(null,null),item("done","removed")])).toEqual({total:2,done:1,percent:50})
 expect(checklistProgress([item("done","removed")])).toEqual({total:0,done:0,percent:0})
})
it("trims steps and rejects empty or overlong text",()=>{
 expect(checklistTitle(" Draft ")).toBe("Draft")
 expect(()=>checklistTitle("  ")).toThrow()
 expect(()=>checklistTitle("x".repeat(241))).toThrow()
})
