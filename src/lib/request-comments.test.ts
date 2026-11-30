import {expect,it} from "vitest"
import {validateRequestComment} from "./request-comments"
it("trims comment boundaries while preserving line breaks",()=>{expect(validateRequestComment("  Please confirm the size.\nPNG or JPG?  ")).toBe("Please confirm the size.\nPNG or JPG?")})
it.each([""," \n ","x".repeat(4001),null,undefined])("rejects invalid comment %s",body=>{expect(()=>validateRequestComment(body as string)).toThrow()})
it("accepts a comment at the limit",()=>{expect(validateRequestComment("x".repeat(4000))).toHaveLength(4000)})
