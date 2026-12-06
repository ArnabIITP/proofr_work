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
  "(" + MONTH + "\\.?\\s+\\d{4}|(?:19|20)\\d{2})\\s*(?:[-–—]|\\bto\\b)\\s*(" +
  MONTH + "\\.?\\s+\\d{4}|(?:19|20)\\d{2}|present|current|now)(?:\\s*\\((?:expected|ongoing|remote)[^)]*\\))?",
  "i"
);

function headingKey(line:string):string {
  return line.toLowerCase().replace(/[\u2019']/g,"").replace(/&/g," and ").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
}

function isHeading(line:string):boolean {
  const key = headingKey(line.replace(/\s*\(continued\)\s*$/i,"").replace(/:$/,""));
  return HEADINGS.some((heading) => headingKey(heading) === key);
}

function sectionLines(lines:string[],heading:RegExp):string[] {
  const start = lines.findIndex((line) => heading.test(line.trim().replace(/:$/,"")));
  if (start < 0) return [];
  const result:string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    if (isHeading(lines[index])) break;
    result.push(lines[index]);
  }
  return result;
}

function cleanLine(value:string):string {
  return value.replace(/^[\s•●▪◦*-]+/,"").replace(/\s+/g," ").trim();
}

function compactText(lines:string[]):string {
  return lines.map(cleanLine).filter(Boolean).join(" ");
}

function extractDateRange(value:string):{startDate:string;endDate:string;index:number;length:number;current:boolean}|null {
  const match = DATE_RANGE.exec(value);
  if (!match || match.index === undefined) return null;
  const endDate = match[2].trim();
  return {startDate:match[1].trim(),endDate,index:match.index,length:match[0].length,current:/^(present|current|now)$/i.test(endDate)};
}

function parseEducation(lines:string[]):EducationEntry[] {
  const entries:EducationEntry[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = cleanLine(lines[index]);
    if (!line) continue;
    const parts = line.split("|").map((part) => part.trim()).filter(Boolean);
    const looksLikeEducation = /\b(B\.?Tech|B\.?S\.?|B\.?Sc|M\.?Tech|M\.?S\.?|M\.?Sc|MBA|Ph\.?D|BBA|MCA|degree|diploma|IIT|IISc|NIT|BITS|University|College)\b/i.test(line);
    if (!looksLikeEducation) continue;
    const datesLine = lines[index + 1] || "";
    const dates = extractDateRange(datesLine);
    const details = dates ? datesLine.slice(dates.index + dates.length).replace(/^\s*\|\s*/,"").replace(/\(expected\)/i,"Expected graduation").trim() : "";
    entries.push({
      id:"education-" + String(entries.length + 1),
      degree:parts[0] || line,
      institution:parts.length > 1 ? parts[1] : "",
      startDate:dates?.startDate || "",
      endDate:dates?.endDate || "",
      details
    });
    if (dates) index += 1;
  }
  return entries;
}

function isExperienceHeader(line:string):boolean {
  const parts = line.split("|").map((part) => part.trim());
  return parts.length >= 2 && /\b(intern|engineer|analyst|developer|researcher|manager|founder|scientist|designer|consultant|assistant|fellow|lead|director|specialist|associate|professor|student)\b/i.test(parts[0]);
}

function parseExperienceHeader(line:string,id:string):ExperienceEntry {
  const parts = line.split("|").map((part) => part.trim());
  const role = parts[0] || "";
  const remainder = parts.slice(1).join(" | ");
  const dates = extractDateRange(remainder);
  let organization = remainder;
  let location = parts.length > 2 ? parts.slice(2).join(" | ") : "";
  if (dates) {
    organization = remainder.slice(0,dates.index).replace(/[|,\s-]+$/,"").trim();
    const after = remainder.slice(dates.index + dates.length).replace(/^\s*\|\s*/,"").trim();
    if (!location && after) location = after;
  } else if (parts.length > 2) {
    organization = parts[1];
  }
  return {
    id,role,organization,startDate:dates?.startDate || "",endDate:dates?.endDate || "",
    current:dates?.current || false,location:location.replace(/^\|/,"").trim(),description:""
  };
}

function parseExperiences(lines:string[]):ExperienceEntry[] {
  const entries:ExperienceEntry[] = [];
  let current:ExperienceEntry|null = null;
  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;
    if (isExperienceHeader(line)) {
      if (current) entries.push(current);
      current = parseExperienceHeader(line,"experience-" + String(entries.length + 1));
      continue;
    }
    if (current) current.description = current.description ? current.description + " " + line : line;
  }
  if (current) entries.push(current);
  return entries;
}

function parseProjects(lines:string[]):ProjectEntry[] {
  const entries:ProjectEntry[] = [];
  let current:ProjectEntry|null = null;
  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;
    const isBullet = /^[\s]*[•●▪◦*-]/.test(rawLine);
    const looksLikeHeading = !isBullet && !line.includes("|") && !isHeading(line) && line.length < 110
      && !/^(programming|ai \/ machine learning|data & scientific computing|software & deployment|research methods):/i.test(line)
      && !/^(developed|built|worked|implemented|designed|achieved|combined|benchmarked|created)\b/i.test(line);
    if (looksLikeHeading) {
      if (current) entries.push(current);
      current = {id:"project-" + String(entries.length + 1),name:line,description:""};
      continue;
    }
    if (current) current.description = current.description ? current.description + " " + line : line;
  }
  if (current) entries.push(current);
  return entries.filter((entry) => entry.name && entry.description);
}

function extractLinks(rawLinks:string[],text:string):{linkedinUrl:string;githubUrl:string;websiteUrl:string} {
  const textLinks = text.match(/https?:\/\/[^\s<>)\]]+/gi) || [];
  const all = [...rawLinks,...textLinks].map((url) => url.replace(/[),.;]+$/,""));
  return {
    linkedinUrl:all.find((url) => /linkedin\.com\/in\//i.test(url)) || "",
    githubUrl:all.find((url) => /github\.com\//i.test(url)) || "",
    websiteUrl:all.find((url) => !/linkedin\.com|github\.com/i.test(url)) || ""
  };
}

export function parseCvText(raw:string,sourceName:string,pageCount?:number,documentLinks:string[]=[]):CvParseResult {
  const text = raw.replace(/\u0000/g," ").replace(/\r/g,"\n").replace(/[\t ]+/g," ").trim();
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const name = firstLine.length <= 70 && !isHeading(firstLine) ? firstLine : "";
  const headline = lines.slice(1,8).find((line) => !/@|https?:\/\//i.test(line) && !/^profile\b/i.test(line) && line.length < 120 && (line.includes("|") || /student|researcher|engineer|developer|analyst/i.test(line))) || "";

  const profileLines = sectionLines(lines,/^(profile|summary|about)\s*:?\s*$/i);
  const educationLines = sectionLines(lines,/^(education|academic background|academic qualifications)\s*:?\s*$/i);
  const experienceLines = sectionLines(lines,/^(experience|work experience|professional experience|research experience|research\s*&\s*professional\s*experience|research and professional experience|internships?|internship experience)\s*:?\s*$/i);
  const projectLines:string[] = [];
  const projectHeading = /^(selected research\s*&\s*technical projects|selected research and technical projects|projects|selected projects|additional innovation\s*&\s*applied work)(?:\s*\(continued\))?\s*:?\s*$/i;
  for (let index = 0; index < lines.length; index += 1) {
    if (!projectHeading.test(lines[index].trim().replace(/:$/,""))) continue;
    for (let cursor = index + 1; cursor < lines.length && !isHeading(lines[cursor]); cursor += 1) {
      projectLines.push(lines[cursor]);
    }
  }

  const educationEntries = parseEducation(educationLines);
  const experienceEntries = parseExperiences(experienceLines);
  const projects = parseProjects(projectLines);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || "";
  const contactLine = lines.find((line) => /@/.test(line)) || "";
  const phoneMatch = contactLine.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/);
  const links = extractLinks(documentLinks,text);
  const skills = SKILLS.filter((skill) => new RegExp("(^|[^a-z0-9+#])" + skill.replace(/[.*+?^$()|[\]\\]/g,"\\$&") + "($|[^a-z0-9+#])","i").test(text));
  const interests = RULES.filter((rule) => rule.patterns.some((pattern) => pattern.test(text))).map((rule) => rule.label);
  const education = educationEntries.length
    ? educationEntries.map((entry) => [entry.degree,entry.institution,[entry.startDate,entry.endDate].filter(Boolean).join("–")].filter(Boolean).join(" | ")).join("; ")
    : compactText(educationLines);
  const experience = experienceEntries.length
    ? experienceEntries.map((entry) => [entry.role,entry.organization,[entry.startDate,entry.endDate].filter(Boolean).join("–"),entry.description].filter(Boolean).join(" — ")).join("; ")
    : compactText(experienceLines);
  const currentRole = experienceEntries.find((entry) => entry.current)?.role || "";
  const warnings:string[] = [];
  if (!name) warnings.push("Your name was not confidently identified. Please review it.");
  if (!educationEntries.length) warnings.push("Education details were not confidently structured. Please review or add them manually.");
  if (!experienceEntries.length) warnings.push("No role-based work experience was confidently structured. Add internships, research or employment manually.");
  if (!email) warnings.push("No email address was detected in the CV text.");
  if (!skills.length) warnings.push("No dictionary skills were detected; please add them manually.");
  if (text.length < 200) warnings.push("Extracted text is short. This may be a scanned PDF; OCR is not included in this prototype.");

  return {
    name,headline,summary:compactText(profileLines),email,phone:phoneMatch?.[0]?.trim() || "",
    linkedinUrl:links.linkedinUrl,githubUrl:links.githubUrl,websiteUrl:links.websiteUrl,currentRole,
    education,experience,educationEntries,experienceEntries,projects,skills,interests,sourceName,pageCount,warnings
  };
}
