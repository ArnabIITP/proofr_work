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
    "2022–2026 (expected) | CGPA: 9.2/10",
    "RESEARCH & PROFESSIONAL EXPERIENCE",
    "Research Intern | Example Robotics Lab Sep 2025–Present | Remote",
    "Built a PyTorch computer vision prototype for manipulation.",
    "Data Analyst Intern | Sample Analytics Apr 2024–May 2024 | Bengaluru",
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
