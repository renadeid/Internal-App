"use client"
import {createContext,useContext,useEffect,useState,useCallback} from "react"
import {usePathname} from "next/navigation"
import {useOrganization} from "@/components/auth/organization-provider"
import {getWorkspaceOverview} from "@/lib/auth/workspace-overview"
type Result=Awaited<ReturnType<typeof getWorkspaceOverview>>
const Context=createContext<{result:Result|null;refresh:()=>void;updatedAt:string|null;isRefreshing:boolean}>({result:null,refresh:()=>{},updatedAt:null,isRefreshing:false})
export function LiveWorkspaceProvider({children}:{children:React.ReactNode}){const {activeOrganization}=useOrganization();return <LiveWorkspace key={activeOrganization?.id??"none"} organizationId={activeOrganization?.id}>{children}</LiveWorkspace>}
function LiveWorkspace({organizationId,children}:{organizationId?:string;children:React.ReactNode}){
 const [snapshot,setSnapshot]=useState<{result:Result|null;updatedAt:string|null;generation:number;path:string|null}>({result:null,updatedAt:null,generation:-1,path:null});const [generation,setGeneration]=useState(0);const path=usePathname();const refresh=useCallback(()=>setGeneration(v=>v+1),[])
 useEffect(()=>{if(!organizationId)return;let active=true;getWorkspaceOverview(organizationId).then(result=>{if(active)setSnapshot(previous=>({result,updatedAt:result.status==="ready"?new Date().toISOString():previous.updatedAt,generation,path}))}).catch(()=>{if(active)setSnapshot(previous=>({...previous,result:{status:"error"},generation,path}))});return()=>{active=false}},[organizationId,path,generation])
 useEffect(()=>{window.addEventListener("focus",refresh);return()=>window.removeEventListener("focus",refresh)},[refresh])
 return <Context.Provider value={{result:snapshot.result,refresh,updatedAt:snapshot.updatedAt,isRefreshing:!!organizationId&&(snapshot.generation!==generation||snapshot.path!==path)}}>{children}</Context.Provider>
}
export function useLiveWorkspace(){return useContext(Context)}
