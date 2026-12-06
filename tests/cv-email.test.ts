import test from "node:test";
import assert from "node:assert/strict";
import type {Founder} from "../lib/types";
import {parseCvText} from "../lib/cvParser";
import {validateSandboxSend,isFounderAddress} from "../lib/emailGuard";

const record:Founder = {
  id:"1",founderName:"Founder Name",designation:"Founder",startup:"Example",sector:"AI",city:"India",stage:"Undisclosed",
  about:"An example founder company.",focusHook:"AI workflow automation",founderBackground:"Computer science education.",
  skills:["Python"],interests:["AI"],email:"Person@example.com",emailScope:"Named founder contact",emailStatus:"published-untested",
  website:"https://example.com/",sourceUrl:"https://example.com/source",sourcePage:"1",backgroundSourceUrl:"",
  acceleratorBatch:"",mxStatus:"not-checked",mxProvider:"",mxCheckedAt:null
};

test("CV parser structures name, links, education, experience and domain signals",() => {
  const cv = [
    "JANE EXAMPLE",
    "UNDERGRADUATE RESEARCHER | COMPUTER SCIENCE & DATA ANALYTICS",
    "jane@example.edu | +91 98765 43210 | LinkedIn | GitHub",
    "PROFILE",
    "Computer science student working on computer vision and robotics.",
    "EDUCATION",
    "B.S. Computer Science | Example Institute of Technology",
    "2022-2026 (expected) | CGPA: 9.2/10",
    "RESEARCH & PROFESSIONAL EXPERIENCE",
    "Research Intern | Example Robotics Lab Sep 2025-Present | Remote",
    "Built a PyTorch computer vision prototype for manipulation.",
    "Data Analyst Intern | Sample Analytics Apr 2024-May 2024 | Bengaluru",
    "Created SQL and Python dashboards.",
    "TECHNICAL SKILLS",
    "Python, PyTorch, ROS, PostgreSQL, GitHub Actions",
    "SELECTED RESEARCH & TECHNICAL PROJECTS",
    "Robot Navigation Benchmark",
    "Built a reproducible ROS and SLAM evaluation pipeline."
  ].join("\n");
  const result = parseCvText(cv,"sample.txt",2,["https://linkedin.com/in/jane-example","https://github.com/jane-example"]);
  assert.equal(result.name,"JANE EXAMPLE");
  assert.match(result.headline,/UNDERGRADUATE RESEARCHER/);
  assert.equal(result.email,"jane@example.edu");
  assert.match(result.phone,/98765 43210/);
  assert.equal(result.linkedinUrl,"https://linkedin.com/in/jane-example");
  assert.equal(result.githubUrl,"https://github.com/jane-example");
  assert.equal(result.educationEntries.length,1);
  assert.match(result.educationEntries[0].degree,/B.S. Computer Science/);
  assert.equal(result.educationEntries[0].startDate,"2022");
  assert.equal(result.educationEntries[0].endDate,"2026");
  assert.equal(result.experienceEntries.length,2);
  assert.equal(result.experienceEntries[0].organization,"Example Robotics Lab");
  assert.equal(result.experienceEntries[0].startDate,"Sep 2025");
  assert.equal(result.experienceEntries[0].current,true);
  assert.equal(result.experienceEntries[1].organization,"Sample Analytics");
  assert.ok(result.skills.includes("Python"));
  assert.ok(result.skills.includes("PyTorch"));
  assert.ok(result.interests.includes("Robotics"));
  assert.ok(result.interests.includes("AI & ML"));
  assert.ok(result.projects.length > 0);
});

test("CV parser warns when extracted text is too short",() => {
  const result = parseCvText("","scan.pdf",1);
  assert.ok(result.warnings.length > 0);
});

test("founder email blocklist is case-insensitive",() => {
  assert.equal(isFounderAddress("PERSON@EXAMPLE.COM",[record]),true);
  const rejected = validateSandboxSend({to:"person@example.com",subject:"Test",body:"Hi",confirmedOwnInbox:true},[record]);
  assert.match(rejected ?? "",/founder contact dataset/);
});

test("sandbox route requires self-confirmation and valid email",() => {
  assert.match(validateSandboxSend({to:"me@example.com",subject:"Test",body:"Body",confirmedOwnInbox:false},[record]) ?? "",/Confirm that this is your own inbox/);
  assert.match(validateSandboxSend({to:"invalid",subject:"Test",body:"Body",confirmedOwnInbox:true},[record]) ?? "",/valid email address/);
  assert.equal(validateSandboxSend({to:"me@example.com",subject:"Test",body:"Body",confirmedOwnInbox:true},[record]),null);
});

test("blank or overlong email content is rejected",() => {
  assert.match(validateSandboxSend({to:"me@example.com",subject:"",body:"Body",confirmedOwnInbox:true},[record]) ?? "",/Subject/);
  assert.match(validateSandboxSend({to:"me@example.com",subject:"Test",body:"x".repeat(12001),confirmedOwnInbox:true},[record]) ?? "",/Message/);
});

test("CV parser does not mistake R&D for R language but detects explicit language names",() => {
  const result = parseCvText("R&D analyst with C++ and C# experience. Python developer.","skills.txt");
  assert.ok(!result.skills.includes("R programming"));
  assert.ok(!result.skills.includes("C language"));
  assert.ok(!result.skills.includes("C programming"));
  assert.ok(result.skills.includes("C++"));
  assert.ok(result.skills.includes("C#"));
  assert.ok(result.skills.includes("Python"));
});


test("pipe-form resume produces multiple education, experience and project cards",()=>{
  const resume=[
    "Email: ananya.rao@example.com",
    "Phone: +91 98765 43210",
    "ANANYA RAO",
    "Full Stack and Machine Learning Engineer | LinkedIn: linkedin.com/in/ananya-rao | GitHub: github.com/ananyarao",
    "EDUCATION",
    "National Institute of Technology Karnataka",
    "B.Tech Computer Science and Engineering | 2020 - 2024",
    "CGPA: 9.1/10. Coursework: Data Structures, Machine Learning",
    "University of Hyderabad",
    "M.Tech Artificial Intelligence | 2024 - 2026",
    "GPA: 9.2/10",
    "EXPERIENCE",
    "Machine Learning Intern | Krutrim AI Labs | May 2025 - Aug 2025 | Bengaluru",
    "- Built evaluation pipelines for retrieval and classification models.",
    "Full Stack Engineering Intern | Razorpay | May 2024 - Jul 2024 | Bengaluru",
    "- Built internal workflow screens and API integrations.",
    "Research Assistant | Vision Lab | Jan 2023 - Dec 2023 | Hyderabad",
    "- Evaluated vision models on a curated benchmark.",
    "Software Developer Intern | Campus Labs | May 2022 - Aug 2022 | Mangaluru",
    "- Developed a dashboard for lab inventory.",
    "PROJECTS",
    "Research Paper Discovery | Python, FastAPI, PostgreSQL",
    "- Built a searchable paper catalogue with saved filters.",
    "Smart Invoice Review | React, Node.js, OCR",
    "- Created a review queue for extracted invoice fields.",
    "Edge Vision Monitor | PyTorch, OpenCV, Docker",
    "- Deployed a compact image classification pipeline."
  ].join("\n");

  const result=parseCvText(resume,"ananya-resume.txt",2);
  assert.equal(result.name,"ANANYA RAO");
  assert.equal(result.email,"ananya.rao@example.com");
  assert.match(result.phone,/98765 43210/);
  assert.equal(result.linkedinUrl,"https://linkedin.com/in/ananya-rao");
  assert.equal(result.githubUrl,"https://github.com/ananyarao");
  assert.equal(result.educationEntries.length,2);
  assert.equal(result.educationEntries[0].institution,"National Institute of Technology Karnataka");
  assert.equal(result.educationEntries[1].degree,"M.Tech Artificial Intelligence");
  assert.equal(result.experienceEntries.length,4);
  assert.equal(result.experienceEntries[0].role,"Machine Learning Intern");
  assert.equal(result.experienceEntries[0].organization,"Krutrim AI Labs");
  assert.equal(result.experienceEntries[0].startDate,"May 2025");
  assert.equal(result.experienceEntries[1].organization,"Razorpay");
  assert.equal(result.experienceEntries[2].organization,"Vision Lab");
  assert.equal(result.experienceEntries[3].organization,"Campus Labs");
  assert.equal(result.projects.length,3);
  assert.equal(result.projects[0].name,"Research Paper Discovery");
  assert.match(result.projects[0].description,/Python, FastAPI, PostgreSQL/);
});

test("non-pipe LaTeX resume structures four two-line roles, two degrees and three projects",()=>{
  const resume=[
    "KABIR SHARMA",
    "Final-year computer science student focused on applied AI systems",
    "kabir.sharma@example.com  +91 99887 76655  linkedin.com/in/kabir-sharma  github.com/kabirsharma",
    "EDUCATION",
    "Indian Institute of Technology Bombay",
    "M.Tech Computer Science",
    "2022 - 2024",
    "CGPA: 9.3/10",
    "National Institute of Technology Tiruchirappalli",
    "B.Tech Information Technology",
    "2018 - 2022",
    "Coursework: Algorithms, Databases, Distributed Systems",
    "WORK EXPERIENCE",
    "Orion AI Systems",
    "Machine Learning Engineer",
    "January 2024 - December 2024",
    "- Trained ranking models and built evaluation dashboards.",
    "Razorpay",
    "Full-Stack Engineering Intern",
    "June 2023 - August 2023",
    "- Implemented API endpoints and React admin workflows.",
    "Cohere India",
    "Research Assistant",
    "January 2023 - May 2023",
    "- Evaluated retrieval systems for domain-specific question answering.",
    "Open Source Fellowship",
    "Software Developer",
    "June 2022 - December 2022",
    "- Maintained Python tooling and automated regression checks.",
    "SELECTED RESEARCH & TECHNICAL PROJECTS",
    "Invoice Risk Detector | Python, XGBoost, FastAPI",
    "- Built a service that classifies and explains suspicious invoice patterns.",
    "Research Copilot | Next.js, TypeScript, PostgreSQL",
    "- Indexed papers and exposed filters through a small web interface.",
    "Edge Device Monitor | PyTorch, OpenCV, Docker",
    "- Profiled a lightweight vision model on edge hardware."
  ].join("\n");

  const result=parseCvText(resume,"kabir-overleaf.txt",2);
  assert.equal(result.name,"KABIR SHARMA");
  assert.equal(result.educationEntries.length,2);
  assert.equal(result.educationEntries[0].institution,"Indian Institute of Technology Bombay");
  assert.equal(result.educationEntries[0].startDate,"2022");
  assert.equal(result.educationEntries[1].degree,"B.Tech Information Technology");
  assert.equal(result.experienceEntries.length,4);
  assert.equal(result.experienceEntries[0].role,"Machine Learning Engineer");
  assert.equal(result.experienceEntries[0].organization,"Orion AI Systems");
  assert.equal(result.experienceEntries[0].endDate,"December 2024");
  assert.equal(result.experienceEntries[1].organization,"Razorpay");
  assert.equal(result.experienceEntries[2].organization,"Cohere India");
  assert.equal(result.experienceEntries[3].organization,"Open Source Fellowship");
  assert.equal(result.projects.length,3);
  assert.equal(result.projects[1].name,"Research Copilot");
  assert.match(result.projects[1].description,/Next.js, TypeScript, PostgreSQL/);
  assert.equal(result.linkedinUrl,"https://linkedin.com/in/kabir-sharma");
  assert.equal(result.githubUrl,"https://github.com/kabirsharma");
});

test("candidate name detection skips leading contact lines and bare social links are normalised",()=>{
  const resume=[
    "Email: person@example.com",
    "Phone: +91 91234 56789",
    "Aarav Mehta",
    "AI Product Engineer",
    "linkedin.com/in/aarav-mehta",
    "github.com/aaravmehta",
    "EDUCATION",
    "B.Tech Computer Science",
    "National Institute of Technology Calicut | 2020 - 2024",
    "EXPERIENCE",
    "Software Engineer Intern, Sample Systems, 2023 - 2024",
    "Built an internal search dashboard."
  ].join("\n");
  const result=parseCvText(resume,"contact-first.txt");
  assert.equal(result.name,"Aarav Mehta");
  assert.equal(result.email,"person@example.com");
  assert.match(result.phone,/91234 56789/);
  assert.equal(result.linkedinUrl,"https://linkedin.com/in/aarav-mehta");
  assert.equal(result.githubUrl,"https://github.com/aaravmehta");
});


test("Overleaf style CV parses PUA contacts, tabular education, entry bullets, skills and link annotations",()=>{
  const resume=[
    "\uE0B0 \uF123 Rohan Das",
    "\uF095 +91 98765 43210 | \uF0E0 mailto:rohan.das@example.com | linkedin.com/in/rohan-das | github.com/rohandas",
    "FINAL YEAR COMPUTER SCIENCE STUDENT",
    "EDUCATION | Degree/Certificate | Institute/Board | CGPA/Percentage | Year",
    "B.S. in Computer Science and Data Analytics",
    "Indian Institute of Technology, Patna | 9.18/10 (Current) | 2024-2028",
    "EXPERIENCE",
    "• Krutrim AI Labs | May 2026 – Sep 2026",
    "Machine Learning Intern — Dr. Ananya Rao | Bengaluru, India",
    "– Built an inter-",
    "face evaluation pipeline for model quality checks.",
    "• Razorpay | Jan 2025 – Apr 2025",
    "Software Engineering Intern — Arjun Mehta | Bengaluru, India",
    "– Implemented payment workflow APIs and a dashboard.",
    "• TCS Research | Jun 2024 – Dec 2024",
    "Research Assistant — Dr. Neha Iyer | Hyderabad, India",
    "– Evaluated retrieval models over a curated document set.",
    "PROJECTS",
    "• Founder Discovery Tool | Github",
    "– Built a searchable founder directory with source-backed profiles.",
    "• Edge Vision Monitor | GitHub",
    "– Deployed a lightweight image classifier on edge hardware.",
    "• Research Paper Explorer | Live Url",
    "– Indexed papers and exposed filters through a web interface.",
    "• Invoice Risk Detector | Demo",
    "– Applied gradient boosting to identify suspicious invoices.",
    "TECHNICAL SKILLS",
    "• Languages: Python, Java, C++",
    "• Frameworks & Libraries: PyTorch, OpenCV, React",
    "• Database: PostgreSQL, MongoDB, MySQL",
    "AWARDS & ACHIEVEMENTS",
    "Winner, National Student Innovation Challenge"
  ].join("\n");

  const result=parseCvText(resume,"overleaf-resume.pdf",2,[
    "https://github.com/rohandas/founder-discovery-tool",
    "https://drive.google.com/file/d/123456/view"
  ]);

  assert.equal(result.name,"Rohan Das");
  assert.equal(result.email,"rohan.das@example.com");
  assert.match(result.phone,/98765 43210/);
  assert.equal(result.linkedinUrl,"https://linkedin.com/in/rohan-das");
  assert.equal(result.githubUrl,"https://github.com/rohandas");
  assert.equal(result.websiteUrl,"");
  assert.equal(result.educationEntries.length,1);
  assert.equal(result.educationEntries[0].degree,"B.S. in Computer Science and Data Analytics");
  assert.equal(result.educationEntries[0].institution,"Indian Institute of Technology, Patna");
  assert.equal(result.educationEntries[0].startDate,"2024");
  assert.equal(result.educationEntries[0].endDate,"2028");
  assert.match(result.educationEntries[0].details,/9.18\/10/);
  assert.equal(result.experienceEntries.length,3);
  assert.deepEqual(result.experienceEntries.map(entry=>entry.organization),["Krutrim AI Labs","Razorpay","TCS Research"]);
  assert.deepEqual(result.experienceEntries.map(entry=>entry.role),["Machine Learning Intern","Software Engineering Intern","Research Assistant"]);
  assert.deepEqual(result.experienceEntries.map(entry=>entry.location),["Bengaluru, India","Bengaluru, India","Hyderabad, India"]);
  assert.equal(result.experienceEntries[0].startDate,"May 2026");
  assert.equal(result.experienceEntries[0].endDate,"Sep 2026");
  assert.match(result.experienceEntries[0].description,/interface evaluation pipeline/);
  assert.equal(result.projects.length,4);
  assert.deepEqual(result.projects.map(project=>project.name),[
    "Founder Discovery Tool","Edge Vision Monitor","Research Paper Explorer","Invoice Risk Detector"
  ]);
  assert.match(result.projects[0].description,/searchable founder directory/);
  assert.ok(result.skills.includes("OpenCV"));
  assert.ok(result.skills.includes("MySQL"));
  assert.ok(result.skills.includes("PostgreSQL"));
  assert.ok(!result.extractedText?.includes("\uE0B0"));
});

test("education table rows skip column labels and GPA or percentage values never pollute institution names",()=>{
  const resume=[
    "CANDIDATE NAME",
    "EDUCATION",
    "Degree/Certificate | Institute/Board | CGPA/Percentage | Year",
    "B.Tech Computer Science",
    "National Institute of Technology, Durgapur | 9.18/10 (Current) | 2022-2026",
    "Class XII",
    "Central Board of Secondary Education | 95% | 2022"
  ].join("\n");
  const result=parseCvText(resume,"education-table.txt");
  assert.equal(result.educationEntries.length,2);
  assert.equal(result.educationEntries[0].institution,"National Institute of Technology, Durgapur");
  assert.match(result.educationEntries[0].details,/9.18\/10/);
  assert.equal(result.educationEntries[1].institution,"Central Board of Secondary Education");
  assert.match(result.educationEntries[1].details,/95%/);
  assert.doesNotMatch(result.educationEntries[1].institution,/95%/);
});

test("experience and education sections are preserved as fallback cards when structure cannot be inferred",()=>{
  const result=parseCvText([
    "PERSON NAME",
    "EDUCATION",
    "National Institute for Advanced Studies",
    "Completed advanced interdisciplinary coursework",
    "EXPERIENCE",
    "Worked on a long running research activity with an interdisciplinary team."
  ].join("\n"),"fallback.txt");
  assert.equal(result.educationEntries.length,1);
  assert.ok(result.educationEntries[0].degree.includes("National Institute"));
  assert.equal(result.experienceEntries.length,1);
  assert.match(result.experienceEntries[0].description,/interdisciplinary team/);
});


test("project link labels on standalone lines do not become projects and wrapped bullets stay attached",()=>{
  const resume=[
    "CANDIDATE NAME",
    "PROJECTS",
    "• AIIMS Bathinda eCamp Platform",
    "Github",
    "– Implemented clinical workflows for appointment booking and patient registration",
    "that connect hospital staff with patients across the platform",
    "and added audit logging for sensitive updates.",
    "• Research Paper Explorer | GitHub",
    "– Built a searchable catalogue for research papers",
    "with citation metadata and filters for authors and venues.",
    "• Edge Vision Monitor | Demo",
    "– Developed a lightweight image classifier",
    "optimised for low-power edge devices",
    "with reproducible evaluation scripts.",
    "• Invoice Risk Detector | Live Url",
    "– Designed a risk scoring pipeline for invoices",
    "using structured features and explainable model outputs.",
    "• Campus Resource Planner | Github",
    "– Created a scheduling tool for campus facilities",
    "that supports room availability and usage analytics."
  ].join("\n");

  const result=parseCvText(resume,"project-wrapping.txt");
  assert.equal(result.projects.length,5);
  assert.deepEqual(result.projects.map(project=>project.name),[
    "AIIMS Bathinda eCamp Platform",
    "Research Paper Explorer",
    "Edge Vision Monitor",
    "Invoice Risk Detector",
    "Campus Resource Planner"
  ]);
  assert.match(result.projects[0].description,/Implemented clinical workflows/);
  assert.match(result.projects[0].description,/connect hospital staff with patients/);
  assert.match(result.projects[0].description,/audit logging/);
  assert.doesNotMatch(result.projects.map(project=>project.name).join(" "),/Github/i);
});

test("plain project titles do not split wrapped lowercase or incomplete description lines into projects",()=>{
  const resume=[
    "CANDIDATE NAME",
    "PROJECTS",
    "AIIMS Bathinda eCamp Platform",
    "- Implemented clinical workflows for appointment booking and patient registration",
    "that connect hospital staff with patients across the platform",
    "and added audit logging for sensitive updates.",
    "Research Paper Explorer",
    "- Built a searchable catalogue for research papers",
    "with citation metadata and filters for authors and venues.",
    "Edge Vision Monitor",
    "- Developed a lightweight image classifier",
    "optimised for low-power edge devices",
    "with reproducible evaluation scripts.",
    "Invoice Risk Detector",
    "- Designed a risk scoring pipeline for invoices",
    "using structured features and explainable model outputs.",
    "Campus Resource Planner",
    "- Created a scheduling tool for campus facilities",
    "that supports room availability and usage analytics."
  ].join("\n");

  const result=parseCvText(resume,"plain-project-wrapping.txt");
  assert.equal(result.projects.length,5);
  assert.deepEqual(result.projects.map(project=>project.name),[
    "AIIMS Bathinda eCamp Platform",
    "Research Paper Explorer",
    "Edge Vision Monitor",
    "Invoice Risk Detector",
    "Campus Resource Planner"
  ]);
  assert.match(result.projects[0].description,/connect hospital staff with patients/);
  assert.match(result.projects[2].description,/optimised for low-power edge devices/);
});

test("project links and JavaScript technology names are not detected as website URLs",()=>{
  const resume=[
    "CANDIDATE NAME",
    "Final-year developer using React.js, Node.js and Socket.IO",
    "PROJECTS",
    "Realtime Collaboration App | Github",
    "- Built realtime collaboration with React.js, Node.js and Socket.IO."
  ].join("\n");
  const result=parseCvText(resume,"tech-stack.txt");
  assert.equal(result.websiteUrl,"");
  assert.equal(result.projects.length,1);
  assert.equal(result.projects[0].name,"Realtime Collaboration App");
});

test("cleanProjectTitle removes trailing link labels but never returns a label-only title",()=>{
  const resume=[
    "CANDIDATE NAME",
    "PROJECTS",
    "• Project Alpha Github",
    "– Built a prototype for structured document search.",
    "• Project Beta | Live Url",
    "– Implemented a public demo.",
    "• Github",
    "– This line is still a description for the previous project."
  ].join("\n");
  const result=parseCvText(resume,"project-link-labels.txt");
  assert.equal(result.projects.length,2);
  assert.deepEqual(result.projects.map(project=>project.name),["Project Alpha","Project Beta"]);
  assert.match(result.projects[1].description,/public demo/);
  assert.match(result.projects[1].description,/previous project/);
});
