import {NextResponse} from "next/server";
import {parseCvText} from "@/lib/cvParser";

export const runtime = "nodejs";
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PAGES = 35;
const LINE_Y_TOLERANCE = 2.8;
const COLUMN_GAP = 26;
const PUA_GLYPHS = /[\uE000-\uF8FF]/g;

interface PositionedText {
  text:string;
  x:number;
  y:number;
  width:number;
}

interface VisualLine {
  y:number;
  items:PositionedText[];
}

function stripPrivateUseGlyphs(value:string):string {
  return value.replace(PUA_GLYPHS,"");
}

function textItemsToVisualLines(items:PositionedText[]):string {
  const sorted=[...items].sort((left,right)=>right.y-left.y||left.x-right.x);
  const groups:VisualLine[]=[];

  for(const item of sorted){
    let group=groups.find((candidate)=>Math.abs(candidate.y-item.y)<=LINE_Y_TOLERANCE);
    if(!group){
      group={y:item.y,items:[]};
      groups.push(group);
    }
    group.items.push(item);
    group.y=group.items.reduce((sum,part)=>sum+part.y,0)/group.items.length;
  }

  return groups
    .sort((left,right)=>right.y-left.y)
    .map((group)=>{
      const lineItems=group.items.sort((left,right)=>left.x-right.x);
      let line="";
      let previousRight:number|null=null;
      for(const item of lineItems){
        const value=stripPrivateUseGlyphs(item.text).replace(/\s+/g," ").trim();
        if(!value)continue;
        if(line){
          const gap=previousRight===null?0:item.x-previousRight;
          line+=(gap>=COLUMN_GAP?" | ":" ");
        }
        line+=value;
        previousRight=item.x+item.width;
      }
      return stripPrivateUseGlyphs(line.trim());
    })
    .filter(Boolean)
    .join("\n");
}

function checkPageLimit(pageCount:number):void {
  if(pageCount>MAX_PAGES)throw new Error("PAGE_LIMIT:"+pageCount);
}

async function extractPdf(bytes:Uint8Array):Promise<{text:string;pageCount:number;links:string[]}> {
  const unpdf=await import("unpdf");
  let document:Awaited<ReturnType<typeof unpdf.getDocumentProxy>>|null=null;

  try{
    document=await unpdf.getDocumentProxy(bytes.slice(),{isEvalSupported:false});
    checkPageLimit(document.numPages);

    const pages:string[]=[];
    const links=new Set<string>();
    for(let pageNumber=1;pageNumber<=document.numPages;pageNumber+=1){
      const page=await document.getPage(pageNumber);
      const content=await page.getTextContent();
      const positioned:PositionedText[]=[];

      for(const item of content.items){
        if(!("str" in item)||!("transform" in item))continue;
        const value=stripPrivateUseGlyphs(item.str).trim();
        if(!value)continue;
        positioned.push({
          text:value,
          x:item.transform[4],
          y:item.transform[5],
          width:item.width
        });
      }

      pages.push(textItemsToVisualLines(positioned));

      const annotations=await page.getAnnotations({intent:"display"});
      for(const annotation of annotations){
        const url=annotation.url||annotation.unsafeUrl;
        if(typeof url==="string"&&/^https?:\/\//i.test(url))links.add(stripPrivateUseGlyphs(url));
      }
    }

    return {
      text:stripPrivateUseGlyphs(pages.filter(Boolean).join("\n")),
      pageCount:document.numPages,
      links:[...links]
    };
  }catch(error){
    if(error instanceof Error&&error.message.startsWith("PAGE_LIMIT:"))throw error;
    console.warn("PDF coordinate extraction failed; falling back to unpdf.extractText",error);
    const fallback=await unpdf.extractText(bytes.slice(),{mergePages:false});
    checkPageLimit(fallback.totalPages);
    const pages=Array.isArray(fallback.text)?fallback.text:[fallback.text];
    return {
      text:stripPrivateUseGlyphs(pages.join("\n")),
      pageCount:fallback.totalPages,
      links:[]
    };
  }finally{
    if(document){
      try{await document.destroy();}catch(error){console.warn("PDF document cleanup failed",error);}
    }
  }
}

export async function POST(request:Request) {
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
    let documentLinks:string[]=[];

    if(extension==="pdf"){
      if(bytes[0]!==0x25||bytes[1]!==0x50||bytes[2]!==0x44||bytes[3]!==0x46){
        return NextResponse.json({error:"The file extension says PDF, but its contents are not a PDF."},{status:400});
      }
      const extracted=await extractPdf(bytes);
      text=extracted.text;
      pageCount=extracted.pageCount;
      documentLinks=extracted.links;
    }else{
      text=new TextDecoder("utf-8",{fatal:false}).decode(bytes);
      documentLinks=text.match(/https?:\/\/[^\s<>)\]]+/gi)||[];
    }

    text=stripPrivateUseGlyphs(text);
    if(!text.trim())return NextResponse.json({error:"No selectable text was found. Scanned/image-only PDFs are not OCR processed in this prototype."},{status:422});

    const result=parseCvText(text,file.name,pageCount,documentLinks);
    return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    if(error instanceof Error&&error.message.startsWith("PAGE_LIMIT:")){
      const count=error.message.split(":")[1];
      return NextResponse.json({error:"This CV has "+count+" pages. The limit is "+MAX_PAGES+" pages."},{status:413});
    }
    console.error("CV parse error",error);
    return NextResponse.json({error:"The CV could not be parsed. Try a text-based PDF, TXT or Markdown CV."},{status:422});
  }
}
