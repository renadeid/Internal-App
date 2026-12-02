import {beforeEach,expect,it,vi} from "vitest"
import {changeTaskDueDate,getTaskDueDates} from "./task-due-date-actions"
import {dateChangeInput} from "../task-due-dates"
const org="00000000-0000-4000-8000-000000000001",task="00000000-0000-4000-8000-000000000002",person="00000000-0000-4000-8000-000000000003",requestId="00000000-0000-4000-8000-000000000004"
const state=vi.hoisted(()=>({allowed:true,user:true,error:null as null|{code:string;message:string},calls:[] as unknown[]}))
vi.mock("./current-organizations",()=>({getAccessibleOrganizations:async()=>({status:"ready",organizations:state.allowed?[{id:"00000000-0000-4000-8000-000000000001"}]:[]})}))
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:state.user?{id:"actor"}:null}})},rpc:async(name:string,args:unknown)=>{state.calls.push({name,args});return {error:state.error,data:{changedAt:"2026-12-02",history:[]}}}})}))
const input={date:"2026-12-05",reason:"  Revision needs more time.  ",expectedDueOn:"2026-12-01",expectedAssignee:person,requestId}
beforeEach(()=>Object.assign(state,{allowed:true,user:true,error:null,calls:[]}))
it("sends the expected date and assignee with the required reason and retry key",async()=>{
 expect(await changeTaskDueDate(org,task,input)).toEqual({ok:true})
 expect(state.calls).toEqual([{name:"change_task_due_date",args:{target_organization:org,target_task:task,expected_due_on:input.expectedDueOn,expected_assignee:person,new_due_on:input.date,change_reason:"Revision needs more time.",request_id:requestId}}])
})
it.each(["2026-02-30","2026-13-01","tomorrow",""])("rejects invalid calendar dates before sending",async date=>{expect((await changeTaskDueDate(org,task,{...input,date})).ok).toBe(false);expect(state.calls).toEqual([])})
it("requires a nonempty bounded reason",()=>{expect(()=>dateChangeInput("2026-12-05"," ")).toThrow();expect(()=>dateChangeInput("2026-12-05","x".repeat(1001))).toThrow()})
it("accepts leap dates only in leap years",()=>{expect(()=>dateChangeInput("2028-02-29","Reason")).not.toThrow();expect(()=>dateChangeInput("2027-02-29","Reason")).toThrow()})
it("rejects inaccessible workspaces and expired sessions",async()=>{state.allowed=false;expect((await getTaskDueDates(org,task)).ok).toBe(false);state.allowed=true;state.user=false;expect((await changeTaskDueDate(org,task,input)).ok).toBe(false);expect(state.calls).toEqual([])})
it("explains concurrent changes without exposing internal errors",async()=>{state.error={code:"22023",message:"The date or assignee changed. Reopen this dialog before saving."};expect(await changeTaskDueDate(org,task,input)).toEqual({ok:false,message:state.error.message});state.error={code:"42501",message:"internal"};expect((await changeTaskDueDate(org,task,input)).ok).toBe(false)})
