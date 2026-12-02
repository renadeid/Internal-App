export type TaskDueDatePanel={canChange:boolean;taskTitle:string;dueOn:string|null;assigneeId:string|null;assigneeName:string|null;history:{id:string;oldDueOn:string|null;newDueOn:string;reason:string;changedBy:string;createdAt:string}[]}
export function dateChangeInput(date:string,reason:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+"T12:00:00Z"))||new Date(date+"T12:00:00Z").toISOString().slice(0,10)!==date)throw Error("Choose a valid due date.")
 const text=reason.trim()
 if(!text||text.length>1000)throw Error("Enter a reason of 1 to 1000 characters.")
 return {date,reason:text}
}
