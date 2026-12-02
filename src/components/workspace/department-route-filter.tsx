"use client"
import {createContext,useContext} from "react"
import {useSearchParams} from "next/navigation"
import Link from "next/link"
import {useLiveWorkspace} from "./live-workspace-provider"
import {scopeDashboard} from "@/lib/dashboard-departments"
const Context=createContext<Set<string>|null>(null)
export function useDepartmentProjectIds(){return useContext(Context)}
export function DepartmentRouteFilter({children}:{children:React.ReactNode}){
 const params=useSearchParams(),id=params.get("department"),{result}=useLiveWorkspace()
 const remaining=new URLSearchParams(params.toString());remaining.delete("department")
 if(!id)return children
 if(!result)return <p role="status">Loading department content…</p>
 if(result.status!=="ready")return <p role="alert">Department content could not be loaded. Refresh to try again.</p>
 const department=result.departments.find(d=>d.id===id)
 const projects=department?scopeDashboard(result,id).projects:[]
 return <Context.Provider value={new Set(projects.map(p=>p.id))}><div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"><span>Department: <strong>{department?.name??"Unavailable department"}</strong></span><Link href={"?"+remaining.toString()} className="text-primary underline underline-offset-4">Show all departments</Link></div>{children}</Context.Provider>
}
