"use server"
import {createClient} from "@/lib/supabase/server"
import {getAccessibleOrganizations} from "./current-organizations"
import {dateChangeInput,type TaskDueDatePanel} from "@/lib/task-due-dates"
const uuid=(value:string)=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
async function context(org:string,task:string){
 if(!uuid(org)||!uuid(task))throw Error("Task unavailable.")
 const access=await getAccessibleOrganizations()
 if(access.status!=="ready"||!access.organizations.some(item=>item.id===org))throw Error("Workspace unavailable.")
 const client=await createClient(),user=await client.auth.getUser()
 if(user.error||!user.data.user)throw Error("Sign in again to continue.")
 return client
}
const failure=(error:unknown)=>({ok:false as const,message:error instanceof Error?error.message:"Due date unavailable."})
export async function getTaskDueDates(org:string,task:string){
 try{const client=await context(org,task),result=await client.rpc("task_due_date_panel",{target_organization:org,target_task:task})
 if(result.error)throw Error("Due date history could not be loaded. Refresh to check your task access.")
 return {ok:true as const,panel:result.data as unknown as TaskDueDatePanel}
 }catch(error){return failure(error)}
}
export async function changeTaskDueDate(org:string,task:string,input:{date:string;reason:string;expectedDueOn:string|null;expectedAssignee:string|null;requestId:string}){
 try{if(!input||!uuid(input.requestId)||(input.expectedAssignee!==null&&!uuid(input.expectedAssignee))||(input.expectedDueOn!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(input.expectedDueOn)))throw Error("Reopen this dialog before saving.")
 const value=dateChangeInput(input.date,input.reason),client=await context(org,task)
 const result=await client.rpc("change_task_due_date",{target_organization:org,target_task:task,expected_due_on:input.expectedDueOn,expected_assignee:input.expectedAssignee,new_due_on:value.date,change_reason:value.reason,request_id:input.requestId})
 if(result.error)throw Error(result.error.code==="22023"?result.error.message:"Due date could not be changed. Refresh to check the task status and your access.")
 return {ok:true as const}
 }catch(error){return failure(error)}
}
