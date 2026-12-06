"use client";

import {useEffect,useMemo,useState} from "react";
import {Compass,FileText,Inbox,LayoutDashboard,Menu,RotateCcw,Settings,ShieldCheck,Target,UserRound,Users} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import type {CandidateProfile,CvParseResult,Founder,FounderMatch,OutreachDraft} from "@/lib/types";
import {composeEmail,profileReady} from "@/lib/compose";
import {rankFounders} from "@/lib/rank";
import OverviewView from "./OverviewView";
import DiscoverView from "./DiscoverView";
import FounderModal from "./FounderModal";
import OutreachView from "./OutreachView";
import EmailEditor from "./EmailEditor";
import ProfileView from "./ProfileView";
import MethodologyView from "./MethodologyView";
import WelcomeView from "./WelcomeView";
import BrandMark from "./BrandMark";

type Page="welcome"|"overview"|"discover"|"outreach"|"profile"|"methodology";
interface Props {founders:Founder[];}
interface SavedState {version:number;profile:CandidateProfile;drafts:OutreachDraft[];savedIds:string[];onboardingComplete?:boolean;}

const EMPTY:CandidateProfile = {
  name:"",headline:"",summary:"",email:"",phone:"",linkedinUrl:"",githubUrl:"",websiteUrl:"",currentRole:"",
  education:"",experience:"",educationEntries:[],experienceEntries:[],projects:[],
  skills:[],interests:[],preferredSectors:[],preferredStages:[],location:"India"
};

const NAV:Array<{id:Page;label:string;icon:LucideIcon}> = [
  {id:"overview",label:"Overview",icon:LayoutDashboard},
  {id:"discover",label:"Discover founders",icon:Compass},
  {id:"outreach",label:"Outreach",icon:Inbox},
  {id:"profile",label:"My profile",icon:Users},
  {id:"methodology",label:"Methodology",icon:FileText}
];

const STORAGE_KEY="foundersignal_state_v5";
const LEGACY_STORAGE_KEY="foundersignal_state_v4";

const SAMPLE_PROFILE:CandidateProfile = {
  ...EMPTY,
  name:"Rohan Verma",
  headline:"Final-year B.Tech CS student building applied ML and full-stack systems",
  summary:"Computer science student interested in applied machine learning, reliable backend systems and useful developer products. Built data workflows, web applications and model evaluation projects through internships and independent work.",
  email:"rohan.verma@example.com",
  currentRole:"Final-year B.Tech Computer Science student",
  education:"B.Tech Computer Science & Engineering, NIT Surathkal | 2022 - 2026",
  experience:"Machine Learning Intern at Krutrim AI Labs (May 2025 - Aug 2025); Full-Stack Engineering Intern at Razorpay (May 2024 - Jul 2024)",
  educationEntries:[{
    id:"sample-education",
    degree:"B.Tech Computer Science & Engineering",
    institution:"NIT Surathkal",
    startDate:"2022",
    endDate:"2026",
    details:"CGPA 8.9/10; coursework in ML, distributed systems and embedded computing"
  }],
  experienceEntries:[
    {
      id:"sample-ml-intern",
      role:"Machine Learning Intern",
      organization:"Krutrim AI Labs",
      startDate:"May 2025",
      endDate:"Aug 2025",
      current:false,
      location:"Bengaluru, India",
      description:"Prepared evaluation datasets, compared retrieval and classification baselines, and built Python scripts to make model experiments easier to reproduce."
    },
    {
      id:"sample-fullstack-intern",
      role:"Full-Stack Engineering Intern",
      organization:"Razorpay",
      startDate:"May 2024",
      endDate:"Jul 2024",
      current:false,
      location:"Bengaluru, India",
      description:"Implemented React interfaces and Node.js API integrations for internal operations tools, with input validation and automated tests."
    }
  ],
  projects:[
    {
      id:"sample-project-1",
      name:"Research Paper Discovery",
      description:"Built a searchable research catalogue with Python, FastAPI and PostgreSQL. Added metadata filters, saved searches and a small evaluation set for ranking results."
    },
    {
      id:"sample-project-2",
      name:"Smart Invoice Review",
      description:"Created a React and Node.js review workflow that organises extracted invoice fields, flags missing values and lets an operator correct low-confidence results."
    }
  ],
  skills:["Python","PyTorch","scikit-learn","TypeScript","React","Node.js","PostgreSQL","Docker","Git"],
  interests:["Applied machine learning","AI infrastructure","Fintech","Backend systems"],
  preferredSectors:["AI & ML","Fintech","Developer tools"],
  preferredStages:["Seed","Series A"],
  location:"Bengaluru, India"
};

function migrateProfile(profile?:Partial<CandidateProfile>|null):CandidateProfile {
  return {
    ...EMPTY,...(profile||{}),
    educationEntries:profile?.educationEntries||[],
    experienceEntries:profile?.experienceEntries||[],
    projects:profile?.projects||[],
    skills:profile?.skills||[],
    interests:profile?.interests||[],
    preferredSectors:profile?.preferredSectors||[],
    preferredStages:profile?.preferredStages||[]
  };
}

async function parseResume(file:File):Promise<CvParseResult> {
  const form=new FormData();
  form.append("file",file);
  const response=await fetch("/api/parse-cv",{method:"POST",body:form});
  const payload=await response.json() as CvParseResult&{error?:string};
  if(!response.ok)throw new Error(payload.error||"Could not parse this CV.");
  return payload;
}

export default function WorkspaceShell({founders}:Props) {
  const [page,setPage]=useState<Page>("welcome");
  const [hydrated,setHydrated]=useState(false);
  const [profile,setProfile]=useState<CandidateProfile>(EMPTY);
  const [drafts,setDrafts]=useState<OutreachDraft[]>([]);
  const [savedIds,setSavedIds]=useState<string[]>([]);
  const [selected,setSelected]=useState<FounderMatch|null>(null);
  const [editing,setEditing]=useState<OutreachDraft|null>(null);
  const [toast,setToast]=useState("");
  const [profileError,setProfileError]=useState("");
  const [mobile,setMobile]=useState(false);
  const [onboardingComplete,setOnboardingComplete]=useState(false);
  const [cvPreview,setCvPreview]=useState<CvParseResult|null>(null);

  useEffect(()=>{
    try {
      const raw=localStorage.getItem(STORAGE_KEY)||localStorage.getItem(LEGACY_STORAGE_KEY);
      if(raw) {
        const saved=JSON.parse(raw) as SavedState;
        const migrated=migrateProfile(saved.profile);
        setProfile(migrated);
        setDrafts(Array.isArray(saved.drafts)?saved.drafts:[]);
        setSavedIds(Array.isArray(saved.savedIds)?saved.savedIds:[]);
        const hasExistingWork=Boolean(saved.onboardingComplete||migrated.name||migrated.resumeName||saved.drafts?.length);
        setOnboardingComplete(hasExistingWork);
        setPage(hasExistingWork?"overview":"welcome");
      }
    } catch(error) {
      console.warn("Could not restore workspace state",error);
    } finally {
      setHydrated(true);
    }
  },[]);

  useEffect(()=>{
    if(!hydrated)return;
    try {
      const state:SavedState={version:5,profile,drafts,savedIds,onboardingComplete};
      localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    } catch(error) {
      console.warn("Could not persist workspace state",error);
    }
  },[hydrated,profile,drafts,savedIds,onboardingComplete]);

  useEffect(()=>{
    if(!toast)return;
    const timer=setTimeout(()=>setToast(""),2800);
    return()=>clearTimeout(timer);
  },[toast]);

  const matches=useMemo(()=>rankFounders(profile,founders),[profile,founders]);
  const notify=(message:string)=>setToast(message);
  const go=(next:Page)=>{
    setPage(next);
    setSelected(null);
    setEditing(null);
    setMobile(false);
  };

  const applyParsedProfile=(payload:CvParseResult,file:File)=>{
    setProfile((current)=>({
      ...current,
      name:payload.name||current.name,
      headline:payload.headline||current.headline,
      summary:payload.summary||current.summary,
      email:payload.email||current.email,
      phone:payload.phone||current.phone,
      linkedinUrl:payload.linkedinUrl||current.linkedinUrl,
      githubUrl:payload.githubUrl||current.githubUrl,
      websiteUrl:payload.websiteUrl||current.websiteUrl,
      currentRole:payload.currentRole||current.currentRole,
      education:payload.education||current.education,
      experience:payload.experience||current.experience,
      educationEntries:payload.educationEntries.filter((entry)=>entry.degree.trim()||entry.institution.trim()),
      experienceEntries:payload.experienceEntries.filter((entry)=>entry.role.trim()||entry.organization.trim()||entry.description.trim()),
      projects:payload.projects.filter((entry)=>entry.name.trim()),
      skills:payload.skills,
      interests:payload.interests,
      resumeName:file.name,
      cvExtractedAt:new Date().toISOString()
    }));
    setCvPreview(payload);
    setPage("profile");
    setOnboardingComplete(false);
    notify("Your CV details were extracted. Review the fields before continuing.");
  };

  const handleWelcomeUpload=async(file:File)=>{
    const payload=await parseResume(file);
    applyParsedProfile(payload,file);
  };

  const loadSample=()=>{
    setProfile({...SAMPLE_PROFILE,skills:[...SAMPLE_PROFILE.skills],interests:[...SAMPLE_PROFILE.interests],preferredSectors:[...SAMPLE_PROFILE.preferredSectors],preferredStages:[...SAMPLE_PROFILE.preferredStages],educationEntries:SAMPLE_PROFILE.educationEntries.map((entry)=>({...entry})),experienceEntries:SAMPLE_PROFILE.experienceEntries.map((entry)=>({...entry})),projects:SAMPLE_PROFILE.projects.map((entry)=>({...entry}))});
    setProfileError("");
    setCvPreview(null);
    setEditing(null);
    setSelected(null);
    setPage("profile");
    setOnboardingComplete(false);
    notify("Sample profile loaded. Replace these sample details with your own before creating a draft.");
  };

  const founderById=(id:string)=>founders.find((founder)=>founder.id===id);
  const founderName=(id:string)=>founderById(id)?.founderName??"Unknown founder";
  const toggleSaved=(id:string)=>setSavedIds((ids)=>ids.includes(id)?ids.filter((value)=>value!==id):[...ids,id]);

  const createDraft=(match:FounderMatch)=>{
    if(!profileReady(profile)) {
      setProfileError("Add your name and at least one real background detail before drafting. Only details you provide will appear in the message.");
      setSelected(null);
      setPage("profile");
      return;
    }
    try {
      const composed=composeEmail(match.founder,profile,match);
      const now=new Date().toISOString();
      const draft:OutreachDraft={id:crypto.randomUUID(),founderId:match.founder.id,...composed,status:"draft",createdAt:now,updatedAt:now};
      setDrafts((items)=>[draft,...items]);
      setEditing(draft);
      setSelected(null);
      setPage("outreach");
    } catch(error) {
      notify(error instanceof Error?error.message:"Could not create a grounded draft.");
    }
  };

  const saveDraft=(draft:OutreachDraft)=>{
    setDrafts((items)=>items.some((item)=>item.id===draft.id)?items.map((item)=>item.id===draft.id?{...draft,updatedAt:new Date().toISOString()}:item):[{...draft,updatedAt:new Date().toISOString()},...items]);
    setEditing(null);
    notify("Draft saved.");
  };

  const updateEditing=(draft:OutreachDraft)=>{
    setEditing(draft);
    setDrafts((items)=>items.some((item)=>item.id===draft.id)?items.map((item)=>item.id===draft.id?draft:item):[draft,...items]);
  };

  const updateStatus=(draft:OutreachDraft,status:OutreachDraft["status"])=>{
    setDrafts((items)=>items.map((item)=>item.id===draft.id?{...item,status,updatedAt:new Date().toISOString()}:item));
  };

  const exportCsv=()=>{
    const headers=["Founder","Role","Company","Sector","City","Stage","About","Focus hook","Founder background","Skills","Interests","Public email","Email scope","Email status","Website","Source","Source page","MX status","MX provider","MX checked at"];
    const rows=founders.map((founder)=>[founder.founderName,founder.designation,founder.startup,founder.sector,founder.city,founder.stage,founder.about,founder.focusHook,founder.founderBackground,founder.skills.join(";"),founder.interests.join(";"),founder.email??"",founder.emailScope,founder.emailStatus,founder.website,founder.sourceUrl,founder.sourcePage,founder.mxStatus,founder.mxProvider,founder.mxCheckedAt??""]);
    const csv=[headers,...rows].map((row)=>row.map((value)=>'"'+String(value).replace(/"/g,'""')+'"').join(",")).join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    const anchor=document.createElement("a");
    anchor.href=url;
    anchor.download="foundersignal-founders.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const reset=()=>{
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    setProfile(EMPTY);
    setDrafts([]);
    setSavedIds([]);
    setEditing(null);
    setSelected(null);
    setProfileError("");
    setCvPreview(null);
    setOnboardingComplete(false);
    setPage("welcome");
    notify("This browser's local workspace has been reset.");
  };

  const onSandboxTest=(draft:OutreachDraft,result:{previewUrl:string;messageId:string;testedAt:string})=>{
    const updated:OutreachDraft={...draft,status:"self-tested",selfTestAt:result.testedAt,previewUrl:result.previewUrl,messageId:result.messageId,updatedAt:result.testedAt};
    setDrafts((items)=>items.map((item)=>item.id===draft.id?updated:item));
    setEditing(updated);
    notify("Ethereal captured the sandbox message; no real email was delivered.");
  };

  if(!hydrated)return <div className="boot-screen"><BrandMark /><p>Preparing your workspace…</p></div>;

  if(page==="welcome") {
    return <><WelcomeView onUpload={handleWelcomeUpload} onManual={()=>go("profile")} onSample={loadSample}/>{toast&&<div className="toast" role="status">{toast}</div>}</>;
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><BrandMark /><span>FounderSignal</span></div>
        <div className="nav-label">WORKSPACE</div>
        {NAV.map((item)=><button className={"nav "+(page===item.id?"active":"")} key={item.id} onClick={()=>go(item.id)}><item.icon size={16}/>{item.label}{item.id==="outreach"&&drafts.length>0&&<span className="count">{drafts.length}</span>}</button>)}
        <div className="side-bottom">
          <div className="safety-card"><b><ShieldCheck size={14}/> Thoughtful by design</b><p>Public-source provenance, explainable matching and sandbox-only testing.</p></div>
          <div className="user"><span className="avatar user-avatar"><UserRound size={16}/></span><span><b>{profile.name||"Candidate profile"}</b><small>Local workspace</small></span><button onClick={()=>go("profile")} aria-label="Open profile settings"><Settings size={14}/></button></div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="top-left"><button className="btn mobile-menu" onClick={()=>setMobile((value)=>!value)}><Menu size={16}/></button><span className="eyebrow">INDIA STARTUP NETWORK</span><span className="pill pill-blue">32 SOURCE-LINKED FOUNDERS</span></div>
          <div className="topbar-right"><span className="top-note">Relevance before outreach.</span><button className="topbar-profile" onClick={()=>go("profile")}><span className="avatar user-avatar"><UserRound size={16}/></span><span>{profile.name||"Your profile"}</span></button></div>
        </header>
        {mobile&&<div className="mobile-nav">{NAV.map((item)=><button className={page===item.id?"active":""} key={item.id} onClick={()=>go(item.id)}><item.icon size={17}/>{item.label.split(" ")[0]}</button>)}</div>}
        <main className="content">
          {page==="overview"&&<OverviewView matches={matches} drafts={drafts} founderName={founderName} profile={profile} onNavigate={go} onOpenDraft={(draft)=>{setEditing(draft);setPage("outreach");setMobile(false);}} onOpenFounder={setSelected}/>}
          {page==="discover"&&<DiscoverView matches={matches} savedIds={savedIds} onOpenFounder={setSelected} onDraftEmail={createDraft} onToggleSaved={toggleSaved} onExport={exportCsv}/>}
          {page==="outreach"&&(editing
            ?<EmailEditor founder={founderById(editing.founderId)??founders[0]} draft={editing} onChange={updateEditing} onSave={saveDraft} onBack={()=>saveDraft(editing)} onDelete={()=>{setDrafts((items)=>items.filter((item)=>item.id!==editing.id));setEditing(null);notify("Draft deleted.");}} onTested={onSandboxTest}/>
            :<OutreachView drafts={drafts} founderName={founderName} onEdit={setEditing} onStatus={updateStatus} onDiscover={()=>go("discover")}/>
          )}
          {page==="profile"&&<ProfileView profile={profile} onChange={setProfile} error={profileError} onClearError={()=>setProfileError("")} onLoadSample={loadSample} onContinue={()=>{setOnboardingComplete(true);setPage("overview");setCvPreview(null);notify("Profile reviewed and saved.");}} initialPreview={cvPreview}/>}
          {page==="methodology"&&<MethodologyView founderCount={founders.length} ugcCount={founders.filter((founder)=>founder.sourceUrl.includes("ugc.gov.in")).length} ycCount={founders.filter((founder)=>founder.sourceUrl.includes("ycombinator.com")).length}/>}
          {page==="profile"&&<div className="profile-utility"><button type="button" className="reset-local" title="Clear profile, saved founders and drafts from this browser" onClick={()=>{if(window.confirm("This clears your profile, saved founders and outreach drafts from this browser. Continue?"))reset();}}><RotateCcw size={12}/> Reset local demo</button></div>}
        </main>
      </div>
      {selected&&<FounderModal match={selected} saved={savedIds.includes(selected.founder.id)} onClose={()=>setSelected(null)} onToggleSaved={()=>toggleSaved(selected.founder.id)} onDraft={()=>createDraft(selected)}/>}
      {toast&&<div className="toast" role="status">{toast}</div>}
    </div>
  );
}
