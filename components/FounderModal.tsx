"use client";
import {Bookmark,ExternalLink,Globe,Linkedin,Mail,ShieldCheck,X} from "lucide-react";
import type {FounderMatch} from "@/lib/types";
interface Props{match:FounderMatch;saved:boolean;onClose:()=>void;onToggleSaved:()=>void;onDraft:()=>void;}
const labels:Record<keyof FounderMatch["breakdown"],string>={skills:"Skills",interests:"Interests",background:"Experience / domain",education:"Education",sector:"Preferred sector",stage:"Stage",location:"Location",semantic:"TF-IDF semantic"};
export default function FounderModal({match,saved,onClose,onToggleSaved,onDraft}:Props){
 const f=match.founder;
 return <div className="overlay" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" aria-label={"Founder profile: "+f.founderName} onClick={event=>event.stopPropagation()}>
 <div className="modal-head"><span className="avatar big">{f.founderName.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><small>{f.sector}</small><h2>{f.founderName}</h2><p>{f.designation} · {f.startup}</p></div><button className="icon-close" onClick={onClose}><X size={17}/></button></div>
 <div className="tags modal-tags"><span className="pill pill-green">{match.score}/100 fit</span><span className="pill">{f.stage}</span><span className="pill">{f.city}</span><span className={"pill "+(f.email?"pill-amber":"")}>{f.email?"Published / untested":"No public email listed"}</span></div>
 <p className="about">{f.about}</p><h3>Founder background</h3><p className="small-copy">{f.founderBackground}</p>
 <h3>Skills & interests</h3><div className="tags">{[...f.skills,...f.interests].map(tag=><span className="tag" key={tag}>{tag}</span>)}</div>
 <h3>Why this match</h3><div className="tags modal-reasons">{match.reasons.map(reason=><span className="tag" key={reason}>{reason}</span>)}</div><div className="score-breakdown">{(Object.entries(match.breakdown) as Array<[keyof FounderMatch["breakdown"],number]>).map(([key,value])=><div key={key}><span>{labels[key]}</span><b>+{value}</b></div>)}</div>
 <div className="source"><small>PUBLIC SOURCE & CONTACT STATUS</small><p>{f.email?<>Business contact published in source: <b>{f.email}</b><br/>{f.emailScope}. Mailbox deliverability has not been tested.</>:"No public direct email was present in the source reviewed."}</p>
 <a href={f.sourceUrl} target="_blank" rel="noreferrer">Open primary source <ExternalLink size={11}/></a>{f.backgroundSourceUrl&&f.backgroundSourceUrl!==f.sourceUrl&&<a href={f.backgroundSourceUrl} target="_blank" rel="noreferrer">Open background source <ExternalLink size={11}/></a>}
 <div className="actions"><a className="btn" href={f.website} target="_blank" rel="noreferrer"><Globe size={13}/> Company website</a><a className="btn" href={"https://www.linkedin.com/search/results/people/?keywords="+encodeURIComponent(f.founderName)} target="_blank" rel="noreferrer"><Linkedin size={13}/> Find profile</a></div>
 <div className="dns-note"><ShieldCheck size={14}/> Domain DNS: {f.mxStatus}{f.mxCheckedAt?" · checked "+new Date(f.mxCheckedAt).toLocaleString():" · not checked yet"}{f.mxProvider?" · "+f.mxProvider:""}. DNS records do not verify the person's mailbox.</div></div>
 <div className="actions"><button className="btn primary" onClick={onDraft}><Mail size={14}/> Draft personalised email</button><button className="btn" onClick={onToggleSaved}><Bookmark size={14} fill={saved?"currentColor":"none"}/>{saved?"Saved":"Save founder"}</button></div>
 </div></div>;
}
