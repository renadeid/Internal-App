import type { OrganizationProject } from "@/lib/auth/organization-projects"
import type { OrganizationTask } from "@/lib/auth/organization-tasks"
import type { SharedAsset } from "@/lib/shared-assets"

type Activity={project_id:string|null;campaign_id:string|null;asset_id:string|null;task_id?:string|null}
export function scopeDashboard<P extends Pick<OrganizationProject,"id"|"leadDepartmentId">,T extends Pick<OrganizationTask,"id"|"projectId">,A extends Pick<SharedAsset,"id"|"departmentIds">,C extends {id:string;projectId:string},E extends Activity>(
 data:{projects:P[];tasks:T[];assets:A[];campaigns:C[];activity:E[];projectDepartments:{project_id:string;department_id:string}[]},departmentId:string|null
){
 if(!departmentId)return data
 const projectIds=new Set(data.projects.filter(p=>p.leadDepartmentId===departmentId).map(p=>p.id))
 for(const link of data.projectDepartments)if(link.department_id===departmentId)projectIds.add(link.project_id)
 const projects=data.projects.filter(p=>projectIds.has(p.id)),tasks=data.tasks.filter(t=>projectIds.has(t.projectId))
 const assets=data.assets.filter(a=>a.departmentIds?.includes(departmentId)),campaigns=data.campaigns.filter(c=>projectIds.has(c.projectId))
 const taskIds=new Set(tasks.map(t=>t.id)),assetIds=new Set(assets.map(a=>a.id)),campaignIds=new Set(campaigns.map(c=>c.id))
 const activity=data.activity.filter(e=>e.asset_id?assetIds.has(e.asset_id):e.task_id?taskIds.has(e.task_id):e.campaign_id?campaignIds.has(e.campaign_id):e.project_id?projectIds.has(e.project_id):false)
 return {...data,projects,tasks,assets,campaigns,activity}
}
