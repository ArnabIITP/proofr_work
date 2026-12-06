import type {CandidateProfile,Founder,FounderMatch,ScoreBreakdown} from "./types";
const PHRASES:Record<string,string>={
 "machine learning":"machine_learning","deep learning":"deep_learning","large language model":"llm","large language models":"llm",
 "generative ai":"generative_ai","gen ai":"generative_ai","electric vehicle":"electric_vehicle","electric vehicles":"electric_vehicle",
 "embedded systems":"embedded_systems","computer vision":"computer_vision","data science":"data_science",
 "software engineering":"software_engineering","space systems":"space_systems","product engineering":"product_engineering",
 "materials science":"materials_science","satellite systems":"satellite_systems","developer tools":"developer_tools",
 "medical devices":"medical_devices","remote sensing":"remote_sensing","voice ai":"voice_ai","semiconductors":"semiconductor",
 "c++":"cpp","c#":"csharp"
};
const SYNONYMS:Record<string,string>={ml:"machine_learning","machine-learning":"machine_learning",dl:"deep_learning","deep-learning":"deep_learning",
 llms:"llm","large-language-model":"llm","gen-ai":"generative_ai",ev:"electric_vehicle",evs:"electric_vehicle",
 "developer-experience":"developer_tools","dev-tools":"developer_tools","computer-vision":"computer_vision","data-science":"data_science",
 embedded:"embedded_systems","embedded-systems":"embedded_systems","space-tech":"space_systems",satellite:"satellite_systems",
 bioinformatics:"computational_biology","computational-biology":"computational_biology","ga-n":"gan"};
const STOP=new Set(["and","the","with","from","into","for","your","you","our","their","about","this","that","have","has","was","were","are","is","at","to","in","on","of","a","an","as","by","or","be","it","we","i","my","me","work","working","team","teams","company","founder","cofounder","co","ceo","cto","india","indian"]);
function escapeRegex(value:string):string{return value.replace(/[.*+?^$()|[\]\\]/g,"\\$&");}
function replacePhrases(value:string):string{
 let result=value.toLowerCase().normalize("NFKD").replace(/[’']/g,"").replace(/&/g," and ");
 result=result.replace(/\bc\+\+(?=\W|$)/gi," cpp ").replace(/\bc#(?=\W|$)/gi," csharp ");
 for(const [phrase,canonical] of Object.entries(PHRASES).filter(([phrase])=>phrase!=="c++"&&phrase!=="c#").sort((a,b)=>b[0].length-a[0].length))
  result=result.replace(new RegExp("\\b"+escapeRegex(phrase)+"\\b","gi"),canonical);
 return result;
}
export function tokenize(value:string):string[]{
 return replacePhrases(value).split(/[^a-z0-9_+#.-]+/i).map(token=>{
  const cleaned=token.replace(/^[.+#-]+|[.+#-]+$/g,"");
  return SYNONYMS[cleaned]??cleaned;
 }).filter(token=>token.length>1&&!STOP.has(token));
}
function canonicalTags(values:string[]):Set<string>{return new Set(values.flatMap(tokenize));}
function overlap(left:string,right:string):string[]{const rhs=canonicalTags([right]);return [...canonicalTags([left])].filter(token=>rhs.has(token));}
export function computeDocumentFrequencies(documents:string[]):Map<string,number>{
 const frequencies=new Map<string,number>();
 for(const document of documents){
  for(const word of new Set(tokenize(document)))frequencies.set(word,(frequencies.get(word)??0)+1);
 }
 return frequencies;
}
export function inverseDocumentFrequency(term:string,frequencies:Map<string,number>,documents:number):number{
 return Math.log((documents+1)/((frequencies.get(term)??0)+1))+1;
}
function vector(text:string,df:Map<string,number>,documents:number):Map<string,number>{
 const words=tokenize(text),counts=new Map<string,number>();
 for(const word of words)counts.set(word,(counts.get(word)??0)+1);
 return new Map([...counts].map(([word,count])=>[word,(1+Math.log(count))*inverseDocumentFrequency(word,df,documents)]));
}
function cosine(left:string,right:string,df:Map<string,number>,documents:number):number{
 const a=vector(left,df,documents),b=vector(right,df,documents);let dot=0,nA=0,nB=0;
 for(const value of a.values())nA+=value*value;
 for(const value of b.values())nB+=value*value;
 for(const [term,value] of a)dot+=value*(b.get(term)??0);
 return nA&&nB?Math.max(0,Math.min(1,dot/(Math.sqrt(nA)*Math.sqrt(nB)))):0;
}
function founderText(f:Founder):string{return[f.about,f.focusHook,f.founderBackground,f.sector,...f.skills,...f.interests].join(" ");}
function candidateText(p:CandidateProfile):string{
 const education=p.educationEntries.map(entry=>[entry.degree,entry.institution,entry.details].join(" ")).join(" ");
 const experience=p.experienceEntries.map(entry=>[entry.role,entry.organization,entry.description].join(" ")).join(" ");
 const projects=p.projects.map(project=>[project.name,project.description].join(" ")).join(" ");
 return[p.headline,p.summary,p.currentRole,p.education,education,p.experience,experience,projects,...p.skills,...p.interests,...p.preferredSectors].join(" ");
}
function knownStage(stage:string):boolean{return Boolean(stage.trim())&&!["undisclosed","not stated","unknown","not available"].includes(stage.trim().toLowerCase());}
export function rankFounders(profile:CandidateProfile,founders:Founder[]):FounderMatch[]{
 const docs=founders.map(founderText),df=computeDocumentFrequencies(docs);
 const profileBackground=[
  profile.experience,profile.headline,profile.summary,profile.currentRole,
  ...profile.experienceEntries.map(entry=>[entry.role,entry.organization,entry.description].join(" ")),
  ...profile.projects.map(project=>[project.name,project.description].join(" "))
 ].join(" ");
 const profileInterests=[...profile.interests,...profile.preferredSectors,profile.headline].join(" ");
 return founders.map((founder,index)=>{
  const matchedSkills=founder.skills.filter(skill=>overlap(skill,[...profile.skills,profile.headline,profile.summary,profile.experience,...profile.projects.map(project=>project.name+" "+project.description)].join(" ")).length>0);
  const matchedInterests=founder.interests.filter(interest=>overlap(interest,profileInterests).length>0);
  const candidateDomain=canonicalTags([profileBackground]),founderDomain=canonicalTags([founder.founderBackground,founder.about,...founder.skills]);
  const matchedBackground=[...candidateDomain].filter(word=>founderDomain.has(word)&&word.length>3).slice(0,5);
  const candidateEducation=canonicalTags([profile.education]),founderEducation=canonicalTags([founder.founderBackground]);
  const matchedEducation=[...candidateEducation].filter(word=>founderEducation.has(word)&&word.length>2&&!["bachelor","master","engineering","university","institute","technology"].includes(word)).slice(0,4);
  const sectors=overlap(founder.sector,profile.preferredSectors.join(" "));
  const stages=knownStage(founder.stage)?overlap(founder.stage,profile.preferredStages.join(" ")):[];
  const located=profile.location.trim().toLowerCase()==="india"||founder.city.toLowerCase()===profile.location.trim().toLowerCase();
  const breakdown:ScoreBreakdown={
   skills:Math.round(22*Math.min(1,matchedSkills.length/2)),
   interests:Math.round(12*Math.min(1,matchedInterests.length/2)),
   background:Math.round(10*Math.min(1,matchedBackground.length/3)),
   education:Math.round(6*Math.min(1,matchedEducation.length/2)),
   sector:sectors.length?6:0,stage:stages.length?2:0,location:located?2:0,
   semantic:Math.round(40*cosine(candidateText(profile),docs[index],df,docs.length))
  };
  const reasons=[
   ...matchedSkills.map(value=>"Skill: "+value),...matchedInterests.map(value=>"Interest: "+value),
   ...matchedBackground.map(value=>"Experience: "+value),...matchedEducation.map(value=>"Education: "+value),
   ...(sectors.length?["Sector: "+founder.sector]:[]),...(stages.length?["Stage: "+founder.stage]:[]),
   ...(located?["Location: "+founder.city]:[]),...(breakdown.semantic>=5?["TF-IDF semantic fit"]:[])
  ];
  return{founder,score:Math.min(100,Object.values(breakdown).reduce((sum,value)=>sum+value,0)),breakdown,reasons:[...new Set(reasons)],matchedSkills,matchedInterests,matchedBackground,matchedEducation};
 }).sort((a,b)=>b.score-a.score);
}
