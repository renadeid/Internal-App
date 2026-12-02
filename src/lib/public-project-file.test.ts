import {beforeEach,expect,it,vi} from "vitest"
const mocks=vi.hoisted(()=>({rpc:vi.fn(),admin:vi.fn(),sign:vi.fn()}))
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({rpc:mocks.rpc})}))
vi.mock("@/lib/supabase/public-env",()=>({readSupabasePublicEnv:()=>({url:"https://example.test",publishableKey:"test"})}))
vi.mock("@/lib/shared-asset-storage",()=>({sharedAssetAdmin:mocks.admin,signedSharedFile:mocks.sign,sharedAssetBucket:"shared-assets"}))
import {GET} from "@/app/share/[token]/file/route"
const token="a".repeat(64),id="00000000-0000-4000-8000-000000000001",version="00000000-0000-4000-8000-000000000002"
function request(asset=id){return GET(new Request(`https://example.test/share/${token}/file?asset=${asset}`),{params:Promise.resolve({token})})}
beforeEach(()=>{vi.clearAllMocks();mocks.sign.mockResolvedValue("https://storage.test/signed");mocks.rpc.mockResolvedValue({data:{kind:"project",content:{files:[{id,versionId:version}]}},error:null});mocks.admin.mockImplementation(()=>({from:(table:string)=>{const q={select:()=>q,eq:vi.fn(()=>q),is:()=>q,maybeSingle:async()=>({data:table==="assets"?{id}:{id:version,asset_id:id,organization_id:id,number:1,storage_bucket:"shared-assets",storage_path:"private",label:"file.pdf",mime_type:"application/pdf",byte_size:20},error:null})};return q}}))})
it("allows only the version explicitly included in a project snapshot",async()=>{const response=await request();expect(response.status).toBe(302);expect(mocks.sign).toHaveBeenCalledWith(expect.objectContaining({assetId:id,versionId:version}),false)})
it("rejects another asset even with a valid project token",async()=>{expect((await request(version)).status).toBe(404);expect(mocks.admin).not.toHaveBeenCalled()})
it("rejects default project links with no files",async()=>{mocks.rpc.mockResolvedValue({data:{kind:"project",content:{}},error:null});expect((await request()).status).toBe(404);expect(mocks.sign).not.toHaveBeenCalled()})
it("rejects revoked or expired links before reading storage",async()=>{mocks.rpc.mockResolvedValue({data:null,error:null});expect((await request()).status).toBe(404);expect(mocks.admin).not.toHaveBeenCalled()})
it("rejects archived or deleted assets",async()=>{mocks.admin.mockImplementation(()=>{const q={select:()=>q,eq:()=>q,is:()=>q,maybeSingle:async()=>({data:null,error:null})};return {from:()=>q}});expect((await request()).status).toBe(404);expect(mocks.sign).not.toHaveBeenCalled()})
