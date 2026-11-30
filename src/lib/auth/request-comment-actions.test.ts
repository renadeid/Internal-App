import {beforeEach,expect,it,vi} from "vitest"
import {getRequestComments,postRequestComment} from "./request-comment-actions"
const org="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",request="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",comment="cccccccc-cccc-4ccc-8ccc-cccccccccccc"
const state=vi.hoisted(()=>({signedIn:true,rpc:vi.fn(),error:null as null|{code:string;message:string}}))
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({data:{user:state.signedIn?{id:"actor"}:null},error:null})},rpc:async(...args:unknown[])=>{state.rpc(...args);return {data:{comments:[],canComment:true,hasMore:false},error:state.error}}})}))
beforeEach(()=>{state.signedIn=true;state.error=null;state.rpc.mockClear()})
it("passes exact organization, request and retry token to the protected RPC",async()=>{expect(await postRequestComment(org,request,comment," Reply ")).toEqual({ok:true});expect(state.rpc).toHaveBeenCalledWith("add_department_request_comment",{target_organization:org,target_request:request,comment_id:comment,comment_body:"Reply"})})
it("passes the scoped cursor for older comments",async()=>{expect(await getRequestComments(org,request,comment)).toMatchObject({ok:true});expect(state.rpc).toHaveBeenCalledWith("department_request_comments_page",{target_organization:org,target_request:request,before_comment:comment})})
it("does not query with invalid IDs or empty comments",async()=>{expect(await getRequestComments(org,"invalid")).toMatchObject({ok:false});expect(await postRequestComment(org,request,comment," ")).toMatchObject({ok:false});expect(state.rpc).not.toHaveBeenCalled()})
it("does not query for signed-out users",async()=>{state.signedIn=false;expect(await getRequestComments(org,request)).toMatchObject({ok:false});expect(state.rpc).not.toHaveBeenCalled()})
it("preserves the archived request explanation",async()=>{state.error={code:"22023",message:"Restore the request before adding a comment."};expect(await postRequestComment(org,request,comment,"Reply")).toEqual({ok:false,message:state.error.message})})
it("does not report a denied write as posted",async()=>{state.error={code:"42501",message:"Denied"};expect(await postRequestComment(org,request,comment,"Reply")).toMatchObject({ok:false})})
