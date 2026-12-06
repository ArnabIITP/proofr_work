"use client";
import {useState} from "react";
import {ArrowLeft,Check,Copy,ExternalLink,Mail,Save,ShieldCheck,Trash2} from "lucide-react";
import type {Founder,OutreachDraft} from "@/lib/types";
interface Props{founder:Founder;draft:OutreachDraft;onChange:(draft:OutreachDraft)=>void;onSave:(draft:OutreachDraft)=>void;onBack:()=>void;onDelete:()=>void;onTested:(draft:OutreachDraft,result:{previewUrl:string;messageId:string;testedAt:string})=>void;}
export default function EmailEditor({founder,draft,onChange,onSave,onBack,onDelete,onTested}:Props){
 const [selfEmail,setSelfEmail]=useState(""),[confirmed,setConfirmed]=useState(false),[sending,setSending]=useState(false),[error,setError]=useState("");
 async function sendTest(){
  setError("");
  if(!selfEmail.trim()||!confirmed){setError("Enter your own inbox and confirm it is yours.");return;}
  setSending(true);
  try{
   const response=await fetch("/api/test-send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({to:selfEmail,subject:draft.subject,body:draft.body,confirmedOwnInbox:confirmed})});
   const payload=await response.json() as {error?:string;previewUrl?:string;messageId?:string};
   if(!response.ok||!payload.previewUrl||!payload.messageId)throw new Error(payload.error||"Sandbox test failed.");
   onTested(draft,{previewUrl:payload.previewUrl,messageId:payload.messageId,testedAt:new Date().toISOString()});
  }catch(e){setError(e instanceof Error?e.message:"Could not create a sandbox preview.");}
  finally{setSending(false);}
 }
 async function copy(){await navigator.clipboard.writeText("Subject: "+draft.subject+"\n\n"+draft.body);}
 const gmail="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(selfEmail)+"&su="+encodeURIComponent(draft.subject)+"&body="+encodeURIComponent(draft.body);
 return <section className="card editor"><div className="panel-head"><button className="btn" onClick={onBack}><ArrowLeft size={14}/> Back to tracker</button><div><div className="eyebrow">EMAIL EDITOR · HUMAN REVIEW</div><b>Draft for {founder.founderName}</b><small>{founder.startup} · recipient not pre-filled</small></div><span className="pill">{draft.status}</span></div>
 <label>Subject</label><input className="input field" value={draft.subject} onChange={e=>onChange({...draft,subject:e.target.value,updatedAt:new Date().toISOString()})}/>
 <label>Message</label><textarea className="input body" rows={14} value={draft.body} onChange={e=>onChange({...draft,body:e.target.value,updatedAt:new Date().toISOString()})}/>
 <div className="warning"><ShieldCheck size={16}/> The self-test route uses Ethereal's fake SMTP inbox. It captures a preview and never delivers to a real recipient. All founder emails in the CSV are blocked server-side.</div>
 <div className="actions"><button className="btn primary" onClick={()=>onSave({...draft,status:"ready",updatedAt:new Date().toISOString()})}><Save size={14}/> Save as ready</button><button className="btn" onClick={()=>onSave({...draft,updatedAt:new Date().toISOString()})}>Save draft</button><button className="btn" onClick={()=>void copy()}><Copy size={14}/> Copy email</button><button className="btn danger" onClick={onDelete}><Trash2 size={14}/> Delete</button></div>
 <hr/><b>Send a sandbox test (your own address only)</b><p className="muted">No real email is delivered. The test message will be available at a private Ethereal preview URL.</p>
 <div className="selftest"><input className="input" type="email" placeholder="your-own@email.com" value={selfEmail} onChange={e=>setSelfEmail(e.target.value)}/><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> This is my own inbox</label></div>
 <div className="actions"><button className="btn soft" disabled={sending} onClick={()=>void sendTest()}><Mail size={14}/>{sending?"Sending to sandbox…":"Send test to Ethereal"}</button><a className="btn" href={gmail} target="_blank" rel="noreferrer">Open in Gmail</a></div>
 {error&&<p className="error-text" role="alert">{error}</p>}
 {draft.previewUrl&&<div className="success-panel"><Check size={16}/><div><b>Sandbox message captured</b><small>Message ID: {draft.messageId}</small><a href={draft.previewUrl} target="_blank" rel="noreferrer">Open delivered test email preview <ExternalLink size={11}/></a></div></div>}
 {draft.selfTestAt&&<p className="footnote">Last sandbox test: {new Date(draft.selfTestAt).toLocaleString()}</p>}
 </section>;
}
