import type {CvParseResult, EducationEntry, ExperienceEntry, ProjectEntry} from "./types";

const SKILLS = [
  "Python","JavaScript","TypeScript","Java","C++","C#","C language","C programming","R programming","Go","Rust","Kotlin","Swift","MATLAB","SQL","PostgreSQL","MongoDB","Redis","GraphQL","HTML","CSS","React","Next.js","Node.js","Express","FastAPI","Django","Flask","NestJS","Tailwind CSS","TensorFlow","PyTorch","Keras","scikit-learn","XGBoost","Hugging Face","Transformers","LLMs","RAG","LangChain","LlamaIndex","OpenAI API","Pandas","NumPy","Matplotlib","Seaborn","Spark","Airflow","dbt","Docker","Kubernetes","Terraform","AWS","Azure","GCP","Linux","Git","GitHub Actions","CI/CD","Figma","Product management","Product design","UX research","Agile","System design","Data structures","Algorithms","Computer vision","NLP","Deep learning","Machine learning","MLOps","Data engineering","ETL","Microservices","REST APIs","WebSockets","Socket.IO","Firebase","Supabase","Vercel","Embedded C","Verilog","VHDL","FPGA","PCB design","CAD","SolidWorks","AutoCAD","ROS","SLAM","Robotics","IoT","Electronics","Signal processing","RF engineering","Semiconductors","GaN","Materials science","Battery technology","Biotechnology","Bioinformatics","Computational biology","Aerospace","Propulsion","Satellite systems","Remote sensing","GIS","Cybersecurity","Cryptography","Post-quantum cryptography","Penetration testing","Blockchain","Fintech","Payments","Salesforce","HubSpot","Excel","Power BI","Tableau","Communication","Technical writing"
];

const RULES: Array<{label:string;patterns:RegExp[]}> = [
  {label:"Robotics",patterns:[/\bROS\b/i,/\bSLAM\b/i,/robotics?/i,/autonomous robots?/i]},
  {label:"AI & ML",patterns:[/\bPyTorch\b/i,/\bTensorFlow\b/i,/transformers?/i,/\bLLM\b/i,/machine learning/i,/deep learning/i,/computer vision/i,/\bNLP\b/i]},
  {label:"Semiconductors & electronics",patterns:[/\bVerilog\b/i,/\bVHDL\b/i,/\bFPGA\b/i,/\bGaN\b/i,/semiconductor/i,/PCB/i,/embedded/i]},
  {label:"Developer tools & infrastructure",patterns:[/\bKubernetes\b/i,/\bDocker\b/i,/\bPostgres(?:ql)?\b/i,/\bFastAPI\b/i,/\bAWS\b/i,/microservices/i,/CI\/CD/i]},
  {label:"Climate & energy",patterns:[/battery/i,/energy storage/i,/renewable/i,/climate/i,/electric vehicle/i,/\bEV\b/i]},
  {label:"Healthcare technology",patterns:[/healthcare/i,/medical device/i,/clinical/i,/biomedical/i,/neuroscience/i,/diagnostics/i]},
  {label:"Space & aerospace",patterns:[/aerospace/i,/satellite/i,/propulsion/i,/spacecraft/i,/orbital/i]},
  {label:"Fintech",patterns:[/payments?/i,/fintech/i,/banking/i,/trading/i]},
  {label:"Product & SaaS",patterns:[/SaaS/i,/product management/i,/UX/i,/B2B software/i]}
];

const HEADINGS = [
  "profile","summary","about","education","academic background","academic qualifications",
  "experience","work experience","professional experience","research experience",
  "research & professional experience","research and professional experience",
  "internships","internship experience","projects","selected projects",
  "selected research & technical projects","selected research and technical projects",
  "additional innovation & applied work","technical skills","skills","interests",
  "certifications","selected certifications","achievements","hackathons, competitions & awards",
  "publication","publications","research publications"
];

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DATE_RANGE = new RegExp(
  "(" + MONTH + "\\.?\\s+\\d{4}|(?:0?[1-9]|1[0-2])\\/(?:19|20)\\d{2}|(?:19|20)\\d{2})\\s*(?:[-–—]|\\bto\\b)\\s*(" +
  MONTH + "\\.?\\s+\\d{4}|(?:0?[1-9]|1[0-2])\\/(?:19|20)\\d{2}|(?:19|20)\\d{2}|present|current|now)(?:\\s*\\((?:expected|ongoing|remote)[^)]*\\))?",
  "i"
);

const DEGREE_PATTERN = /\b(?:B\.?\s?Tech|B\.?\s?E\.?|B\.?\s?S(?:c)?\.?|M\.?\s?Tech|M\.?\s?E\.?|M\.?\s?S(?:c)?\.?|MBA|MCA|Ph\.?\s?D|BBA|Bachelor(?:'s)?(?:\s+of)?(?:\s+(?:Technology|Engineering|Science|Arts))?|Master(?:'s)?(?:\s+of)?(?:\s+(?:Technology|Engineering|Science|Arts))?|Diploma|Associate(?:'s)?\s+degree)\b/i;
const INSTITUTION_PATTERN = /\b(?:IIT|NIT|IISc|BITS|IIIT|University|Institute|College|Polytechnic|School of)\b/i;
const ROLE_PATTERN = /\b(?:intern(?:ship)?|engineer|developer|research(?:\s+assistant|er)?|analyst|scientist|manager|founder|designer|consultant|fellow|assistant|associate|professor|lead|director|specialist|architect|officer|coordinator|CTO|CEO|product manager|software developer|technician)\b/i;
const CONTACT_URL_PATTERN = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[a-z0-9_%./-]+|github\.com\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?)/ig;

function headingKey(line:string):string {
  return line.toLowerCase().replace(/[\u2019']/g,"").replace(/&/g," and ").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
}

function isHeading(line:string):boolean {
  const key=headingKey(line.replace(/\s*\(continued\)\s*$/i,"").replace(/:$/,""));
  return HEADINGS.some((heading)=>headingKey(heading)===key);
}

function cleanLine(value:string):string {
  return value.replace(/^[\s•●▪◦*-]+/,"").replace(/\s+/g," ").trim();
}

function compactText(lines:string[]):string {
  return lines.map(cleanLine).filter(Boolean).join(" ");
}

function isBulletLine(value:string):boolean {
  return /^\s*(?:[•●▪◦*]|\-)\s+/.test(value);
}

function sectionLines(lines:string[],heading:RegExp):string[] {
  const start=lines.findIndex((line)=>heading.test(line.trim().replace(/:$/,"")));
  if(start<0)return [];
  const result:string[]=[];
  for(let index=start+1;index<lines.length;index+=1){
    if(isHeading(lines[index]))break;
    result.push(lines[index]);
  }
  return result;
}

function allSectionLines(lines:string[],heading:RegExp):string[] {
  const result:string[]=[];
  for(let index=0;index<lines.length;index+=1){
    if(!heading.test(lines[index].trim().replace(/:$/,"")))continue;
    for(let cursor=index+1;cursor<lines.length&&!isHeading(lines[cursor]);cursor+=1)result.push(lines[cursor]);
  }
  return result;
}

function extractDateRange(value:string):{startDate:string;endDate:string;index:number;length:number;current:boolean}|null {
  const match=DATE_RANGE.exec(value);
  if(!match||match.index===undefined)return null;
  const endDate=match[2].trim();
  return {startDate:match[1].trim(),endDate,index:match.index,length:match[0].length,current:/^(present|current|now)$/i.test(endDate)};
}

function removeDateRange(value:string):string {
  const range=extractDateRange(value);
  return range ? (value.slice(0,range.index)+" "+value.slice(range.index+range.length)).replace(/\s+/g," ").trim() : value.trim();
}

function isInstitutionLine(line:string):boolean {
  return INSTITUTION_PATTERN.test(line)&&!/\b(?:CGPA|GPA|coursework|course work)\b/i.test(line);
}

function cleanDegreeText(value:string):string {
  let result=removeDateRange(value);
  result=result.replace(/\b(?:at|,)\s*(?:the\s+)?(?=(?:IIT|NIT|IISc|BITS|IIIT|University|Institute|College|Polytechnic)\b).*$/i,"");
  result=result.replace(/\s*\((?:IIT|NIT|IISc|BITS|IIIT|University|Institute|College)[^)]*\)/i,"");
  result=result.replace(/\s*\|\s*/g," ").replace(/\s*,\s*$/,"").trim();
  return cleanLine(result);
}

function parseEducation(lines:string[]):EducationEntry[] {
  const clean=lines.map((line)=>line.trim()).filter(Boolean);
  const degreeIndices=clean.map((line,index)=>DEGREE_PATTERN.test(line)?index:-1).filter((index)=>index>=0);
  const entries:EducationEntry[]=[];
  const usedInstitutionLines=new Set<number>();

  for(let position=0;position<degreeIndices.length;position+=1){
    const index=degreeIndices[position];
    const line=clean[index];
    const parts=line.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
    const degreePart=parts.find((part)=>DEGREE_PATTERN.test(part))||line;
    const degree=cleanDegreeText(degreePart);
    if(!degree)continue;

    let institution="";
    let institutionIndex=-1;
    const inlineInstitution=parts.find((part)=>part!==degreePart&&isInstitutionLine(part));
    if(inlineInstitution)institution=inlineInstitution;

    if(!institution){
      const inlineMatch=degreePart.match(/\b(?:at|,)\s*((?:the\s+)?(?:IIT|NIT|IISc|BITS|IIIT|[^,|]*(?:University|Institute|College|Polytechnic))[^,|]*)/i);
      if(inlineMatch)institution=inlineMatch[1].trim();
    }

    if(!institution){
      const candidates:number[]=[];
      for(let distance=1;distance<=2;distance+=1){
        if(index-distance>=0)candidates.push(index-distance);
        if(index+distance<clean.length)candidates.push(index+distance);
      }
      institutionIndex=candidates.find((candidate)=>!usedInstitutionLines.has(candidate)&&!DEGREE_PATTERN.test(clean[candidate])&&isInstitutionLine(clean[candidate]))??-1;
      if(institutionIndex>=0){
        institution=clean[institutionIndex].replace(/\s*\|\s*/g," ").trim();
        usedInstitutionLines.add(institutionIndex);
      }
    }

    let dateLineIndex=-1;
    let dates=extractDateRange(line);
    if(!dates){
      const dateCandidates=[index+1,index+2,index-1,index-2];
      for(const candidate of dateCandidates){
        if(candidate<0||candidate>=clean.length||DEGREE_PATTERN.test(clean[candidate]))continue;
        const found=extractDateRange(clean[candidate]);
        if(found){dates=found;dateLineIndex=candidate;break;}
      }
    }

    const nextDegreeIndex=degreeIndices[position+1]??clean.length;
    const details:string[]=[];
    const localStart=Math.max(index-1,0);
    const localEnd=Math.min(nextDegreeIndex-1,index+4);
    for(let cursor=localStart;cursor<=localEnd;cursor+=1){
      if(cursor===index||cursor===institutionIndex||cursor===dateLineIndex)continue;
      const candidate=clean[cursor];
      if(isInstitutionLine(candidate)&&candidate===institution)continue;
      if(/\b(?:CGPA|GPA|coursework|course work|speciali[sz]ation|major|minor|expected|honours?|honors?|thesis|grade|relevant modules)\b/i.test(candidate)){
        details.push(removeDateRange(candidate).replace(/^[|,\s]+/,"").trim());
      }
    }
    const inlineDetails=dates?removeDateRange(dateLineIndex===-1?line:clean[dateLineIndex]).replace(/^[|,\s]+/,"").trim():"";
    if(inlineDetails&&/\b(?:CGPA|GPA|coursework|course work|speciali[sz]ation|major|minor|expected|honours?|honors?|thesis|grade)\b/i.test(inlineDetails))details.unshift(inlineDetails);

    entries.push({
      id:"education-"+String(entries.length+1),
      degree,
      institution:institution.replace(/^[|,\s]+|[|,\s]+$/g,""),
      startDate:dates?.startDate||"",
      endDate:dates?.endDate||"",
      details:[...new Set(details.filter(Boolean))].join(". ")
    });
  }
  return entries.filter((entry)=>entry.degree.trim()||entry.institution.trim());
}

function isRoleHeader(line:string):boolean {
  if(!ROLE_PATTERN.test(line))return false;
  if(extractDateRange(line))return true;
  if(/[|,/@]/.test(line))return true;
  return line.length<100&&!/[.!?]$/.test(line);
}

function looksLikeOrganizationHeader(line:string):boolean {
  const value=cleanLine(line);
  if(value.length<2||value.length>100||/[.!?]$/.test(value))return false;
  if(/^(?:built|developed|worked|implemented|created|designed|achieved|combined|benchmarked|deployed|trained|evaluated|launched|integrated|led|contributed|used|leveraged|responsible for|worked on|helped|supported|collaborated)\b/i.test(value))return false;
  if(/^(?:i |we |my |our )/i.test(value))return false;
  return true;
}

function headerSegments(value:string):string[] {
  const withoutDate=removeDateRange(value);
  const pipeParts=withoutDate.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
  const expanded:string[]=[];
  for(const part of pipeParts){
    if(/,/.test(part)&&ROLE_PATTERN.test(part)){
      expanded.push(...part.split(/\s*,\s*/).map((piece)=>piece.trim()).filter(Boolean));
    }else if(/\s+(?:at|@)\s+/i.test(part)&&ROLE_PATTERN.test(part)){
      expanded.push(...part.split(/\s+(?:at|@)\s+/i).map((piece)=>piece.trim()).filter(Boolean));
    }else if(/\s+-\s+/.test(part)&&ROLE_PATTERN.test(part)){
      expanded.push(...part.split(/\s+-\s+/).map((piece)=>piece.trim()).filter(Boolean));
    }else if(/\s+\/\s+/.test(part)&&ROLE_PATTERN.test(part)){
      expanded.push(...part.split(/\s+\/\s+/).map((piece)=>piece.trim()).filter(Boolean));
    }else{
      expanded.push(part);
    }
  }
  return expanded;
}

function buildExperienceEntry(header:string,id:string,fallbackOrganization=""):ExperienceEntry|null {
  const dates=extractDateRange(header);
  const segments=headerSegments(header);
  const roleIndex=segments.findIndex((segment)=>ROLE_PATTERN.test(segment));
  if(roleIndex<0)return null;

  let role=segments[roleIndex];
  let organization=segments.find((segment,index)=>index!==roleIndex&&!extractDateRange(segment)&&segment.length>1)??fallbackOrganization;
  let location=segments.find((segment,index)=>index!==roleIndex&&segment!==organization&&/\b(remote|hybrid|on[- ]site|Bengaluru|Bangalore|Mumbai|Delhi|Hyderabad|Chennai|Pune|Kolkata|Gurugram|Noida|India)\b/i.test(segment))||"";

  if(!organization){
    const roleAtOrg=role.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    if(roleAtOrg){role=roleAtOrg[1].trim();organization=roleAtOrg[2].trim();}
  }

  role=role.replace(/[|,\s]+$/,"").trim();
  organization=organization.replace(/[|,\s]+$/,"").trim();
  const cleanedLocation=location.replace(/[|,\s]+$/,"").trim();
  if(!role)return null;

  return {
    id,role,organization,
    startDate:dates?.startDate||"",
    endDate:dates?.endDate||"",
    current:dates?.current||false,
    location:cleanedLocation,
    description:""
  };
}

function parseExperiences(lines:string[]):ExperienceEntry[] {
  const clean=lines.map((line)=>line.trim()).filter(Boolean);
  const entries:ExperienceEntry[]=[];
  let current:ExperienceEntry|null=null;

  const pushCurrent=()=>{
    if(current&&(current.role.trim()||current.organization.trim()))entries.push(current);
    current=null;
  };

  for(let index=0;index<clean.length;index+=1){
    const raw=clean[index];
    const line=cleanLine(raw);
    if(!line)continue;

    if(isBulletLine(raw)){
      if(current)current.description=current.description?[current.description,line].join(" "):line;
      continue;
    }

    const next=clean[index+1]||"";
    const afterNext=clean[index+2]||"";
    let header=line;
    let consumed=0;

    if(isRoleHeader(line)){
      const currentHasDate=Boolean(extractDateRange(line));
      if(!currentHasDate&&next&&!isRoleHeader(next)&&extractDateRange(next)){
        header=line+" | "+next;
        consumed=1;
      }else if(!currentHasDate&&next&&!isRoleHeader(next)&&afterNext&&extractDateRange(afterNext)){
        header=line+" | "+next+" | "+afterNext;
        consumed=2;
      }else if(next&&isRoleHeader(next)&&extractDateRange(line)){
        header=line+" | "+next;
        consumed=1;
      }
    }else if(next&&isRoleHeader(next)&&looksLikeOrganizationHeader(line)){
      header=line+" | "+next;
      consumed=1;
      if(!extractDateRange(header)&&afterNext&&extractDateRange(afterNext)){
        header+=" | "+afterNext;
        consumed=2;
      }
    }

    const candidate=buildExperienceEntry(header,"experience-"+String(entries.length+1));
    if(candidate){
      pushCurrent();
      current=candidate;
      index+=consumed;
      continue;
    }

    if(current){
      current.description=current.description?[current.description,line].join(" "):line;
    }
  }

  pushCurrent();
  return entries.filter((entry)=>entry.role.trim()||entry.organization.trim());
}

function isProjectCategory(line:string):boolean {
  return /^(programming|ai\s*\/\s*machine learning|data\s*&\s*scientific computing|software\s*&\s*deployment|research methods)\s*:/i.test(line);
}

function parseProjects(lines:string[]):ProjectEntry[] {
  const entries:ProjectEntry[]=[];
  let current:ProjectEntry|null=null;

  const pushCurrent=()=>{
    if(current&&current.name.trim())entries.push(current);
    current=null;
  };

  for(const raw of lines){
    const bullet=isBulletLine(raw);
    const line=cleanLine(raw);
    if(!line||isProjectCategory(line))continue;

    const segments=line.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
    const titleCandidate=segments[0]||line;
    const beginsWithAction=/^(?:developed|built|worked|implemented|designed|achieved|combined|benchmarked|created|deployed|trained|evaluated|launched|integrated|led|contributed|used|leveraged)\b/i.test(titleCandidate);
    const looksLikeTitle=!bullet&&titleCandidate.length>=3&&titleCandidate.length<125&&!beginsWithAction&&!isHeading(titleCandidate);

    if(looksLikeTitle){
      pushCurrent();
      current={id:"project-"+String(entries.length+1),name:titleCandidate,description:segments.slice(1).join(" | ")};
      continue;
    }

    if(!current&&!bullet&&segments.length>1&&segments[0].length>=3){
      current={id:"project-"+String(entries.length+1),name:segments[0],description:segments.slice(1).join(" | ")};
      continue;
    }

    if(current){
      current.description=current.description?[current.description,line].join(" "):line;
    }
  }
  pushCurrent();
  return entries.filter((entry)=>entry.name.trim());
}

function stripContactArtifacts(value:string):string {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig," ")
    .replace(CONTACT_URL_PATTERN," ")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g," ")
    .replace(/\b(?:email|e-mail|phone|mobile|linkedin|github|portfolio|website)\s*:?\s*/ig," ")
    .replace(/[|•·,;]+/g," ")
    .replace(/\s+/g," ")
    .trim();
}

function detectName(lines:string[]):string {
  const top=lines.slice(0,12);
  const candidates=top.filter((line)=>line.trim()&&!isHeading(line)).slice(0,3);
  for(const candidate of candidates){
    const pieces=candidate.split(/\s*\|\s*|[•·]/).map(stripContactArtifacts).filter(Boolean);
    for(const piece of pieces){
      const value=piece.replace(/\s+/g," ").trim();
      const words=value.split(/\s+/);
      if(value.length<3||value.length>70||words.length<2||words.length>5)continue;
      if(/\d|@|https?:\/\//.test(value)||ROLE_PATTERN.test(value)||INSTITUTION_PATTERN.test(value))continue;
      if(/\b(?:student|computer science|engineering|data analytics|resume|curriculum vitae)\b/i.test(value))continue;
      if(!/^[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){1,4}$/.test(value))continue;
      return value;
    }
  }
  return "";
}

function extractLinks(rawLinks:string[],text:string):{linkedinUrl:string;githubUrl:string;websiteUrl:string} {
  const fromText=text.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[a-z0-9_%./-]+|github\.com\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?)/ig)||[];
  const all=[...rawLinks,...fromText].map((url)=>url.replace(/[),.;]+$/,"")).map((url)=>/^https?:\/\//i.test(url)?url:"https://"+url);
  const linkedinUrl=all.find((url)=>/linkedin\.com\/in\//i.test(url))||"";
  const githubUrl=all.find((url)=>/github\.com\//i.test(url))||"";
  const generic=all.find((url)=>!(/linkedin\.com|github\.com/i.test(url)))||"";
  return {linkedinUrl,githubUrl,websiteUrl:generic};
}

function cleanSummaryLine(line:string):string {
  return stripContactArtifacts(cleanLine(line)).replace(/[|]+/g," ").trim();
}

export function parseCvText(raw:string,sourceName:string,pageCount?:number,documentLinks:string[]=[]):CvParseResult {
  const text=raw.replace(/\u0000/g," ").replace(/\r/g,"\n").replace(/[\t ]+/g," ").trim();
  const lines=text.split(/\n/).map((line)=>line.trim()).filter(Boolean);
  const name=detectName(lines);
  const email=text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||"";
  const topContactLines=lines.slice(0,12).join(" ");
  const phoneMatch=topContactLines.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/);

  const headline=lines.slice(0,12)
    .map(cleanSummaryLine)
    .find((line)=>line&&line!==name&&!isHeading(line)&&line.length>=10&&line.length<=140&&
      (ROLE_PATTERN.test(line)||/\b(?:student|undergraduate|graduate|computer science|data analytics|machine learning)\b/i.test(line)))||"";

  const profileLines=sectionLines(lines,/^(profile|summary|about|professional summary)\s*:?\s*$/i);
  const educationLines=allSectionLines(lines,/^(education|academic background|academic qualifications|academic history)\s*:?\s*$/i);
  const experienceLines=allSectionLines(lines,/^(experience|work experience|professional experience|research experience|research\s*&\s*professional\s*experience|research and professional experience|internships?|internship experience|employment history)\s*:?\s*$/i);

  const projectHeading=/^(selected research\s*&\s*technical projects|selected research and technical projects|projects|selected projects|additional innovation\s*&\s*applied work|academic projects)(?:\s*\(continued\))?\s*:?\s*$/i;
  const projectLines=allSectionLines(lines,projectHeading);
  const educationEntries=parseEducation(educationLines);
  const experienceEntries=parseExperiences(experienceLines);
  const projects=parseProjects(projectLines);
  const links=extractLinks(documentLinks,text);
  const skills=SKILLS.filter((skill)=>new RegExp("(^|[^a-z0-9+#])"+skill.replace(/[.*+?^$()|[\]\\]/g,"\\$&")+"($|[^a-z0-9+#])","i").test(text));
  const interests=RULES.filter((rule)=>rule.patterns.some((pattern)=>pattern.test(text))).map((rule)=>rule.label);

  const education=educationEntries.length
    ? educationEntries.map((entry)=>[entry.degree,entry.institution,[entry.startDate,entry.endDate].filter(Boolean).join(" - "),entry.details].filter(Boolean).join(" | ")).join("; ")
    : compactText(educationLines);
  const experience=experienceEntries.length
    ? experienceEntries.map((entry)=>[entry.role,entry.organization,[entry.startDate,entry.endDate].filter(Boolean).join(" - "),entry.description].filter(Boolean).join(" | ")).join("; ")
    : compactText(experienceLines);
  const currentRole=experienceEntries.find((entry)=>entry.current)?.role||"";
  const summary=compactText(profileLines);
  const warnings:string[]=[];
  if(!name)warnings.push("Your name was not confidently identified. Please review it.");
  if(!educationEntries.length)warnings.push("Education details were not confidently structured. Please review or add them manually.");
  if(!experienceEntries.length)warnings.push("No role-based work experience was confidently structured. Add internships, research or employment manually.");
  if(!projects.length&&projectLines.length)warnings.push("Project headings were found, but project titles could not be confidently separated. Please review them.");
  if(!email)warnings.push("No email address was detected in the CV text.");
  if(!skills.length)warnings.push("No dictionary skills were detected; please add them manually.");
  if(text.length<200)warnings.push("Extracted text is short. This may be a scanned PDF; OCR is not included in this prototype.");

  return {
    name,headline,summary,email,phone:phoneMatch?.[0]?.trim()||"",
    linkedinUrl:links.linkedinUrl,githubUrl:links.githubUrl,websiteUrl:links.websiteUrl,
    currentRole,education,experience,
    educationEntries,experienceEntries,projects,skills,interests,sourceName,pageCount,warnings
  };
}
