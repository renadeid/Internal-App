"use server"
import {createClient} from "@/lib/supabase/server"
import {checklistTitle,type ChecklistAction,type TaskChecklistPanel} from "@/lib/task-checklists"
const uuid=(value:string)=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
const failure=(error:unknown)=>({ok:false as const,message:error instanceof Error?error.message:"Checklist unavailable."})
async function context(org:string,task:string){
 if(!uuid(org)||!uuid(task))throw Error("Task unavailable.")
 const client=await createClient(),user=await client.auth.getUser()
 if(user.error||!user.data.user)throw Error("Sign in again to open this checklist.")
 return client
}
export async function getTaskChecklist(org:string,task:string){
 try{const client=await context(org,task),result=await client.rpc("task_checklist_panel",{target_organization:org,target_task:task})
 if(result.error)throw Error("Checklist could not be loaded. Refresh and check your task access.")
 return {ok:true as const,panel:result.data as unknown as TaskChecklistPanel}
 }catch(error){return failure(error)}
}
export async function changeTaskChecklist(org:string,task:string,input:{id:string;action:ChecklistAction;title?:string;complete?:boolean;expectedUpdatedAt?:string}){
 try{if(!input||!uuid(input.id)||!["add","rename","toggle","remove","restore"].includes(input.action))throw Error("Reopen this task and try again.")
 const title=input.action==="add"||input.action==="rename"?checklistTitle(input.title??""):""
 if(input.action==="toggle"&&typeof input.complete!=="boolean")throw Error("Choose complete or incomplete.")
 if(input.action!=="add"&&(!input.expectedUpdatedAt||!Number.isFinite(Date.parse(input.expectedUpdatedAt))))throw Error("Refresh the checklist before editing.")
 const client=await context(org,task),result=await client.rpc("change_task_checklist",{target_organization:org,target_task:task,item_id:input.id,action:input.action,item_title:title,is_complete:input.complete??false,expected_updated_at:input.expectedUpdatedAt??null})
 if(result.error)throw Error(result.error.code==="22023"?result.error.message:"Checklist could not be updated. Refresh to check the task status and your access.")
 return {ok:true as const}
 }catch(error){return failure(error)}
}
