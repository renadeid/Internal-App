import {expect,it} from "vitest"
import {availableDashboardDepartment,departmentPreferenceKey,readDashboardDepartment,saveDashboardDepartment} from "./dashboard-preferences"
function storage(){const data=new Map<string,string>();return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)},removeItem:(key:string)=>{data.delete(key)}}}
it("isolates department choices by both account and organization",()=>{
 const browser=storage(),key=departmentPreferenceKey("org-one","admin-one")
 saveDashboardDepartment(key,"marketing",browser)
 expect(readDashboardDepartment(key,browser)).toBe("marketing")
 expect(readDashboardDepartment(departmentPreferenceKey("org-one","admin-two"),browser)).toBeNull()
 expect(readDashboardDepartment(departmentPreferenceKey("org-two","admin-one"),browser)).toBeNull()
})
it("restores the choice from browser storage and can reset to all departments",()=>{
 const browser=storage(),key=departmentPreferenceKey("reload-org","user")
 browser.setItem(key,"marketing")
 expect(readDashboardDepartment(key,browser)).toBe("marketing")
 saveDashboardDepartment(key,null,browser)
 expect(readDashboardDepartment(key,browser)).toBeNull()
 expect(browser.getItem(key)).toBeNull()
})
it("falls back to memory when browser storage is blocked",()=>{
 const blocked={getItem:()=>{throw Error("blocked")},setItem:()=>{throw Error("blocked")},removeItem:()=>{throw Error("blocked")}}
 const key=departmentPreferenceKey("blocked-org","user")
 saveDashboardDepartment(key,"sales",blocked)
 expect(readDashboardDepartment(key,blocked)).toBe("sales")
 saveDashboardDepartment(key,null,blocked)
 expect(readDashboardDepartment(key,blocked)).toBeNull()
})
it("ignores removed or inaccessible department IDs",()=>{
 expect(availableDashboardDepartment("removed",[{id:"marketing"}])).toBeNull()
 expect(availableDashboardDepartment("marketing",[{id:"marketing"}])).toBe("marketing")
 expect(availableDashboardDepartment(null,[{id:"marketing"}])).toBeNull()
})
