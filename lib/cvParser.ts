import type {CvParseResult} from "./types";
const SKILLS=["Python","JavaScript","TypeScript","Java","C++","C#","C language","C programming","R programming","Go","Rust","Kotlin","Swift","MATLAB","SQL","PostgreSQL","MongoDB","Redis","GraphQL","HTML","CSS","React","Next.js","Node.js","Express","FastAPI","Django","Flask","NestJS","Tailwind CSS","TensorFlow","PyTorch","Keras","scikit-learn","XGBoost","Hugging Face","Transformers","LLMs","RAG","LangChain","LlamaIndex","OpenAI API","Pandas","NumPy","Matplotlib","Seaborn","Spark","Airflow","dbt","Docker","Kubernetes","Terraform","AWS","Azure","GCP","Linux","Git","GitHub Actions","CI/CD","Figma","Product management","Product design","UX research","Agile","System design","Data structures","Algorithms","Computer vision","NLP","Deep learning","Machine learning","MLOps","Data engineering","ETL","Microservices","REST APIs","WebSockets","Socket.IO","Firebase","Supabase","Vercel","Embedded C","Verilog","VHDL","FPGA","PCB design","CAD","SolidWorks","AutoCAD","ROS","SLAM","Robotics","IoT","Electronics","Signal processing","RF engineering","Semiconductors","GaN","Materials science","Battery technology","Biotechnology","Bioinformatics","Computational biology","Aerospace","Propulsion","Satellite systems","Remote sensing","GIS","Cybersecurity","Cryptography","Post-quantum cryptography","Penetration testing","Blockchain","Fintech","Payments","Salesforce","HubSpot","Excel","Power BI","Tableau","Communication","Technical writing"];
const RULES:Array<{label:string;patterns:RegExp[]}>= [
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
const SECTION=/^(education|academic background|academic qualifications|experience|work experience|employment|internships?|projects?|technical skills|skills|interests|certifications|achievements|publications|research experience)\s*:?\s*$/i;
function section(lines:string[],heading:RegExp):string{
 const start=lines.findIndex(line=>heading.test(line.trim()));if(start<0)return "";
 const found:string[]=[];for(let i=start+1;i<lines.length;i+=1){if(SECTION.test(lines[i]))break;if(lines[i])found.push(lines[i]);if(found.length>=5)break;}
 return found.join("; ");
}
function escapeRegex(value:string):string{return value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
function hasSkill(text:string,skill:string):boolean{
 return new RegExp(`(^|[^a-z0-9+#])${escapeRegex(skill)}($|[^a-z0-9+#])`,"i").test(text);
}
export function parseCvText(raw:string,sourceName:string,pageCount?:number):CvParseResult{
 const text=raw.replace(/\u0000/g," ").replace(/[\t ]+/g," ").trim(),lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const education=section(lines,/^(education|academic background|academic qualifications)\s*:?$/i)||lines.filter(x=>/\b(B\.?Tech|B\.?S\.?|B\.?Sc|M\.?Tech|M\.?S\.?|M\.?Sc|MBA|Ph\.?D|IIT|IISc|NIT|BITS|University|College)\b/i.test(x)).slice(0,3).join("; ");
 const experience=section(lines,/^(experience|work experience|employment|internships?|projects?|research experience)\s*:?$/i)||lines.filter(x=>/\b(intern|engineer|research|developer|analyst|manager|fellow|project|built|developed|worked)\b/i.test(x)).slice(0,4).join("; ");
 const skills=SKILLS.filter(skill=>hasSkill(text,skill)),interests=RULES.filter(rule=>rule.patterns.some(pattern=>pattern.test(text))).map(rule=>rule.label);
 const warnings:string[]=[];if(!education)warnings.push("Education section was not confidently identified; please add it manually.");
 if(!experience)warnings.push("Experience/projects section was not confidently identified; please add it manually.");
 if(!skills.length)warnings.push("No dictionary skills were detected; please add them manually.");
 if(text.length<200)warnings.push("Extracted text is short. This may be a scanned PDF; OCR is not performed.");
 return{education,experience,skills,interests,sourceName,pageCount,warnings};
}
