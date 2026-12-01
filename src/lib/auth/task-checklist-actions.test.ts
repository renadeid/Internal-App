import {beforeEach,expect,it,vi} from "vitest"
import {changeTaskChecklist,getTaskChecklist} from "./task-checklist-actions"
const org="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",task="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",id="cccccccc-cccc-4ccc-8ccc-cccccccccccc"
const state=vi.hoisted(()=>({signedIn:true,rpc:vi.fn(),error:null as null|{code:string;message:string}}))
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({data:{user:state.signedIn?{id:"actor"}:null},error:null})},rpc:async(...args:unknown[])=>{state.rpc(...args);return {data:{items:[],canManage:true,canToggle:true},error:state.error}}})}))
beforeEach(()=>{state.signedIn=true;state.error=null;state.rpc.mockClear()})
it("scopes writes and preserves retry IDs",async()=>{
 expect(await changeTaskChecklist(org,task,{id,action:"add",title:" Draft "})).toEqual({ok:true})
 expect(state.rpc).toHaveBeenCalledWith("change_task_checklist",{target_organization:org,target_task:task,item_id:id,action:"add",item_title:"Draft",is_complete:false,expected_updated_at:null})
})
it("requires a version and explicit completion state before toggling",async()=>{
 expect(await changeTaskChecklist(org,task,{id,action:"toggle",complete:true})).toMatchObject({ok:false})
 expect(await changeTaskChecklist(org,task,{id,action:"toggle",expectedUpdatedAt:"2026-11-30T12:00:00Z"})).toMatchObject({ok:false})
 expect(state.rpc).not.toHaveBeenCalled()
})
it("rejects invalid scope and signed-out readers",async()=>{
 expect(await getTaskChecklist(org,"invalid")).toMatchObject({ok:false})
 state.signedIn=false
 expect(await getTaskChecklist(org,task)).toMatchObject({ok:false})
 expect(state.rpc).not.toHaveBeenCalled()
})
it("reports failed writes and preserves stale-version explanations",async()=>{
 state.error={code:"22023",message:"Refresh this checklist; the step changed."}
 expect(await changeTaskChecklist(org,task,{id,action:"add",title:"Draft"})).toEqual({ok:false,message:state.error.message})
 state.error={code:"42501",message:"Denied"}
 expect(await changeTaskChecklist(org,task,{id,action:"add",title:"Draft"})).toMatchObject({ok:false})
})
