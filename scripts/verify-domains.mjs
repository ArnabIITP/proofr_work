import {readFile,writeFile,mkdir} from "node:fs/promises";
import {resolveMx,resolveTxt} from "node:dns/promises";
import {join} from "node:path";

const ROOT=process.cwd();
const CSV_PATH=join(ROOT,"data","founders.csv");
const REPORT_DIR=join(ROOT,"reports");
const APPLY=process.argv.includes("--apply");
const NOW=new Date().toISOString();

function parseCsv(input){
 const rows=[];let row=[],field="",quoted=false;
 for(let i=0;i<input.length;i+=1){
  const char=input[i];
  if(quoted){
   if(char==='"'){if(input[i+1]==='"'){field+='"';i+=1;}else quoted=false;}
   else field+=char;
   continue;
  }
  if(char==='"'&&field.length===0){quoted=true;continue;}
  if(char===","){row.push(field);field="";continue;}
  if(char==="\n"){row.push(field.replace(/\r$/,""));if(row.some(Boolean))rows.push(row);row=[];field="";continue;}
  field+=char;
 }
 if(quoted)throw new Error("CSV has an unclosed quoted field.");
 if(field.length||row.length){row.push(field.replace(/\r$/,""));rows.push(row);}
 if(!rows.length)return {headers:[],records:[]};
 const headers=rows[0].map(value=>value.trim().replace(/^\uFEFF/,""));
 return {headers,records:rows.slice(1).map((values,index)=>{
  if(values.length!==headers.length)throw new Error("CSV row "+(index+2)+" has a different number of columns.");
  return Object.fromEntries(headers.map((header,i)=>[header,values[i]??""]));
 })};
}
function toCsv(headers,records){
 const quote=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
 return [headers,...records.map(record=>headers.map(header=>record[header]??""))].map(row=>row.map(quote).join(",")).join("\n")+"\n";
}
function domainFromWebsite(value){
 try{return new URL(value).hostname.toLowerCase().replace(/^www\./,"");}
 catch{return "";}
}
function providerFromMx(records){
 const hosts=records.map(item=>item.exchange.toLowerCase());
 if(hosts.some(host=>host.includes("google.com")||host.includes("googlemail.com")))return "Google Workspace";
 if(hosts.some(host=>host.includes("mail.protection.outlook.com")||host.includes("outlook.com")))return "Microsoft 365";
 if(hosts.some(host=>host.includes("zoho.")))return "Zoho Mail";
 if(hosts.some(host=>host.includes("protonmail.")||host.includes("proton.")))return "Proton Mail";
 if(hosts.some(host=>host.includes("mimecast.")))return "Mimecast";
 if(hosts.some(host=>host.includes("pphosted.")))return "Proofpoint";
 return "Custom / other";
}
async function resolveTxtSafe(host){
 try{return await resolveTxt(host);}catch(error){
  if(["ENODATA","ENOTFOUND","NXDOMAIN"].includes(error?.code))return [];
  throw error;
 }
}
async function checkDomain(domain){
 if(!domain)return {domain:"",mx_status:"invalid-domain",mx_provider:"",mx_hosts:[],spf_records:[],dmarc_records:[],checked_at:NOW,dns_error:"No valid company website hostname."};
 const result={domain,mx_status:"not-checked",mx_provider:"",mx_hosts:[],spf_records:[],dmarc_records:[],checked_at:NOW,dns_error:""};
 try{
  const mx=await resolveMx(domain);
  result.mx_hosts=mx.sort((a,b)=>a.priority-b.priority).map(item=>item.exchange);
  if(mx.length){result.mx_status="mx-present";result.mx_provider=providerFromMx(mx);}else result.mx_status="no-mx";
 }catch(error){
  if(["ENODATA","ENOTFOUND","ENONAME","NXDOMAIN"].includes(error?.code))result.mx_status="no-mx";
  else{result.mx_status="dns-error";result.dns_error=error?.code||error?.message||"MX query failed";}
 }
 try{
  const txt=await resolveTxtSafe(domain);
  result.spf_records=txt.map(chunks=>chunks.join("")).filter(value=>/^v=spf1\b/i.test(value));
 }catch(error){result.dns_error=[result.dns_error,"SPF "+(error?.code||error?.message)].filter(Boolean).join("; ");}
 try{
  const txt=await resolveTxtSafe("_dmarc."+domain);
  result.dmarc_records=txt.map(chunks=>chunks.join("")).filter(value=>/^v=dmarc1\b/i.test(value));
 }catch(error){result.dns_error=[result.dns_error,"DMARC "+(error?.code||error?.message)].filter(Boolean).join("; ");}
 return result;
}
const raw=await readFile(CSV_PATH,"utf8");
const parsed=parseCsv(raw);
if(!parsed.records.length)throw new Error("No founder records in data/founders.csv.");
const domains=[...new Set(parsed.records.map(record=>domainFromWebsite(record.company_website)).filter(Boolean))];
const domainResults=[];
for(const domain of domains){
 domainResults.push(await checkDomain(domain));
 console.log("checked",domain,domainResults.at(-1).mx_status,domainResults.at(-1).mx_provider||"");
}
const lookup=new Map(domainResults.map(result=>[result.domain,result]));
const records=parsed.records.map(record=>{
 const domain=domainFromWebsite(record.company_website);
 const result=lookup.get(domain);
 return {
  ...record,
  mx_status:result?.mx_status??"invalid-domain",
  mx_provider:result?.mx_provider??"",
  mx_checked_at:result?.checked_at??NOW
 };
});
await mkdir(REPORT_DIR,{recursive:true});
const jsonReport={
 generated_at:NOW,
 records:records.length,
 unique_domains:domains.length,
 mx_present:domainResults.filter(item=>item.mx_status==="mx-present").length,
 no_mx:domainResults.filter(item=>item.mx_status==="no-mx").length,
 dns_error:domainResults.filter(item=>item.mx_status==="dns-error").length,
 invalid_domain:domainResults.filter(item=>item.mx_status==="invalid-domain").length,
 providers:domainResults.reduce((acc,item)=>{if(item.mx_provider)acc[item.mx_provider]=(acc[item.mx_provider]??0)+1;return acc;},{}),
 note:"MX/SPF/DMARC DNS configuration is not mailbox deliverability verification. No SMTP connection or message was attempted.",
 domains:domainResults
};
await writeFile(join(REPORT_DIR,"domain-verification.json"),JSON.stringify(jsonReport,null,2)+"\n");
const reportColumns=["domain","mx_status","mx_provider","mx_hosts","spf_records","dmarc_records","checked_at","dns_error"];
const reportCsv=[reportColumns,...domainResults.map(item=>[item.domain,item.mx_status,item.mx_provider,item.mx_hosts.join(";"),item.spf_records.join(" | "),item.dmarc_records.join(" | "),item.checked_at,item.dns_error])].map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\n")+"\n";
await writeFile(join(REPORT_DIR,"domain-verification.csv"),reportCsv);
if(APPLY)await writeFile(CSV_PATH,toCsv(parsed.headers,records));
console.log(JSON.stringify({
 generated_at:NOW,records:records.length,unique_domains:domains.length,mx_present:jsonReport.mx_present,
 no_mx:jsonReport.no_mx,dns_error:jsonReport.dns_error,invalid_domain:jsonReport.invalid_domain,providers:jsonReport.providers,
 reports:["reports/domain-verification.json","reports/domain-verification.csv"],
 applied_to_founder_csv:APPLY,
 note:jsonReport.note
},null,2));
