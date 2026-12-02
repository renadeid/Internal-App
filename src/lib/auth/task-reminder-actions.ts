"use server"
import {createClient} from "@/lib/supabase/server"
import {getAccessibleOrganizations} from "./current-organizations"
import {reminderMessage,type TaskReminderPanel} from "@/lib/task-reminders"
const uuid=(value:string)=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
async function context(org:string,task:string){
 if(!uuid(org)||!uuid(task))throw Error("Task unavailable.")
 const access=await getAccessibleOrganizations()
 if(access.status!=="ready"||!access.organizations.some(item=>item.id===org))throw Error("Workspace unavailable.")
 const client=await createClient(),user=await client.auth.getUser()
 if(user.error||!user.data.user)throw Error("Sign in again to send a reminder.")
 return client
}
const failure=(error:unknown)=>({ok:false as const,message:error instanceof Error?error.message:"Reminder unavailable."})
export async function getTaskReminder(org:string,task:string){
 try{const client=await context(org,task),result=await client.rpc("task_reminder_panel",{target_organization:org,target_task:task})
 if(result.error)throw Error("Reminder could not be loaded. Check your access and the task-reminders database update.")
 return {ok:true as const,panel:result.data as unknown as TaskReminderPanel}
 }catch(error){return failure(error)}
}
export async function sendTaskReminder(org:string,task:string,input:{recipientId:string;requestId:string;message:string}){
 try{if(!input||!uuid(input.recipientId)||!uuid(input.requestId))throw Error("Reopen this reminder before sending.")
 const message=reminderMessage(input.message),client=await context(org,task)
 const result=await client.rpc("send_task_reminder",{target_organization:org,target_task:task,expected_assignee:input.recipientId,request_id:input.requestId,reminder_message:message})
 if(result.error)throw Error(result.error.code==="22023"?result.error.message:"Reminder could not be sent. Refresh and check your task access.")
 return {ok:true as const,result:result.data as unknown as {sentAt:string;alreadySent:boolean}}
 }catch(error){return failure(error)}
}
