import { expect, it } from "vitest"
import { viewerHtml } from "./viewer-html"
it("escapes shared text and rejects executable asset URLs", () => {
 const html = viewerHtml({kind:"asset",content:{title:'<script>alert(1)</script>',description:'<img src=x onerror=alert(1)>',url:'javascript:alert(1)'}})
 expect(html).not.toContain('<script>')
 expect(html).not.toContain('href="javascript:')
 expect(html).toContain('&lt;script&gt;')
})
it("renders only public task fields, without identities or internal routes", () => {
 const html=viewerHtml({kind:"project",content:{title:"Shared project",tasks:[{title:"Task",description:"Details",status:"todo",assignee_email:"private@example.test"}],members:["secret"]}})
 expect(html).toContain("Task")
 expect(html).not.toContain("private@example.test")
 expect(html).not.toContain("secret")
 expect(html).not.toContain("/projects/")
})
it("shows unavailable links without private data",()=>{
 expect(viewerHtml(null)).toContain("expired, was revoked")
})
it("renders project file downloads using validated local routes only",()=>{
 const token="a".repeat(64),id="00000000-0000-4000-8000-000000000001"
 const value={kind:"project",content:{title:"Project",files:[{id,versionId:id,title:'<img src=x>',description:"Shared file",url:"https://evil.test"}]}}
 const html=viewerHtml(value,token)
 expect(html).toContain(`/share/${token}/file?asset=${id}`)
 expect(html).toContain("&lt;img src=x&gt;")
 expect(html).not.toContain("evil.test")
 expect(viewerHtml(value)).not.toContain("Download file")
})
