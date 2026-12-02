import {beforeEach,expect,it,vi} from "vitest"
import {assignUnassignedTask} from "./task-creation-actions"
const member="00000000-0000-4000-8000-000000000003"
const input={organizationId:"org",projectId:"00000000-0000-4000-8000-000000000001",taskId:"00000000-0000-4000-8000-000000000002",assigneeId:member}
const state=vi.hoisted(()=>({role:"org_admin",allowed:true,signedIn:true,archived:false,count:1,writes:[] as unknown[],conditions:[] as unknown[],code:null as string|null}))
vi.mock("./current-organizations",()=>({getAccessibleOrganizations:async()=>({status:"ready",organizations:state.allowed?[{id:"org"}]:[]})}))
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({
 auth:{getUser:async()=>({data:{user:state.signedIn?{id:"actor"}:null},error:null})},
 from:(table:string)=>{
  let write=false
  const result=()=>({error:write&&state.code?{code:state.code}:null,count:state.count,data:table==="organization_memberships"?{role:state.role}:table==="projects"?{id:input.projectId,archived_at:state.archived?"2026-12-01":null}:table==="project_members"?[{profile_id:member}]:table==="profiles"?[{id:member,full_name:"Employee",email:"employee@example.test"}]:null})
  const query={select:()=>query,eq:()=>query,in:()=>query,is:(...args:unknown[])=>{state.conditions.push(args);return query},neq:(...args:unknown[])=>{state.conditions.push(args);return query},maybeSingle:async()=>result(),update:(payload:unknown)=>{write=true;state.writes.push(payload);return query},then:(resolve:(value:unknown)=>unknown)=>Promise.resolve(result()).then(resolve)}
  return query
 }
})}))
beforeEach(()=>Object.assign(state,{role:"org_admin",allowed:true,signedIn:true,archived:false,count:1,writes:[],conditions:[],code:null}))
it("assigns only the assignee and guards against concurrent assignment and archived or done tasks",async()=>{
 expect(await assignUnassignedTask(input)).toEqual({status:"updated"})
 expect(state.writes).toEqual([{assignee_id:member}])
 expect(state.conditions).toEqual([["assignee_id",null],["archived_at",null],["status","done"]])
})
it.each(["admin","team_lead","member","viewer"])("rejects the %s role",async role=>{state.role=role;expect(await assignUnassignedTask(input)).toEqual({status:"denied"});expect(state.writes).toEqual([])})
it("rejects employees without project access",async()=>{expect((await assignUnassignedTask({...input,assigneeId:"00000000-0000-4000-8000-000000000004"})).status).toBe("invalid");expect(state.writes).toEqual([])})
it("rejects archived projects",async()=>{state.archived=true;expect((await assignUnassignedTask(input)).status).toBe("invalid");expect(state.writes).toEqual([])})
it("reports a changed task without silently succeeding",async()=>{state.count=0;expect((await assignUnassignedTask(input)).status).toBe("invalid")})
it("rejects inaccessible workspaces and signed out callers",async()=>{state.allowed=false;expect((await assignUnassignedTask(input)).status).toBe("rejected");state.allowed=true;state.signedIn=false;expect((await assignUnassignedTask(input)).status).toBe("rejected");expect(state.writes).toEqual([])})
