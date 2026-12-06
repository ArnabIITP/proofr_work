import {NextResponse} from "next/server";
import nodemailer from "nodemailer";
import {loadFounders} from "@/lib/founders";
import {validateSandboxSend,type TestSendInput} from "@/lib/emailGuard";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const input=await request.json() as Partial<TestSendInput>;
  const founders=await loadFounders();
  const candidate:TestSendInput={to:String(input.to??""),subject:String(input.subject??""),body:String(input.body??""),confirmedOwnInbox:input.confirmedOwnInbox===true};
  const invalid=validateSandboxSend(candidate,founders);
  if(invalid)return NextResponse.json({error:invalid},{status:400});
  const account=await nodemailer.createTestAccount();
  const transporter=nodemailer.createTransport({
   host:account.smtp.host,port:account.smtp.port,secure:account.smtp.secure,
   auth:{user:account.user,pass:account.pass}
  });
  const info=await transporter.sendMail({
   from:{name:"FounderSignal Sandbox Preview",address:account.user},
   to:candidate.to,
   subject:"[FounderSignal SANDBOX] "+candidate.subject,
   text:"THIS IS A SANDBOX MESSAGE. ETHEREAL DOES NOT DELIVER EMAIL TO REAL INBOXES.\n\n"+candidate.body,
   headers:{"X-FounderSignal-Sandbox":"true","Auto-Submitted":"auto-generated"}
  });
  const previewUrl=nodemailer.getTestMessageUrl(info);
  await transporter.close();
  if(!previewUrl)return NextResponse.json({error:"Ethereal did not return a preview URL."},{status:502});
  return NextResponse.json({messageId:info.messageId,previewUrl},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  console.error("Ethereal sandbox error",error);
  return NextResponse.json({error:"The sandbox preview could not be created. Please retry."},{status:502});
 }
}
