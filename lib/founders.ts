import {readFile} from "node:fs/promises";
import {join} from "node:path";
import type {DomainStatus,Founder} from "./types";
import {parseCsv,splitTags} from "./csv";
const required=["id","founder_name","designation_in_source","startup","sector","about","focus_hook","founder_background","company_website","primary_source_url"];
const validDomains=new Set<DomainStatus>(["not-checked","mx-present","no-mx","invalid-domain","dns-error"]);
function safeUrl(value:string,field:string):string {
 if(!value)return "";
 try{const url=new URL(value);if(url.protocol!=="https:"&&url.protocol!=="http:")throw new Error();return url.toString();}
 catch{throw new Error(`Invalid ${field} URL in founders.csv: ${value}`);}
}
export async function loadFounders():Promise<Founder[]> {
 const raw=await readFile(join(process.cwd(),"data","founders.csv"),"utf8");
 const records=parseCsv(raw);
 if(!records.length)throw new Error("data/founders.csv contains no records.");
 for(const field of required)if(!(field in records[0]))throw new Error(`Founders CSV is missing required column: ${field}`);
 const ids=new Set<string>();
 return records.map((record,index)=>{
  const get=(key:string)=>(record[key]??"").trim();
  const id=get("id");
  if(!id||ids.has(id))throw new Error(`Missing or duplicate founder id at CSV row ${index+2}: ${id}`);
  ids.add(id);
  const email=get("public_business_email").toLowerCase()||null;
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error(`Invalid email syntax for ${get("startup")}`);
  const rawDomain=get("mx_status") as DomainStatus;
  return {
   id,founderName:get("founder_name"),designation:get("designation_in_source"),startup:get("startup"),sector:get("sector"),
   city:get("city")||"India",stage:get("stage")||"Undisclosed",about:get("about"),focusHook:get("focus_hook"),
   founderBackground:get("founder_background"),skills:splitTags(get("skills")),interests:splitTags(get("interests")),
   email,emailScope:get("email_scope"),emailStatus:email?"published-untested":"not-listed",
   website:safeUrl(get("company_website"),"company_website"),sourceUrl:safeUrl(get("primary_source_url"),"primary_source_url"),
   sourcePage:get("primary_source_page"),backgroundSourceUrl:safeUrl(get("background_source_url"),"background_source_url"),
   acceleratorBatch:get("accelerator_batch"),mxStatus:validDomains.has(rawDomain)?rawDomain:"not-checked",
   mxProvider:get("mx_provider"),mxCheckedAt:get("mx_checked_at")||null
  } satisfies Founder;
 });
}
export function founderEmailSet(founders:Founder[]):Set<string>{
 return new Set(founders.flatMap(f=>f.email?[f.email.toLowerCase()]:[]));
}
