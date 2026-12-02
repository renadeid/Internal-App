type PreferenceStorage=Pick<Storage,"getItem"|"setItem"|"removeItem">
const memory=new Map<string,string|null>()
export function departmentPreferenceKey(organizationId:string,userId:string){return `roaya:dashboard-department:${organizationId}:${userId}`}
export function readDashboardDepartment(key:string,storage?:PreferenceStorage){
 try{return storage?.getItem(key)??memory.get(key)??null}catch{return memory.get(key)??null}
}
export function saveDashboardDepartment(key:string,id:string|null,storage?:PreferenceStorage){
 memory.set(key,id)
 try{if(id)storage?.setItem(key,id);else storage?.removeItem(key)}catch{/* Keep the in-memory preference if browser storage is blocked. */}
}
export function availableDashboardDepartment(id:string|null,departments:{id:string}[]){return id&&departments.some(department=>department.id===id)?id:null}
