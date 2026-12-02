"use client"
import {useCallback,useSyncExternalStore} from "react"
import {availableDashboardDepartment,departmentPreferenceKey,readDashboardDepartment,saveDashboardDepartment} from "@/lib/dashboard-preferences"
const eventName="roaya-dashboard-department"
const subscribe=(onChange:()=>void)=>{window.addEventListener(eventName,onChange);return()=>window.removeEventListener(eventName,onChange)}
const serverSnapshot=()=>null
function storage(){try{return window.sessionStorage}catch{return undefined}}
export function useDashboardDepartment(organizationId:string,userId:string,departments:{id:string}[]){
 const key=departmentPreferenceKey(organizationId,userId)
 const read=useCallback(()=>readDashboardDepartment(key,storage()),[key])
 const stored=useSyncExternalStore(subscribe,read,serverSnapshot)
 const selected=availableDashboardDepartment(stored,departments)
 const setSelected=useCallback((id:string|null)=>{saveDashboardDepartment(key,id,storage());window.dispatchEvent(new Event(eventName))},[key])
 return [selected,setSelected] as const
}
