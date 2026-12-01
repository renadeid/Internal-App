"use server"
import {createClient} from "@/lib/supabase/server"
import {validateRequestComment,type RequestCommentsPage} from "@/lib/request-comments"
const uuid=(id:string)=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
const failure=(error:unknown)=>({ok:false as const,message:error instanceof Error?error.message:"Discussion could not be loaded."})
async function context(org:string,request:string){
 if(!uuid(org)||!uuid(request))throw Error("Request unavailable.")
 const client=await createClient(),user=await client.auth.getUser()
 if(user.error||!user.data.user)throw Error("Sign in again to open this discussion.")
 return client
}
export async function getRequestComments(org:string,request:string,before:string|null=null){
 try{if(before!==null&&!uuid(before))throw Error("Reopen the discussion to load older comments.")
 const client=await context(org,request),result=await client.rpc("department_request_comments_page",{target_organization:org,target_request:request,before_comment:before})
 if(result.error)throw Error("Comments could not be loaded. Refresh and check your request access.")
 return {ok:true as const,page:result.data as unknown as RequestCommentsPage}
 }catch(error){return failure(error)}
}
export async function postRequestComment(org:string,request:string,id:string,body:string){
 try{const text=validateRequestComment(body);if(!uuid(id))throw Error("Reopen the request and try again.")
 const client=await context(org,request),result=await client.rpc("add_department_request_comment",{target_organization:org,target_request:request,comment_id:id,comment_body:text})
 if(result.error)throw Error(result.error.code==="22023"?result.error.message:"Comment could not be posted. Retry or check your request access.")
 return {ok:true as const}
 }catch(error){return failure(error)}
}
