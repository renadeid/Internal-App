export type TaskReminderPanel={canSend:boolean;reason:string|null;recipientId:string|null;recipientName:string|null;taskTitle:string;lastSentAt:string|null;nextAllowedAt:string|null}
export function reminderMessage(value:string){
 const text=value.trim()
 if(!text||text.length>600)throw Error("Enter a reminder message of 1 to 600 characters.")
 return text
}
export const defaultReminder="This task is overdue. Please update its status or submit your work for review."
