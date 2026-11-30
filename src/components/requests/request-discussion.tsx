"use client"
import {useEffect,useRef,useState} from "react"
import {MessageSquare,RefreshCw,Send} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Textarea} from "@/components/ui/textarea"
import {getRequestComments,postRequestComment} from "@/lib/auth/request-comment-actions"
import type {RequestCommentsPage} from "@/lib/request-comments"

const date=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"})
export function RequestDiscussion({org,requestId,archived,disabled,onBusyChange}:{org:string;requestId:string;archived:boolean;disabled:boolean;onBusyChange:(busy:boolean)=>void}){
 const [page,setPage]=useState<RequestCommentsPage|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState(""),[generation,setGeneration]=useState(0)
 const [body,setBody]=useState(""),[posting,setPosting]=useState(false),[loadingOlder,setLoadingOlder]=useState(false)
 const ticket=useRef<string|null>(null),sending=useRef(false),mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 useEffect(()=>{let active=true;getRequestComments(org,requestId).then(result=>{if(!active)return;if(result.ok){setPage(result.page);setError("")}else setError(result.message)}).catch(()=>{if(active)setError("Comments could not be loaded. Retry to reconnect.")});return()=>{active=false}},[org,requestId,generation])
 async function older(){if(!page?.hasMore||loadingOlder)return;setLoadingOlder(true);setError("");try{const result=await getRequestComments(org,requestId,page.comments.at(-1)?.id??null);if(!mounted.current)return;if(result.ok)setPage(current=>current?{...result.page,comments:[...current.comments,...result.page.comments.filter(c=>!current.comments.some(old=>old.id===c.id))]}:result.page);else setError(result.message)}catch{if(mounted.current)setError("Older comments could not be loaded. Try again.")}finally{if(mounted.current)setLoadingOlder(false)}}
 async function send(){if(sending.current||disabled||!body.trim())return;sending.current=true;setPosting(true);onBusyChange(true);setError("");setNotice("")
 try{ticket.current??=crypto.randomUUID();const result=await postRequestComment(org,requestId,ticket.current,body);if(!mounted.current)return;if(result.ok){setBody("");ticket.current=null;setNotice("Comment posted. Other request participants have been notified.");setGeneration(g=>g+1)}else setError(result.message)}catch{if(mounted.current)setError("Comment could not be posted. Your text is kept here; retry to check and send it.")}finally{sending.current=false;if(mounted.current){setPosting(false);onBusyChange(false)}}
 }
 return <section className="grid gap-4 border-t border-border pt-5" aria-label="Request discussion">
  <div className="flex items-start justify-between gap-3"><div><h3 className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4"/>Discussion</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Clarify the brief with the sender and the department reviewers.</p></div><Button type="button" variant="ghost" size="icon-sm" aria-label="Refresh comments" disabled={disabled||posting||loadingOlder} onClick={()=>setGeneration(g=>g+1)}><RefreshCw className="size-3.5"/></Button></div>
  {error?<p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{error}</p>:null}
  {notice?<p role="status" className="text-xs text-primary">{notice}</p>:null}
  {!page?<div><p role="status" className="text-sm text-muted-foreground">{error?"Discussion unavailable.":"Loading comments…"}</p>{error?<Button size="sm" variant="outline" onClick={()=>setGeneration(g=>g+1)}>Retry comments</Button>:null}</div>:<>
   {page.hasMore?<Button type="button" variant="outline" size="sm" disabled={disabled||loadingOlder} onClick={()=>void older()}>{loadingOlder?"Loading…":"Load older comments"}</Button>:null}
   {page.comments.length?<ol className="grid gap-3">{[...page.comments].reverse().map(comment=><li key={comment.id} className={"rounded-xl border p-3.5 "+(comment.isMine?"border-primary/15 bg-primary/5":"border-border bg-muted/20")}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold">{comment.author}{comment.isMine?" · You":""}</span><time className="text-[11px] text-muted-foreground" dateTime={comment.createdAt}>{date.format(new Date(comment.createdAt))}</time></div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{comment.body}</p></li>)}</ol>:<p className="rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground">No comments yet. Use this space to ask questions or confirm the expected result.</p>}
   {archived?<p className="rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">This request is archived. Restore it before adding new comments.</p>:page.canComment?<form className="grid gap-3" onSubmit={event=>{event.preventDefault();void send()}}><label className="grid gap-2 text-sm">Your comment<Textarea rows={3} maxLength={4000} value={body} disabled={disabled||posting} onChange={event=>{setBody(event.target.value);ticket.current=null}} placeholder="Ask a question, clarify the scope, or share an update…"/></label><div className="flex items-center justify-between gap-3"><span className="text-[11px] text-muted-foreground">{body.length.toLocaleString()} / 4,000</span><Button type="submit" size="sm" disabled={disabled||posting||!body.trim()}><Send className="size-3.5"/>{posting?"Posting…":"Post comment"}</Button></div></form>:<p className="text-xs text-muted-foreground">You have read-only access to this discussion.</p>}
  </>}
 </section>
}
