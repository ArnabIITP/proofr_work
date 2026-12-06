import {NextResponse} from "next/server";
import {parseCvText} from "@/lib/cvParser";

export const runtime = "nodejs";
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PAGES = 35;

async function extractPdfLinks(bytes:Uint8Array):Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({data:bytes,isEvalSupported:false});
  const document = await loadingTask.promise;
  const links = new Set<string>();
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const annotations = await page.getAnnotations({intent:"display"});
      for (const annotation of annotations) {
        const url = annotation.url || annotation.unsafeUrl;
        if (typeof url === "string" && /^https?:\/\//i.test(url)) links.add(url);
      }
    }
  } finally {
    await document.destroy();
  }
  return Array.from(links);
}

export async function POST(request:Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({error:"Choose a PDF, TXT or Markdown CV first."},{status:400});
    if (file.size === 0) return NextResponse.json({error:"The selected file is empty."},{status:400});
    if (file.size > MAX_BYTES) return NextResponse.json({error:"CV file exceeds the 8 MB limit."},{status:413});
    const extension = file.name.toLowerCase().split(".").pop() || "";
    if (!["pdf","txt","md"].includes(extension)) return NextResponse.json({error:"Only PDF, TXT and MD files are supported."},{status:415});

    const bytes = new Uint8Array(await file.arrayBuffer());
    let text = "";
    let pageCount:number|undefined;
    let documentLinks:string[] = [];

    if (extension === "pdf") {
      if (bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
        return NextResponse.json({error:"The file extension says PDF, but its contents are not a PDF."},{status:400});
      }
      const {extractText} = await import("unpdf");
      const result = await extractText(bytes,{mergePages:true});
      pageCount = result.totalPages;
      if (pageCount > MAX_PAGES) return NextResponse.json({error:"This CV has " + pageCount + " pages. The limit is " + MAX_PAGES + " pages."},{status:413});
      text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
      documentLinks = await extractPdfLinks(bytes);
    } else {
      text = new TextDecoder("utf-8",{fatal:false}).decode(bytes);
      documentLinks = text.match(/https?:\/\/[^\s<>)\]]+/gi) || [];
    }

    if (!text.trim()) return NextResponse.json({error:"No selectable text was found. Scanned/image-only PDFs are not OCR processed in this prototype."},{status:422});
    const result = parseCvText(text,file.name,pageCount,documentLinks);
    return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    console.error("CV parse error",error);
    return NextResponse.json({error:"The CV could not be parsed. Try a text-based PDF, TXT or Markdown CV."},{status:422});
  }
}
