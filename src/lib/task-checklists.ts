export type ChecklistItem={id:string;title:string;completedAt:string|null;removedAt:string|null;updatedAt:string}
export type TaskChecklistPanel={canManage:boolean;canToggle:boolean;items:ChecklistItem[]}
export type ChecklistAction="add"|"rename"|"toggle"|"remove"|"restore"
export function checklistTitle(title:string){
 if(typeof title!=="string"||!title.trim()||title.trim().length>240)throw Error("Enter a step of up to 240 characters.")
 return title.trim()
}
export function checklistProgress(items:ChecklistItem[]){
 const active=items.filter(i=>!i.removedAt),done=active.filter(i=>i.completedAt).length
 return {total:active.length,done,percent:active.length?Math.round(done/active.length*100):0}
}
