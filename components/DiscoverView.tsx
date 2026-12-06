"use client";

import {Bookmark,Download,Filter,Search,SlidersHorizontal,ArrowUpRight,MapPin,Mail} from "lucide-react";
import {useMemo,useState} from "react";
import type {FounderMatch} from "@/lib/types";

interface Props {matches:FounderMatch[];savedIds:string[];onOpenFounder:(match:FounderMatch)=>void;onDraftEmail:(match:FounderMatch)=>void;onToggleSaved:(id:string)=>void;onExport:()=>void;}

export default function DiscoverView({matches,savedIds,onOpenFounder,onDraftEmail,onToggleSaved,onExport}:Props) {
  const [query,setQuery] = useState("");
  const [sector,setSector] = useState("All sectors");
  const [minimum,setMinimum] = useState(0);
  const [savedOnly,setSavedOnly] = useState(false);
  const [showFilters,setShowFilters] = useState(false);
  const sectors = ["All sectors",...Array.from(new Set(matches.map((match)=>match.founder.sector))).sort()];
  const visible = useMemo(()=>matches.filter((match)=>{
    const founder=match.founder;
    const haystack=[founder.founderName,founder.startup,founder.designation,founder.sector,founder.city,founder.about,founder.founderBackground,...founder.skills,...founder.interests].join(" ").toLowerCase();
    return (sector==="All sectors"||founder.sector===sector)&&match.score>=minimum&&haystack.includes(query.toLowerCase())&&(!savedOnly||savedIds.includes(founder.id));
  }),[matches,query,sector,minimum,savedOnly,savedIds]);

  return (
    <>
      <div className="heading discovery-heading">
        <div><div className="eyebrow">THE FOUNDER DIRECTORY · INDIA</div><h1>People, not just companies.</h1><p>Explore a curated set of source-attributed founders. Open a profile to see the context behind each match.</p></div>
        <button className="btn" onClick={onExport}><Download size={14}/> Export dataset</button>
      </div>
      <div className="discovery-toolbar">
        <div className="search search-large"><Search size={17}/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search a person, company, skill or domain"/></div>
        <select className="input select" value={sector} onChange={(event)=>setSector(event.target.value)}>{sectors.map((value)=><option key={value}>{value}</option>)}</select>
        <button className={"btn "+(savedOnly?"soft":"")} onClick={()=>setSavedOnly((value)=>!value)}><Bookmark size={14}/> Saved <span className="pill">{savedIds.length}</span></button>
        <button className="btn" onClick={()=>setShowFilters((value)=>!value)}><SlidersHorizontal size={14}/> Fit score</button>
        <span className="result-count">{visible.length} of {matches.length}</span>
        {showFilters&&<div className="range filter-range"><label>Minimum fit score <b>{minimum}</b></label><input type="range" min="0" max="80" step="5" value={minimum} onChange={(event)=>setMinimum(Number(event.target.value))}/></div>}
      </div>
      <div className="directory-intro"><span>{savedOnly?"YOUR SAVED PEOPLE":"SOURCE-LINKED PEOPLE"}</span><small>Scores are relevance signals, not hiring predictions.</small></div>
      <div className="founder-grid">
        {visible.map((match)=>{
          const founder=match.founder;
          const isSaved=savedIds.includes(founder.id);
          return <article className="founder-card" key={founder.id}>
            <button className="founder-card-open" onClick={()=>onOpenFounder(match)} aria-label={"Open "+founder.founderName+" profile"}>
              <div className="founder-card-top"><span className="avatar">{founder.founderName.split(/\s+/).slice(0,2).map((part)=>part[0]).join("").toUpperCase()}</span><span className="founder-fit-pill"><b>{match.score}</b><small>FIT</small></span></div>
              <div className="founder-identity"><h2>{founder.founderName}</h2><p>{founder.designation}</p></div>
              <div className="founder-company">{founder.startup}<ArrowUpRight size={13}/></div>
              <div className="founder-meta"><span>{founder.sector}</span><span><MapPin size={11}/>{founder.city}</span><span>{founder.stage}</span></div>
              <p className="founder-description">{founder.about}</p>
              <div className="founder-reasons"><span className="eyebrow">WHY IT MAY FIT</span><div className="tags">{match.reasons.length?match.reasons.slice(0,3).map((reason)=><span className="tag" key={reason}>{reason}</span>):<span className="muted">No direct profile overlap detected yet.</span>}</div></div>
            </button>
            <div className="founder-card-footer">
              <span className={"pill "+(founder.email?"pill-amber":"")}>{founder.email?"Public contact, untested":"No public email listed"}</span>
              <div className="founder-card-footer-actions">
                <button className={"save-indicator "+(isSaved?"saved":"")} aria-label={isSaved?"Remove from saved":"Save founder"} onClick={()=>onToggleSaved(founder.id)}><Bookmark size={15} fill={isSaved?"currentColor":"none"}/></button>
                <button className="btn btn-draft-card" onClick={()=>onDraftEmail(match)}><Mail size={13}/> Draft email</button>
              </div>
            </div>
          </article>;
        })}
      </div>
      {visible.length===0&&<div className="empty card empty-card"><Filter size={22}/><b>No founders match these filters</b><p>Try a broader term, remove the sector filter or lower your minimum fit score.</p></div>}
      <p className="footnote directory-footnote">The directory is a finite sample. Public listing does not imply hiring intent or consent to unsolicited contact. Email labels mean published, not mailbox-verified.</p>
    </>
  );
}
