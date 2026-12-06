"use client";
import {useEffect,useMemo,useState} from "react";
import {Compass,FileText,Inbox,LayoutDashboard,Menu,Settings,ShieldCheck,Target,Users} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import type {CandidateProfile,Founder,FounderMatch,OutreachDraft} from "@/lib/types";
import {composeEmail,profileReady} from "@/lib/compose";
import {rankFounders} from "@/lib/rank";
import OverviewView from "./OverviewView";
import DiscoverView from "./DiscoverView";
import FounderModal from "./FounderModal";
import OutreachView from "./OutreachView";
import EmailEditor from "./EmailEditor";
import ProfileView from "./ProfileView";
import MethodologyView from "./MethodologyView";
type Page="overview"|"discover"|"outreach"|"profile"|"methodology";
interface Props{founders:Founder[];}
interface SavedState{version:number;profile:CandidateProfile;drafts:OutreachDraft[];savedIds:string[];}
const EMPTY:CandidateProfile={name:"",headline:"",education:"",experience:"",skills:[],interests:[],preferredSectors:[],preferredStages:[],location:"India"};
const NAV:Array<{id:Page;label:string;icon:LucideIcon}>=[
 {id:"overview",label:"Overview",icon:LayoutDashboard},{id:"discover",label:"Discover founders",icon:Compass},
 {id:"outreach",label:"Outreach",icon:Inbox},{id:"profile",label:"My profile",icon:Users},{id:"methodology",label:"Methodology",icon:FileText}
];
const STORAGE_KEY="foundersignal_state_v4";
const SAMPLE_PROFILE:CandidateProfile={
 name:"Demo Candidate",
 headline:"Computer science student focused on applied AI and product engineering (sample data)",
 education:"B.S. Computer Science, Example Institute (illustrative sample)",
 experience:"Built a Python machine-learning prototype and a React/Node.js application (illustrative sample projects)",
 skills:["Python","Machine Learning","React","Node.js"],
 interests:["AI & ML","Space technology","Developer tools"],
 preferredSectors:["Aerospace & space","AI & developer infrastructure"],
 preferredStages:["Seed"],location:"India"
};
export default function WorkspaceShell({founders}:Props){
 const [page,setPage]=useState<Page>("overview"),[hydrated,setHydrated]=useState(false),[profile,setProfile]=useState(EMPTY),[drafts,setDrafts]=useState<OutreachDraft[]>([]),[savedIds,setSavedIds]=useState<string[]>([]),[selected,setSelected]=useState<FounderMatch|null>(null),[editing,setEditing]=useState<OutreachDraft|null>(null),[toast,setToast]=useState(""),[profileError,setProfileError]=useState(""),[mobile,setMobile]=useState(false);
 useEffect(()=>{try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const saved=JSON.parse(raw) as SavedState;if(saved.version===4){setProfile(saved.profile);setDrafts(saved.drafts);setSavedIds(saved.savedIds);}}}catch(error){console.warn("Could not restore local workspace state",error);}finally{setHydrated(true);}},[]);
 useEffect(()=>{if(!hydrated)return;try{const state:SavedState={version:4,profile,drafts,savedIds};localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch(error){console.warn("Could not persist workspace state",error);}},[hydrated,profile,drafts,savedIds]);
 useEffect(()=>{if(toast){const timer=setTimeout(()=>setToast(""),2800);return()=>clearTimeout(timer);}},[toast]);
 const matches=useMemo(()=>rankFounders(profile,founders),[profile,founders]);
 const notify=(message:string)=>setToast(message);
 const go=(next:Page)=>{setPage(next);setSelected(null);setEditing(null);setMobile(false);};
 const loadSample=()=>{setProfile({...SAMPLE_PROFILE,skills:[...SAMPLE_PROFILE.skills],interests:[...SAMPLE_PROFILE.interests],preferredSectors:[...SAMPLE_PROFILE.preferredSectors],preferredStages:[...SAMPLE_PROFILE.preferredStages]});setProfileError("");setEditing(null);setSelected(null);notify("Illustrative sample profile loaded. Replace these demo details with your own before creating real-world correspondence.");};
 const founderById=(id:string)=>founders.find(f=>f.id===id);
 const founderName=(id:string)=>founderById(id)?.founderName??"Unknown founder";
 const toggleSaved=(id:string)=>setSavedIds(ids=>ids.includes(id)?ids.filter(value=>value!==id):[...ids,id]);
 const createDraft=(match:FounderMatch)=>{
  if(!profileReady(profile)){setProfileError("Add your name and at least one real background detail before drafting. Only details you provide will appear in the message.");setSelected(null);setPage("profile");return;}
  try{
   const composed=composeEmail(match.founder,profile,match),now=new Date().toISOString();
   const draft:OutreachDraft={id:crypto.randomUUID(),founderId:match.founder.id,...composed,status:"draft",createdAt:now,updatedAt:now};
   setDrafts(items=>[draft,...items]);setEditing(draft);setSelected(null);setPage("outreach");
  }catch(error){notify(error instanceof Error?error.message:"Could not create a grounded draft.");}
 };
 const saveDraft=(draft:OutreachDraft)=>{
  setDrafts(items=>items.some(item=>item.id===draft.id)?items.map(item=>item.id===draft.id?{...draft,updatedAt:new Date().toISOString()}:item):[{...draft,updatedAt:new Date().toISOString()},...items]);
  setEditing(null);notify("Draft saved.");
 };
 const updateEditing=(draft:OutreachDraft)=>{
  setEditing(draft);
  setDrafts(items=>items.some(item=>item.id===draft.id)?items.map(item=>item.id===draft.id?draft:item):[draft,...items]);
 };
 const updateStatus=(draft:OutreachDraft,status:OutreachDraft["status"])=>{
  setDrafts(items=>items.map(item=>item.id===draft.id?{...item,status,updatedAt:new Date().toISOString()}:item));
 };
 const exportCsv=()=>{
  const headers=["Founder","Role","Company","Sector","City","Stage","About","Focus hook","Founder background","Skills","Interests","Public email","Email scope","Email status","Website","Source","Source page","MX status","MX provider","MX checked at"];
  const rows=founders.map(f=>[f.founderName,f.designation,f.startup,f.sector,f.city,f.stage,f.about,f.focusHook,f.founderBackground,f.skills.join(";"),f.interests.join(";"),f.email??"",f.emailScope,f.emailStatus,f.website,f.sourceUrl,f.sourcePage,f.mxStatus,f.mxProvider,f.mxCheckedAt??""]);
  const csv=[headers,...rows].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})),anchor=document.createElement("a");anchor.href=url;anchor.download="foundersignal-founders.csv";anchor.click();URL.revokeObjectURL(url);
 };
 const reset=()=>{localStorage.removeItem(STORAGE_KEY);setProfile(EMPTY);setDrafts([]);setSavedIds([]);setEditing(null);setSelected(null);setProfileError("");notify("Local workspace data reset.");};
 const onSandboxTest=(draft:OutreachDraft,result:{previewUrl:string;messageId:string;testedAt:string})=>{
  const updated:OutreachDraft={...draft,status:"self-tested",selfTestAt:result.testedAt,previewUrl:result.previewUrl,messageId:result.messageId,updatedAt:result.testedAt};
  setDrafts(items=>items.map(item=>item.id===draft.id?updated:item));setEditing(updated);notify("Ethereal captured the sandbox message; no real email was delivered.");
 };
 return <div className="shell">
  <aside className="sidebar">
   <div className="brand"><span className="brand-mark"><Target size={18}/></span>FounderSignal</div><div className="nav-label">WORKSPACE</div>
   {NAV.map(item=><button className={"nav "+(page===item.id?"active":"")} key={item.id} onClick={()=>go(item.id)}><item.icon size={16}/>{item.label}{item.id==="outreach"&&drafts.length>0&&<span className="count">{drafts.length}</span>}</button>)}
   <div className="side-bottom"><div className="safety-card"><b><ShieldCheck size={14}/> Thoughtful by design</b><p>Public-source provenance, explainable matching and sandbox-only testing.</p></div>
    <div className="user"><span className="avatar">{profile.name?profile.name.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase():"?"}</span><span><b>{profile.name||"Candidate profile"}</b><small>Local workspace</small></span><button onClick={()=>go("profile")} aria-label="Open profile settings"><Settings size={14}/></button></div>
   </div>
  </aside>
  <div className="main">
   <header className="topbar"><div className="top-left"><button className="btn mobile-menu" onClick={()=>setMobile(value=>!value)}><Menu size={16}/></button><span className="eyebrow">INDIA STARTUP NETWORK</span><span className="pill pill-green">SOURCE-ATTRIBUTED SAMPLE</span></div><span className="top-note">Relevance before outreach.</span></header>
   {mobile&&<div className="mobile-nav">{NAV.map(item=><button className={page===item.id?"active":""} key={item.id} onClick={()=>go(item.id)}><item.icon size={17}/>{item.label.split(" ")[0]}</button>)}</div>}
   <main className="content">
    {page==="overview"&&<OverviewView matches={matches} drafts={drafts} founderName={founderName} onNavigate={go} onOpenDraft={draft=>{setEditing(draft);setPage("outreach");setMobile(false);}} onOpenFounder={setSelected} onLoadSample={loadSample}/>}
    {page==="discover"&&<DiscoverView matches={matches} savedIds={savedIds} onOpenFounder={setSelected} onToggleSaved={toggleSaved} onExport={exportCsv}/>}
    {page==="outreach"&&(editing?<EmailEditor founder={founderById(editing.founderId)??founders[0]} draft={editing} onChange={updateEditing} onSave={saveDraft} onBack={()=>saveDraft(editing)} onDelete={()=>{setDrafts(items=>items.filter(item=>item.id!==editing.id));setEditing(null);notify("Draft deleted.");}} onTested={onSandboxTest}/>:<OutreachView drafts={drafts} founderName={founderName} onEdit={setEditing} onStatus={updateStatus} onDiscover={()=>go("discover")}/>)}
    {page==="profile"&&<ProfileView profile={profile} onChange={setProfile} error={profileError} onClearError={()=>setProfileError("")} onLoadSample={loadSample}/>}
    {page==="methodology"&&<MethodologyView founderCount={founders.length} ugcCount={founders.filter(f=>f.sourceUrl.includes("ugc.gov.in")).length} ycCount={founders.filter(f=>f.sourceUrl.includes("ycombinator.com")).length}/>}
   </main>
  </div>
  {selected&&<FounderModal match={selected} saved={savedIds.includes(selected.founder.id)} onClose={()=>setSelected(null)} onToggleSaved={()=>toggleSaved(selected.founder.id)} onDraft={()=>createDraft(selected)}/>}
  {toast&&<div className="toast" role="status">{toast}</div>}
  {page==="profile"&&<button className="reset-local" onClick={reset}>Reset local demo data</button>}
 </div>;
}
