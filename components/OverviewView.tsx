"use client";

import {ArrowRight,Building2,FileText,Inbox,MessageSquare,Send,ShieldCheck,Compass,UserRound,CheckCircle2} from "lucide-react";
import type {LucideIcon} from "lucide-react";
import type {CandidateProfile,FounderMatch,OutreachDraft} from "@/lib/types";

interface Props {
  matches:FounderMatch[];
  drafts:OutreachDraft[];
  founderName:(id:string)=>string;
  profile:CandidateProfile;
  onNavigate:(view:"discover"|"outreach"|"profile")=>void;
  onOpenDraft:(draft:OutreachDraft)=>void;
  onOpenFounder:(match:FounderMatch)=>void;
}

function Metric({icon:Icon,label,value,detail}:{icon:LucideIcon;label:string;value:string;detail:string}) {
  return <div className="card stat-card"><div className="metric-head"><span>{label}</span><span className="metric-icon"><Icon size={16}/></span></div><div className="stat-value">{value}</div><small>{detail}</small></div>;
}

export default function OverviewView({matches,drafts,founderName,profile,onNavigate,onOpenDraft,onOpenFounder}:Props) {
  const ready=drafts.filter((draft)=>draft.status==="ready").length;
  const tested=drafts.filter((draft)=>draft.status==="self-tested").length;
  const profileReady=Boolean(profile.name&&(profile.headline||profile.experience||profile.education||profile.skills.length));
  const completedSteps=[Boolean(profile.name),Boolean(profile.education||profile.experience),profile.skills.length>0].filter(Boolean).length;

  return (
    <>
      <section className="dashboard-hero">
        <div>
          <div className="eyebrow">YOUR FOUNDER SIGNAL</div>
          <h1>{profile.name?"Good to have you here, "+profile.name.split(" ")[0]+".":"A thoughtful introduction starts here."}</h1>
          <p>Find the people building things you care about. Understand why they’re relevant, then reach out with something real to say.</p>
          <div className="actions"><button className="btn primary" onClick={()=>onNavigate("discover")}><Compass size={15}/> Explore founders <ArrowRight size={14}/></button><button className="btn" onClick={()=>onNavigate("profile")}><UserRound size={14}/> Edit your profile</button></div>
        </div>
        <aside className="hero-side-note"><span>THE IDEA</span><b>Relevance before outreach.</b><p>Your profile is compared with each founder’s public background, company focus and domain interests.</p><div className="hero-progress"><span style={{width:(completedSteps/3*100)+"%"}}/></div><small>{completedSteps}/3 profile essentials complete</small></aside>
      </section>

      <div className="stats">
        <Metric icon={Building2} label="Founder profiles" value={String(matches.length)} detail="Public, source-linked sample"/>
        <Metric icon={FileText} label="Drafts" value={String(drafts.length)} detail="Saved in this browser"/>
        <Metric icon={Send} label="Ready for review" value={String(ready)} detail="You stay in control"/>
        <Metric icon={MessageSquare} label="Sandbox tests" value={String(tested)} detail="Ethereal previews only"/>
      </div>

      <div className="dashboard dashboard-refined">
        <section className="card panel">
          <div className="panel-head"><div><b>Strongest matches</b><small>{profileReady?"Ranked against your profile":"Add your background to personalise this list"}</small></div><button className="btn" onClick={()=>onNavigate("discover")}>View directory <ArrowRight size={13}/></button></div>
          {matches.slice(0,4).map((match)=><button className="match-row" key={match.founder.id} onClick={()=>onOpenFounder(match)}><span className="avatar">{match.founder.founderName.split(/\s+/).slice(0,2).map((part)=>part[0]).join("").toUpperCase()}</span><span className="match-name"><b>{match.founder.founderName}</b><small>{match.founder.designation} · {match.founder.startup}</small></span><strong>{match.score}<small>FIT</small></strong><ArrowRight size={14}/></button>)}
        </section>
        <section className="card panel journey-panel">
          <div className="panel-head"><div><b>Your next steps</b><small>A simple workflow, not a black box.</small></div></div>
          <button className="journey-item" onClick={()=>onNavigate("profile")}><span className={profile.name?"journey-check done":"journey-check"}><CheckCircle2 size={16}/></span><span><b>Build your profile</b><small>CV, education, experience and skills</small></span><ArrowRight size={14}/></button>
          <button className="journey-item" onClick={()=>onNavigate("discover")}><span className="journey-check"><Compass size={15}/></span><span><b>Explore founders</b><small>See fit scores and match explanations</small></span><ArrowRight size={14}/></button>
          <button className="journey-item" onClick={()=>onNavigate("outreach")}><span className="journey-check"><Inbox size={15}/></span><span><b>Review your outreach</b><small>Edit and sandbox-test a message</small></span><ArrowRight size={14}/></button>
          <div className="safety-inline"><ShieldCheck size={15}/> No messages are sent to real founders from this assignment build.</div>
        </section>
      </div>

      <section className="card panel activity">
        <div className="panel-head"><div><b>Recent outreach</b><small>Your drafts and sandbox test status</small></div><button className="btn" onClick={()=>onNavigate("outreach")}>Open tracker <ArrowRight size={13}/></button></div>
        {drafts.length===0?<div className="empty"><Inbox size={22}/><b>No outreach yet</b><p>Start with a founder profile and create a draft worth reviewing.</p></div>:drafts.slice(0,5).map((draft)=><div className="match-row" key={draft.id}><span className="avatar">{founderName(draft.founderId).split(/\s+/).slice(0,2).map((part)=>part[0]).join("").toUpperCase()}</span><span className="match-name"><b>{founderName(draft.founderId)}</b><small>{draft.subject}</small></span><span className={"pill "+(draft.status==="self-tested"?"pill-green":draft.status==="ready"?"pill-blue":"")}>{draft.status}</span><button className="btn" onClick={()=>onOpenDraft(draft)}>Open</button></div>)}
      </section>
    </>
  );
}
