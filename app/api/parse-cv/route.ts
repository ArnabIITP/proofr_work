import {NextResponse} from "next/server";
import {parseCvText} from "@/lib/cvParser";
export const runtime="nodejs";
const MAX_BYTES=8*1024*1024;
const MAX_PAGES=35;
export async function POST(request:Request){
 try{
  const form=await request.formData();
  const file=form.get("file");
  if(!(file instanceof File))return NextResponse.json({error:"Choose a PDF, TXT or Markdown CV first."},{status:400});
  if(file.size===0)return NextResponse.json({error:"The selected file is empty."},{status:400});
  if(file.size>MAX_BYTES)return NextResponse.json({error:"CV file exceeds the 8 MB limit."},{status:413});
  const extension=file.name.toLowerCase().split(".").pop()||"";
  if(!["pdf","txt","md"].includes(extension))return NextResponse.json({error:"Only PDF, TXT and MD files are supported."},{status:415});
  const bytes=new Uint8Array(await file.arrayBuffer());
  let text="";
  let pageCount:number|undefined;
  if(extension==="pdf"){
   if(bytes[0]!==0x25||bytes[1]!==0x50||bytes[2]!==0x44||bytes[3]!==0x46)return NextResponse.json({error:"The file extension says PDF, but its contents are not a PDF."},{status:400});
   const {extractText}=await import("unpdf");
   const result=await extractText(bytes,{mergePages:true});
   pageCount=result.totalPages;
   if(pageCount>MAX_PAGES)return NextResponse.json({error:`This CV has ${pageCount} pages. The limit is ${MAX_PAGES} pages.`},{status:413});
   text=Array.isArray(result.text)?result.text.join("\n"):result.text;
  }else{
   text=new TextDecoder("utf-8",{fatal:false}).decode(bytes);
  }
  if(!text.trim())return NextResponse.json({error:"No selectable text was found. Scanned/image-only PDFs are not OCR processed."},{status:422});
  const result=parseCvText(text,file.name,pageCount);
  return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  console.error("CV parse error",error);
  return NextResponse.json({error:"The CV could not be parsed. Try a text-based PDF or TXT/MD file."},{status:422});
 }
}
