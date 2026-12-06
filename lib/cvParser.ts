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
  "profile","summary","about","professional summary",
  "education","academic background","academic qualifications","academic history",
  "experience","work experience","professional experience","research experience",
  "research & professional experience","research and professional experience",
  "internships","internship experience","employment history",
  "projects","selected projects","selected research & technical projects","selected research and technical projects",
  "additional innovation & applied work","technical skills","skills","interests",
  "certifications","selected certifications","achievements","hackathons, competitions & awards",
  "hackathons & competitions","hackathons and competitions","awards & achievements","awards and achievements",
  "awards","honors & awards","honours & awards","positions of responsibility","leadership",
  "coursework","relevant coursework","extracurricular","extracurricular activities",
  "publication","publications","research publications"
];

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DATE_RANGE = new RegExp(
  "(" + MONTH + "\\.?\\s+\\d{4}|(?:0?[1-9]|1[0-2])\\/(?:19|20)\\d{2}|(?:19|20)\\d{2})\\s*(?:[-–—]|\\bto\\b)\\s*(" +
  MONTH + "\\.?\\s+\\d{4}|(?:0?[1-9]|1[0-2])\\/(?:19|20)\\d{2}|(?:19|20)\\d{2}|present|current|now)(?:\\s*\\((?:expected|ongoing|remote)[^)]*\\))?",
  "i"
);
const DEGREE_PATTERN = /\b(?:B\.?\s?Tech|B\.?\s?E\.?|B\.?\s?S(?:c)?\.?|M\.?\s?Tech|M\.?\s?E\.?|M\.?\s?S(?:c)?\.?|MBA|MCA|Ph\.?\s?D|BBA|Bachelor(?:'s)?(?:\s+of)?(?:\s+(?:Technology|Engineering|Science|Arts))?|Master(?:'s)?(?:\s+of)?(?:\s+(?:Technology|Engineering|Science|Arts))?|Class\s+(?:X|XII|10|12)|Diploma|Associate(?:'s)?\s+degree)\b/i;
const INSTITUTION_PATTERN = /\b(?:IIT|NIT|IISc|BITS|IIIT|University|Institute|College|Polytechnic|School of|School|Board)\b/i;
const ROLE_PATTERN = /\b(?:intern(?:ship)?|engineer|developer|research\s+assistant|researcher|analyst|scientist|manager|founder|designer|consultant|fellow|assistant|associate|professor|lead|director|specialist|architect|officer|coordinator|CTO|CEO|product manager|software developer|technician|lecturer|tutor)\b/i;
const ACTION_VERB_PATTERN = /^(?:developed|built|implemented|designed|engineered|benchmarked|conducted|created|applied|performed|validated|worked|achieved|combined|deployed|trained|evaluated|launched|integrated|led|contributed|used|leveraged|prepared|analysed|analyzed|managed|improved|automated|delivered|tested|maintained|proposed|introduced|supported|collaborated)\b/i;
const CONTACT_URL_PATTERN = /(?:https?:\/\/|www\.)?(?:linkedin\.com\/in\/[a-z0-9_%./-]+|github\.com\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?)/ig;
const GPA_PATTERN = /\b(?:CGPA|GPA)\s*[:=]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?(?:\s*\([^)]*\))?|\b\d+(?:\.\d+)?\s*\/\s*10(?:\s*\([^)]*\))?|\b\d{1,3}(?:\.\d+)?\s*%/ig;

function stripPrivateUseGlyphs(value:string):string {
  return value.replace(/[\uE000-\uF8FF]/g,"");
}

function headingKey(line:string):string {
  return line.toLowerCase().replace(/[\u2019']/g,"").replace(/&/g," and ").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
}

function isHeading(line:string):boolean {
  const key=headingKey(stripPrivateUseGlyphs(line).replace(/\s*\(continued\)\s*$/i,"").replace(/:$/,""));
  return HEADINGS.some((heading)=>headingKey(heading)===key);
}

function cleanLine(value:string):string {
  return stripPrivateUseGlyphs(value)
    .replace(/^[\s•●▪◦*\-–—]+/,"")
    .replace(/\s+/g," ")
    .trim();
}

function joinWrappedText(left:string,right:string):string {
  return (left+" "+right)
    .replace(/([a-z])-\s+([a-z])/g,"$1$2")
    .replace(/\s+/g," ")
    .trim();
}

function compactText(lines:string[]):string {
  return lines.map(cleanLine).filter(Boolean).reduce((result,line)=>result?joinWrappedText(result,line):line,"");
}

function isEntryBulletLine(value:string):boolean {
  return /^\s*[•●]\s+/.test(stripPrivateUseGlyphs(value));
}

function isSubBulletLine(value:string):boolean {
  return /^\s*(?:[–—-]|[◦▪])\s+/.test(stripPrivateUseGlyphs(value));
}

function isBulletLine(value:string):boolean {
  return isEntryBulletLine(value)||isSubBulletLine(value);
}

function resetRegex(pattern:RegExp):void {
  pattern.lastIndex=0;
}

function sectionHeadingMatch(line:string,heading:RegExp):{matched:boolean;remainder:string}|null {
  const candidate=stripPrivateUseGlyphs(line).trim().replace(/^[•●▪◦*\s-]+/,"");
  const exact=candidate.replace(/:$/,"").trim();
  resetRegex(heading);
  if(heading.test(exact))return {matched:true,remainder:""};

  const possible=HEADINGS.filter((label)=>{
    resetRegex(heading);
    return heading.test(label);
  }).sort((left,right)=>right.length-left.length);

  for(const label of possible){
    if(candidate.slice(0,label.length).toLowerCase()!==label.toLowerCase())continue;
    const after=candidate.slice(label.length);
    const validBoundary=!after||/^[\s|:]/.test(after)||/^[A-Z]/.test(after);
    if(!validBoundary)continue;
    return {matched:true,remainder:after.replace(/^\s*[|:]?\s*/,"").trim()};
  }
  return null;
}

function sectionLines(lines:string[],heading:RegExp):string[] {
  const start=lines.findIndex((line)=>sectionHeadingMatch(line,heading)!==null);
  if(start<0)return [];
  const first=sectionHeadingMatch(lines[start],heading);
  const result:string[]=[];
  if(first?.remainder)result.push(first.remainder);
  for(let index=start+1;index<lines.length;index+=1){
    if(isHeading(lines[index]))break;
    result.push(lines[index]);
  }
  return result;
}

function allSectionLines(lines:string[],heading:RegExp):string[] {
  const result:string[]=[];
  for(let index=0;index<lines.length;index+=1){
    const match=sectionHeadingMatch(lines[index],heading);
    if(!match)continue;
    if(match.remainder)result.push(match.remainder);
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
  return range?(value.slice(0,range.index)+" "+value.slice(range.index+range.length)).replace(/\s+/g," ").trim():value.trim();
}

function extractGpaTokens(value:string):{cleaned:string;tokens:string[]} {
  const tokens=value.match(GPA_PATTERN)||[];
  return {cleaned:value.replace(GPA_PATTERN," ").replace(/\s+/g," ").replace(/^[|,\s]+|[|,\s]+$/g,"").trim(),tokens:tokens.map((token)=>token.trim())};
}

function isEducationTableHeader(line:string):boolean {
  const value=headingKey(line);
  return /\bdegree certificate\b/.test(value)||
    /\binstitute board\b/.test(value)||
    /\bcgpa percentage\b/.test(value)||
    /^(?:degree|certificate|institute|board|cgpa|gpa|percentage|year|duration)$/.test(value)||
    (/\bdegree\b/.test(value)&&/\binstitute\b/.test(value)&&/\b(year|cgpa|percentage)\b/.test(value));
}

function cleanDegreeText(value:string):string {
  const facts=extractGpaTokens(removeDateRange(value));
  return cleanLine(facts.cleaned.replace(/\s*\|\s*/g," ").replace(/\s*,\s*$/,""));
}

function institutionFromLine(value:string):string {
  const segments=value.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
  for(const segment of segments){
    if(DEGREE_PATTERN.test(segment)||extractDateRange(segment))continue;
    const withoutGrade=extractGpaTokens(removeDateRange(segment));
    const cleaned=withoutGrade.cleaned.replace(/\b(?:year|duration)\s*:?\s*/ig,"").trim();
    if(cleaned&&INSTITUTION_PATTERN.test(cleaned)&&!isEducationTableHeader(cleaned))return cleaned;
  }
  return "";
}

function parseEducation(lines:string[]):EducationEntry[] {
  const clean=lines.map((line)=>stripPrivateUseGlyphs(line).trim()).filter((line)=>line&&!isEducationTableHeader(line));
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
    const inlineInstitution=parts.map((part)=>institutionFromLine(part)).find(Boolean);
    if(inlineInstitution)institution=inlineInstitution;

    if(!institution){
      const candidates=[index-1,index+1,index-2,index+2];
      institutionIndex=candidates.find((candidate)=>
        candidate>=0&&candidate<clean.length&&
        !usedInstitutionLines.has(candidate)&&
        !degreeIndices.includes(candidate)&&
        Boolean(institutionFromLine(clean[candidate]))
      )??-1;
      if(institutionIndex>=0){
        institution=institutionFromLine(clean[institutionIndex]);
        usedInstitutionLines.add(institutionIndex);
      }
    }

    const nextDegreeIndex=degreeIndices[position+1]??clean.length;
    const nearby:number[]=[];
    for(let cursor=Math.max(0,index-2);cursor<Math.min(clean.length,index+4)&&cursor<nextDegreeIndex;cursor+=1){
      if(cursor!==index)nearby.push(cursor);
    }

    let dates=extractDateRange(line);
    let dateLineIndex=dates?index:-1;
    for(const candidate of nearby){
      if(dates)break;
      const found=extractDateRange(clean[candidate]);
      if(found){dates=found;dateLineIndex=candidate;}
    }

    const details:string[]=[];
    for(const candidate of nearby){
      const value=clean[candidate];
      if(isEducationTableHeader(value))continue;
      const gpa=extractGpaTokens(value).tokens;
      if(gpa.length)details.push(...gpa);
      if(/\b(?:coursework|course work|speciali[sz]ation|major|minor|expected|honours?|honors?|thesis|grade|relevant modules)\b/i.test(value)){
        const cleaned=extractGpaTokens(removeDateRange(value)).cleaned;
        if(cleaned)details.push(cleaned);
      }
    }

    const inlineParts=line.split(/\s*\|\s*/).slice(1);
    for(const part of inlineParts){
      const gpa=extractGpaTokens(part).tokens;
      if(gpa.length)details.push(...gpa);
    }

    entries.push({
      id:"education-"+String(entries.length+1),
      degree,
      institution:institution.replace(/^[|,\s]+|[|,\s]+$/g,""),
      startDate:dates?.startDate||"",
      endDate:dates?.endDate||"",
      details:[...new Set(details.filter(Boolean))].join("; ")
    });
  }

  return entries.filter((entry)=>entry.degree.trim()||entry.institution.trim());
}

function isLocation(value:string):boolean {
  const cleaned=value.trim();
  return /\b(?:remote|hybrid|on[- ]site|work from home)\b/i.test(cleaned)||
    /\b[A-Z][A-Za-z .'-]+,\s*(?:India|United States|USA|UK|Germany|France|Singapore|Canada|Australia)\b/.test(cleaned)||
    /\b(?:Bengaluru|Bangalore|Mumbai|Delhi|New Delhi|Hyderabad|Chennai|Pune|Kolkata|Gurugram|Gurgaon|Noida|Mangaluru|Mysuru|Patna|Durgapur)\b/i.test(cleaned);
}

function isRoleTitle(value:string):boolean {
  return ROLE_PATTERN.test(value)&&!ACTION_VERB_PATTERN.test(value.trim());
}

function splitRoleAndAdvisor(value:string):{role:string;advisor:string} {
  const parts=value.split(/\s+[—–-]\s+/).map((part)=>part.trim()).filter(Boolean);
  const role=parts[0]||value.trim();
  return {role,advisor:parts.slice(1).join(" ")};
}

function appendDescription(current:string,next:string):string {
  return current?joinWrappedText(current,next):cleanLine(next).replace(/([a-z])-\s+([a-z])/g,"$1$2");
}

function parseExperienceRoleLine(value:string):{role:string;location:string;advisor:string;organization:string}|null {
  const parts=value.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
  let rolePart=parts.find((part)=>isRoleTitle(part))||parts.find((part)=>ROLE_PATTERN.test(part)&&!ACTION_VERB_PATTERN.test(part));
  if(!rolePart)return null;
  let commaOrganization="";
  if(rolePart.includes(",")){
    const commaParts=rolePart.split(/\s*,\s*/).map((part)=>part.trim()).filter(Boolean);
    if(commaParts.length>1&&ROLE_PATTERN.test(commaParts[0])){
      rolePart=commaParts[0];
      commaOrganization=commaParts.slice(1).filter((part)=>!isLocation(part)&&!extractDateRange(part)).join(", ");
    }
  }
  const separated=splitRoleAndAdvisor(rolePart);
  const otherParts=parts.filter((part)=>part!==rolePart);
  const location=otherParts.find(isLocation)||"";
  const organization=commaOrganization||otherParts.find((part)=>!isLocation(part)&&!extractDateRange(part)&&!DEGREE_PATTERN.test(part))||"";
  return {role:separated.role,location,advisor:separated.advisor,organization};
}

function parseInlineExperience(value:string,id:string,fallbackOrganization=""):ExperienceEntry|null {
  const date=extractDateRange(value);
  const parts=value.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
  const stripped=parts.map((part)=>removeDateRange(part).trim()).filter(Boolean);
  let roleInfo:ReturnType<typeof parseExperienceRoleLine>|null=null;

  for(const part of stripped){
    roleInfo=parseExperienceRoleLine(part);
    if(roleInfo)break;
  }
  if(!roleInfo){
    const commaParts=value.split(/\s*,\s*/).map((part)=>part.trim()).filter(Boolean);
    for(const part of commaParts){
      roleInfo=parseExperienceRoleLine(part);
      if(roleInfo)break;
    }
  }
  if(!roleInfo)return null;

  const rolePart=stripped.find((part)=>isRoleTitle(part)||ROLE_PATTERN.test(part))||"";
  const candidates=stripped.filter((part)=>part!==rolePart&&!isLocation(part)&&!ROLE_PATTERN.test(part)&&!extractDateRange(part));
  let organization=fallbackOrganization||roleInfo.organization||candidates[0]||"";
  const location=roleInfo.location||stripped.find(isLocation)||"";

  if(!organization){
    const commaParts=value.split(/\s*,\s*/).map((part)=>part.trim()).filter(Boolean);
    const roleIndex=commaParts.findIndex((part)=>isRoleTitle(part));
    if(roleIndex>=0)organization=commaParts[roleIndex+1]||"";
  }

  return {
    id,
    role:roleInfo.role,
    organization:organization.replace(/^[|,\s]+|[|,\s]+$/g,""),
    startDate:date?.startDate||"",
    endDate:date?.endDate||"",
    current:date?.current||false,
    location,
    description:roleInfo.advisor?"Advisor: "+roleInfo.advisor:""
  };
}

function looksLikeOrganizationHeader(value:string):boolean {
  const line=cleanLine(value);
  if(!line||line.length>110||/[.!?]$/.test(line)||ACTION_VERB_PATTERN.test(line))return false;
  if(isHeading(line)||isRoleTitle(line)||extractDateRange(line))return false;
  return line.split(/\s+/).length<=10;
}

function parseExperiences(lines:string[]):ExperienceEntry[] {
  const clean=lines.map((line)=>stripPrivateUseGlyphs(line).trim()).filter(Boolean);
  const entries:ExperienceEntry[]=[];
  let current:ExperienceEntry|null=null;
  let pendingOrganization="";

  const pushCurrent=()=>{
    if(current&&(current.role.trim()||current.organization.trim()||current.description.trim()))entries.push(current);
    current=null;
  };

  const addDescription=(line:string)=>{
    if(current)current.description=appendDescription(current.description,cleanLine(line));
  };

  for(let index=0;index<clean.length;index+=1){
    const raw=clean[index];
    const line=cleanLine(raw);
    if(!line)continue;

    if(isSubBulletLine(raw)){
      addDescription(raw);
      continue;
    }

    const nextRaw=clean[index+1]||"";
    const next=cleanLine(nextRaw);
    const afterNext=clean[index+2]||"";
    const date=extractDateRange(line);
    const entryBullet=isEntryBulletLine(raw);

    if(entryBullet){
      const segments=line.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
      const roleSegment=segments.find((part)=>isRoleTitle(removeDateRange(part))||ROLE_PATTERN.test(removeDateRange(part)));
      const organization=segments.find((part)=>!extractDateRange(part)&&part!==roleSegment&&!isLocation(part))||"";
      const inline=parseInlineExperience(line,"experience-"+String(entries.length+1),pendingOrganization);
      const hasDate=Boolean(date);

      if(hasDate||inline){
        pushCurrent();
        if(inline){
          current={...inline,id:"experience-"+String(entries.length+1),organization:organization||pendingOrganization||inline.organization};
        }else{
          current={
            id:"experience-"+String(entries.length+1),
            role:"",
            organization:organization||pendingOrganization,
            startDate:date?.startDate||"",
            endDate:date?.endDate||"",
            current:date?.current||false,
            location:"",
            description:""
          };
        }
        pendingOrganization="";

        if(next&&parseExperienceRoleLine(next)){
          const roleInfo=parseExperienceRoleLine(next);
          if(roleInfo&&current){
            current.role=roleInfo.role;
            current.location=roleInfo.location;
            if(roleInfo.advisor)current.description=appendDescription(current.description,"Advisor: "+roleInfo.advisor);
            if(roleInfo.organization&&!current.organization)current.organization=roleInfo.organization;
          }
          index+=1;
        }
        continue;
      }

      const projectLikeOrRole=parseInlineExperience(line,"experience-"+String(entries.length+1),pendingOrganization);
      if(projectLikeOrRole){
        pushCurrent();
        current=projectLikeOrRole;
        pendingOrganization="";
        continue;
      }
      if(looksLikeOrganizationHeader(line)){
        pushCurrent();
        pendingOrganization=line;
        continue;
      }
    }

    if(isSubBulletLine(raw)){
      addDescription(raw);
      continue;
    }

    const inline=parseInlineExperience(line,"experience-"+String(entries.length+1),pendingOrganization);
    if(inline){
      pushCurrent();
      current=inline;
      pendingOrganization="";
      continue;
    }

    if(looksLikeOrganizationHeader(line)){
      const nextRole=next?parseExperienceRoleLine(next):null;
      const afterDate=extractDateRange(afterNext);
      if(nextRole){
        const roleDate=extractDateRange(afterNext);
        pushCurrent();
        current={
          id:"experience-"+String(entries.length+1),
          role:nextRole.role,
          organization:line.split(/\s*\|\s*/)[0].trim(),
          startDate:roleDate?.startDate||"",
          endDate:roleDate?.endDate||"",
          current:roleDate?.current||false,
          location:nextRole.location||"",
          description:nextRole.advisor?"Advisor: "+nextRole.advisor:""
        };
        index+=afterDate?2:1;
        continue;
      }
      if(date){
        pushCurrent();
        current={
          id:"experience-"+String(entries.length+1),role:"",organization:line,
          startDate:date.startDate,endDate:date.endDate,current:date.current,location:"",description:""
        };
        continue;
      }
    }

    if(current){
      current.description=appendDescription(current.description,line);
    }else if(!pendingOrganization&&looksLikeOrganizationHeader(line)){
      pendingOrganization=line;
    }
  }

  pushCurrent();
  return entries.filter((entry)=>entry.role.trim()||entry.organization.trim()||entry.description.trim());
}

function isProjectCategory(line:string):boolean {
  return /^(programming|ai\s*\/\s*machine learning|data\s*&\s*scientific computing|software\s*&\s*deployment|research methods)\s*:/i.test(line);
}

const PROJECT_LINK_LABEL = /^(?:github|git\s*hub|live\s*url|live\s*demo|live|demo|link|code|repo|repository|source|paper|website)$/i;

function cleanProjectTitle(value:string):{name:string;details:string} {
  const segments=value.split(/\s*\|\s*/).map((part)=>part.trim()).filter(Boolean);
  while(segments.length&&PROJECT_LINK_LABEL.test(segments[segments.length-1]))segments.pop();
  if(!segments.length)return {name:"",details:""};

  const last=segments[segments.length-1];
  const cleanedLast=last.replace(/\s+(?:github|git\s*hub|live\s+url|live\s+demo|live|demo|link|code|repo|repository|source|paper|website)\s*$/i,"").trim();
  if(cleanedLast)segments[segments.length-1]=cleanedLast;
  else segments.pop();

  if(!segments.length)return {name:"",details:""};
  const name=segments[0].replace(/\\s+(?:github|git\\s*hub|live\\s+url|live\\s+demo|live|demo|link|code|repo|repository|source|paper|website)\\s*$/i,"").trim();
  return {name:cleanLine(name),details:segments.slice(1).join(" | ")};
}

function parseProjects(lines:string[]):ProjectEntry[] {
  const entries:ProjectEntry[]=[];
  let current:ProjectEntry|null=null;
  const usesEntryBullets=lines.some((raw)=>isEntryBulletLine(raw));
  let inBulletContinuation=false;

  const pushCurrent=()=>{
    if(current&&current.name.trim()&&!PROJECT_LINK_LABEL.test(current.name.trim()))entries.push(current);
    current=null;
  };

  const appendToCurrent=(line:string)=>{
    if(current)current.description=appendDescription(current.description,line);
    inBulletContinuation=!/[.!?]$/.test(line.trim());
  };

  for(const raw of lines){
    const line=cleanLine(raw);
    if(!line||isProjectCategory(line)||isEducationTableHeader(line))continue;

    if(PROJECT_LINK_LABEL.test(line))continue;

    if(isSubBulletLine(raw)||ACTION_VERB_PATTERN.test(line)){
      appendToCurrent(line);
      continue;
    }

    const entryBullet=isEntryBulletLine(raw);
    const title=cleanProjectTitle(line);
    const titleCandidate=title.name;
    const looksLikeTitle=titleCandidate.length>=3&&
      titleCandidate.length<140&&
      !isHeading(titleCandidate)&&
      !ACTION_VERB_PATTERN.test(titleCandidate)&&
      !/[.!?]$/.test(titleCandidate)&&
      titleCandidate.split(/\s+/).length<=12&&
      (!/,/.test(titleCandidate)||line.includes("|"));

    if(usesEntryBullets){
      if(entryBullet&&looksLikeTitle){
        pushCurrent();
        current={id:"project-"+String(entries.length+1),name:titleCandidate,description:title.details};
        inBulletContinuation=Boolean(title.details&&!/[.!?]$/.test(title.details));
      }else{
        appendToCurrent(line);
      }
      continue;
    }

    const startsLowercase=/^[a-z]/.test(line);
    if(current&&(inBulletContinuation||startsLowercase)){
      appendToCurrent(line);
      continue;
    }

    if(looksLikeTitle){
      pushCurrent();
      current={id:"project-"+String(entries.length+1),name:titleCandidate,description:title.details};
      inBulletContinuation=Boolean(title.details&&!/[.!?]$/.test(title.details));
      continue;
    }

    appendToCurrent(line);
  }

  pushCurrent();
  return entries.filter((entry)=>entry.name.trim()&&!PROJECT_LINK_LABEL.test(entry.name.trim()));
}

function stripContactArtifacts(value:string):string {
  return stripPrivateUseGlyphs(value)
    .replace(/mailto:/ig," ")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig," ")
    .replace(CONTACT_URL_PATTERN," ")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g," ")
    .replace(/\b(?:email|e-mail|phone|mobile|linkedin|github|portfolio|website)\s*:?\s*/ig," ")
    .replace(/[|•●▪◦·,;]+/g," ")
    .replace(/\s+/g," ")
    .trim();
}

function detectName(lines:string[]):string {
  const candidates=lines.slice(0,12).filter((line)=>line.trim()&&!isHeading(line)).slice(0,3);
  for(const candidate of candidates){
    const pieces=candidate.split(/\s*\|\s*|[•●·]/).map(stripContactArtifacts).filter(Boolean);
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

function normalizeUrl(value:string):string {
  const clean=stripPrivateUseGlyphs(value).replace(/^mailto:/i,"").replace(/[),.;]+$/,"").trim();
  if(!clean)return "";
  return /^https?:\/\//i.test(clean)?clean:"https://"+clean.replace(/^www\./i,"");
}

function extractLinks(rawLinks:string[],text:string):{linkedinUrl:string;githubUrl:string;websiteUrl:string} {
  const linkText=text.replace(/(?:mailto:)?[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig," ");
  const socialFromText=linkText.match(/(?:https?:\/\/|www\.)?(?:linkedin\.com\/in\/[a-z0-9_%./-]+|github\.com\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?)/ig)||[];
  const genericFromText=linkText.match(/(?:https?:\/\/|www\.)[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s|,;]*)?/ig)||[];
  const candidates=[...rawLinks,...socialFromText,...genericFromText].map(normalizeUrl).filter(Boolean);
  const unique=Array.from(new Set(candidates));

  const linkedinUrl=unique.find((url)=>/linkedin\.com\/in\//i.test(url))||"";
  const githubCandidates=unique.filter((url)=>/github\.com\//i.test(url));
  const githubProfile=githubCandidates.find((url)=>{
    const path=url.replace(/^https?:\/\/(?:www\.)?github\.com\//i,"").split(/[?#]/)[0].split("/").filter(Boolean);
    return path.length===1;
  });
  const githubUrl=githubProfile||githubCandidates[0]||"";
  const excluded=/(?:^|\/\/)(?:www\.)?(?:linkedin\.com|github\.com|drive\.google\.com|docs\.google\.com|arxiv\.org|coursera\.org|hackerrank\.com|leetcode\.com|codeforces\.com|kaggle\.com|doi\.org)(?:\/|$)|nptel/i;
  const websiteUrl=unique.find((url)=>!excluded.test(url)&&!/^mailto:/i.test(url)&&!/\.(?:pdf|py|ts)(?:[?#]|$)/i.test(url))||"";
  return {linkedinUrl,githubUrl,websiteUrl};
}

function extractSectionSkills(lines:string[]):string[] {
  const found:string[]=[];
  for(const raw of lines){
    let line=cleanLine(raw);
    if(!line||line.length>180||isHeading(line))continue;
    line=line.replace(/^[^:]{2,35}:\s*/,"").trim();
    for(const token of line.split(/[,;|]/).map((part)=>part.trim()).filter(Boolean)){
      if(token.length>40||/[.!?].{12,}/.test(token))continue;
      if(/^(?:languages?|frameworks?(?:\s*&\s*libraries)?|libraries|database|databases|tools|platforms|technologies|technical skills|skills)$/i.test(token))continue;
      if(/^[A-Za-z0-9+#./ -]+$/.test(token))found.push(token);
    }
  }
  return found;
}

function dedupeCaseInsensitive(values:string[]):string[] {
  const seen=new Set<string>();
  const result:string[]=[];
  for(const value of values){
    const cleaned=value.trim();
    const key=cleaned.toLocaleLowerCase();
    if(cleaned&&!seen.has(key)){seen.add(key);result.push(cleaned);}
  }
  return result;
}

function cleanSummaryLine(line:string):string {
  return stripContactArtifacts(cleanLine(line)).replace(/[|]+/g," ").trim();
}

export function parseCvText(raw:string,sourceName:string,pageCount?:number,documentLinks:string[]=[]):CvParseResult {
  const text=stripPrivateUseGlyphs(raw)
    .replace(/\u0000/g," ")
    .replace(/\r/g,"\n")
    .replace(/[\t ]+/g," ")
    .trim();
  const lines=text.split(/\n/).map((line)=>line.trim()).filter(Boolean);

  const name=detectName(lines);
  const email=text.match(/(?:mailto:)?[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.replace(/^mailto:/i,"")||"";
  const topContactLines=lines.slice(0,12).join(" ");
  const phoneMatch=topContactLines.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/);

  const headline=lines.slice(0,12)
    .map(cleanSummaryLine)
    .find((line)=>line&&line!==name&&!isHeading(line)&&line.length>=10&&line.length<=140&&
      (ROLE_PATTERN.test(line)||/\b(?:student|undergraduate|graduate|computer science|data analytics|machine learning)\b/i.test(line)))||"";

  const profileLines=sectionLines(lines,/^(profile|summary|about|professional summary)\s*:?\s*$/i);
  const educationLines=allSectionLines(lines,/^(education|academic background|academic qualifications|academic history)\s*:?\s*$/i);
  const experienceLines=allSectionLines(lines,/^(experience|work experience|professional experience|research experience|research\s*&\s*professional\s*experience|research and professional experience|internships?|internship experience|employment history)\s*:?\s*$/i);
  const projectHeading=/^(selected research\s*&\s*technical projects|selected research and technical projects|projects|selected projects|additional innovation\s*&\s*applied work|academic projects)(?:\s*\(continued\))?\s*:?\s*$/i;
  const projectLines=allSectionLines(lines,projectHeading);
  const skillsLines=allSectionLines(lines,/^(technical skills|skills)\s*:?\s*$/i);

  const educationEntries=parseEducation(educationLines);
  if(educationLines.length&&!educationEntries.length){
    educationEntries.push({
      id:"education-1",
      degree:compactText(educationLines).slice(0,240)||"Extracted education details",
      institution:"",
      startDate:"",
      endDate:"",
      details:"Please review the extracted education text."
    });
  }

  const experienceEntries=parseExperiences(experienceLines);
  if(experienceLines.length&&!experienceEntries.length){
    experienceEntries.push({
      id:"experience-1",
      role:"Experience details to review",
      organization:"",
      startDate:"",
      endDate:"",
      current:false,
      location:"",
      description:compactText(experienceLines)
    });
  }

  const projects=parseProjects(projectLines);
  const links=extractLinks(documentLinks,text);
  const dictionarySkills=SKILLS.filter((skill)=>new RegExp("(^|[^a-z0-9+#])"+skill.replace(/[.*+?^$()|[\]\\]/g,"\\$&")+"($|[^a-z0-9+#])","i").test(text));
  const skills=dedupeCaseInsensitive([...dictionarySkills,...extractSectionSkills(skillsLines)]);
  const interests=RULES.filter((rule)=>rule.patterns.some((pattern)=>pattern.test(text))).map((rule)=>rule.label);

  const education=educationEntries.length
    ?educationEntries.map((entry)=>[entry.degree,entry.institution,[entry.startDate,entry.endDate].filter(Boolean).join(" - "),entry.details].filter(Boolean).join(" | ")).join("; ")
    :compactText(educationLines);
  const experience=experienceEntries.length
    ?experienceEntries.map((entry)=>[entry.role,entry.organization,[entry.startDate,entry.endDate].filter(Boolean).join(" - "),entry.description].filter(Boolean).join(" | ")).join("; ")
    :compactText(experienceLines);
  const currentRole=experienceEntries.find((entry)=>entry.current)?.role||"";
  const summary=compactText(profileLines);
  const warnings:string[]=[];
  if(!name)warnings.push("Your name was not confidently identified. Please review it.");
  if(!educationEntries.length)warnings.push("Education details were not confidently structured. Please review or add them manually.");
  if(!experienceEntries.length)warnings.push("No role-based work experience was confidently structured. Add internships, research or employment manually.");
  if(!projects.length&&projectLines.length)warnings.push("Project headings were found, but project titles could not be confidently separated. Please review them.");
  if(!email)warnings.push("No email address was detected in the CV text.");
  if(!skills.length)warnings.push("No skills were detected in the resume or its Skills section.");
  if(text.length<200)warnings.push("Extracted text is short. This may be a scanned PDF; OCR is not included in this prototype.");

  return {
    name,headline,summary,email,phone:phoneMatch?.[0]?.trim()||"",
    linkedinUrl:links.linkedinUrl,githubUrl:links.githubUrl,websiteUrl:links.websiteUrl,
    currentRole,education,experience,educationEntries,experienceEntries,projects,skills,interests,
    sourceName,pageCount,warnings,extractedText:text.slice(0,20000)
  };
}
