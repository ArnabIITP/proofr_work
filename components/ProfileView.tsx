"use client";

import {useEffect,useRef,useState} from "react";
import {ArrowRight,Check,ExternalLink,FileText,Plus,ShieldCheck,Trash2,Upload} from "lucide-react";
import type {CandidateProfile,CvParseResult,EducationEntry,ExperienceEntry} from "@/lib/types";
import {parseCommaSeparatedTags,shouldSyncTagInput} from "@/lib/tagInput";

interface Props {
  profile:CandidateProfile;
  onChange:(profile:CandidateProfile)=>void;
  error:string;
  onClearError:()=>void;
  onLoadSample:()=>void;
  onContinue:()=>void;
  initialPreview?:CvParseResult|null;
}

type TextField = "name"|"headline"|"summary"|"email"|"phone"|"linkedinUrl"|"githubUrl"|"websiteUrl"|"currentRole"|"education"|"experience"|"location";
type TagField = "skills"|"interests"|"preferredSectors"|"preferredStages";

async function parseResume(file:File):Promise<CvParseResult> {
  const form = new FormData();
  form.append("file",file);
  const response = await fetch("/api/parse-cv",{method:"POST",body:form});
  const payload = await response.json() as CvParseResult&{error?:string};
  if (!response.ok) throw new Error(payload.error||"Could not parse this CV.");
  return payload;
}

function mergeParsedProfile(profile:CandidateProfile,payload:CvParseResult,file:File):CandidateProfile {
  return {
    ...profile,
    name:payload.name,
    headline:payload.headline,
    summary:payload.summary,
    email:payload.email,
    phone:payload.phone,
    linkedinUrl:payload.linkedinUrl,
    githubUrl:payload.githubUrl,
    websiteUrl:payload.websiteUrl,
    education:payload.education,
    experience:payload.experience,
    currentRole:payload.currentRole,
    educationEntries:payload.educationEntries.filter((entry)=>entry.degree.trim()||entry.institution.trim()),
    experienceEntries:payload.experienceEntries.filter((entry)=>entry.role.trim()||entry.organization.trim()||entry.description.trim()),
    projects:payload.projects.filter((entry)=>entry.name.trim()),
    skills:payload.skills,
    interests:payload.interests,
    resumeName:file.name,
    cvExtractedAt:new Date().toISOString()
  };
}

export default function ProfileView({profile,onChange,error,onClearError,onLoadSample,onContinue,initialPreview}:Props) {
  const [busy,setBusy] = useState(false);
  const [preview,setPreview] = useState<CvParseResult|null>(initialPreview||null);
  const [uploadError,setUploadError] = useState("");
  const [rawSkills,setRawSkills] = useState(()=>profile.skills.join(", "));
  const [rawInterests,setRawInterests] = useState(()=>profile.interests.join(", "));
  const [rawSectors,setRawSectors] = useState(()=>profile.preferredSectors.join(", "));
  const [rawStages,setRawStages] = useState(()=>profile.preferredStages.join(", "));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{setRawSkills((current)=>!shouldSyncTagInput(current,profile.skills)?current:profile.skills.join(", "));},[profile.skills]);
  useEffect(()=>{setRawInterests((current)=>!shouldSyncTagInput(current,profile.interests)?current:profile.interests.join(", "));},[profile.interests]);
  useEffect(()=>{setRawSectors((current)=>!shouldSyncTagInput(current,profile.preferredSectors)?current:profile.preferredSectors.join(", "));},[profile.preferredSectors]);
  useEffect(()=>{setRawStages((current)=>!shouldSyncTagInput(current,profile.preferredStages)?current:profile.preferredStages.join(", "));},[profile.preferredStages]);
  useEffect(()=>{if(initialPreview)setPreview(initialPreview);},[initialPreview]);

  function updateText(key:TextField,value:string) {
    onChange({...profile,[key]:value});
    onClearError();
  }

  function updateTags(key:TagField,raw:string,setRaw:(value:string)=>void) {
    setRaw(raw);
    onChange({...profile,[key]:parseCommaSeparatedTags(raw)});
  }

  async function upload(file:File) {
    setBusy(true);setUploadError("");setPreview(null);
    try {
      const payload=await parseResume(file);
      onChange(mergeParsedProfile(profile,payload,file));
      setPreview(payload);
    } catch(reason) {
      setUploadError(reason instanceof Error?reason.message:"CV parsing failed.");
    } finally {
      setBusy(false);
      if(fileRef.current)fileRef.current.value="";
    }
  }

  function updateEducation(index:number,key:keyof EducationEntry,value:string) {
    const educationEntries=profile.educationEntries.map((entry,i)=>i===index?{...entry,[key]:value}:entry);
    onChange({...profile,educationEntries,education:educationEntries.map((entry)=>[entry.degree,entry.institution,entry.startDate,entry.endDate].filter(Boolean).join(" | ")).join("; ")});
  }

  function updateExperience(index:number,key:keyof ExperienceEntry,value:string|boolean) {
    const experienceEntries=profile.experienceEntries.map((entry,i)=>i===index?{...entry,[key]:value}:entry);
    onChange({...profile,experienceEntries,experience:experienceEntries.map((entry)=>[entry.role,entry.organization,entry.startDate,entry.endDate,entry.description].filter(Boolean).join(" | ")).join("; "),currentRole:experienceEntries.find((entry)=>entry.current)?.role||""});
  }

  function updateProject(index:number,key:"name"|"description",value:string) {
    const projects=profile.projects.map((project,i)=>i===index?{...project,[key]:value}:project);
    onChange({...profile,projects});
  }

  function addProject() {
    onChange({...profile,projects:[...profile.projects,{id:crypto.randomUUID(),name:"",description:""}]});
  }

  function removeProject(index:number) {
    onChange({...profile,projects:profile.projects.filter((_,i)=>i!==index)});
  }

  function addEducation() {
    const entry:EducationEntry={id:crypto.randomUUID(),degree:"",institution:"",startDate:"",endDate:"",details:""};
    onChange({...profile,educationEntries:[...profile.educationEntries,entry]});
  }

  function addExperience() {
    const entry:ExperienceEntry={id:crypto.randomUUID(),role:"",organization:"",startDate:"",endDate:"",current:false,location:"",description:""};
    onChange({...profile,experienceEntries:[...profile.experienceEntries,entry]});
  }

  function removeEducation(index:number) {
    const educationEntries=profile.educationEntries.filter((_,i)=>i!==index);
    onChange({...profile,educationEntries,education:educationEntries.map((entry)=>[entry.degree,entry.institution,entry.startDate,entry.endDate].filter(Boolean).join(" | ")).join("; ")});
  }

  function removeExperience(index:number) {
    const experienceEntries=profile.experienceEntries.filter((_,i)=>i!==index);
    onChange({...profile,experienceEntries,experience:experienceEntries.map((entry)=>[entry.role,entry.organization,entry.startDate,entry.endDate,entry.description].filter(Boolean).join(" | ")).join("; "),currentRole:experienceEntries.find((entry)=>entry.current)?.role||""});
  }

  const fields:Array<{key:TextField;label:string;hint:string;kind?:"email"|"tel"|"url";multiline?:boolean}> = [
    {key:"name",label:"Full name",hint:"Your name"},
    {key:"headline",label:"Professional headline",hint:"e.g. Final-year CS student building AI products"},
    {key:"currentRole",label:"Current role",hint:"e.g. Software Engineering Intern, Acme Labs"},
    {key:"email",label:"Email address",hint:"name@example.com",kind:"email"},
    {key:"phone",label:"Phone",hint:"Optional",kind:"tel"},
    {key:"linkedinUrl",label:"LinkedIn",hint:"https://linkedin.com/in/…",kind:"url"},
    {key:"githubUrl",label:"GitHub",hint:"https://github.com/…",kind:"url"},
    {key:"websiteUrl",label:"Portfolio / website",hint:"https://…",kind:"url"}
  ];

  return (
    <>
      <div className="heading profile-heading">
        <div><div className="eyebrow">YOUR BACKGROUND · STEP 01 / 03</div><h1>A profile that sounds like you.</h1><p>We prefilled what we could find. Review every field. Nothing is treated as verified until you confirm it.</p></div>
        <button className="btn" onClick={onLoadSample}>Load illustrative sample</button>
      </div>
      {error&&<div className="warning">{error}</div>}

      <div className="profile-review-banner">
        <div className="review-banner-icon"><FileText size={18}/></div>
        <div className="profile-review-copy">
          <b>{profile.resumeName?"Your CV has been read. Now make it yours.":"You can upload a CV at any time."}</b>
          <small>{profile.resumeName?"Extracted details are suggestions. Check names, dates and links before continuing.":"A text-based PDF, TXT or Markdown file can prefill your profile."}</small>
          {preview?.extractedText&&<details className="extracted-text-summary">
            <summary>View extracted text summary</summary>
            <pre>{preview.extractedText}</pre>
          </details>}
        </div>
        <input ref={fileRef} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" hidden onChange={(event)=>{const file=event.target.files?.[0];if(file)void upload(file);}}/>
        <button className="btn" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload size={14}/>{busy?"Reading CV…":"Replace CV"}</button>
      </div>

      <div className="profile-grid">
        <section className="card form profile-form">
          <div className="section-heading"><div><span>01</span><div><b>Personal details</b><small>How founders can identify and contact you</small></div></div></div>
          <div className="profile-fields-grid">
            {fields.map((field)=><div className="field" key={field.key}><label>{field.label}</label><input className="input" type={field.kind||"text"} placeholder={field.hint} value={profile[field.key]} onChange={(event)=>updateText(field.key,event.target.value)}/></div>)}
          </div>
          <div className="field"><label>Profile summary</label><textarea className="input" rows={4} placeholder="A concise summary of your experience and interests…" value={profile.summary} onChange={(event)=>updateText("summary",event.target.value)}/></div>

          <div className="form-section-divider"/>
          <div className="section-heading"><div><span>02</span><div><b>Education</b><small>Degree, institution and timeline</small></div></div><button className="btn" onClick={addEducation}><Plus size={13}/> Add education</button></div>
          {profile.educationEntries.length?profile.educationEntries.map((entry,index)=><div className="entry-card" key={entry.id||index}>
            <div className="entry-card-head"><b>Education {index+1}</b><button className="icon-text-danger" onClick={()=>removeEducation(index)}><Trash2 size={13}/> Remove</button></div>
            <div className="profile-fields-grid">
              <div className="field"><label>Degree / qualification</label><input className="input" value={entry.degree} onChange={(event)=>updateEducation(index,"degree",event.target.value)}/></div>
              <div className="field"><label>Institution</label><input className="input" value={entry.institution} onChange={(event)=>updateEducation(index,"institution",event.target.value)}/></div>
              <div className="field"><label>From</label><input className="input" value={entry.startDate} onChange={(event)=>updateEducation(index,"startDate",event.target.value)}/></div>
              <div className="field"><label>To / expected</label><input className="input" value={entry.endDate} onChange={(event)=>updateEducation(index,"endDate",event.target.value)}/></div>
            </div>
            <div className="field"><label>Additional detail</label><input className="input" value={entry.details} onChange={(event)=>updateEducation(index,"details",event.target.value)}/></div>
          </div>):<div className="empty-inline">No education has been added yet. Upload a CV or add an entry.</div>}

          <div className="form-section-divider"/>
          <div className="section-heading"><div><span>03</span><div><b>Experience</b><small>Internships, research, roles and organisations</small></div></div><button className="btn" onClick={addExperience}><Plus size={13}/> Add experience</button></div>
          {profile.experienceEntries.length?profile.experienceEntries.map((entry,index)=><div className="entry-card" key={entry.id||index}>
            <div className="entry-card-head"><b>{entry.role||"Experience"} {index+1}</b><button className="icon-text-danger" onClick={()=>removeExperience(index)}><Trash2 size={13}/> Remove</button></div>
            <div className="profile-fields-grid">
              <div className="field"><label>Role / title</label><input className="input" value={entry.role} onChange={(event)=>updateExperience(index,"role",event.target.value)}/></div>
              <div className="field"><label>Company / institution</label><input className="input" value={entry.organization} onChange={(event)=>updateExperience(index,"organization",event.target.value)}/></div>
              <div className="field"><label>From</label><input className="input" value={entry.startDate} onChange={(event)=>updateExperience(index,"startDate",event.target.value)}/></div>
              <div className="field"><label>To</label><input className="input" value={entry.endDate} onChange={(event)=>updateExperience(index,"endDate",event.target.value)} disabled={entry.current}/></div>
              <div className="field full-span"><label>Location / arrangement</label><input className="input" value={entry.location} onChange={(event)=>updateExperience(index,"location",event.target.value)}/></div>
            </div>
            <label className="current-role-check"><input type="checkbox" checked={entry.current} onChange={(event)=>updateExperience(index,"current",event.target.checked)}/> I currently work / research here</label>
            <div className="field"><label>What did you work on?</label><textarea className="input" rows={3} value={entry.description} onChange={(event)=>updateExperience(index,"description",event.target.value)}/></div>
          </div>):<div className="empty-inline">No experience has been added yet. Include projects, internships or research roles.</div>}

          <div className="form-section-divider"/>
          <div className="section-heading"><div><span>04</span><div><b>Selected projects</b><small>Relevant things you have built or researched</small></div></div><button className="btn" onClick={addProject}><Plus size={13}/> Add project</button></div>
          {profile.projects.length?<div className="project-summary-list">{profile.projects.map((project,index)=><div key={project.id}>
            <div className="entry-card-head"><b>Project {index+1}</b><button className="icon-text-danger" onClick={()=>removeProject(index)}><Trash2 size={13}/> Remove</button></div>
            <div className="field"><label>Project name</label><input className="input" value={project.name} onChange={(event)=>updateProject(index,"name",event.target.value)}/></div>
            <div className="field"><label>What did you build or research?</label><textarea className="input" rows={3} value={project.description} onChange={(event)=>updateProject(index,"description",event.target.value)}/></div>
          </div>)}</div>:<div className="empty-inline">No projects were confidently extracted. Add a project or describe it in your experience.</div>}

          <div className="form-section-divider"/>
          <div className="section-heading"><div><span>05</span><div><b>Skills and interests</b><small>Used to calculate and explain founder fit</small></div></div></div>
          <div className="field"><label>Skills · comma separated</label><textarea className="input" rows={3} placeholder="Python, PyTorch, React, FastAPI…" value={rawSkills} onChange={(event)=>updateTags("skills",event.target.value,setRawSkills)}/></div>
          <div className="field"><label>Interests · comma separated</label><textarea className="input" rows={2} placeholder="AI, robotics, climate technology…" value={rawInterests} onChange={(event)=>updateTags("interests",event.target.value,setRawInterests)}/></div>
          <div className="profile-fields-grid">
            <div className="field"><label>Preferred sectors</label><input className="input" placeholder="AI, SaaS, healthcare…" value={rawSectors} onChange={(event)=>updateTags("preferredSectors",event.target.value,setRawSectors)}/></div>
            <div className="field"><label>Preferred stages</label><input className="input" placeholder="Seed, Series A…" value={rawStages} onChange={(event)=>updateTags("preferredStages",event.target.value,setRawStages)}/></div>
          </div>
          <div className="field"><label>Location preference</label><input className="input" placeholder="India, Bengaluru, remote…" value={profile.location} onChange={(event)=>updateText("location",event.target.value)}/></div>

          <div className="profile-save-row"><span className="muted">Changes are saved automatically in this browser.</span><button className="btn primary" onClick={onContinue}>Continue to founder matches <ArrowRight size={14}/></button></div>
          {uploadError&&<p className="error-text" role="alert">{uploadError}</p>}
          {preview&&<div className="cv-preview">
            <div><Check size={15}/><b>Extracted from your CV. Review and edit</b></div>
            <p className="muted">{preview.sourceName}{preview.pageCount?" · "+preview.pageCount+" pages":""}</p>
            <p><b>Name:</b> {preview.name||"Not detected"} · <b>Headline:</b> {preview.headline||"Not detected"}</p>
            <p><b>Education:</b> {preview.educationEntries.length} structured entries · <b>Experience:</b> {preview.experienceEntries.length} structured roles</p>
            <p><b>Skills:</b> {preview.skills.length} detected · <b>Links:</b> {[preview.linkedinUrl,preview.githubUrl].filter(Boolean).length} recognised</p>
            {preview.warnings.map((warning)=><small className="warning-line" key={warning}>{warning}</small>)}
          </div>}
        </section>

        <aside className="side-stack profile-side">
          <section className="card panel"><b>Your match signals</b><p className="muted">The recommendation model looks for specific overlap across your background and each founder profile.</p><div className="profile-signal-count"><strong>{profile.skills.length}</strong><span>skills</span><strong>{profile.experienceEntries.filter((entry)=>entry.role.trim()||entry.organization.trim()||entry.description.trim()).length}</strong><span>roles</span><strong>{profile.educationEntries.filter((entry)=>entry.degree.trim()||entry.institution.trim()).length}</strong><span>education</span></div><hr/><p className="small">Structured overlap contributes up to 60 points; TF-IDF cosine similarity contributes up to 40. Scores explain profile fit, not hiring likelihood.</p></section>
          <section className="card panel"><b><ShieldCheck size={15}/> Privacy and CV handling</b><p className="small">Your original CV bytes are processed for extraction and discarded after the request. Only the fields you review are kept in browser localStorage. This assignment prototype has no shared user database or account login.</p></section>
          {(profile.linkedinUrl||profile.githubUrl)&&<section className="card panel"><b>Profile links found</b>{profile.linkedinUrl&&<a className="profile-link" href={profile.linkedinUrl} target="_blank" rel="noreferrer">Open LinkedIn <ExternalLink size={12}/></a>}{profile.githubUrl&&<a className="profile-link" href={profile.githubUrl} target="_blank" rel="noreferrer">Open GitHub <ExternalLink size={12}/></a>}</section>}
        </aside>
      </div>
    </>
  );
}
