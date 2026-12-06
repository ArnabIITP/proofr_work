"use client";
import {Bookmark,Download,Filter,Search,SlidersHorizontal} from "lucide-react";
import {useMemo,useState} from "react";
import type {FounderMatch} from "@/lib/types";
interface Props{matches:FounderMatch[];savedIds:string[];onOpenFounder:(match:FounderMatch)=>void;onToggleSaved:(id:string)=>void;onExport:()=>void;}
export default function DiscoverView({matches,savedIds,onOpenFounder,onToggleSaved,onExport}:Props){
 const [query,setQuery]=useState(""),[sector,setSector]=useState("All sectors"),[minimum,setMinimum]=useState(0),[savedOnly,setSavedOnly]=useState(false),[showFilters,setShowFilters]=useState(false);
 const sectors=["All sectors",...Array.from(new Set(matches.map(m=>m.founder.sector))).sort()];
 const visible=useMemo(()=>matches.filter(m=>{
  const f=m.founder,haystack=[f.founderName,f.startup,f.sector,f.city,f.about,f.founderBackground].join(" ").toLowerCase();
  return (sector==="All sectors"||f.sector===sector)&&m.score>=minimum&&haystack.includes(query.toLowerCase())&&(!savedOnly||savedIds.includes(f.id));
 }),[matches,query,sector,minimum,savedOnly,savedIds]);
 return <><div className="heading"><div><div className="eyebrow">DISCOVERY</div><h1>People, not just companies.</h1><p>Search the source-linked directory and see exactly why each profile matches.</p></div><div className="actions"><button className="btn" onClick={onExport}><Download size={14}/> Export CSV</button></div></div>
 <div className="card filters"><div className="search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search founder, company, skill or background"/></div>
 <select className="input select" value={sector} onChange={e=>setSector(e.target.value)}>{sectors.map(value=><option key={value}>{value}</option>)}</select>
 <button className={"btn "+(savedOnly?"soft":"")} onClick={()=>setSavedOnly(v=>!v)}><Bookmark size={14}/> Saved only <span className="pill">{savedIds.length}</span></button>
 <button className="btn" onClick={()=>setShowFilters(v=>!v)}><SlidersHorizontal size={14}/> Fit filter</button>
 <span className="muted">{visible.length} / {matches.length} profiles</span>
 {showFilters&&<div className="range"><label>Minimum match score: {minimum}</label><input type="range" min="0" max="80" step="5" value={minimum} onChange={e=>setMinimum(Number(e.target.value))}/></div>}
 </div>
 <div className="card table-wrap"><table><thead><tr><th>Founder / company</th><th>Sector / location</th><th>Why this matches</th><th>Fit</th><th>Public contact</th><th>Saved</th></tr></thead><tbody>
 {visible.map(match=>{const f=match.founder,isSaved=savedIds.includes(f.id);return <tr key={f.id} onClick={()=>onOpenFounder(match)}><td><div className="person-cell"><span className="avatar">{f.founderName.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><span><b>{f.founderName}</b><small>{f.designation} · {f.startup}</small></span></div></td>
 <td>{f.sector}<small className="block">{f.city} · {f.stage}</small></td><td><div className="tags">{match.reasons.length?match.reasons.slice(0,4).map(reason=><span className="tag" key={reason}>{reason}</span>):<span className="muted">No direct overlap; semantic similarity only.</span>}</div></td>
 <td><b className="score">{match.score}</b><div className="meter"><i style={{width:match.score+"%"}}/></div></td><td><span className={"pill "+(f.email?"pill-amber":"" )}>{f.email?"Published · untested":"Not listed"}</span></td>
 <td><button className={"save-indicator "+(isSaved?"saved":"")} aria-label={isSaved?"Remove from saved":"Save founder"} onClick={event=>{event.stopPropagation();onToggleSaved(f.id);}}><Bookmark size={16} fill={isSaved?"currentColor":"none"}/></button></td></tr>;})}
 </tbody></table>{visible.length===0&&<div className="empty"><Filter size={20}/><b>No results</b><p>Try broader terms, remove a sector filter, or switch off Saved only.</p></div>}</div>
 <p className="footnote">Scores are heuristic ranking aids, not hiring-likelihood predictions. Funding stage is not scored when the source does not state one. Contact status means published, not inbox-verified.</p>
 </>;
}
