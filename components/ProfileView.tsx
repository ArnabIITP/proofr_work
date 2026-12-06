"use client";
import {useEffect,useRef,useState} from "react";
import {Check,ShieldCheck,Upload} from "lucide-react";
import type {CandidateProfile,CvParseResult} from "@/lib/types";
import {parseCommaSeparatedTags,shouldSyncTagInput} from "@/lib/tagInput";
interface Props {profile:CandidateProfile;onChange:(profile:CandidateProfile)=>void;error:string;onClearError:()=>void;onLoadSample:()=>void;}
type TextField="name"|"headline"|"education"|"experience"|"location";
type TagField="skills"|"interests"|"preferredSectors"|"preferredStages";
export default function ProfileView({profile,onChange,error,onClearError,onLoadSample}:Props){
 const [busy,setBusy]=useState(false),[preview,setPreview]=useState<CvParseResult|null>(null),[uploadError,setUploadError]=useState("");
 const [rawSkills,setRawSkills]=useState(()=>profile.skills.join(", "));
 const [rawInterests,setRawInterests]=useState(()=>profile.interests.join(", "));
 const [rawSectors,setRawSectors]=useState(()=>profile.preferredSectors.join(", "));
 const [rawStages,setRawStages]=useState(()=>profile.preferredStages.join(", "));
 const fileRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{setRawSkills(current=>!shouldSyncTagInput(current,profile.skills)?current:profile.skills.join(", "));},[profile.skills]);
 useEffect(()=>{setRawInterests(current=>!shouldSyncTagInput(current,profile.interests)?current:profile.interests.join(", "));},[profile.interests]);
 useEffect(()=>{setRawSectors(current=>!shouldSyncTagInput(current,profile.preferredSectors)?current:profile.preferredSectors.join(", "));},[profile.preferredSectors]);
 useEffect(()=>{setRawStages(current=>!shouldSyncTagInput(current,profile.preferredStages)?current:profile.preferredStages.join(", "));},[profile.preferredStages]);
 function updateText(key:TextField,value:string){onChange({...profile,[key]:value});onClearError();}
 function updateTags(key:TagField,raw:string,setRaw:(value:string)=>void){setRaw(raw);onChange({...profile,[key]:parseCommaSeparatedTags(raw)});}
 async function upload(file:File){
  setBusy(true);setUploadError("");setPreview(null);
  try{
   const form=new FormData();form.append("file",file);
   const response=await fetch("/api/parse-cv",{method:"POST",body:form});
   const payload=await response.json() as CvParseResult & {error?:string};
   if(!response.ok)throw new Error(payload.error||"Could not parse this CV.");
   onChange({...profile,education:payload.education||profile.education,experience:payload.experience||profile.experience,
    skills:Array.from(new Set([...profile.skills,...payload.skills])),interests:Array.from(new Set([...profile.interests,...payload.interests])),
    resumeName:file.name,cvExtractedAt:new Date().toISOString()});
   setPreview({...payload,sourceName:file.name});
  }catch(e){setUploadError(e instanceof Error?e.message:"CV parsing failed.");}
  finally{setBusy(false);if(fileRef.current)fileRef.current.value="";}
 }
 const fields:Array<{key:TextField;label:string;hint:string;multiline?:boolean}>=[
  {key:"name",label:"Your name",hint:"Name to sign emails with"},
  {key:"headline",label:"Headline",hint:"e.g. BS CS & Data Analytics student building AI products"},
  {key:"education",label:"Education",hint:"Degree, institution, coursework and year",multiline:true},
  {key:"experience",label:"Experience / projects",hint:"Internships, research, startups, projects and outcomes",multiline:true},
  {key:"location",label:"Location preference",hint:"India, Bengaluru, remote, etc."}
 ];
 return <><div className="heading"><div><div className="eyebrow">YOUR SIGNAL</div><h1>Give founders a reason to reply.</h1><p>Use accurate details you can substantiate. Your profile changes ranking and personalisation.</p></div><button className="btn" onClick={onLoadSample}>Load sample profile</button></div>
 {error&&<div className="warning">{error}</div>}
 <div className="profile-grid"><section className="card form"><b>Candidate profile</b><p className="muted">Saved in this browser. Original CV files are not stored.</p>
 {fields.map(field=><div className="field" key={field.key}><label>{field.label}</label>{field.multiline?<textarea className="input" rows={3} placeholder={field.hint} value={profile[field.key]} onChange={e=>updateText(field.key,e.target.value)}/>:<input className="input" placeholder={field.hint} value={profile[field.key]} onChange={e=>updateText(field.key,e.target.value)}/>}</div>)}
 <div className="field"><label>Skills · comma separated</label><textarea className="input" rows={2} placeholder="Python, PyTorch, React, FastAPI…" value={rawSkills} onChange={e=>updateTags("skills",e.target.value,setRawSkills)}/></div>
 <div className="field"><label>Interests · comma separated</label><textarea className="input" rows={2} placeholder="AI, robotics, climate technology…" value={rawInterests} onChange={e=>updateTags("interests",e.target.value,setRawInterests)}/></div>
 <div className="field"><label>Preferred sectors</label><input className="input" placeholder="AI, SaaS, healthcare, semiconductors…" value={rawSectors} onChange={e=>updateTags("preferredSectors",e.target.value,setRawSectors)}/></div>
 <div className="field"><label>Preferred stages</label><input className="input" placeholder="Seed, Series A, bootstrapped…" value={rawStages} onChange={e=>updateTags("preferredStages",e.target.value,setRawStages)}/></div>
 <div className="cv-upload"><input ref={fileRef} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/><button className="btn" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload size={14}/>{busy?"Extracting CV…":"Upload PDF / TXT / MD CV"}</button><span className="muted">Maximum 8 MB · text extraction only · no OCR</span></div>
 {uploadError&&<p className="error-text">{uploadError}</p>}
 {preview&&<div className="cv-preview"><div><Check size={15}/><b>Extracted from your CV — review & edit</b></div><p className="muted">{preview.sourceName}{preview.pageCount?" · "+preview.pageCount+" pages":""}</p><p><b>Education:</b> {preview.education||"Not detected"}</p><p><b>Experience:</b> {preview.experience||"Not detected"}</p><p><b>Skills:</b> {preview.skills.join(", ")||"None detected"}</p><p><b>Interests:</b> {preview.interests.join(", ")||"None inferred"}</p>{preview.warnings.map(w=><small className="warning-line" key={w}>{w}</small>)}</div>}
 {profile.resumeName&&!preview&&<p className="muted">Last extracted file: {profile.resumeName}{profile.cvExtractedAt?" · "+new Date(profile.cvExtractedAt).toLocaleString():""}</p>}
 </section><aside className="side-stack"><section className="card panel"><b>Your match signals</b><p className="muted">These fields contribute to ranking and grounded drafts.</p>{profile.skills.map(s=><span className="tag" key={s}>{s}</span>)}<hr/><p className="small">Structured overlap contributes up to 60 points; TF-IDF cosine similarity contributes up to 40. Unknown founder stages receive no stage points.</p></section><section className="card panel"><b><ShieldCheck size={15}/> Privacy and CV handling</b><p className="small">CV files are processed in a server route for text extraction and discarded after the response. Accepted extracted fields are saved in browser localStorage. This prototype has no encrypted remote profile database.</p></section></aside></div></>;
}
