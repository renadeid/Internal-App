import {beforeEach,expect,it,vi} from "vitest"
import {getTaskReminder,sendTaskReminder} from "./task-reminder-actions"
const org="00000000-0000-4000-8000-000000000001",task="00000000-0000-4000-8000-000000000002",recipientId="00000000-0000-4000-8000-000000000003",requestId="00000000-0000-4000-8000-000000000004"
const state=vi.hoisted(()=>({allowed:true,user:true,error:null as null|{code:string;message:string},calls:[] as unknown[]}))
vi.mock("./current-organizations",()=>({getAccessibleOrganizations:async()=>({status:"ready",organizations:state.allowed?[{id:"00000000-0000-4000-8000-000000000001"}]:[]})}))
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:state.user?{id:"actor"}:null}})},rpc:async(name:string,args:unknown)=>{state.calls.push({name,args});return {error:state.error,data:name==="task_reminder_panel"?{canSend:true,recipientId:"recipient"}:{sentAt:"2026-12-01T12:00:00Z",alreadySent:false}}}})}))
beforeEach(()=>Object.assign(state,{allowed:true,user:true,error:null,calls:[]}))
it("sends trimmed text with the expected recipient and idempotency key",async()=>{
 expect((await sendTaskReminder(org,task,{recipientId,requestId,message:"  Please submit the draft.  "})).ok).toBe(true)
 expect(state.calls).toEqual([{name:"send_task_reminder",args:{target_organization:org,target_task:task,expected_assignee:recipientId,request_id:requestId,reminder_message:"Please submit the draft."}}])
})
it.each(["", " ", "x".repeat(601)])("rejects invalid message lengths",async message=>{expect((await sendTaskReminder(org,task,{recipientId,requestId,message})).ok).toBe(false);expect(state.calls).toEqual([])})
it("rejects inaccessible organizations and signed out users",async()=>{state.allowed=false;expect((await getTaskReminder(org,task)).ok).toBe(false);state.allowed=true;state.user=false;expect((await sendTaskReminder(org,task,{recipientId,requestId,message:"Reminder"})).ok).toBe(false);expect(state.calls).toEqual([])})
it("explains database cooldown and recipient-change rejections",async()=>{state.error={code:"22023",message:"The assignee changed. Reopen the reminder before sending."};expect(await sendTaskReminder(org,task,{recipientId,requestId,message:"Reminder"})).toEqual({ok:false,message:state.error.message})})
it("does not expose internal database errors",async()=>{state.error={code:"42501",message:"internal detail"};expect(await sendTaskReminder(org,task,{recipientId,requestId,message:"Reminder"})).toEqual({ok:false,message:"Reminder could not be sent. Refresh and check your task access."})})
