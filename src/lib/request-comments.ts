export type RequestComment={id:string;body:string;createdAt:string;author:string;isMine:boolean}
export type RequestCommentsPage={comments:RequestComment[];canComment:boolean;hasMore:boolean}
export function validateRequestComment(body:string){
 if(typeof body!=="string"||!body.trim()||body.trim().length>4000)throw Error("Write a comment of up to 4,000 characters.")
 return body.trim()
}
